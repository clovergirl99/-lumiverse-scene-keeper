import { describe, expect, test } from 'bun:test';
import { SceneService } from '../src/service';
import { anchors, atPoint, blank, parseDraft } from '../src/model';
import { fixture } from './fixture';

describe('message-linked notebook history', () => {
  test('declares the host-required message-read permission and fails safely when revoked', async () => {
    const f = fixture(); expect(f.permissions.has('chat_mutation')).toBe(true);
    f.permissions.delete('chat_mutation');
    await expect(f.service.view('parent', 'owner')).rejects.toThrow('PERMISSION_DENIED: chat_mutation');
    expect(f.files.size).toBe(0);
  });
  test('starts blank and persists through a service restart', async () => {
    const f = fixture(); expect((await f.service.view('parent', 'owner')).notes).toEqual(blank());
    await f.save(); const service = new SceneService(f.api);
    expect((await service.view('parent', 'owner')).notes.recap).toBe('They just met.');
  });
  test('a first-message branch excludes later snapshots and plans', async () => {
    const f = fixture(); await f.save('parent', 'They reconciled.', 3, { plans: 'A later marriage.' }); f.branch('early');
    await f.service.fork('early', 'owner', Date.now()); const v = await f.service.view('early', 'owner');
    expect(v.notes).toEqual(blank()); expect(v.history).toHaveLength(0); expect(v.inherited?.index).toBe(0);
  });
  test('a first-message branch inherits only its opening snapshot', async () => {
    const f = fixture(); await f.save('parent', 'They meet.', 0); await f.save('parent', 'They reconcile.', 3);
    f.branch('early'); await f.service.fork('early', 'owner', Date.now());
    const v = await f.service.view('early', 'owner'); expect(v.notes.recap).toBe('They meet.');
    expect(v.history).toHaveLength(1); expect(v.current?.anchor.id).toBe('early-m0');
  });
  test('later parent edits cannot change a frozen child', async () => {
    const f = fixture(); await f.save('parent', 'Opening.', 0); f.branch('child'); await f.service.fork('child', 'owner', Date.now());
    await f.save('parent', 'A rewritten opening with future details.', 0);
    expect((await f.service.view('child', 'owner')).notes.recap).toBe('Opening.');
    await f.service.fork('child', 'owner', Date.now());
    expect((await f.service.view('child', 'owner')).notes.recap).toBe('Opening.');
  });
  test('an initially blank branch stays blank when its parent later gets notes', async () => {
    const f = fixture(); f.branch('new'); await f.service.fork('new', 'owner', Date.now());
    await f.save('parent', 'Written later at the same opening.', 0);
    expect((await f.service.view('new', 'owner')).notes).toEqual(blank());
  });
  test('editing the child cannot modify its parent or sibling', async () => {
    const f = fixture(); await f.save('parent', 'Opening.', 0);
    for (const id of ['a', 'b']) { f.branch(id); await f.service.fork(id, 'owner', Date.now()); }
    await f.save('a', 'A unique branch.', 0);
    expect((await f.service.view('parent', 'owner')).notes.recap).toBe('Opening.');
    expect((await f.service.view('b', 'owner')).notes.recap).toBe('Opening.');
  });
  test('nested branches only inherit checkpoints inside their own copied prefix', async () => {
    const f = fixture(); await f.save('parent', 'Opening.', 0); await f.save('parent', 'A secret.', 2);
    f.branch('child', 'parent', 2); await f.service.fork('child', 'owner', Date.now());
    f.branch('grandchild', 'child', 0); await f.service.fork('grandchild', 'owner', Date.now());
    expect((await f.service.view('grandchild', 'owner')).notes.recap).toBe('Opening.');
  });
  test('old branches never receive parent checkpoints created after the branch', async () => {
    const f = fixture(); f.branch('old', 'parent', 0, 2); await f.save('parent', 'Written much later.', 0);
    expect((await f.service.view('old', 'owner')).notes).toEqual(blank());
  });
  test('old branches conservatively exclude ambiguous same-second saves', async () => {
    const f = fixture(); await f.save('parent', 'Maybe later.', 0); f.branch('old', 'parent', 0, Math.floor(Date.now() / 1000));
    expect((await f.service.view('old', 'owner')).notes).toEqual(blank());
  });
  test('an authoritative fork event upgrades an untouched lazy notebook', async () => {
    const f = fixture(); await f.save('parent', 'Opening.', 0);
    f.branch('quick', 'parent', 0, Math.floor(Date.now() / 1000));
    expect((await f.service.view('quick', 'owner')).notes.recap).toBe('');
    await f.service.fork('quick', 'owner', Date.now());
    expect((await f.service.view('quick', 'owner')).notes.recap).toBe('Opening.');
  });
  test('a delayed fork event never overwrites a saved child notebook', async () => {
    const f = fixture(); await f.save('parent', 'Opening.', 0);
    f.branch('quick', 'parent', 0, Math.floor(Date.now() / 1000));
    await f.save('quick', 'My child notes.', 0);
    await f.service.fork('quick', 'owner', Date.now());
    expect((await f.service.view('quick', 'owner')).notes.recap).toBe('My child notes.');
  });
  test('lazy inheritance can recover verifiable older snapshots', async () => {
    const f = fixture(); await f.save('parent', 'Before branch.', 0); f.branch('old', 'parent', 0, Date.now() / 1000 + 2);
    expect((await f.service.view('old', 'owner')).notes.recap).toBe('Before branch.');
  });
  test('missing fork points and missing parents fail closed', async () => {
    const f = fixture(); await f.save('parent', 'Do not leak.', 0); f.branch('orphan'); f.chats.get('orphan').metadata.branch_at_message = 'deleted';
    expect((await f.service.view('orphan', 'owner')).notes).toEqual(blank());
    f.branch('gone'); f.chats.get('gone').metadata.branched_from = 'missing';
    expect((await f.service.view('gone', 'owner')).notes).toEqual(blank());
  });
  test('mismatched copied history cannot inherit notes', async () => {
    const f = fixture(); await f.save('parent', 'Secret.', 0); f.branch('child'); f.rows.get('child')![0].content = 'Different greeting.';
    expect((await f.service.view('child', 'owner')).notes).toEqual(blank());
  });
  test('swipes invalidate later checkpoints, retain history, and restore when switched back', async () => {
    const f = fixture(); await f.save('parent', 'First.', 0); await f.save('parent', 'Later.', 3);
    const original = f.rows.get('parent')![1].content; f.rows.get('parent')![1].content = 'Another swipe.';
    let v = await f.service.view('parent', 'owner'); expect(v.notes.recap).toBe('First.'); expect(v.stale).toBe(1); expect(v.history).toHaveLength(2);
    f.rows.get('parent')![1].content = original; v = await f.service.view('parent', 'owner'); expect(v.notes.recap).toBe('Later.'); expect(v.stale).toBe(0);
  });
  test('deleting or hiding a message invalidates affected continuity', async () => {
    const f = fixture(); await f.save('parent', 'Later.', 3); f.rows.get('parent')![0].hidden = true;
    expect((await f.service.view('parent', 'owner')).notes).toEqual(blank());
    f.rows.get('parent')![0].hidden = false; f.rows.get('parent')!.splice(1, 1);
    expect((await f.service.view('parent', 'owner')).notes).toEqual(blank());
  });
  test('concurrent stale-device saves cannot silently overwrite a notebook', async () => {
    const f = fixture(), v = await f.service.view('parent', 'owner'), p = v.messages[0];
    const request = { revision: v.revision, messageId: p.id, digest: p.digest, notes: blank() };
    const results = await Promise.allSettled([f.service.save('parent', 'owner', request), f.service.save('parent', 'owner', request)]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1); expect(results.filter(r => r.status === 'rejected')).toHaveLength(1);
    expect((await f.service.view('parent', 'owner')).history).toHaveLength(1);
  });
  test('a message edit between load and save rejects the save', async () => {
    const f = fixture(), v = await f.service.view('parent', 'owner'), p = v.messages[3]; f.rows.get('parent')![0].content = 'Edited.';
    await expect(f.service.save('parent', 'owner', { revision: 0, messageId: p.id, digest: p.digest, notes: blank() })).rejects.toThrow('history changed');
  });
  test('a corrupt file raises an error rather than erasing notes', async () => {
    const f = fixture(); f.files.set('owner:notebooks-v1/parent.json', '{broken');
    await expect(f.service.view('parent', 'owner')).rejects.toThrow(); expect(f.files.get('owner:notebooks-v1/parent.json')).toBe('{broken');
  });
  test('denies other accounts and path traversal without writing anything', async () => {
    const f = fixture(); await expect(f.service.view('parent', 'stranger')).rejects.toThrow('unavailable');
    await expect(f.service.view('../parent', 'owner')).rejects.toThrow('Invalid chat ID'); expect(f.files.size).toBe(0);
  });
});

describe('on-demand recap drafts', () => {
  test('only sends messages at or before the chosen endpoint and never auto-saves', async () => {
    const f = fixture(); await f.save('parent', 'A future secret.', 3, { plans: 'Plan not yet real.' });
    const v = await f.service.view('parent', 'owner'), p = v.messages[0];
    const draft = await f.service.draft('parent', 'owner', 'request', { messageId: p.id, digest: p.digest });
    const evidence = JSON.parse(f.calls[0].messages[1].content);
    expect(evidence.transcript).toHaveLength(1); expect(evidence.existing_notes.recap).toBe('');
    expect(JSON.stringify(evidence)).not.toContain('future secret'); expect(JSON.stringify(evidence)).not.toContain('Plan not yet real');
    expect(draft.notes.recap).toBe('They meet.'); expect((await f.service.view('parent', 'owner')).history).toHaveLength(1);
  });
  test('respects selected connection and inherits reasoning by default', async () => {
    const f = fixture(), v = await f.service.view('parent', 'owner'), p = v.messages[0];
    await f.service.draft('parent', 'owner', 'request', { messageId: p.id, digest: p.digest, connectionId: 'model' });
    expect(f.calls[0].connection_id).toBe('model'); expect(f.calls[0].reasoning).toEqual({ source: 'inherit' });
  });
  test('optional one-token thinking budget uses request-level custom reasoning', async () => {
    const f = fixture(), v = await f.service.view('parent', 'owner'), p = v.messages[0];
    await f.service.draft('parent', 'owner', 'request', { messageId: p.id, digest: p.digest, forceBudget: true });
    expect(f.calls[0].parameters.thinking_token_budget).toBe(1); expect(f.calls[0].reasoning.source).toBe('custom');
  });
  test('does not send hidden messages to the model', async () => {
    const f = fixture(); f.rows.get('parent')![1].hidden = true;
    const v = await f.service.view('parent', 'owner'), p = v.messages[3]; await f.service.draft('parent', 'owner', 'r', { messageId: p.id, digest: p.digest });
    expect(JSON.parse(f.calls[0].messages[1].content).transcript).toHaveLength(3);
  });
  test('rejects history that changes during generation', async () => {
    const f = fixture(); f.setOutput(() => { f.rows.get('parent')![0].content = 'A new swipe'; return { content: JSON.stringify({ recap: 'Wrong.', situation: '', relationships: '', threads: '' }) }; });
    const v = await f.service.view('parent', 'owner'), p = v.messages[0];
    await expect(f.service.draft('parent', 'owner', 'r', { messageId: p.id, digest: p.digest })).rejects.toThrow('history changed');
  });
  test('cancelled generation never produces or saves a draft', async () => {
    const f = fixture(); let release!: () => void;
    const started = new Promise<void>(resolve => { release = resolve; });
    f.setOutput((request: any) => new Promise((resolve, reject) => { release(); request.signal.addEventListener('abort', () => reject(Error('Cancelled.'))); }));
    const v = await f.service.view('parent', 'owner'), p = v.messages[0];
    const request = f.service.draft('parent', 'owner', 'cancel-me', { messageId: p.id, digest: p.digest }); await started;
    f.service.cancel('owner', 'cancel-me'); await expect(request).rejects.toThrow('Cancelled'); expect((await f.service.view('parent', 'owner')).history).toHaveLength(0);
  });
  test('never truncates an oversized transcript silently', async () => {
    const f = fixture(); f.rows.get('parent')![0].content = 'x'.repeat(300001);
    const v = await f.service.view('parent', 'owner'), p = v.messages[0];
    await expect(f.service.draft('parent', 'owner', 'r', { messageId: p.id, digest: p.digest })).rejects.toThrow('too long'); expect(f.calls).toHaveLength(0);
  });
  test('strips model attempts to edit personal plans and setup', () => {
    expect(parseDraft(JSON.stringify({ recap: 'Okay.', situation: '', relationships: '', threads: '', plans: 'Invented future.', persona: 'Changed persona.' }))).toEqual({ ...blank(), recap: 'Okay.' });
    expect(() => parseDraft('not json')).toThrow('valid notebook JSON');
  });
  test('connection listing never returns credentials', async () => {
    const f = fixture(); expect(await f.service.connections('owner')).toEqual([{ id: 'model', name: 'My model', model: 'Model' }]);
  });
  test('captures references without changing persona or add-ons', async () => {
    const f = fixture(); f.chats.get('parent').metadata.persona_addon_states = { persona: { victorian: true } };
    const text = await f.service.persona('parent', 'owner'); expect(text).toContain('Miette'); expect(text).toContain('Cat, Victorian'); expect(text).toContain('Reference only');
  });
});
