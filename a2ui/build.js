// Write catalog.json (the JSON Schema document an agent is prompted with) and
// the component reference the aurora-a2ui skill links to. Both come from
// src/catalog.js, so shipped docs, schema and renderer stay in step.
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildCatalog, AURORA_COMPONENTS, AURORA_FUNCTIONS, AURORA_COMPONENT_INFO } from './src/catalog.js';

const catalog = buildCatalog();
writeFileSync(new URL('./catalog.json', import.meta.url), `${JSON.stringify(catalog, null, 2)}\n`);

function kind(prop) {
  if (!prop) return 'any';
  if (prop.$ref) return prop.$ref.split('/').pop();
  if (prop.oneOf) return 'value';
  if (prop.const) return `"${prop.const}"`;
  if (prop.enum) return prop.enum.join(', ');
  if (prop.type === 'array') return `array<${kind(prop.items)}>`;
  if (prop.type === 'object') {
    const required = new Set(prop.required || []);
    return `{ ${Object.entries(prop.properties || {}).map(([n, p]) => `${n}${required.has(n) ? '*' : ''}: ${kind(p)}`).join(', ')} }`;
  }
  return prop.type || 'any';
}

function propsRow(name) {
  const schema = catalog.components[name];
  const core = schema.allOf ? schema.allOf[1] : schema;
  const required = new Set(core.required || []);
  return Object.entries(core.properties)
    .filter(([prop]) => prop !== 'component')
    .map(([prop, def]) => `\`${prop}${required.has(prop) ? '*' : ''}\`: ${kind(def)}`)
    .join('<br>');
}

const lines = [
  '# Aurora A2UI components',
  '',
  '`*` marks a required property. `DynamicX` values accept a literal, `{"@path": "/data/path"}` or a function call; `Child` is a component id; `ChildList` is an array of ids or `{componentId, path}` (a template rendered once per item). `Action` is `{"event": {"name": ...}}` or `{"functionCall": {"@call": ..., "args": ...}}`.',
  '',
  '| Component | Use for | Properties |',
  '| --- | --- | --- |',
];

for (const name of AURORA_COMPONENTS) {
  lines.push(`| \`${name}\` | ${AURORA_COMPONENT_INFO[name].description.replace(/\|/g, '\\|')} | ${propsRow(name)} |`);
}

lines.push('', '## Functions', '', 'Renderer-side functions usable in any dynamic value or check:', '', '| Function | Returns | Use for |', '| --- | --- | --- |');
for (const name of AURORA_FUNCTIONS) {
  const fn = catalog.functions[name];
  lines.push(`| \`${name}\` | ${fn.returnType} | ${fn.description.replace(/\|/g, '\\|')} |`);
}
lines.push('', '## Patterns', '',
  '- Card dashboard: `Grid` (or `Row`) of `Card`s, each with `Stat`, `Progress`, `Badge` and `DetailRow`.',
  '- Responsive table: `Card` (`flush`) around `Table`, with a `Toolbar` as `toolbar` and a `Text` as `footer`.',
  '- Settings page: `PageSplit` with one `Card` per `section`.',
  '- Master/detail: `SplitPane` with a `List` of `ListItem`s on the side.',
  '- Dialog form: `Modal` whose content is a `FormSection` of `TextField`s.',
  '- Editable list: `EditableList` bound to a string array.',
  '- Alerts and toasts: `Alert` in place where the problem is, `Toast` for something that happened elsewhere.',
  '- Application page: `Chrome` as the root, page content in `children`. Sign-in page: `Login` as the root.',
  '');

const docs = new URL('./skills/aurora-a2ui/references/components.md', import.meta.url);
mkdirSync(new URL('.', docs), { recursive: true });
writeFileSync(docs, lines.join('\n'));

console.log(`built catalog.json + skills/aurora-a2ui/references/components.md: ${AURORA_COMPONENTS.length} components, ${AURORA_FUNCTIONS.length} functions`);
