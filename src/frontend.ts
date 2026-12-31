import type { SpindleFrontendContext } from 'lumiverse-spindle-types';
import type { Notes, Notebook, Checkpoint } from './model';
import { CSS } from './styles';

type Point = { id: string; index: number; digest: string; name: string; preview: string };
type View = { chatId: string; name: string; revision: number; inherited?: Notebook['inherited']; current: Checkpoint | null; notes: Notes; messages: Point[]; history: (Checkpoint & { valid: boolean })[]; stale: number };
type State = { view: View; selected: string; editing: boolean; notes: Notes; dirty: boolean; label: string; changed?: boolean; draftPoint?: string };
const sections: [keyof Notes, string, string][] = [
  ['recap', 'Where we left off', 'A short recap of the story so far.'],
  ['situation', 'The scene', 'Place, time, who is here, and what is happening.'],
  ['relationships', 'Relationships & secrets', 'Where they stand, and who knows what.'],
  ['threads', 'Loose threads', 'Promises, unresolved arguments, and things left hanging.'],
  ['plans', 'Plans · hasn’t happened', 'Your ideas for later. Kept separate from established events.'],
  ['persona', 'Persona & add-ons', 'The persona, avatar, outfit, and add-on combination for this scene.']
];
const paths = {
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  edit: '<path d="m15 4 5 5M4 20l4-1L20 7a2.1 2.1 0 0 0-3-3L5 16z"/>',
  spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM20 2v4M18 4h4"/>',
  history: '<path d="M3 4v5h5M3 9a9 9 0 1 1 0 6M12 7v5l3 2"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5M6 6a8 8 0 0 1 13 3M18 18a8 8 0 0 1-13-3"/>',
  book: '<path d="M3 5c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2zM12 7v15"/>',
  sliders: '<path d="M5 3v7m0 4v7M12 3v3m0 4v11M19 3v11m0 4v3M2 10h6m1-4h6m1 8h6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>'
};
function icon(name: keyof typeof paths) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`; }
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') { const n = document.createElement(tag); n.className = cls; n.textContent = text; return n; }
function button(text: string, fn: () => void, cls = '') { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; }
const copy = <T>(value: T): T => structuredClone(value);

export function setup(ctx: SpindleFrontendContext) {
  const style = ctx.dom.addStyle(CSS);
  const tab = ctx.ui.registerDrawerTab({ id: 'scene-keeper', title: 'Scene Keeper', shortName: 'Scenes', description: 'Continuity notebooks for each chat and branch', iconSvg: icon('bookmark') });
  const launch = ctx.ui.registerInputBarAction({ id: 'scene-keeper', label: 'Scene Keeper', subtitle: 'Open this chat’s continuity notebook', iconSvg: icon('bookmark') });
  // registerInputBarAction contributes to the host action menu. Mount separately
  // in chat_actions for a directly visible native-toolbar shortcut.
  const toolbarRoot = ctx.ui.mount('chat_actions');
  const bookmark = button('', () => { tab.activate(); void refresh(); }, 'sk-toolbar-launch');
  bookmark.innerHTML = icon('bookmark'); bookmark.title = 'Scene Keeper'; bookmark.setAttribute('aria-label', 'Open Scene Keeper');
  toolbarRoot.classList.add('sk-toolbar-mount'); toolbarRoot.append(bookmark);
  const root = el('div', 'sk-root'); tab.root.append(root);
  const states = new Map<string, State>();
  const pending = new Map<string, { resolve: (data: any) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  let chatId = '', state: State | undefined, sequence = 0, count = 0, disposed = false, error = '', status = '', busy = false;
  let generation = '', connections: { id: string; name: string; model: string }[] = [], connectionId = '', forceBudget = false;
  let page: 'notebook' | 'history' | 'settings' = 'notebook';
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  const current = () => ctx.getActiveChat()?.chatId || '';
  const point = () => state?.view.messages.find(m => m.id === state?.selected);
  function rpc(action: string, fields: object = {}) {
    const requestId = `${Date.now().toString(36)}-${++count}`;
    const promise = new Promise<any>((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(requestId); reject(Error('Scene Keeper did not respond. Check extension permissions and try again.')); }, action === 'draft' ? 130000 : 30000);
      pending.set(requestId, { resolve, reject, timer });
      ctx.sendToBackend({ channel: 'scene-keeper', requestId, chatId, action, ...fields });
    });
    return { requestId, promise };
  }
  const off = ctx.onBackendMessage((message: any) => {
    if (message?.channel !== 'scene-keeper') return;
    if (message.event === 'error' && message.chatId === chatId) { error = message.error; render(); return; }
    const item = pending.get(message.requestId); if (!item) return;
    pending.delete(message.requestId); clearTimeout(item.timer);
    message.ok ? item.resolve(message.result) : item.reject(Error(message.error || 'Could not read the notebook.'));
  });
  function chosenNotes(view: View, index: number): Notes {
    const best = [...view.history].filter(c => c.valid && c.anchor.index <= index).sort((a, b) => b.anchor.index - a.anchor.index || b.savedAt - a.savedAt)[0];
    return copy(best?.notes || { recap: '', situation: '', relationships: '', threads: '', plans: '', persona: '' });
  }
  async function refresh(reload = false) {
    const id = current(), token = ++sequence;
    if (id !== chatId) {
      if (generation) void rpc('cancel', { target: generation }).promise.catch(() => {});
      generation = ''; busy = false;
      chatId = id; state = states.get(id); error = ''; status = '';
    }
    launch.setEnabled(!!id);
    bookmark.disabled = !id; bookmark.hidden = !id;
    if (!id) { render(); return; }
    if (!state) render();
    try {
      const view: View = await rpc('view').promise;
      if (disposed || token !== sequence || id !== current()) return;
      if (state?.dirty && !reload) { state.changed = true; render(); return; }
      const selected = !reload && state?.view.chatId === id && state.view.messages.at(-1)?.id !== state.selected && view.messages.some(p => p.id === state!.selected) ? state.selected : view.messages.at(-1)?.id || '';
      state = { view, selected, notes: chosenNotes(view, view.messages.findIndex(m => m.id === selected)), dirty: false, editing: false, label: '' };
      states.set(id, state); error = ''; render();
    } catch (e) { if (!disposed && token === sequence) { error = String((e as Error).message || e); render(); } }
  }
  async function save() {
    const p = point(), s = state; if (!p || !s || busy) return;
    busy = true; error = ''; status = 'Saving…'; render();
    const id = chatId;
    try {
      const view: View = await rpc('save', { revision: s.view.revision, messageId: p.id, digest: p.digest, notes: copy(s.notes) }).promise;
      const updated: State = { view, selected: p.id, notes: chosenNotes(view, p.index), dirty: false, editing: false, label: '' };
      states.set(id, updated);
      if (disposed || id !== current()) return;
      state = updated; status = 'Saved for message ' + (p.index + 1) + '.';
    } catch (e) { if (id === current()) { error = String((e as Error).message || e); status = ''; } }
    finally { if (id === current()) { busy = false; render(); } }
  }
  async function generate() {
    const p = point(), s = state; if (!p || !s || busy || s.dirty) return;
    busy = true; error = ''; status = 'Reading through message ' + (p.index + 1) + '…';
    const id = chatId, notes = copy(s.notes), call = rpc('draft', { messageId: p.id, digest: p.digest, connectionId, forceBudget });
    generation = call.requestId; render();
    try {
      const draft = await call.promise;
      if (disposed || id !== current() || generation !== call.requestId) return;
      s.notes = { ...draft.notes, plans: notes.plans, persona: notes.persona }; s.dirty = true; s.editing = true; s.label = 'Review recap'; s.draftPoint = p.id; page = 'notebook';
      status = 'Review and edit this draft, then save it.';
    } catch (e) { if (!disposed && id === current() && generation === call.requestId) { error = String((e as Error).message || e); status = ''; } }
    finally { if (!disposed && id === current() && generation === call.requestId) { generation = ''; busy = false; render(); } }
  }
  async function cancelGeneration() {
    const target = generation; generation = ''; busy = false; status = 'Draft cancelled.'; render();
    try { await rpc('cancel', { target }).promise; } catch (e) { error = String((e as Error).message || e); render(); }
  }
  function tool(name: keyof typeof paths, label: string, fn: () => void, disabled = false) {
    const b = button('', fn, 'sk-icon'); b.innerHTML = icon(name); b.title = label; b.setAttribute('aria-label', label); b.disabled = disabled; return b;
  }
  function numeral(index: number) {
    const numbers = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    const n = el('span', 'sk-numeral', numbers[index] || String(index + 1)); n.setAttribute('aria-hidden', 'true'); return n;
  }
  function history(body: HTMLElement) {
    if (!state) return;
    const list = el('div', 'sk-history');
    body.append(el('h3', 'sk-page-title', 'Notebook history'));
    body.append(el('p', 'sk-hint', 'Each saved version belongs to a message. Changed-history versions are kept here, but are not treated as current continuity.'));
    if (!state.view.history.length) list.append(el('p', 'sk-empty', 'No saved versions yet.'));
    for (const [index, c] of state.view.history.entries()) {
      const card = el('details', 'sk-card');
      const summary = el('summary'); summary.append(numeral(index), el('span', 'sk-history-message', `Message ${c.anchor.index + 1}`), el('span', 'sk-history-date', new Date(c.savedAt).toLocaleString()));
      card.append(summary);
      if (!c.valid || c.origin) card.append(el('p', 'sk-hint sk-history-source', `${c.valid ? '' : 'History changed'}${!c.valid && c.origin ? ' · ' : ''}${c.origin ? 'Inherited version' : ''}`));
      for (const [key, label] of sections) if (c.notes[key]) { const section = el('div', 'sk-history-section'); section.append(el('h3', '', label), el('p', 'sk-copy', c.notes[key])); card.append(section); }
      list.append(card);
    }
    body.append(list);
  }
  async function capturePersona() {
    if (!state || busy || point()?.id !== state.view.messages.at(-1)?.id) return;
    const s = state, id = chatId;
    busy = true; render();
    try { const result = await rpc('persona').promise; if (id === current()) { s.notes.persona = result; s.dirty = true; } }
    catch (e) { if (id === current()) error = String((e as Error).message || e); }
    finally { if (id === current()) { busy = false; render(); } }
  }
  function settings() {
    const wrap = el('section', 'sk-card sk-settings'); wrap.append(numeral(0), el('h3', 'sk-section-title', 'Recap settings'));
    const body = el('div'), label = el('label', 'sk-setting-field', 'Model connection'), select = el('select'); select.setAttribute('aria-label', 'Recap model connection');
    const defaults = el('option', '', 'Lumiverse default connection'); defaults.value = ''; select.append(defaults);
    for (const c of connections) { const o = el('option', '', c.name + (c.model ? ' · ' + c.model : '')); o.value = c.id; select.append(o); }
    select.value = connectionId; select.disabled = busy;
    select.onchange = () => { connectionId = select.value; void ctx.settings?.set('preferences:connection', connectionId).catch(e => { error = String(e.message || e); render(); }); };
    label.append(select); body.append(label);
    const budget = el('label', 'sk-budget'), check = el('input'); check.type = 'checkbox'; check.checked = forceBudget; check.disabled = busy;
    check.onchange = () => { forceBudget = check.checked; void ctx.settings?.set('preferences:budgetOne', forceBudget).catch(e => { error = String(e.message || e); render(); }); };
    budget.append(check, document.createTextNode('Always use thinking_token_budget: 1')); body.append(budget, el('p', 'sk-hint', 'Otherwise uses the connection’s saved reasoning settings. Recaps run only when you click Generate. Review them before saving.'));
    wrap.append(body); return wrap;
  }
  function render() {
    if (disposed) return;
    root.replaceChildren();
    if (!chatId) { root.append(el('div', 'sk-kicker', 'Scene Keeper'), el('h2', '', 'Every branch has its own story.'), el('p', 'sk-hint', 'Open a chat to read or start its continuity notebook.')); return; }
    const navigation = el('nav', 'sk-tabs'); navigation.setAttribute('role', 'tablist'); navigation.setAttribute('aria-label', 'Scene Keeper sections');
    const tabs = [['notebook', 'Notebook', 'Notebook', 'book'], ['history', 'History', 'Notebook history', 'history'], ['settings', 'Settings', 'Recap settings', 'sliders']] as const;
    for (const [key, label, accessible, glyph] of tabs) {
      const b = button('', () => { page = key; render(); root.querySelector<HTMLElement>(`#sk-tab-${key}`)?.focus(); }, 'sk-tab');
      const image = el('span', 'sk-tab-icon'); image.innerHTML = icon(glyph);
      b.append(image, el('span', 'sk-tab-label', label)); b.id = `sk-tab-${key}`; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', accessible); b.setAttribute('aria-selected', String(page === key)); b.setAttribute('aria-controls', 'sk-active-page'); b.tabIndex = page === key ? 0 : -1; b.disabled = busy;
      b.onkeydown = event => {
        const current = tabs.findIndex(t => t[0] === key);
        const target = event.key === 'ArrowRight' ? (current + 1) % tabs.length : event.key === 'ArrowLeft' ? (current + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
        if (target < 0) return; event.preventDefault(); page = tabs[target][0]; render(); root.querySelector<HTMLElement>(`#sk-tab-${page}`)?.focus();
      };
      navigation.append(b);
    }
    root.append(navigation);
    const heading = el('header', 'sk-top sk-cover'), title = el('div', 'sk-cover-title'), actions = el('div', 'sk-actions'), seal = el('span', 'sk-seal'); seal.innerHTML = icon('book'); seal.setAttribute('aria-hidden', 'true');
    title.append(el('div', 'sk-kicker', 'Scene Keeper'), el('h2', '', state?.view.name || (error ? 'Notebook unavailable' : 'Loading notebook…')));
    if (state) title.append(el('p', 'sk-meta', `${state.view.inherited ? 'Branch notebook' : 'Chat notebook'} · ${state.view.messages.length} ${state.view.messages.length === 1 ? 'message' : 'messages'} · ${state.view.history.length} saved`));
    actions.append(tool('edit', 'Edit notebook', () => { if (state) { page = 'notebook'; state.editing = true; state.label = 'Edit notebook'; render(); } }, busy || !state), tool('refresh', 'Refresh notebook', () => void refresh(), busy));
    heading.append(seal, title, actions); root.append(heading);
    const content = el('section', 'sk-page'); content.id = 'sk-active-page'; content.setAttribute('role', 'tabpanel'); content.setAttribute('aria-labelledby', `sk-tab-${page}`); root.append(content);
    if (error) {
      const message = error.includes('PERMISSION_DENIED') && error.includes('chat_mutation') ? 'Scene Keeper needs the “Chat mutation” permission to read saved messages. Update the extension, approve that permission, then press Refresh. Your chat messages are not changed.' : error;
      const p = el('p', 'sk-error', message); p.setAttribute('role', 'alert'); content.append(p);
    }
    if (!state) return;
    const s = state;
    if (page === 'history') { history(content); return; }
    if (page === 'settings') { content.append(settings()); return; }
    if (s.view.inherited) content.append(el('p', 'sk-hint sk-notice', s.view.inherited.message));
    if (s.changed) {
      const notice = el('div', 'sk-notice sk-inline'); notice.append(el('span', 'sk-hint', 'Chat or saved notebook changed. Your unsaved draft is kept.'), button('Reload saved', () => {
        const id = chatId;
        void ctx.ui.showConfirm({ title: 'Reload saved notebook?', message: 'This discards your unsaved edits and loads the latest saved notebook. Copy any text you want to keep first.', confirmLabel: 'Discard edits & reload', variant: 'warning' }).then(result => { if (result.confirmed && id === current()) void refresh(true); }).catch(e => { error = String(e.message || e); render(); });
      }));
      content.append(notice);
    }
    if (s.view.stale) content.append(el('p', 'sk-hint sk-notice', `${s.view.stale} saved version(s) refer to changed or deleted message history. They remain in Notebook history.`));
    const endpoint = el('label', 'sk-point', 'Notebook through'), select = el('select'); select.setAttribute('aria-label', 'Notebook through message');
    if (!s.view.messages.length) { const o = el('option', '', 'No messages yet'); o.value = ''; select.append(o); }
    for (const p of s.view.messages) { const option = el('option', '', `${p.index + 1} · ${p.name}: ${p.preview.replace(/\s+/g, ' ')}`); option.value = p.id; select.append(option); }
    select.value = s.selected; select.disabled = busy || s.dirty;
    select.onchange = () => { s.selected = select.value; s.notes = chosenNotes(s.view, point()!.index); status = ''; render(); };
    endpoint.append(select); content.append(endpoint);
    if (!s.view.messages.length) { content.append(el('p', 'sk-empty', 'Send or generate the first message, then start your notebook.')); return; }
    if (s.editing) {
      content.append(el('h3', 'sk-page-title', s.label || 'Edit notebook'));
      const editor = el('div', 'sk-editor');
      for (const [index, [key, label, hint]] of sections.entries()) {
        const field = el('label', 'sk-edit-label sk-card'), textarea = el('textarea'); field.append(numeral(index), el('span', 'sk-section-title', label)); textarea.value = s.notes[key]; textarea.rows = key === 'recap' ? 4 : 3; textarea.maxLength = 24000; textarea.disabled = busy;
        textarea.setAttribute('aria-label', label); textarea.placeholder = hint;
        textarea.oninput = () => { s.notes[key] = textarea.value; s.dirty = true; status = 'Unsaved changes'; const node = root.querySelector('.sk-status'); if (node) node.textContent = status; };
        field.append(textarea); editor.append(field);
        if (key === 'persona') { const capture = button('Capture current setup', () => void capturePersona()); capture.disabled = busy || s.selected !== s.view.messages.at(-1)?.id; editor.append(capture, el('p', 'sk-hint', 'Captures today’s persona and add-on references at the latest message only. For an older scene, enter its setup yourself.')); }
      }
      content.append(editor);
    } else {
      const cards = el('div', 'sk-cards');
      for (const [index, [key, label, hint]] of sections.entries()) {
        const card = el('details', 'sk-card' + (key === 'plans' ? ' sk-plans' : '')); card.open = ['recap', 'situation'].includes(key) || !!s.notes[key];
        const summary = el('summary'), caret = el('span', 'sk-caret', '›'); caret.setAttribute('aria-hidden', 'true'); summary.append(numeral(index), caret, el('span', 'sk-section-name', label)); if (!s.notes[key]) summary.append(el('span', 'sk-count', 'empty'));
        card.append(summary, el('p', s.notes[key] ? 'sk-copy' : 'sk-empty', s.notes[key] || hint)); cards.append(card);
      }
      content.append(cards);
    }
    const footer = el('div', 'sk-footer');
    if (generation) footer.append(button('Cancel recap', () => void cancelGeneration()));
    else if (s.editing) {
      const saveButton = button('Save notebook', () => void save(), 'sk-primary'); saveButton.disabled = busy; footer.append(saveButton);
      const discard = button('Discard changes', () => { s.notes = chosenNotes(s.view, point()!.index); s.dirty = false; s.editing = false; status = ''; render(); }); discard.disabled = busy; footer.append(discard);
    } else {
      const generateButton = button('Generate recap', () => void generate(), 'sk-primary'); generateButton.disabled = busy || s.dirty; footer.append(generateButton);
    }
    const live = el('span', 'sk-status', status); live.setAttribute('role', 'status'); footer.append(live); content.append(footer);
  }
  const eventHandlers = ['CHAT_SWITCHED', 'CHAT_CHANGED', 'MESSAGE_SENT', 'MESSAGE_EDITED', 'MESSAGE_DELETED', 'MESSAGE_SWIPED', 'SWIPE_EDITED', 'GENERATION_ENDED'].map(event => ctx.events.on(event, () => {
    if (event === 'CHAT_SWITCHED') { void refresh(); return; }
    clearTimeout(refreshTimer); refreshTimer = setTimeout(() => { if (!busy) void refresh(); }, 200);
  }));
  eventHandlers.push(tab.onActivate(() => void refresh()), launch.onClick(() => { tab.activate(); void refresh(); }));
  void (async () => {
    try {
      const [list, savedConnection, savedBudget] = await Promise.all([rpc('connections').promise, ctx.settings?.get<string>('preferences:connection'), ctx.settings?.get<boolean>('preferences:budgetOne')]);
      if (disposed) return; connections = list; connectionId = typeof savedConnection === 'string' ? savedConnection : ''; forceBudget = savedBudget === true; render();
    } catch (e) { if (!disposed) { error = 'Could not load recap settings: ' + String((e as Error).message || e); render(); } }
  })();
  void refresh();
  return () => {
    if (generation) ctx.sendToBackend({ channel: 'scene-keeper', requestId: `stop-${++count}`, action: 'cancel', target: generation });
    disposed = true; sequence++; clearTimeout(refreshTimer);
    off(); eventHandlers.forEach(fn => fn()); bookmark.remove(); toolbarRoot.classList.remove('sk-toolbar-mount'); launch.destroy(); tab.destroy(); style();
    for (const p of pending.values()) { clearTimeout(p.timer); p.reject(Error('Scene Keeper stopped.')); } pending.clear();
  };
}
