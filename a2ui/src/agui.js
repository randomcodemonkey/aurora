// AG-UI transport for A2UI: consumes ACTIVITY_SNAPSHOT / ACTIVITY_DELTA events
// and hands the A2UI envelopes inside them to the renderer. The convention is
// the one @ag-ui/a2ui-middleware emits:
//
//   { type: 'ACTIVITY_SNAPSHOT', activityType: 'a2ui-surface', replace, content: { a2ui_operations: [...] } }
//   { type: 'ACTIVITY_DELTA',    activityType: 'a2ui-surface', patch: [RFC 6902 ops] }
//
// Actions travel back as forwardedProps.a2uiAction.userAction on the next run.

import { applyPatch } from './protocol.js';

export const A2UI_ACTIVITY_TYPE = 'a2ui-surface';

export function operationsOf(content) {
  if (Array.isArray(content)) return content;
  if (content && Array.isArray(content.a2ui_operations)) return content.a2ui_operations;
  return [];
}

/** Build the AG-UI RunAgentInput.forwardedProps payload for an A2UI action. */
export function toForwardedProps(action) {
  return { a2uiAction: { userAction: action?.action ?? action } };
}

/**
 * @param {object} options
 * @param {object} options.renderer  Result of createRenderer().
 * @param {string} [options.activityType]  Activity type to listen for.
 * @param {(operations: object[], event: object) => void} [options.onOperations]
 */
export function createAguiTransport({ renderer, activityType = A2UI_ACTIVITY_TYPE, onOperations } = {}) {
  if (!renderer) throw new Error('createAguiTransport: renderer is required');
  // messageId -> last activity content, so an ACTIVITY_DELTA can be patched
  // and the resulting operations replayed.
  const snapshots = new Map();

  function replay(content, event) {
    const operations = operationsOf(content);
    if (!operations.length) return false;
    renderer.apply(operations);
    onOperations?.(operations, event);
    return true;
  }

  return {
    activityType,
    snapshots,

    /** Feed one AG-UI event. Returns true when it produced a render. */
    handleEvent(event) {
      if (!event || event.activityType !== activityType) return false;
      if (event.type === 'ACTIVITY_SNAPSHOT') {
        // replace:false means "ignore if this messageId was already seen".
        if (event.replace === false && snapshots.has(event.messageId)) return false;
        const content = event.content && typeof event.content === 'object' ? event.content : {};
        snapshots.set(event.messageId, content);
        return replay(content, event);
      }
      if (event.type === 'ACTIVITY_DELTA') {
        if (!snapshots.has(event.messageId)) return false;
        const content = applyPatch(snapshots.get(event.messageId), event.patch);
        snapshots.set(event.messageId, content);
        return replay(content, event);
      }
      return false;
    },

    reset() {
      snapshots.clear();
    },
  };
}
