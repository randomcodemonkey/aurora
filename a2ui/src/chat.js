// Minimal AG-UI chat for aurora-a2ui: a scrolling transcript, a growing
// composer that sends on Enter, and A2UI surfaces from ACTIVITY_SNAPSHOT /
// ACTIVITY_DELTA rendered inside the assistant message.
//
//   const chat = createAuroraChat({ target, endpoint: '/agui/run' });
//   chat.send('Show me a table of the running jobs');
//
// Chats are kept in localStorage (last 100 messages each, surfaces included);
// the gear in the chat header starts a new chat or resumes an old one.
//
// A2UI actions send a follow-up run: a short user message plus the action JSON
// as context, so any AG-UI agent can see what the user clicked.

import { createAuroraA2ui } from './index.js';
import { A2UI_ACTIVITY_TYPE, operationsOf } from './agui.js';

const el = (tag, cls) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  return node;
};

const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const newThreadId = () => `aurora-${uid()}`;

const STORE_KEY = 'aurora-a2ui-chats';
const MAX_MESSAGES = 100;

/** Read an SSE body and call onEvent for every `data:` JSON payload. */
export async function readSse(body, onEvent) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    let end;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const chunk = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      for (const line of chunk.split('\n')) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data) continue;
        try {
          onEvent(JSON.parse(data));
        } catch {
          // a malformed event must not kill the stream
        }
      }
    }
  }
}

/**
 * @param {object} options
 * @param {Element} options.target            Element the chat renders into.
 * @param {string} [options.endpoint]         AG-UI run endpoint. Default '/agui/run'.
 * @param {string} [options.threadId]         Conversation id; the most recent chat when omitted.
 * @param {string} [options.placeholder]      Composer placeholder.
 * @param {Array} [options.context]           Extra AG-UI context entries sent with every run.
 * @param {object} [options.forwardedProps]   Extra AG-UI forwardedProps sent with every run.
 * @param {string} [options.greeting]         Assistant text shown in an empty chat.
 * @param {Function} [options.fetchImpl]      Fetch implementation (tests).
 */
export function createAuroraChat({
  target,
  endpoint = '/agui/run',
  threadId,
  placeholder = 'Ask the agent for a table, a card, a form...',
  context = [],
  forwardedProps = {},
  greeting,
  fetchImpl = typeof fetch !== 'undefined' ? fetch : null,
} = {}) {
  if (!target) throw new Error('createAuroraChat: target element is required');
  if (!fetchImpl) throw new Error('createAuroraChat: fetch is not available');

  const root = el('div', 'a2ui-chat');
  const header = el('div', 'a2ui-chat-header');
  const title = el('div', 'a2ui-chat-title');
  const gear = Object.assign(el('button', 'btn btn-ghost btn-sm a2ui-chat-gear'), {
    type: 'button',
    title: 'Chats',
  });
  gear.setAttribute('aria-label', 'Chats');
  gear.append(Object.assign(el('i', 'fa-solid fa-gear'), { ariaHidden: 'true' }));
  header.append(title, gear);

  const log = el('div', 'a2ui-chat-log');
  log.setAttribute('aria-live', 'polite');
  log.setAttribute('aria-label', 'Conversation');
  const composer = el('form', 'a2ui-chat-composer');
  const input = el('textarea', 'input a2ui-chat-input');
  input.rows = 1;
  input.placeholder = placeholder;
  input.setAttribute('aria-label', 'Message');
  const sendButton = Object.assign(el('button', 'btn btn-primary'), { type: 'submit', textContent: 'Send' });
  const sendSpinner = el('span', 'spinner');
  const stopButton = Object.assign(el('button', 'btn a2ui-chat-stop'), { type: 'button', textContent: 'Stop' });
  stopButton.hidden = true;
  composer.append(input, sendButton, stopButton);
  root.append(header, log, composer);
  target.append(root);

  const store = loadStore();
  let chat = pickChat();
  const entryOf = new WeakMap();
  const activities = new Map(); // messageId -> { container, a2ui }
  let busy = false;
  let currentBubble = null;
  let currentEntry = null;
  let controller = null;
  let restoring = false;

  const dialog = el('dialog', 'a2ui-chat-dialog');
  const modal = el('div', 'modal');
  const modalHeader = el('div', 'modal-header');
  const modalTitle = Object.assign(el('h3'), { textContent: 'Chats', id: `a2ui-chat-modal-${uid()}` });
  const modalClose = Object.assign(el('button', 'modal-close'), {
    type: 'button',
    textContent: '\u00d7',
    ariaLabel: 'Close',
  });
  modalHeader.append(modalTitle, modalClose);
  const modalBody = el('div', 'modal-body');
  const chatList = el('ul', 'list a2ui-chat-list');
  modalBody.append(chatList);
  const modalFooter = el('div', 'modal-footer');
  const closeButton = Object.assign(el('button', 'btn'), { type: 'button', textContent: 'Close' });
  const newButton = Object.assign(el('button', 'btn btn-primary'), { type: 'button', textContent: 'New chat' });
  modalFooter.append(closeButton, newButton);
  modal.append(modalHeader, modalBody, modalFooter);
  dialog.append(modal);
  dialog.setAttribute('aria-labelledby', modalTitle.id);
  document.body.append(dialog);

  function loadStore() {
    try {
      const data = JSON.parse(localStorage.getItem(STORE_KEY) || '');
      if (data && Array.isArray(data.chats)) {
        const chats = data.chats.filter((c) => c && typeof c.id === 'string' && Array.isArray(c.messages));
        return { active: data.active, chats };
      }
    } catch {
      // unreadable storage starts empty
    }
    return { active: null, chats: [] };
  }

  function createChat() {
    return { id: newThreadId(), title: 'New chat', updatedAt: Date.now(), messages: [] };
  }

  function pickChat() {
    if (threadId) {
      return store.chats.find((c) => c.id === threadId) || { ...createChat(), id: threadId };
    }
    const latest = store.chats.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
    return latest || createChat();
  }

  function persist() {
    if (restoring) return;
    chat.updatedAt = Date.now();
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ active: chat.id, chats: store.chats }));
    } catch {
      // quota or private mode: the chat still works, history just does not survive
    }
  }

  function pushMessage(message) {
    chat.messages.push(message);
    if (chat.messages.length > MAX_MESSAGES) chat.messages.splice(0, chat.messages.length - MAX_MESSAGES);
    if (!store.chats.includes(chat)) store.chats.unshift(chat);
    if (message.role === 'user' && chat.title === 'New chat' && message.text) {
      chat.title = message.text.length > 60 ? `${message.text.slice(0, 57)}...` : message.text;
      title.textContent = chat.title;
    }
    persist();
  }

  function setBusy(value) {
    busy = value;
    sendButton.disabled = value;
    stopButton.hidden = !value;
    if (value) {
      // Hold the button's width so swapping the label for the spinner does not shift the row.
      sendButton.style.width = `${sendButton.offsetWidth}px`;
      sendButton.replaceChildren(sendSpinner);
      sendButton.setAttribute('aria-label', 'Sending');
    } else {
      sendButton.textContent = 'Send';
      sendButton.style.width = '';
      sendButton.removeAttribute('aria-label');
    }
  }

  function atBottom() {
    return log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  }

  function scrollToEnd(force = false) {
    if (force || atBottom()) log.scrollTop = log.scrollHeight;
  }

  function messageBubble(role, text) {
    const bubble = el('div', `a2ui-chat-msg ${role}`);
    bubble.append(Object.assign(el('div', 'a2ui-chat-role'), { textContent: role === 'user' ? 'You' : 'Agent' }));
    const body = el('div', 'a2ui-chat-body');
    if (text) body.append(Object.assign(el('div', 'a2ui-chat-text'), { textContent: text }));
    bubble.append(body);
    log.append(bubble);
    scrollToEnd(true);
    return body;
  }

  function appendMessage(role, text) {
    const message = { id: uid(), role, text: text || '' };
    if (role === 'assistant') message.activities = [];
    pushMessage(message);
    const body = messageBubble(role, text);
    entryOf.set(body, message);
    return body;
  }

  function assistantBubble() {
    if (currentBubble && currentBubble.isConnected) return currentBubble;
    currentBubble = appendMessage('assistant', '');
    currentEntry = entryOf.get(currentBubble) || null;
    currentBubble.classList.add('is-streaming');
    currentBubble.append(el('span', 'spinner a2ui-chat-spinner'));
    return currentBubble;
  }

  function renderText(bubble, text) {
    if (!text) return;
    bubble.querySelector('.a2ui-chat-spinner')?.remove();
    let node = bubble.querySelector('.a2ui-chat-text');
    if (!node) {
      node = el('div', 'a2ui-chat-text');
      bubble.prepend(node);
    }
    node.textContent += text;
    scrollToEnd();
  }

  function appendText(bubble, delta) {
    if (!delta) return;
    renderText(bubble, delta);
    if (currentEntry) currentEntry.text += delta;
  }

  function appendTool(bubble, name) {
    if (!name) return;
    bubble.querySelector('.a2ui-chat-spinner')?.remove();
    const tools = bubble.querySelector('.a2ui-chat-tools') || bubble.appendChild(el('div', 'a2ui-chat-tools'));
    const badge = Object.assign(el('span', 'badge info'), { textContent: name });
    tools.append(badge);
    scrollToEnd();
  }

  function showError(message) {
    const alert = el('div', 'alert danger a2ui-chat-error');
    alert.append(Object.assign(el('span', 'alert-icon'), { dataset: { icon: 'danger' }, ariaHidden: 'true' }));
    const body = el('div', 'alert-body');
    body.append(Object.assign(el('span', 'alert-title'), { textContent: 'Run failed' }), document.createTextNode(message));
    alert.append(body);
    log.append(alert);
    scrollToEnd(true);
  }

  function mountActivity(event, { storeContent = true, bubble = null } = {}) {
    if (!operationsOf(event.content).length && !event.patch) return;
    const target = bubble || assistantBubble();
    const owner = entryOf.get(target) || currentEntry;
    // Agents may reuse one messageId for every surface in a chat, so the
    // renderer is scoped to the assistant message that owns it.
    const key = `${owner?.id ?? 'local'}:${event.messageId}`;
    let mounted = activities.get(key);
    if (!mounted) {
      target.querySelector('.a2ui-chat-spinner')?.remove();
      const container = el('div', 'a2ui-chat-activity');
      target.append(container);
      const a2ui = createAuroraA2ui({ target: container, onAction: (message) => sendAction(message.action) });
      mounted = { container, a2ui };
      activities.set(key, mounted);
    }
    mounted.a2ui.handleEvent(event);
    if (storeContent && owner && owner.activities) {
      const content = mounted.a2ui.transport.snapshots.get(event.messageId);
      if (content) {
        const saved = owner.activities.find((a) => a.messageId === event.messageId);
        if (saved) saved.content = content;
        else owner.activities.push({ messageId: event.messageId, content });
        persist();
      }
    }
    scrollToEnd();
  }

  function handleEvent(event, bubble) {
    if (!event || typeof event.type !== 'string') return;
    if (event.type === 'ACTIVITY_SNAPSHOT' || event.type === 'ACTIVITY_DELTA') {
      mountActivity(event, { bubble });
      return;
    }
    if (event.type === 'TEXT_MESSAGE_CONTENT') {
      appendText(bubble, event.delta);
      return;
    }
    if (event.type === 'TOOL_CALL_START') {
      appendTool(bubble, event.toolCallName);
      return;
    }
    if (event.type === 'RUN_ERROR') {
      showError(event.message || 'The agent run failed.');
      return;
    }
    if (event.type === 'RUN_FINISHED') {
      bubble.querySelector('.a2ui-chat-spinner')?.remove();
      bubble.classList.remove('is-streaming');
      persist();
    }
  }

  function restoreMessage(message) {
    if (!message || typeof message !== 'object') return;
    if (!message.id) message.id = uid();
    if (message.role === 'user') {
      if (message.text) messageBubble('user', message.text);
      return;
    }
    if (message.role !== 'assistant') return;
    const saved = Array.isArray(message.activities) ? message.activities : [];
    if (!message.text && !saved.length) return;
    const body = messageBubble('assistant', '');
    entryOf.set(body, message);
    renderText(body, message.text || '');
    if (!saved.length) return;
    currentBubble = body;
    currentEntry = null;
    for (const activity of saved) {
      if (!activity || !activity.content) continue;
      mountActivity(
        {
          type: 'ACTIVITY_SNAPSHOT',
          messageId: activity.messageId,
          activityType: A2UI_ACTIVITY_TYPE,
          content: activity.content,
        },
        { storeContent: false, bubble: body },
      );
    }
    currentBubble = null;
  }

  function activateChat(next) {
    if (chat !== next) {
      persist();
      controller?.abort();
    }
    chat = next;
    if (!Array.isArray(chat.messages)) chat.messages = [];
    store.active = chat.id;
    title.textContent = chat.title || 'New chat';
    for (const mounted of activities.values()) mounted.a2ui.destroy();
    activities.clear();
    log.replaceChildren();
    currentBubble = null;
    currentEntry = null;
    restoring = true;
    try {
      for (const message of chat.messages.slice(-MAX_MESSAGES)) restoreMessage(message);
    } finally {
      restoring = false;
    }
    log.scrollTop = log.scrollHeight;
    persist();
  }

  function startChat(next) {
    activateChat(next);
    if (greeting && !next.messages.length) appendMessage('assistant', greeting);
  }

  function when(timestamp) {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function renderChatList() {
    chatList.replaceChildren();
    const chats = store.chats.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (!chats.length) {
      chatList.append(Object.assign(el('li', 'empty'), { textContent: 'No saved chats yet.' }));
      return;
    }
    for (const item of chats) {
      const row = el('li', 'list-item');
      if (item === chat) row.classList.add('is-active');
      const button = el('button', 'list-item-main');
      button.type = 'button';
      const name = Object.assign(el('span', 'list-item-title'), { textContent: item.title || 'New chat' });
      const meta = Object.assign(el('span', 'list-item-meta'), { textContent: when(item.updatedAt) });
      button.append(name, meta);
      button.addEventListener('click', () => {
        activateChat(item);
        dialog.close();
      });
      row.append(button);
      chatList.append(row);
    }
  }

  async function run({ text, extraContext = [], forwarded = {} }) {
    if (busy) return false;
    if (text) appendMessage('user', text);
    setBusy(true);
    currentBubble = null;
    currentEntry = null;
    const bubble = assistantBubble();
    controller = new AbortController();
    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
        body: JSON.stringify({
          threadId: chat.id,
          runId: `aurora-${uid()}`,
          messages: chat.messages
            .filter((message) => message.role === 'user' && message.text)
            .map((message) => ({ id: message.id || uid(), role: 'user', content: message.text })),
          tools: [],
          context: [...context, ...extraContext],
          forwardedProps: { ...forwardedProps, ...forwarded },
        }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const detail = (await response.text().catch(() => '')).slice(0, 500);
        throw new Error(detail || `AG-UI endpoint returned ${response.status}`);
      }
      await readSse(response.body, (event) => handleEvent(event, bubble));
    } catch (error) {
      // A chat switch aborts the run and replaces the log; nothing to report there.
      if (bubble.isConnected) {
        bubble.querySelector('.a2ui-chat-spinner')?.remove();
        bubble.classList.remove('is-streaming');
        if (!(error && error.name === 'AbortError')) showError(error?.message || String(error));
      }
    } finally {
      controller = null;
      setBusy(false);
      persist();
      scrollToEnd();
    }
    return true;
  }

  function send(text) {
    const value = String(text ?? input.value).trim();
    if (!value || busy) return false;
    input.value = '';
    input.style.height = '';
    return run({ text: value });
  }

  function sendAction(action) {
    if (!action || busy) return false;
    const label = `UI: ${action.name}`;
    return run({
      text: label,
      extraContext: [{ description: 'A2UI action', value: JSON.stringify(action) }],
      forwarded: { a2uiAction: { userAction: action } },
    });
  }

  composer.addEventListener('submit', (event) => {
    event.preventDefault();
    send();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    send();
  });
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
  });
  stopButton.addEventListener('click', () => controller?.abort());

  gear.addEventListener('click', () => {
    renderChatList();
    if (!dialog.open) dialog.showModal();
  });
  modalClose.addEventListener('click', () => dialog.close());
  closeButton.addEventListener('click', () => dialog.close());
  newButton.addEventListener('click', () => {
    startChat(createChat());
    dialog.close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  startChat(chat);

  return {
    root,
    get threadId() {
      return chat.id;
    },
    send,
    sendAction,
    abort: () => controller?.abort(),
    /** Append an A2UI surface from raw envelope(s), without a run. */
    appendSurface(messages) {
      const messageId = `local-${uid()}`;
      const event = { type: 'ACTIVITY_SNAPSHOT', messageId, activityType: 'a2ui-surface', content: { a2ui_operations: messages } };
      mountActivity(event);
    },
    destroy() {
      controller?.abort();
      persist();
      for (const mounted of activities.values()) mounted.a2ui.destroy();
      activities.clear();
      dialog.remove();
      root.remove();
    },
  };
}
