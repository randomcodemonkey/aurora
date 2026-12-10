// @randomcodemonkey/aurora-a2ui
//
//   import '@randomcodemonkey/aurora/aurora.css';
//   import '@randomcodemonkey/aurora';              // window.aurora behaviour
//   import '@randomcodemonkey/aurora-a2ui/a2ui.css';
//   import { createAuroraA2ui } from '@randomcodemonkey/aurora-a2ui';
//
//   const a2ui = createAuroraA2ui({ target: document.querySelector('#agent-ui') });
//   // AG-UI SSE: pass every event through
//   for await (const event of events) a2ui.handleEvent(event);
//   // or feed A2UI envelopes directly
//   a2ui.apply([{ version: '1.0', createSurface: { surfaceId: 's1', components: [...] } }]);

import { createAguiTransport, toForwardedProps, A2UI_ACTIVITY_TYPE } from './agui.js';
import { createRenderer } from './render.js';
import { AURORA_CATALOG_ID } from './catalog.js';

export { createAguiTransport, toForwardedProps, A2UI_ACTIVITY_TYPE };
export { createRenderer };
export { createAuroraChat, readSse } from './chat.js';
export { AURORA_CATALOG_ID };
export { buildCatalog, AURORA_COMPONENTS, AURORA_FUNCTIONS } from './catalog.js';
export { createState, applyMessage, applyMessages, applyPatch } from './protocol.js';

/**
 * One call for the common case: a renderer in `target` plus the AG-UI
 * transport wired to it. `onAction` receives renderer-to-agent action
 * envelopes; send one back with `toForwardedProps(action)` as the next run's
 * forwardedProps.
 */
export function createAuroraA2ui({ target, onAction, activityType = A2UI_ACTIVITY_TYPE } = {}) {
  const renderer = createRenderer({ target, onAction });
  const transport = createAguiTransport({ renderer, activityType });
  return {
    renderer,
    transport,
    /** Feed one AG-UI event. */
    handleEvent(event) {
      return transport.handleEvent(event);
    },
    /** Feed A2UI envelopes directly (an array or a single object). */
    apply(messages) {
      return renderer.apply(messages);
    },
    /** Everything currently rendered, e.g. for tests or history replay. */
    renderAll() {
      renderer.renderAll();
    },
    destroy() {
      transport.reset();
      renderer.destroy();
    },
  };
}
