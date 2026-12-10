# @randomcodemonkey/aurora-a2ui

A2UI catalog and renderer for [aurora](../). An agent streams a declarative
surface over AG-UI and this package renders it with aurora components, chrome
and patterns - no HTML or JavaScript over the wire.

This is a separate package: aurora's default tarball does not include it.

```sh
npm i https://github.com/randomcodemonkey/aurora/releases/download/vX.Y.Z/randomcodemonkey-aurora-X.Y.Z.tgz
npm i https://github.com/randomcodemonkey/aurora/releases/download/vX.Y.Z/randomcodemonkey-aurora-a2ui-X.Y.Z.tgz
```

## Use

```js
import '@randomcodemonkey/aurora/aurora.css';
import '@randomcodemonkey/aurora';                  // aurora.js behaviour
import '@randomcodemonkey/aurora-a2ui/a2ui.css';
import { createAuroraA2ui, toForwardedProps } from '@randomcodemonkey/aurora-a2ui';

const a2ui = createAuroraA2ui({
  target: document.querySelector('#agent-ui'),
  onAction: (message) => runAgent({ forwardedProps: toForwardedProps(message.action) }),
});

for await (const event of aguiRun) a2ui.handleEvent(event);
```

- `handleEvent(event)` consumes AG-UI `ACTIVITY_SNAPSHOT` / `ACTIVITY_DELTA`
  events with `activityType: "a2ui-surface"`. The A2UI operations are in
  `content.a2ui_operations`; deltas are JSON Patch against that content.
- `apply(messages)` feeds A2UI envelopes directly, when another transport
  carries them.
- `onAction` receives `{ version, action }` for `event` actions. `functionCall`
  actions (`openUrl`) run locally.
- `destroy()` removes the rendered surfaces and listeners.

`src/index.js` also exports the pieces: `createRenderer`, `createAguiTransport`,
`createAuroraChat`, `readSse`, `toForwardedProps`, `buildCatalog`, `applyMessage`,
`applyPatch`.

## Chat pattern

`createAuroraChat` is a minimal AG-UI chat: a scrolling transcript, a growing
composer (Enter sends, Shift+Enter adds a line), a Stop button, and every
`ACTIVITY_SNAPSHOT` / `ACTIVITY_DELTA` rendered inline in the assistant
message. A2UI actions send a follow-up run with the action JSON as
context, so the agent can update the surface.

Chats are kept in `localStorage`: the last 100 messages, including the A2UI
surfaces, are restored on reload. The gear in the chat header opens the chat
list, where a new chat can be started or an older one resumed. Pass `threadId`
to open a specific chat; otherwise the most recent one is restored.

```js
import { createAuroraChat } from '@randomcodemonkey/aurora-a2ui';

const chat = createAuroraChat({
  target: document.querySelector('#agent-ui'),
  endpoint: '/agui/run',          // POST RunAgentInput, SSE back
  context: [{ description: 'A2UI catalog', value: catalogJson }],
});
chat.send('Show me a table of the running jobs');
```

The catalog site (`catalog/a2ui.html` in the aurora repository) is a live demo:
it fetches `a2ui/catalog.json` into the run context and talks to `/agui/run` on
its own origin. Set `AGUI_URL` (and `AGUI_TOKEN` when the endpoint needs a
bearer token) on the catalog container; the server proxies `/agui/run` to that
endpoint, so there is no CORS and no token in the page.

## Agent side

Give the model `catalog.json` (the JSON Schema catalog, with `instructions`).
The skill in `skills/aurora-a2ui/SKILL.md` documents the conventions and
`references/components.md` lists every component and property. Both are for
agents; the package ships them so the frontend can hand them over as-is.

## Contents

```
catalog.json      generated JSON Schema catalog (41 components, 14 functions)
a2ui.css          the only extra styles (surfaces, chat, chat list)
src/catalog.js    catalog definition (the single source)
src/protocol.js   surface state, bindings, functions, checks, JSON Patch
src/render.js     A2UI -> aurora DOM, actions and input bindings
src/agui.js       AG-UI activity snapshot/delta transport
src/index.js      createAuroraA2ui convenience API
build.js          writes catalog.json + references/components.md
check.js          node check.js (asserts, no dependencies)
demo/             local demo and browser check (not shipped)
```

## Build and check

```sh
cd a2ui
node build.js     # catalog.json + skills/.../components.md
node check.js     # catalog, protocol, AG-UI transport
npm pack
```

For the browser check, serve the repository root and open
`/a2ui/demo/check.html` (it writes `PASS`/`FAIL` into the page title), or
`/a2ui/demo/index.html` for a full-page demo.

Versioning tracks aurora: both packages are released from the same `vX.Y.Z`
tag, and the release workflow attaches both tarballs.
