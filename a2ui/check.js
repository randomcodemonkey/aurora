// Runnable self-check: node check.js (no test framework, no dependencies).
import assert from 'node:assert/strict';
import { buildCatalog, AURORA_COMPONENTS, AURORA_CATALOG_ID } from './src/catalog.js';
import {
  applyMessage,
  applyMessages,
  applyPatch,
  createState,
  evaluate,
  checkFailures,
  getAtPath,
  setAtPath,
} from './src/protocol.js';
import { createAguiTransport, operationsOf } from './src/agui.js';
import { BUILDERS } from './src/render.js';
import { readSse } from './src/chat.js';

// ── catalog ──

const catalog = buildCatalog();
assert.equal(catalog.catalogId, AURORA_CATALOG_ID);
assert.equal(catalog.protocolVersion, '1.0');
assert.ok(catalog.instructions.length > 100, 'instructions guide the agent');
assert.equal(Object.keys(catalog.$defs.anyComponent.oneOf).length, AURORA_COMPONENTS.length);
for (const name of AURORA_COMPONENTS) {
  const schema = catalog.components[name];
  const core = schema.allOf ? schema.allOf[1] : schema;
  assert.equal(core.properties.component.const, name, `${name} declares its own const component`);
  assert.ok(core.required.includes('component'), `${name} requires component`);
  assert.ok(BUILDERS[name], `${name} has a renderer`);
  for (const [prop, def] of Object.entries(core.properties)) {
    if (prop === 'component') continue;
    assert.ok(def.description || def.$ref || def.oneOf || def.const, `${name}.${prop} is described`);
  }
}
assert.deepEqual(Object.keys(BUILDERS).sort(), [...AURORA_COMPONENTS].sort(), 'catalog and renderer cover the same components');
assert.doesNotThrow(() => JSON.stringify(catalog), 'catalog is JSON serialisable');

// ── surface state ──

const state = createState();
const created = applyMessage(state, {
  version: '1.0',
  createSurface: {
    surfaceId: 's1',
    components: [
      { id: 'root', component: 'Column', children: ['a'] },
      { id: 'a', component: 'Text', text: { '@path': '/hello' } },
    ],
    dataModel: { hello: 'world' },
  },
});
assert.deepEqual(created, { surfaceId: 's1' });
const surface = state.surfaces.get('s1');
assert.equal(surface.components.size, 2);
assert.equal(surface.data.hello, 'world');

// repeated createSurface replaces instead of throwing (activity replay)
applyMessage(state, { createSurface: { surfaceId: 's1', components: [{ id: 'root', component: 'Text', text: 'again' }] } });
assert.equal(state.surfaces.get('s1').components.size, 1, 'replayed createSurface replaces the surface');

const flat = createState();
applyMessage(flat, { type: 'createSurface', surfaceId: 'flat', components: [{ id: 'root', component: 'Text', text: 'flat' }] });
assert.equal(flat.surfaces.get('flat').components.get('root').text, 'flat', 'flat createSurface envelopes are accepted');
assert.equal(state.surfaces.get('s1').components.get('root').text, 'again');

// v0.9 and v1.0 data model shapes
applyMessage(state, { updateDataModel: { surfaceId: 's1', path: '/nested/x', value: 2 } });
assert.equal(getAtPath(state.surfaces.get('s1').data, '/nested/x'), 2);
applyMessage(state, { updateDataModel: { surfaceId: 's1', path: '/nested/x', contents: 3 } });
assert.equal(getAtPath(state.surfaces.get('s1').data, '/nested/x'), 3, 'v0.9 contents works');
applyMessage(state, { updateDataModel: { surfaceId: 's1', path: '/nested/x', value: null } });
assert.equal(getAtPath(state.surfaces.get('s1').data, '/nested/x'), undefined, 'null deletes the key');
applyMessage(state, { updateDataModel: { surfaceId: 's1', value: { fresh: true } } });
assert.deepEqual(state.surfaces.get('s1').data, { fresh: true }, 'root replacement');

// unknown messages and surfaces are ignored, not thrown
assert.equal(applyMessage(state, { nope: {} }), null);
assert.equal(applyMessage(state, { updateDataModel: { surfaceId: 'missing', value: {} } }), null);
assert.equal(applyMessages(state, [null, {}, { deleteSurface: { surfaceId: 's1' } }]).at(-1).deleted, true);
assert.equal(state.surfaces.size, 0);

// ── pointers and bindings ──

const data = { a: { b: [10, 20] }, 'x/y': 1, tilde: { '~key': 2 } };
const get = getAtPath;
assert.equal(get(data, '/a/b/1'), 20);
assert.equal(get(data, '/x~1y'), 1);
assert.equal(get(data, '/tilde/~0key'), 2);
setAtPath(data, '/a/b/1', 21);
assert.equal(get(data, '/a/b/1'), 21);

const ctx = { data, scopePath: '/a/b/0', index: 0 };
assert.equal(evaluate({ '@path': '/a/b/0' }, ctx), 10, 'absolute @path');
assert.equal(evaluate({ '@path': '1' }, { ...ctx, scopePath: '/a/b' }), 21, 'relative @path');
assert.equal(evaluate({ path: '/a/b/0' }, ctx), 10, 'v0.9 path binding');
assert.equal(evaluate({ '@call': 'required', args: { value: { '@path': '/a' } } }, ctx).valid, true);
assert.equal(evaluate({ '@call': 'required', args: { value: '' } }, ctx).valid, false);
assert.equal(evaluate({ '@call': 'email', args: { value: 'a@b.co' } }, ctx).valid, true);
assert.equal(evaluate({ '@call': 'email', args: { value: 'nope' } }, ctx).valid, false);
assert.equal(evaluate({ '@call': 'length', args: { value: 'abcd', min: 2, max: 3 } }, ctx).valid, false);
assert.equal(evaluate({ '@call': 'numeric', args: { value: 5, min: 1, max: 5 } }, ctx).valid, true);
assert.equal(evaluate({ '@call': 'regex', args: { value: 'abc', pattern: '^a' } }, ctx).valid, true);
assert.equal(evaluate({ '@call': '@index' }, ctx), 0);
assert.equal(evaluate({ '@call': 'and', args: { values: [true, { valid: false }] } }, ctx).valid, false);
assert.equal(evaluate({ '@call': 'or', args: { values: [false, true] } }, ctx).valid, true);
assert.equal(evaluate({ '@call': 'not', args: { value: false } }, ctx).valid, true);
assert.equal(evaluate({ '@call': 'formatString', args: { value: 'v=${/a/b/0}' } }, ctx), 'v=10');
assert.equal(evaluate({ '@call': 'formatString', args: { value: 'i=${@index}' } }, ctx), 'i=0');
assert.match(evaluate({ '@call': 'formatNumber', args: { value: 1234.5, decimals: 1 } }, ctx), /1.234,5|1,234\.5/);
assert.match(evaluate({ '@call': 'formatCurrency', args: { value: 12, currency: 'EUR' } }, ctx), /12/);
assert.equal(evaluate({ '@call': 'formatDate', args: { value: '2026-01-16T14:30:00Z', format: 'yyyy-MM-dd' } }, ctx), '2026-01-16');
assert.equal(evaluate({ '@call': 'pluralize', args: { value: 1, one: 'item', other: 'items' } }, ctx), 'item');
assert.equal(evaluate({ '@call': 'pluralize', args: { value: 2, one: 'item', other: 'items' } }, ctx), 'items');
assert.equal(evaluate({ '@call': 'unknown' }, ctx), undefined, 'unknown functions are ignored');

const failing = checkFailures({
  '@checks': [
    { condition: { '@call': 'required', args: { value: { '@path': '/a' } } } },
    { condition: { '@call': 'email', args: { value: { '@path': '/a/b/0' } } }, message: 'Not an email' },
  ],
}, ctx);
assert.deepEqual(failing, ['Not an email']);

// ── JSON Patch (ACTIVITY_DELTA) ──

let doc = { a: 1, list: [1, 2] };
doc = applyPatch(doc, [{ op: 'replace', path: '/a', value: 2 }]);
assert.equal(doc.a, 2);
doc = applyPatch(doc, [{ op: 'add', path: '/list/1', value: 9 }]);
assert.deepEqual(doc.list, [1, 9, 2]);
doc = applyPatch(doc, [{ op: 'remove', path: '/list/0' }]);
assert.deepEqual(doc.list, [9, 2]);
doc = applyPatch(doc, [{ op: 'add', path: '/b', value: { c: 3 } }]);
doc = applyPatch(doc, [{ op: 'move', from: '/b/c', path: '/c' }]);
assert.deepEqual(doc, { a: 2, list: [9, 2], b: {}, c: 3 });

// ── AG-UI transport ──

const applied = [];
const fakeRenderer = { apply: (messages) => applied.push(...messages) };
const transport = createAguiTransport({ renderer: fakeRenderer });
const snapshot = {
  type: 'ACTIVITY_SNAPSHOT',
  messageId: 'm1',
  activityType: 'a2ui-surface',
  replace: true,
  content: {
    a2ui_operations: [
      { version: '1.0', createSurface: { surfaceId: 's2', components: [{ id: 'root', component: 'Text', text: 'hi' }] } },
      { version: '1.0', updateDataModel: { surfaceId: 's2', path: '/x', value: 1 } },
    ],
  },
};
assert.equal(operationsOf(snapshot.content).length, 2);
assert.equal(transport.handleEvent(snapshot), true);
assert.equal(applied.length, 2);
assert.equal(transport.handleEvent({ ...snapshot, replace: false }), false, 'replace:false ignores a seen messageId');
assert.equal(transport.handleEvent({ type: 'ACTIVITY_SNAPSHOT', messageId: 'm2', activityType: 'something-else', content: {} }), false);
assert.equal(transport.handleEvent({ type: 'ACTIVITY_DELTA', messageId: 'nope', activityType: 'a2ui-surface', patch: [] }), false);

const delta = {
  type: 'ACTIVITY_DELTA',
  messageId: 'm1',
  activityType: 'a2ui-surface',
  patch: [{ op: 'replace', path: '/a2ui_operations/1/updateDataModel/value', value: 2 }],
};
assert.equal(transport.handleEvent(delta), true);
assert.equal(applied.at(-1).updateDataModel.value, 2, 'delta replays the patched operations');
assert.equal(transport.snapshots.get('m1').a2ui_operations[1].updateDataModel.value, 2);

// ── chat SSE parser ──

const sseChunks = ['data: {"type":"RUN_STARTED"}\n\n', 'data: {"type":"TEXT_MESSAGE', '_CONTENT","delta":"hi"}\r\n\r\n'];
const sseStream = new ReadableStream({
  start(controller) {
    for (const chunk of sseChunks) controller.enqueue(new TextEncoder().encode(chunk));
    controller.close();
  },
});
const sseEvents = [];
await readSse(sseStream, (event) => sseEvents.push(event));
assert.deepEqual(sseEvents.map((event) => event.type), ['RUN_STARTED', 'TEXT_MESSAGE_CONTENT']);
assert.equal(sseEvents[1].delta, 'hi', 'an event split across chunks is reassembled');

console.log(`ok: ${AURORA_COMPONENTS.length} components, ${Object.keys(catalog.functions).length} functions, ${applied.length} transport replays`);
