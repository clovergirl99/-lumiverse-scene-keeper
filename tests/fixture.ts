import type { SpindleAPI } from 'lumiverse-spindle-types';
import { SceneService } from '../src/service';
import { blank, type Message, type Notes } from '../src/model';
import manifest from '../spindle.json';

export function fixture() {
  const chats = new Map<string, any>([['parent', { id: 'parent', name: 'The quiet things', character_id: 'character', created_at: 1, updated_at: 1, metadata: {} }]]);
  const rows = new Map<string, Message[]>([['parent', Array.from({ length: 4 }, (_, i) => ({ id: 'm' + i, index_in_chat: i, content: ['They meet by the lake.', 'She promises to return.', 'He reveals the secret.', 'They reconcile.'][i], name: i % 2 ? 'You' : 'Character', is_user: !!(i % 2) }))]]);
  const files = new Map<string, string>(), calls: any[] = [];
  const permissions = new Set<string>(manifest.permissions);
  let ids = 0, output: any = { content: JSON.stringify({ recap: 'They meet.', situation: 'By the lake.', relationships: '', threads: '' }) };
  const api: any = {
    chats: { get: async (id: string, user: string) => user === 'owner' && chats.has(id) ? structuredClone(chats.get(id)) : null },
    chat: { getMessages: async (id: string) => {
      // Match the host's read gate, despite its mutation-oriented name.
      if (!permissions.has('chat_mutation')) throw Error('PERMISSION_DENIED: chat_mutation — Chat mutation permission not granted');
      return structuredClone(rows.get(id) || []);
    } },
    userStorage: {
      exists: async (path: string, user: string) => files.has(user + ':' + path),
      read: async (path: string, user: string) => { const text = files.get(user + ':' + path); if (!text) throw Error('missing'); return text; },
      mkdir: async () => {}, write: async (path: string, data: string, user: string) => { files.set(user + ':' + path, data); }
    },
    uuid: { v4: async () => 'checkpoint-' + (++ids) },
    connections: { list: async () => [{ id: 'model', name: 'My model', model: 'Model', api_key: 'NEVER RETURN' }], get: async (id: string) => id === 'model' ? { id } : null },
    generate: { quiet: async (request: any) => { calls.push(request); return typeof output === 'function' ? output(request) : structuredClone(output); } },
    personas: { getActive: async () => ({ id: 'persona', name: 'Miette', title: 'My persona', image_id: 'avatar', metadata: { addons: [{ id: 'cat', label: 'Cat', enabled: true }, { id: 'victorian', label: 'Victorian', enabled: false }] } }), getDefault: async () => null }
  };
  const service = new SceneService(api as SpindleAPI);
  async function save(id = 'parent', text = 'They just met.', index?: number, extra: Partial<Notes> = {}) {
    const view = await service.view(id, 'owner'), point = view.messages[index ?? view.messages.length - 1];
    await service.save(id, 'owner', { revision: view.revision, messageId: point.id, digest: point.digest, notes: { ...blank(), recap: text, ...extra } });
  }
  function branch(id: string, parent = 'parent', index = 0, created_at = Date.now() / 1000) {
    chats.set(id, { id, name: id, character_id: 'character', created_at, updated_at: created_at, metadata: { ...chats.get(parent).metadata, branched_from: parent, branch_at_message: rows.get(parent)![index].id } });
    rows.set(id, structuredClone(rows.get(parent)!.slice(0, index + 1)).map((m, i) => ({ ...m, id: `${id}-m${i}` })));
  }
  return { api, service, chats, rows, files, calls, permissions, save, branch, setOutput: (value: any) => { output = value; } };
}
