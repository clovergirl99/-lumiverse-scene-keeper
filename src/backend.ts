import type { SpindleAPI } from 'lumiverse-spindle-types';
import { SceneService } from './service';
declare const spindle: SpindleAPI;
const service = new SceneService(spindle);
spindle.on('CHAT_FORKED', (event, user) => {
  if (!user || !event.forkedChatId) return;
  const at = Date.now();
  void service.fork(event.forkedChatId, user, at).catch(error => spindle.sendToFrontend({ channel: 'scene-keeper', event: 'error', chatId: event.forkedChatId, error: String(error.message || error) }, user));
});
spindle.onFrontendMessage((raw: any, user, session) => {
  if (raw?.channel !== 'scene-keeper' || !user || !session || typeof raw.requestId !== 'string' || raw.requestId.length > 128) return;
  const send = (body: object) => spindle.sendToFrontend({ channel: 'scene-keeper', requestId: raw.requestId, ...body }, user, { frontendSessionId: session });
  void (async () => {
    try {
      if (raw.action === 'cancel') { service.cancel(user, raw.target); send({ ok: true, result: null }); return; }
      if (raw.action === 'connections') { send({ ok: true, result: await service.connections(user) }); return; }
      if (typeof raw.chatId !== 'string') throw Error('Open a chat first.');
      if (raw.action === 'save') { await service.save(raw.chatId, user, raw); send({ ok: true, result: await service.view(raw.chatId, user) }); }
      else if (raw.action === 'draft') send({ ok: true, result: await service.draft(raw.chatId, user, raw.requestId, raw) });
      else if (raw.action === 'persona') send({ ok: true, result: await service.persona(raw.chatId, user) });
      else if (raw.action === 'view') send({ ok: true, result: await service.view(raw.chatId, user) });
      else throw Error('Unknown notebook action.');
    } catch (error) { send({ ok: false, error: String((error as Error).message || error) }); }
  })();
});
