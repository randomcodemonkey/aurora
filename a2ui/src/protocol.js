// A2UI surface state and evaluation: envelopes in, components + data model
// out, dynamic values and renderer-side functions resolved. Transport-free and
// DOM-free, so it can be checked from node.

const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

export function createState() {
  return { surfaces: new Map() };
}

export function createSurfaceState({ surfaceId, catalogId, sendDataModel, dataModel }) {
  return {
    id: surfaceId,
    catalogId: catalogId || null,
    sendDataModel: !!sendDataModel,
    components: new Map(),
    data: isObject(dataModel) ? clone(dataModel) : {},
  };
}

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// ── JSON Pointer ──

export function pointerTokens(pointer) {
  if (!pointer || pointer === '/') return [];
  return pointer
    .replace(/^\//, '')
    .split('/')
    .map((t) => t.replace(/~1/g, '/').replace(/~0/g, '~'));
}

export function getAtPath(data, pointer) {
  if (!pointer || pointer === '/') return data;
  let cur = data;
  for (const token of pointerTokens(pointer)) {
    if (cur == null) return undefined;
    cur = cur[token];
  }
  return cur;
}

export function setAtPath(data, pointer, value) {
  if (!pointer || pointer === '/') return isObject(value) ? value : data;
  const tokens = pointerTokens(pointer);
  const last = tokens.pop();
  let cur = data;
  for (const token of tokens) {
    if (!isObject(cur[token]) && !Array.isArray(cur[token])) cur[token] = {};
    cur = cur[token];
  }
  if (value === null) delete cur[last];
  else cur[last] = value;
  return data;
}

export function joinPath(scope, path) {
  if (path.startsWith('/')) return path;
  const base = !scope || scope === '/' ? '' : scope;
  return `${base}/${path}`.replace(/\/+/g, '/');
}

// ── dynamic values ──

export function isBinding(value) {
  if (!isObject(value)) return false;
  if (Object.prototype.hasOwnProperty.call(value, '@path')) return typeof value['@path'] === 'string';
  return !Object.prototype.hasOwnProperty.call(value, '@call') && typeof value.path === 'string' && Object.keys(value).length === 1;
}

export function isCall(value) {
  if (!isObject(value)) return false;
  return typeof value['@call'] === 'string' || (typeof value.call === 'string' && !Object.prototype.hasOwnProperty.call(value, '@call'));
}

export function bindingPath(value) {
  return Object.prototype.hasOwnProperty.call(value, '@path') ? value['@path'] : value.path;
}

export function evaluate(value, ctx) {
  if (isBinding(value)) return getAtPath(ctx.data, joinPath(ctx.scopePath, bindingPath(value)));
  if (isCall(value)) return callFunction(callName(value), callArgs(value), ctx);
  if (Array.isArray(value)) return value.map((item) => evaluate(item, ctx));
  if (isObject(value)) {
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = evaluate(item, ctx);
    return out;
  }
  return value;
}

const callName = (value) => (Object.prototype.hasOwnProperty.call(value, '@call') ? value['@call'] : value.call);
const callArgs = (value) => value.args || {};

const text = (v) => (v == null ? '' : String(v));
const num = (v) => (v == null || v === '' ? NaN : Number(v));
const plainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function truthy(v) {
  if (plainObject(v) && typeof v.valid === 'boolean') return v.valid;
  return !!v;
}

function validationResult(valid, message) {
  return { valid, message: valid ? undefined : message };
}

// ── functions ──

const FUNCTIONS = {
  required({ value }) {
    const empty = value == null || value === '' || (Array.isArray(value) && value.length === 0);
    return validationResult(!empty, 'Required');
  },
  regex({ value, pattern }) {
    const re = new RegExp(String(pattern), 'u');
    return validationResult(re.test(text(value)), 'Must match the pattern');
  },
  length({ value, min, max }) {
    const length = text(value).length;
    return validationResult((min == null || length >= min) && (max == null || length <= max), `Length must be ${min ?? 0}-${max ?? '∞'}`);
  },
  numeric({ value, min, max }) {
    const n = num(value);
    return validationResult(!Number.isNaN(n) && (min == null || n >= min) && (max == null || n <= max), `Number must be ${min ?? '-∞'}-${max ?? '∞'}`);
  },
  email({ value }) {
    return validationResult(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(value)), 'Invalid email address');
  },
  and({ values }) {
    const list = values || [];
    return validationResult(list.every(truthy), list.map((v) => v && v.message).find(Boolean) || 'Invalid');
  },
  or({ values }) {
    const list = values || [];
    return validationResult(list.some(truthy), 'Invalid');
  },
  not({ value }) {
    return validationResult(!truthy(value), 'Invalid');
  },
  formatString({ value }, ctx) {
    return text(value).replace(/\$\{([^}]+)\}/g, (_, expr) => {
      const source = expr.trim();
      const call = /^([A-Za-z_@][\w.@:-]*)\s*\((.*)\)$/.exec(source);
      if (call) {
        const args = call[2].trim();
        let parsed = {};
        if (args) {
          try {
            parsed = JSON.parse(args);
          } catch {
            parsed = { value: args.replace(/^['"]|['"]$/g, '') };
          }
        }
        return text(callFunction(call[1], parsed, ctx));
      }
      if (source === '@index') return text(ctx.index);
      const path = joinPath(ctx.scopePath, source);
      return text(getAtPath(ctx.data, path));
    });
  },
  formatNumber({ value, decimals, grouping }) {
    const options = { useGrouping: grouping !== false };
    if (decimals != null) {
      options.minimumFractionDigits = decimals;
      options.maximumFractionDigits = decimals;
    }
    return new Intl.NumberFormat(undefined, options).format(num(value));
  },
  formatCurrency({ value, currency, decimals, grouping }) {
    const options = { style: 'currency', currency: text(currency), useGrouping: grouping !== false };
    if (decimals != null) {
      options.minimumFractionDigits = decimals;
      options.maximumFractionDigits = decimals;
    }
    return new Intl.NumberFormat(undefined, options).format(num(value));
  },
  formatDate({ value, format }) {
    const date = value instanceof Date ? value : typeof value === 'number' ? new Date(value) : new Date(text(value));
    if (Number.isNaN(date.getTime())) return '';
    const pad = (n, size = 2) => String(n).padStart(size, '0');
    const fmt = (options) => new Intl.DateTimeFormat(undefined, options).format(date);
    const hours = date.getHours();
    const tokens = {
      yyyy: String(date.getFullYear()),
      yy: pad(date.getFullYear() % 100),
      MMMM: fmt({ month: 'long' }),
      MMM: fmt({ month: 'short' }),
      MM: pad(date.getMonth() + 1),
      M: String(date.getMonth() + 1),
      dd: pad(date.getDate()),
      d: String(date.getDate()),
      EEEE: fmt({ weekday: 'long' }),
      E: fmt({ weekday: 'short' }),
      HH: pad(hours),
      H: String(hours),
      hh: pad(hours % 12 || 12),
      h: String(hours % 12 || 12),
      mm: pad(date.getMinutes()),
      ss: pad(date.getSeconds()),
      a: hours < 12 ? 'AM' : 'PM',
    };
    return text(format).replace(/yyyy|yy|MMMM|MMM|MM|M|dd|d|EEEE|E|HH|H|hh|h|mm|ss|a/g, (t) => tokens[t]);
  },
  pluralize({ value, ...forms }) {
    const category = new Intl.PluralRules().select(num(value));
    return text(forms[category] ?? forms.other);
  },
};

export function callFunction(name, args, ctx = {}) {
  if (name === '@index' || name === 'index') return ctx.index;
  const fn = FUNCTIONS[name];
  if (!fn) return undefined;
  try {
    return fn(args || {}, ctx);
  } catch {
    return undefined;
  }
}

export function checkFailures(component, ctx) {
  const rules = component['@checks'] || component.checks || [];
  const messages = [];
  for (const rule of rules) {
    if (!rule || rule.condition == null) continue;
    const result = evaluate(rule.condition, ctx);
    if (truthy(result)) continue;
    const message = rule.message || (plainObject(result) && result.message) || 'Invalid value';
    messages.push(message);
  }
  return messages;
}

// ── envelopes ──

function surfaceOf(state, surfaceId, create) {
  let surface = state.surfaces.get(surfaceId);
  if (!surface && create) {
    surface = createSurfaceState({ surfaceId });
    state.surfaces.set(surfaceId, surface);
  }
  return surface;
}

/**
 * Apply one agent-to-renderer envelope. Surfaces are replaced on a repeated
 * createSurface (the spec calls that an integrity error; a renderer replaying
 * AG-UI activity snapshots needs it to be idempotent).
 *
 * @returns {{surfaceId: string, deleted?: boolean} | null}
 */
export function applyMessage(state, message) {
  if (!isObject(message)) return null;

  // Some agents send the flat form ({type:"createSurface", surfaceId, ...})
  // instead of the v1 envelope ({createSurface:{surfaceId, ...}}). Accept both.
  if (typeof message.type === 'string' && !message.createSurface && !message.updateComponents && !message.updateDataModel && !message.deleteSurface) {
    const { type, ...payload } = message;
    if (type === 'createSurface' || type === 'updateComponents' || type === 'updateDataModel' || type === 'deleteSurface') {
      message = { [type]: payload };
    }
  }

  if (isObject(message.createSurface)) {
    const m = message.createSurface;
    if (typeof m.surfaceId !== 'string' || !m.surfaceId) return null;
    const surface = createSurfaceState(m);
    for (const component of Array.isArray(m.components) ? m.components : []) {
      if (component && typeof component.id === 'string') surface.components.set(component.id, component);
    }
    state.surfaces.set(m.surfaceId, surface);
    return { surfaceId: m.surfaceId };
  }

  if (isObject(message.updateComponents)) {
    const m = message.updateComponents;
    const surface = surfaceOf(state, m.surfaceId, false);
    if (!surface) return null;
    for (const component of Array.isArray(m.components) ? m.components : []) {
      if (component && typeof component.id === 'string') surface.components.set(component.id, component);
    }
    return { surfaceId: surface.id };
  }

  if (isObject(message.updateDataModel)) {
    const m = message.updateDataModel;
    const surface = surfaceOf(state, m.surfaceId, false);
    if (!surface) return null;
    const value = Object.prototype.hasOwnProperty.call(m, 'value') ? m.value : m.contents;
    surface.data = setAtPath(surface.data, m.path || '/', clone(value));
    return { surfaceId: surface.id };
  }

  if (isObject(message.deleteSurface)) {
    const id = message.deleteSurface.surfaceId;
    if (!state.surfaces.has(id)) return null;
    state.surfaces.delete(id);
    return { surfaceId: id, deleted: true };
  }

  return null;
}

export function applyMessages(state, messages) {
  const changes = [];
  for (const message of Array.isArray(messages) ? messages : [messages]) {
    const change = applyMessage(state, message);
    if (change) changes.push(change);
  }
  return changes;
}

// ── JSON Patch (AG-UI ACTIVITY_DELTA) ──

function toPointer(tokens) {
  return `/${tokens.map((t) => String(t).replace(/~/g, '~0').replace(/\//g, '~1')).join('/')}`;
}

function mutate(doc, op) {
  const tokens = pointerTokens(op.path);
  const last = tokens.pop();
  const parent = tokens.length ? getAtPath(doc, toPointer(tokens)) : doc;
  if (parent == null) return;
  if (op.op === 'remove') {
    if (Array.isArray(parent)) parent.splice(Number(last), 1);
    else delete parent[last];
  } else if (op.op === 'add' || op.op === 'replace') {
    if (Array.isArray(parent)) parent.splice(Number(last), op.op === 'add' ? 0 : 1, clone(op.value));
    else parent[last] = clone(op.value);
  } else if (op.op === 'move' || op.op === 'copy') {
    const from = clone(getAtPath(doc, op.from));
    if (op.op === 'move') mutate(doc, { op: 'remove', path: op.from });
    mutate(doc, { op: 'add', path: op.path, value: from });
  }
}

export function applyPatch(target, patch) {
  let doc = clone(target);
  for (const op of Array.isArray(patch) ? patch : []) {
    if (!op || typeof op.path !== 'string') continue;
    if (op.path === '' || op.path === '/') {
      if (op.op === 'add' || op.op === 'replace') doc = clone(op.value);
      else if (op.op === 'remove') doc = undefined;
      continue;
    }
    mutate(doc, op);
  }
  return doc;
}
