// src/styles.ts
var CSS = `
.sk-toolbar-mount{display:contents}.sk-toolbar-launch{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;vertical-align:middle;width:28px;height:28px;min-width:28px;padding:6px;border:0;border-radius:5px;background:transparent;color:var(--lumiverse-text-muted,var(--lumiverse-text,#777));cursor:pointer}.sk-toolbar-launch svg{width:14px;height:14px;display:block;pointer-events:none}.sk-toolbar-launch:hover{background:var(--lumiverse-fill-subtle,transparent);color:var(--lumiverse-text,inherit)}.sk-toolbar-launch:focus-visible{outline:2px solid var(--lumiverse-primary,#a66c88);outline-offset:1px}.sk-toolbar-launch[hidden]{display:none!important}
.sk-root{--sk-line:var(--lumiverse-border,#ddd);--sk-paper:var(--lumiverse-bg-elevated,var(--lumiverse-bg,#fff));--sk-ink:var(--lumiverse-text,#29252b);--sk-soft:var(--lumiverse-text-muted,#777);--sk-accent:var(--lumiverse-primary,#a66c88);color:var(--sk-ink);font:inherit;display:flex;flex-direction:column;gap:12px;padding:14px;min-width:0;max-width:100%;isolation:isolate}
.sk-root *{box-sizing:border-box}.sk-root [hidden]{display:none!important}.sk-root h2,.sk-root h3,.sk-root p{margin:0}.sk-root h2{font-size:17px;line-height:1.4;overflow-wrap:anywhere}.sk-root h3{font-size:13px;line-height:1.5}.sk-kicker{font-size:10px;letter-spacing:.11em;text-transform:uppercase;color:var(--sk-soft)}
.sk-root .sk-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.sk-top>div:first-child{min-width:0}.sk-actions{display:flex;align-items:center;gap:4px;flex-shrink:0}.sk-root button,.sk-root select,.sk-root textarea{font:inherit;font-size:12px;color:var(--sk-ink);border:1px solid var(--sk-line);border-radius:6px;background:var(--sk-paper);max-width:100%}.sk-root button{padding:6px 9px;min-height:32px;cursor:pointer}.sk-root button:disabled{opacity:.45;cursor:default}.sk-root button:focus-visible,.sk-root textarea:focus-visible,.sk-root select:focus-visible{outline:2px solid var(--sk-accent);outline-offset:2px}.sk-root .sk-icon{display:grid;place-items:center;width:32px;height:32px;min-width:32px;padding:7px}.sk-icon svg{width:16px;height:16px;display:block;pointer-events:none}
.sk-root .sk-hint{font-size:11px;color:var(--sk-soft);line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}.sk-root .sk-notice{padding:8px 10px;border-inline-start:2px solid var(--sk-accent);background:var(--lumiverse-fill-subtle,transparent)}.sk-root .sk-error{color:var(--lumiverse-error,#ad374c);font-size:12px;line-height:1.5;white-space:pre-wrap}.sk-root .sk-status{font-size:11px;min-height:16px;color:var(--sk-soft)}
.sk-point{display:flex;flex-direction:column;gap:5px;font-size:11px;color:var(--sk-soft)}.sk-root select{width:100%;min-width:0;height:32px;padding:4px 7px}.sk-root option{color:var(--sk-ink);background:var(--sk-paper)}
.sk-cards{display:grid;grid-template-columns:minmax(0,1fr);gap:9px}.sk-card{padding:11px 12px;border:1px solid var(--sk-line);border-radius:9px;background:var(--sk-paper);min-width:0}.sk-card>summary{cursor:pointer;list-style-position:inside;font-size:12px;font-weight:600}.sk-card>summary .sk-count{font-weight:400;color:var(--sk-soft);font-size:10px;margin-inline-start:6px}.sk-card[open]>summary{margin-bottom:8px}.sk-card .sk-copy{font-size:12px;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere}.sk-empty{color:var(--sk-soft);font-style:italic;font-size:12px;line-height:1.7}.sk-root .sk-plans{border-style:dashed}.sk-root textarea{display:block;resize:vertical;width:100%;min-height:90px;padding:8px 9px;line-height:1.6;white-space:pre-wrap}.sk-edit-label{display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:600}.sk-edit-label small{font-weight:400}
.sk-root .sk-footer{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:9px 0 3px;border-top:1px solid var(--sk-line)}.sk-root .sk-primary{background:var(--sk-accent);border-color:var(--sk-accent);color:var(--lumiverse-primary-text,#fff)}.sk-root .sk-footer .sk-status{flex:1;min-width:100px}.sk-root .sk-settings{border-top:1px solid var(--sk-line);padding-top:10px}.sk-settings>summary{font-size:11px;cursor:pointer;color:var(--sk-soft)}.sk-settings label{display:flex;gap:7px;font-size:11px;align-items:center;line-height:1.6}.sk-settings>div{display:flex;flex-direction:column;gap:9px;padding-top:10px}.sk-root input[type=checkbox]{accent-color:var(--sk-accent);margin:0;flex-shrink:0}.sk-history{display:flex;flex-direction:column;gap:8px}.sk-history button{text-align:start;white-space:normal;line-height:1.6}.sk-root .sk-editor{display:flex;flex-direction:column;gap:12px}.sk-root .sk-inline{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.sk-root .sk-inline>span{flex:1}
@media(max-width:600px){.sk-root{padding:10px;gap:10px}.sk-root h2{font-size:15px}.sk-card{padding:9px 10px}.sk-root .sk-top{align-items:center}.sk-root textarea{min-height:82px}.sk-root .sk-icon{width:30px;min-width:30px;height:30px;padding:6px}}
`;

// src/frontend.ts
var sections = [
  ["recap", "Where we left off", "A short recap of the story so far."],
  ["situation", "The scene", "Place, time, who is here, and what is happening."],
  ["relationships", "Relationships & secrets", "Where they stand, and who knows what."],
  ["threads", "Loose threads", "Promises, unresolved arguments, and things left hanging."],
  ["plans", "Plans · hasn’t happened", "Your ideas for later. Kept separate from established events."],
  ["persona", "Persona & add-ons", "The persona, avatar, outfit, and add-on combination for this scene."]
];
var paths = {
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  edit: '<path d="m15 4 5 5M4 20l4-1L20 7a2.1 2.1 0 0 0-3-3L5 16z"/>',
  spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM20 2v4M18 4h4"/>',
  history: '<path d="M3 4v5h5M3 9a9 9 0 1 1 0 6M12 7v5l3 2"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5M6 6a8 8 0 0 1 13 3M18 18a8 8 0 0 1-13-3"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}
function el(tag, cls = "", text = "") {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  return n;
}
function button(text, fn, cls = "") {
  const b = el("button", cls, text);
  b.type = "button";
  b.onclick = fn;
  return b;
}
var copy = (value) => structuredClone(value);
function setup(ctx) {
  const style = ctx.dom.addStyle(CSS);
  const tab = ctx.ui.registerDrawerTab({ id: "scene-keeper", title: "Scene Keeper", shortName: "Scenes", description: "Continuity notebooks for each chat and branch", iconSvg: icon("bookmark") });
  const launch = ctx.ui.registerInputBarAction({ id: "scene-keeper", label: "Scene Keeper", subtitle: "Open this chat’s continuity notebook", iconSvg: icon("bookmark") });
  const toolbarRoot = ctx.ui.mount("chat_actions");
  const bookmark = button("", () => {
    tab.activate();
    refresh();
  }, "sk-toolbar-launch");
  bookmark.innerHTML = icon("bookmark");
  bookmark.title = "Scene Keeper";
  bookmark.setAttribute("aria-label", "Open Scene Keeper");
  toolbarRoot.classList.add("sk-toolbar-mount");
  toolbarRoot.append(bookmark);
  const root = el("div", "sk-root");
  tab.root.append(root);
  const states = new Map;
  const pending = new Map;
  let chatId = "", state, sequence = 0, count = 0, disposed = false, error = "", status = "", busy = false;
  let generation = "", connections = [], connectionId = "", forceBudget = false;
  let historyModal;
  let refreshTimer;
  const current = () => ctx.getActiveChat()?.chatId || "";
  const point = () => state?.view.messages.find((m) => m.id === state?.selected);
  function rpc(action, fields = {}) {
    const requestId = `${Date.now().toString(36)}-${++count}`;
    const promise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(requestId);
        reject(Error("Scene Keeper did not respond. Check extension permissions and try again."));
      }, action === "draft" ? 130000 : 30000);
      pending.set(requestId, { resolve, reject, timer });
      ctx.sendToBackend({ channel: "scene-keeper", requestId, chatId, action, ...fields });
    });
    return { requestId, promise };
  }
  const off = ctx.onBackendMessage((message) => {
    if (message?.channel !== "scene-keeper")
      return;
    if (message.event === "error" && message.chatId === chatId) {
      error = message.error;
      render();
      return;
    }
    const item = pending.get(message.requestId);
    if (!item)
      return;
    pending.delete(message.requestId);
    clearTimeout(item.timer);
    message.ok ? item.resolve(message.result) : item.reject(Error(message.error || "Could not read the notebook."));
  });
  function chosenNotes(view, index) {
    const best = [...view.history].filter((c) => c.valid && c.anchor.index <= index).sort((a, b) => b.anchor.index - a.anchor.index || b.savedAt - a.savedAt)[0];
    return copy(best?.notes || { recap: "", situation: "", relationships: "", threads: "", plans: "", persona: "" });
  }
  async function refresh(reload = false) {
    const id = current(), token = ++sequence;
    if (id !== chatId) {
      if (generation)
        rpc("cancel", { target: generation }).promise.catch(() => {});
      generation = "";
      busy = false;
      historyModal?.dismiss();
      historyModal = undefined;
      chatId = id;
      state = states.get(id);
      error = "";
      status = "";
    }
    launch.setEnabled(!!id);
    bookmark.disabled = !id;
    bookmark.hidden = !id;
    if (!id) {
      render();
      return;
    }
    if (!state)
      render();
    try {
      const view = await rpc("view").promise;
      if (disposed || token !== sequence || id !== current())
        return;
      if (state?.dirty && !reload) {
        state.changed = true;
        render();
        return;
      }
      const selected = !reload && state?.view.chatId === id && state.view.messages.at(-1)?.id !== state.selected && view.messages.some((p) => p.id === state.selected) ? state.selected : view.messages.at(-1)?.id || "";
      state = { view, selected, notes: chosenNotes(view, view.messages.findIndex((m) => m.id === selected)), dirty: false, editing: false, label: "" };
      states.set(id, state);
      error = "";
      render();
    } catch (e) {
      if (!disposed && token === sequence) {
        error = String(e.message || e);
        render();
      }
    }
  }
  async function save() {
    const p = point(), s = state;
    if (!p || !s || busy)
      return;
    busy = true;
    error = "";
    status = "Saving…";
    render();
    const id = chatId;
    try {
      const view = await rpc("save", { revision: s.view.revision, messageId: p.id, digest: p.digest, notes: copy(s.notes) }).promise;
      const updated = { view, selected: p.id, notes: chosenNotes(view, p.index), dirty: false, editing: false, label: "" };
      states.set(id, updated);
      if (disposed || id !== current())
        return;
      state = updated;
      status = "Saved for message " + (p.index + 1) + ".";
    } catch (e) {
      if (id === current()) {
        error = String(e.message || e);
        status = "";
      }
    } finally {
      if (id === current()) {
        busy = false;
        render();
      }
    }
  }
  async function generate() {
    const p = point(), s = state;
    if (!p || !s || busy || s.dirty)
      return;
    busy = true;
    error = "";
    status = "Reading through message " + (p.index + 1) + "…";
    const id = chatId, notes = copy(s.notes), call = rpc("draft", { messageId: p.id, digest: p.digest, connectionId, forceBudget });
    generation = call.requestId;
    render();
    try {
      const draft = await call.promise;
      if (disposed || id !== current() || generation !== call.requestId)
        return;
      s.notes = { ...draft.notes, plans: notes.plans, persona: notes.persona };
      s.dirty = true;
      s.editing = true;
      s.label = "Review recap";
      s.draftPoint = p.id;
      status = "Review and edit this draft, then save it.";
    } catch (e) {
      if (!disposed && id === current() && generation === call.requestId) {
        error = String(e.message || e);
        status = "";
      }
    } finally {
      if (!disposed && id === current() && generation === call.requestId) {
        generation = "";
        busy = false;
        render();
      }
    }
  }
  async function cancelGeneration() {
    const target = generation;
    generation = "";
    busy = false;
    status = "Draft cancelled.";
    render();
    try {
      await rpc("cancel", { target }).promise;
    } catch (e) {
      error = String(e.message || e);
      render();
    }
  }
  function tool(name, label, fn, disabled = false) {
    const b = button("", fn, "sk-icon");
    b.innerHTML = icon(name);
    b.title = label;
    b.setAttribute("aria-label", label);
    b.disabled = disabled;
    return b;
  }
  function history() {
    if (!state || historyModal)
      return;
    historyModal = ctx.ui.showModal({ title: "Notebook history", width: 560, maxHeight: 680 });
    historyModal.onDismiss(() => {
      historyModal = undefined;
    });
    const body = el("div", "sk-root"), list = el("div", "sk-history");
    body.append(el("p", "sk-hint", "Each saved version belongs to a message. Changed-history versions are kept here, but are not treated as current continuity."));
    if (!state.view.history.length)
      list.append(el("p", "sk-empty", "No saved versions yet."));
    for (const c of state.view.history) {
      const card = el("details", "sk-card");
      card.append(el("summary", "", `Message ${c.anchor.index + 1} · ${new Date(c.savedAt).toLocaleString()}${c.valid ? "" : " · history changed"}${c.origin ? " · inherited" : ""}`));
      for (const [key, label] of sections)
        if (c.notes[key])
          card.append(el("h3", "", label), el("p", "sk-copy", c.notes[key]));
      list.append(card);
    }
    body.append(list);
    historyModal.root.append(body);
  }
  async function capturePersona() {
    if (!state || busy || point()?.id !== state.view.messages.at(-1)?.id)
      return;
    const s = state, id = chatId;
    busy = true;
    render();
    try {
      const result = await rpc("persona").promise;
      if (id === current()) {
        s.notes.persona = result;
        s.dirty = true;
      }
    } catch (e) {
      if (id === current())
        error = String(e.message || e);
    } finally {
      if (id === current()) {
        busy = false;
        render();
      }
    }
  }
  function settings() {
    const wrap = el("details", "sk-settings");
    wrap.append(el("summary", "", "Recap settings"));
    const body = el("div"), label = el("label", "", "Connection"), select = el("select");
    select.setAttribute("aria-label", "Recap model connection");
    const defaults = el("option", "", "Lumiverse default connection");
    defaults.value = "";
    select.append(defaults);
    for (const c of connections) {
      const o = el("option", "", c.name + (c.model ? " · " + c.model : ""));
      o.value = c.id;
      select.append(o);
    }
    select.value = connectionId;
    select.disabled = busy;
    select.onchange = () => {
      connectionId = select.value;
      ctx.settings?.set("preferences:connection", connectionId).catch((e) => {
        error = String(e.message || e);
        render();
      });
    };
    label.append(select);
    body.append(label);
    const budget = el("label"), check = el("input");
    check.type = "checkbox";
    check.checked = forceBudget;
    check.disabled = busy;
    check.onchange = () => {
      forceBudget = check.checked;
      ctx.settings?.set("preferences:budgetOne", forceBudget).catch((e) => {
        error = String(e.message || e);
        render();
      });
    };
    budget.append(check, document.createTextNode("Always use thinking_token_budget: 1"));
    body.append(budget, el("p", "sk-hint", "Otherwise uses the connection’s saved reasoning settings. Recaps run only when you click Generate. Review them before saving."));
    wrap.append(body);
    return wrap;
  }
  function render() {
    if (disposed)
      return;
    root.replaceChildren();
    if (!chatId) {
      root.append(el("div", "sk-kicker", "Scene Keeper"), el("h2", "", "Every branch has its own story."), el("p", "sk-hint", "Open a chat to read or start its continuity notebook."));
      return;
    }
    const heading = el("div", "sk-top"), title = el("div"), actions = el("div", "sk-actions");
    title.append(el("div", "sk-kicker", "Scene Keeper"), el("h2", "", state?.view.name || (error ? "Notebook unavailable" : "Loading notebook…")));
    actions.append(tool("edit", "Edit notebook", () => {
      if (state) {
        state.editing = true;
        state.label = "Edit notebook";
        render();
      }
    }, busy || !state), tool("history", "Notebook history", history, busy || !state), tool("refresh", "Refresh notebook", () => void refresh(), busy));
    heading.append(title, actions);
    root.append(heading);
    if (error) {
      const message = error.includes("PERMISSION_DENIED") && error.includes("chat_mutation") ? "Scene Keeper needs the “Chat mutation” permission to read saved messages. Update the extension, approve that permission, then press Refresh. Your chat messages are not changed." : error;
      const p = el("p", "sk-error", message);
      p.setAttribute("role", "alert");
      root.append(p);
    }
    if (!state)
      return;
    const s = state;
    if (s.view.inherited)
      root.append(el("p", "sk-hint sk-notice", s.view.inherited.message));
    if (s.changed) {
      const notice = el("div", "sk-notice sk-inline");
      notice.append(el("span", "sk-hint", "Chat or saved notebook changed. Your unsaved draft is kept."), button("Reload saved", () => {
        const id = chatId;
        ctx.ui.showConfirm({ title: "Reload saved notebook?", message: "This discards your unsaved edits and loads the latest saved notebook. Copy any text you want to keep first.", confirmLabel: "Discard edits & reload", variant: "warning" }).then((result) => {
          if (result.confirmed && id === current())
            refresh(true);
        }).catch((e) => {
          error = String(e.message || e);
          render();
        });
      }));
      root.append(notice);
    }
    if (s.view.stale)
      root.append(el("p", "sk-hint sk-notice", `${s.view.stale} saved version(s) refer to changed or deleted message history. They remain in Notebook history.`));
    const endpoint = el("label", "sk-point", "Notebook through"), select = el("select");
    select.setAttribute("aria-label", "Notebook through message");
    if (!s.view.messages.length) {
      const o = el("option", "", "No messages yet");
      o.value = "";
      select.append(o);
    }
    for (const p of s.view.messages) {
      const option = el("option", "", `${p.index + 1} · ${p.name}: ${p.preview.replace(/\s+/g, " ")}`);
      option.value = p.id;
      select.append(option);
    }
    select.value = s.selected;
    select.disabled = busy || s.dirty;
    select.onchange = () => {
      s.selected = select.value;
      s.notes = chosenNotes(s.view, point().index);
      status = "";
      render();
    };
    endpoint.append(select);
    root.append(endpoint);
    if (!s.view.messages.length) {
      root.append(el("p", "sk-empty", "Send or generate the first message, then start your notebook."));
      return;
    }
    if (s.editing) {
      root.append(el("h3", "", s.label || "Edit notebook"));
      const editor = el("div", "sk-editor");
      for (const [key, label, hint] of sections) {
        const field = el("label", "sk-edit-label", label), textarea = el("textarea");
        textarea.value = s.notes[key];
        textarea.rows = key === "recap" ? 4 : 3;
        textarea.maxLength = 24000;
        textarea.disabled = busy;
        textarea.setAttribute("aria-label", label);
        textarea.placeholder = hint;
        textarea.oninput = () => {
          s.notes[key] = textarea.value;
          s.dirty = true;
          status = "Unsaved changes";
          const node = root.querySelector(".sk-status");
          if (node)
            node.textContent = status;
        };
        field.append(textarea);
        editor.append(field);
        if (key === "persona") {
          const capture = button("Capture current setup", () => void capturePersona());
          capture.disabled = busy || s.selected !== s.view.messages.at(-1)?.id;
          editor.append(capture, el("p", "sk-hint", "Captures today’s persona and add-on references at the latest message only. For an older scene, enter its setup yourself."));
        }
      }
      root.append(editor);
    } else {
      const cards = el("div", "sk-cards");
      for (const [key, label, hint] of sections) {
        const card = el("details", "sk-card" + (key === "plans" ? " sk-plans" : ""));
        card.open = ["recap", "situation"].includes(key) || !!s.notes[key];
        const summary = el("summary", "", label);
        if (!s.notes[key])
          summary.append(el("span", "sk-count", "empty"));
        card.append(summary, el("p", s.notes[key] ? "sk-copy" : "sk-empty", s.notes[key] || hint));
        cards.append(card);
      }
      root.append(cards);
    }
    const footer = el("div", "sk-footer");
    if (generation)
      footer.append(button("Cancel recap", () => void cancelGeneration()));
    else if (s.editing) {
      const saveButton = button("Save notebook", () => void save(), "sk-primary");
      saveButton.disabled = busy;
      footer.append(saveButton);
      const discard = button("Discard changes", () => {
        s.notes = chosenNotes(s.view, point().index);
        s.dirty = false;
        s.editing = false;
        status = "";
        render();
      });
      discard.disabled = busy;
      footer.append(discard);
    } else {
      const generateButton = button("Generate recap", () => void generate(), "sk-primary");
      generateButton.disabled = busy || s.dirty;
      footer.append(generateButton);
    }
    const live = el("span", "sk-status", status);
    live.setAttribute("role", "status");
    footer.append(live);
    root.append(footer, settings());
  }
  const eventHandlers = ["CHAT_SWITCHED", "CHAT_CHANGED", "MESSAGE_SENT", "MESSAGE_EDITED", "MESSAGE_DELETED", "MESSAGE_SWIPED", "SWIPE_EDITED", "GENERATION_ENDED"].map((event) => ctx.events.on(event, () => {
    if (event === "CHAT_SWITCHED") {
      refresh();
      return;
    }
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      if (!busy)
        refresh();
    }, 200);
  }));
  eventHandlers.push(tab.onActivate(() => void refresh()), launch.onClick(() => {
    tab.activate();
    refresh();
  }));
  (async () => {
    try {
      const [list, savedConnection, savedBudget] = await Promise.all([rpc("connections").promise, ctx.settings?.get("preferences:connection"), ctx.settings?.get("preferences:budgetOne")]);
      if (disposed)
        return;
      connections = list;
      connectionId = typeof savedConnection === "string" ? savedConnection : "";
      forceBudget = savedBudget === true;
      render();
    } catch (e) {
      if (!disposed) {
        error = "Could not load recap settings: " + String(e.message || e);
        render();
      }
    }
  })();
  refresh();
  return () => {
    if (generation)
      ctx.sendToBackend({ channel: "scene-keeper", requestId: `stop-${++count}`, action: "cancel", target: generation });
    disposed = true;
    sequence++;
    clearTimeout(refreshTimer);
    historyModal?.dismiss();
    off();
    eventHandlers.forEach((fn) => fn());
    bookmark.remove();
    toolbarRoot.classList.remove("sk-toolbar-mount");
    launch.destroy();
    tab.destroy();
    style();
    for (const p of pending.values()) {
      clearTimeout(p.timer);
      p.reject(Error("Scene Keeper stopped."));
    }
    pending.clear();
  };
}
export {
  setup
};
