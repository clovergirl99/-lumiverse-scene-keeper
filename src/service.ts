import type { SpindleAPI, ChatDTO } from 'lumiverse-spindle-types';
import { anchors, atPoint, blank, cleanNotes, inherit, matches, analysisMessages, parseDraft, type Notebook, type Message, type Notes } from './model';

export class SceneService {
  private queues = new Map<string, Promise<unknown>>();
  private generations = new Map<string, AbortController>();
  constructor(private api: SpindleAPI) {}

  private path(id: string) {
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) throw Error('Invalid chat ID.');
    return `notebooks-v1/${id}.json`;
  }
  private queue<T>(user: string, id: string, fn: () => Promise<T>): Promise<T> {
    // Initialization can recurse into parents. Serialize per account so a lazy
    // parent initialization cannot race another device saving that parent.
    const key = user;
    const next = (this.queues.get(key) || Promise.resolve()).catch(() => {}).then(fn);
    this.queues.set(key, next);
    void next.finally(() => { if (this.queues.get(key) === next) this.queues.delete(key); }).catch(() => {});
    return next;
  }
  private async chat(id: string, user: string) {
    this.path(id);
    const chat = await this.api.chats.get(id, user);
    if (!chat) throw Error('This chat is unavailable to your account.');
    return chat;
  }
  private async rows(id: string): Promise<Message[]> {
    return (await this.api.chat.getMessages(id)).sort((a, b) => a.index_in_chat - b.index_in_chat);
  }
  private async read(id: string, user: string): Promise<Notebook | null> {
    const path = this.path(id);
    if (!await this.api.userStorage.exists(path, user)) return null;
    // Do not silently reset corrupt or unreadable files.
    let book: Notebook;
    try { book = JSON.parse(await this.api.userStorage.read(path, user)) as Notebook; }
    catch { throw Error('Saved notebook could not be read. The stored file was left untouched.'); }
    if (book.version !== 1 || book.chatId !== id || !Array.isArray(book.checkpoints)) throw Error('Saved notebook could not be read. The stored file was left untouched.');
    return book;
  }
  private async write(book: Notebook, user: string) {
    await this.api.userStorage.mkdir('notebooks-v1', user);
    await this.api.userStorage.write(this.path(book.chatId), JSON.stringify(book), user);
  }
  private async initialize(chat: ChatDTO, rows: Message[], user: string, seen = new Set<string>(), frozenAt?: number): Promise<Notebook> {
    const existing = await this.read(chat.id, user);
    // The frontend can reach a just-created branch before its backend fork
    // event. Upgrade only an untouched conservative lazy initialization when
    // that authoritative event arrives; never replace a user's saved branch.
    if (existing && !(frozenAt !== undefined && existing.revision === 0 && existing.inherited?.mode === 'lazy')) return existing;
    if (seen.has(chat.id) || seen.size >= 32) throw Error('This chat has a circular or excessively deep parent chain.');
    const nextSeen = new Set(seen).add(chat.id);
    let book: Notebook = { version: 1, revision: 0, chatId: chat.id, checkpoints: [] };
    const parentId = chat.metadata?.branched_from;
    if (typeof parentId === 'string' && parentId !== chat.id) {
      const parent = await this.api.chats.get(parentId, user);
      if (parent) {
        const parentRows = await this.rows(parentId);
        const fork = parentRows.findIndex(m => m.id === chat.metadata.branch_at_message);
        // For branches created while disabled, use the creation timestamp's START
        // second. Excluding ambiguous same-second saves is safer than future leakage.
        const freeze = frozenAt ?? chat.created_at * 1000;
        const parentBook = await this.initialize(parent, parentRows, user, nextSeen);
        const parentPoints = anchors(parentRows), childPoints = anchors(rows);
        const cutoff = fork < 0 ? -1 : Math.min(fork, childPoints.length - 1);
        const verified = cutoff >= 0 && parentPoints[cutoff]?.digest === childPoints[cutoff]?.digest;
        book = inherit(parentBook, chat.id, childPoints, verified ? cutoff : -1, freeze);
        if (!verified) book.inherited!.message = 'The original branch point could not be verified. No parent notes were copied.';
      } else {
        book.inherited = { chatId: parentId, index: -1, frozenAt: frozenAt ?? chat.created_at * 1000, message: 'The parent chat is unavailable. This notebook starts blank.' };
      }
    }
    if (book.inherited) book.inherited.mode = frozenAt !== undefined ? 'event' : 'lazy';
    await this.write(book, user);
    return book;
  }
  async fork(childId: string, user: string, at: number) {
    return this.queue(user, childId, async () => {
      const chat = await this.chat(childId, user);
      await this.initialize(chat, await this.rows(childId), user, new Set(), at);
    });
  }
  async view(id: string, user: string) {
    return this.queue(user, id, async () => {
      const chat = await this.chat(id, user), rows = await this.rows(id);
      const book = await this.initialize(chat, rows, user), points = anchors(rows);
      const checkpoint = atPoint(book, points, rows.length - 1);
      return { chatId: id, name: chat.name || 'Untitled chat', revision: book.revision,
        inherited: book.inherited, current: checkpoint || null,
        notes: checkpoint?.notes || blank(),
        messages: rows.map((m, i) => ({ id: m.id, index: i, digest: points[i].digest, name: m.name, preview: m.content.slice(0, 90) })),
        history: [...book.checkpoints].reverse().map(c => ({ ...c, valid: matches(c, points) })),
        stale: book.checkpoints.filter(c => !matches(c, points)).length };
    });
  }
  async save(id: string, user: string, request: { revision: number; messageId: string; digest: string; notes: Notes }) {
    return this.queue(user, id, async () => {
      const notes = cleanNotes(request.notes), chat = await this.chat(id, user), rows = await this.rows(id);
      const book = await this.initialize(chat, rows, user);
      if (book.revision !== request.revision) throw Error('This notebook changed on another device. Your draft is kept; reload the saved notebook before merging your changes.');
      const points = anchors(rows), point = points.find(p => p.id === request.messageId);
      if (!point || point.digest !== request.digest) throw Error('The selected message or earlier history changed. Your draft is kept; reload and check it before saving.');
      book.checkpoints.push({ id: await this.api.uuid.v4(), anchor: point, notes, savedAt: Date.now() });
      book.revision++;
      await this.write(book, user);
    });
  }
  async connections(user: string) {
    return (await this.api.connections.list(user)).map(c => ({ id: c.id, name: c.name, model: c.model }));
  }
  cancel(user: string, requestId: string) { this.generations.get(JSON.stringify([user, requestId]))?.abort(); }
  async draft(id: string, user: string, requestId: string, request: { messageId: string; digest: string; connectionId?: string; forceBudget?: boolean }) {
    await this.view(id, user); // initialize under the same account write queue
    const chat = await this.chat(id, user), rows = await this.rows(id), points = anchors(rows);
    const end = points.findIndex(p => p.id === request.messageId && p.digest === request.digest);
    if (end < 0) throw Error('The selected message changed. Reload before generating a recap.');
    const book = (await this.read(id, user))!, checkpoint = atPoint(book, points, end);
    const transcript = rows.slice(0, end + 1);
    if (transcript.reduce((n, m) => n + m.content.length, 0) > 300000) throw Error('This chat is too long for one recap. Choose an earlier message or use a model with a larger context outside Scene Keeper. No messages were silently omitted.');
    if (request.connectionId && !await this.api.connections.get(request.connectionId, user)) throw Error('The selected model connection is unavailable.');
    const key = JSON.stringify([user, requestId]);
    if (this.generations.has(key)) throw Error('This draft is already running.');
    if ([...this.generations.keys()].some(k => JSON.parse(k)[0] === user)) throw Error('A notebook draft is already running. Cancel it or wait for it to finish.');
    const controller = new AbortController();
    this.generations.set(key, controller);
    const timer = setTimeout(() => controller.abort(), 120000);
    try {
      const result = await this.api.generate.quiet({ type: 'quiet', userId: user, connection_id: request.connectionId || undefined,
        messages: analysisMessages(transcript, checkpoint?.notes || blank()), parameters: { temperature: 0.2, max_tokens: 1800, ...(request.forceBudget ? { thinking_token_budget: 1 } : {}) },
        reasoning: request.forceBudget ? { source: 'custom', apiReasoning: true, effort: 'auto' } : { source: 'inherit' }, signal: controller.signal }) as { content?: string };
      if (controller.signal.aborted) throw Error('Notebook draft cancelled or timed out.');
      // Re-check after a slow generation; a swipe/edit must not silently retarget it.
      const fresh = anchors(await this.rows(id));
      if (fresh[end]?.id !== request.messageId || fresh[end]?.digest !== request.digest) throw Error('Chat history changed while generating. Generate a new draft for the updated story.');
      return { notes: parseDraft(result?.content), messageId: request.messageId, digest: request.digest };
    } finally { clearTimeout(timer); this.generations.delete(key); }
  }
  async persona(id: string, user: string) {
    const chat = await this.chat(id, user);
    const personaId = typeof chat.metadata.persona_id === 'string' ? chat.metadata.persona_id : undefined;
    const persona = personaId ? await this.api.personas.get(personaId, user) : await this.api.personas.getActive(user) || await this.api.personas.getDefault(user);
    if (!persona) return 'No active persona.';
    const md = persona.metadata as Record<string, any>;
    const overrides = (chat.metadata.persona_addon_states as any)?.[persona.id] || {};
    const addons = Array.isArray(md.addons) ? md.addons.filter((a: any) => overrides[a.id] ?? a.enabled).map((a: any) => String(a.label || a.name || a.id)) : [];
    const global = Array.isArray(md.attached_global_addons) ? md.attached_global_addons.filter((a: any) => overrides[a.id] ?? a.enabled).map((a: any) => `Global add-on: ${a.id}`) : [];
    return [`${persona.name}${persona.title ? ' · ' + persona.title : ''}`, `Persona ID: ${persona.id}`, ...(persona.image_id ? [`Base image ID: ${persona.image_id}`] : []), ...(addons.length || global.length ? ['Enabled add-ons: ' + [...addons, ...global].join(', ')] : []), 'Reference only. Record any alternate avatar or outfit below.'].join('\n');
  }
}
