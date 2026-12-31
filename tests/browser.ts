import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { fixture } from './fixture';

const dir = new URL('../', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
mkdirSync(dir + '.test', { recursive: true });
const f = fixture(), handlers = new Map<string, Function>(), waiting = new Map<string, (data: unknown) => void>();
let receive: Function;
Object.assign(f.api, {
  on: (name: string, fn: Function) => { handlers.set(name, fn); return () => handlers.delete(name); },
  onFrontendMessage: (fn: Function) => { receive = fn; },
  sendToFrontend: (data: any, user: string, options: any) => {
    assert.equal(user, 'owner');
    if (!data.requestId) return;
    assert.ok(options.frontendSessionId);
    waiting.get(options.frontendSessionId + ':' + data.requestId)?.(data);
    waiting.delete(options.frontendSessionId + ':' + data.requestId);
  }
});
(globalThis as any).spindle = f.api;
await import(new URL('../dist/backend.js', import.meta.url).href);
const prefs = new Map<string, unknown>();
const server = Bun.serve({ hostname: '127.0.0.1', port: 0, idleTimeout: 30,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/frontend.js') return new Response(await Bun.file(dir + 'dist/frontend.js').text(), { headers: { 'content-type': 'text/javascript' } });
    if (url.pathname === '/theme.css') return new Response(process.env.THEME_CSS ? readFileSync(process.env.THEME_CSS, 'utf8') : '', { headers: { 'content-type': 'text/css' } });
    if (url.pathname === '/rpc') {
      const payload = await request.json(), session = url.searchParams.get('session')!;
      return new Promise<Response>(resolve => {
        waiting.set(session + ':' + payload.requestId, data => resolve(Response.json(data)));
        receive(payload, 'owner', session);
      });
    }
    if (url.pathname === '/pref') {
      const payload = await request.json();
      if (payload.set) prefs.set(payload.key, payload.value);
      return Response.json({ value: prefs.get(payload.key) });
    }
    if (url.pathname !== '/') return new Response('', { status: 404 });
    return new Response(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/theme.css"><style>
    :root{--lumiverse-bg:#fff9fc;--lumiverse-bg-elevated:#fff;--lumiverse-border:#eed5df;--lumiverse-text:#5b3949;--lumiverse-text-muted:#9b7d8c;--lumiverse-fill-subtle:#fbf0f5;--lumiverse-primary:#b95382;--lumiverse-primary-text:#fff}*{box-sizing:border-box}body{margin:0;font:13px system-ui;background:var(--lumiverse-bg);color:var(--lumiverse-text)}#panel{width:min(100%,480px);margin:0 auto}#composer{padding:8px;border-bottom:1px solid var(--lumiverse-border)}.modal{position:fixed;inset:10px;max-width:600px;margin:auto;background:var(--lumiverse-bg);overflow:auto;border:1px solid var(--lumiverse-border);z-index:20}.modal>header{display:flex;align-items:center;justify-content:space-between;padding:12px;border-bottom:1px solid var(--lumiverse-border)}
    ${process.env.DARK_MODE ? ':root{--lumiverse-bg:#17131f;--lumiverse-bg-elevated:#211b2b;--lumiverse-border:#493954;--lumiverse-text:#ece4f6;--lumiverse-text-muted:#b6a7c7;--lumiverse-fill-subtle:#2b2238;--lumiverse-primary:#bda0ef;--lumiverse-primary-text:#181023}' : ''}
    </style></head><body><div id="root"><div id="composer"><span data-spindle-mount="chat_actions"></span></div><div id="actionMenu" hidden></div><div id="panel"></div></div><script type="module">
    import {setup} from '/frontend.js';
    const events=new Map();window.active='parent';window.emit=(name)=>{for(const fn of events.get(name)||[])fn({})};
    const session='browser-'+innerWidth;window.ctx={
      dom:{addStyle(css){const s=document.createElement('style');s.textContent=css;document.head.append(s);return()=>s.remove()}},
      ui:{mount(point){if(point!=='chat_actions')throw Error('Unexpected mount point');const root=document.createElement('div');document.querySelector('[data-spindle-mount="chat_actions"]').append(root);return root},registerDrawerTab(){const root=document.createElement('div');document.querySelector('#panel').append(root);let activated;return{root,activate(){activated?.()},onActivate(fn){activated=fn;return()=>{}},destroy(){root.remove()},setBadge(){}}},
      registerInputBarAction(options){const b=document.createElement('button');b.title=options.label;b.innerHTML=options.iconSvg;document.querySelector('#actionMenu').append(b);return{onClick(fn){b.onclick=fn;return()=>{}},setEnabled(v){b.disabled=!v},destroy(){b.remove()}}},
      showModal(options){const host=document.createElement('section');host.className='modal';host.setAttribute('role','dialog');host.setAttribute('aria-label',options.title);const head=document.createElement('header');head.textContent=options.title;const close=document.createElement('button');close.textContent='Close';head.append(close);const root=document.createElement('div');host.append(head,root);document.body.append(host);let onDismiss=()=>{};close.onclick=()=>{host.remove();onDismiss()};return{root,onDismiss(fn){onDismiss=fn},dismiss(){host.remove();onDismiss()},setTitle(){}}},
      showConfirm:async()=>({confirmed:true})},
      events:{on(name,fn){if(!events.has(name))events.set(name,new Set());events.get(name).add(fn);return()=>events.get(name)?.delete(fn)}},
      getActiveChat:()=>({chatId:window.active,characterId:'character'}),
      onBackendMessage(fn){window.receive=fn;return()=>{window.receive=null}},
      sendToBackend(payload){fetch('/rpc?session='+session,{method:'POST',body:JSON.stringify(payload)}).then(r=>r.json()).then(data=>window.receive?.(data))},
      settings:{get:async key=>(await(await fetch('/pref',{method:'POST',body:JSON.stringify({key})})).json()).value,set:async(key,value)=>{await fetch('/pref',{method:'POST',body:JSON.stringify({key,value,set:true})})}}
    };window.remount=()=>{window.dispose?.();window.dispose=setup(window.ctx)};window.remount();
    </script></body></html>`, { headers: { 'content-type': 'text/html' } });
  }
});
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  for (const width of [390, 1100]) {
    f.files.clear(); f.calls.length = 0;
    const page = await browser.newPage({ viewport: { width, height: 1000 }, isMobile: width === 390, hasTouch: width === 390 });
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    try {
      f.permissions.delete('chat_mutation');
      await page.goto(`http://127.0.0.1:${server.port}/`);
      await page.getByRole('heading', { name: 'Notebook unavailable', exact: true }).waitFor();
      assert.ok((await page.getByRole('alert').textContent())?.includes('permission to read saved messages'));
      assert.equal(f.files.size, 0, 'permission failure never resets saved notebook storage');
      f.permissions.add('chat_mutation');
      await page.getByRole('button', { name: 'Refresh notebook', exact: true }).click();
      await page.getByRole('button', { name: 'Generate recap', exact: true }).waitFor();
      const bookmark = page.locator('[data-spindle-mount="chat_actions"]').getByRole('button', { name: 'Open Scene Keeper', exact: true });
      assert.equal(await bookmark.isVisible(), true, 'bookmark appears directly in the native toolbar, independently of the hidden action menu');
      await bookmark.click();
      await page.getByRole('button', { name: 'Generate recap', exact: true }).waitFor();
      await page.getByRole('button', { name: 'Edit notebook', exact: true }).click();
      await page.getByRole('textbox', { name: 'Where we left off', exact: true }).fill('They have not met yet.\n\nKeep this paragraph.');
      await page.getByRole('textbox', { name: 'Plans · hasn’t happened', exact: true }).fill('A surprise visit, later.');
      await page.getByRole('button', { name: 'Save notebook', exact: true }).click();
      await page.getByText('Saved for message 4.', { exact: true }).waitFor();
      assert.equal((await f.service.view('parent', 'owner')).notes.plans, 'A surprise visit, later.');
      await page.evaluate(() => (window as any).remount());
      await page.getByText('They have not met yet.', { exact: false }).waitFor();
      assert.equal(await page.locator('.sk-card .sk-copy').first().evaluate(el => getComputedStyle(el).whiteSpace), 'pre-wrap');
      await page.getByRole('button', { name: 'Generate recap', exact: true }).click();
      await page.getByRole('heading', { name: 'Review recap', exact: true }).waitFor();
      assert.equal(await page.getByRole('textbox', { name: 'Plans · hasn’t happened', exact: true }).inputValue(), 'A surprise visit, later.');
      assert.equal((await f.service.view('parent', 'owner')).history.length, 1, 'generation does not save before review');
      await page.getByRole('textbox', { name: 'Where we left off', exact: true }).fill('A reviewed recap.');
      await page.getByRole('button', { name: 'Save notebook', exact: true }).click();
      await page.getByText('Saved for message 4.', { exact: true }).waitFor();
      await page.getByRole('combobox', { name: 'Notebook through message', exact: true }).selectOption('m0');
      await page.getByRole('button', { name: 'Generate recap', exact: true }).click();
      await page.getByRole('heading', { name: 'Review recap', exact: true }).waitFor();
      assert.equal(JSON.parse(f.calls.at(-1).messages[1].content).transcript.length, 1);
      assert.equal(await page.getByRole('textbox', { name: 'Plans · hasn’t happened', exact: true }).inputValue(), '', 'later plans absent when choosing opening');
      await page.getByRole('textbox', { name: 'Where we left off', exact: true }).fill('Only the opening.');
      await page.getByRole('button', { name: 'Save notebook', exact: true }).click();
      await page.getByText('Saved for message 1.', { exact: true }).waitFor();
      const child = 'child' + width, childName = 'The lake · another path'; f.branch(child, 'parent', 0); f.chats.get(child).name = childName;
      handlers.get('CHAT_FORKED')!({ forkedChatId: child }, 'owner');
      await page.evaluate(id => { (window as any).active = id; (window as any).emit('CHAT_SWITCHED'); }, child);
      await page.getByRole('heading', { name: childName, exact: true }).waitFor();
      await page.getByText('Only the opening.', { exact: true }).waitFor();
      assert.equal(await page.getByText('A surprise visit, later.', { exact: true }).count(), 0);
      assert.equal(await page.getByRole('tablist', { name: 'Scene Keeper sections' }).getByRole('tab').count(), 3);
      await page.screenshot({ path: dir + `.test/scene-keeper-${width}.png`, fullPage: true });
      await page.getByRole('tab', { name: 'Notebook history', exact: true }).click();
      const history = page.getByRole('tabpanel', { name: 'Notebook history', exact: true });
      await history.locator('summary').first().click();
      assert.equal(await history.getByText('Only the opening.', { exact: true }).count(), 1);
      await page.screenshot({ path: dir + `.test/scene-keeper-history-${width}.png`, fullPage: true });
      await page.getByRole('tab', { name: 'Recap settings', exact: true }).click();
      await page.getByRole('combobox', { name: 'Recap model connection', exact: true }).selectOption('model');
      await page.getByRole('checkbox', { name: 'Always use thinking_token_budget: 1', exact: true }).check();
      await page.waitForTimeout(100);
      await page.evaluate(() => (window as any).remount());
      await page.getByRole('heading', { name: childName, exact: true }).waitFor();
      await page.getByRole('tab', { name: 'Recap settings', exact: true }).click();
      assert.equal(await page.getByRole('combobox', { name: 'Recap model connection', exact: true }).inputValue(), 'model');
      assert.equal(await page.getByRole('checkbox', { name: 'Always use thinking_token_budget: 1', exact: true }).isChecked(), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no horizontal overflow');
      await page.screenshot({ path: dir + `.test/scene-keeper-settings-${width}.png`, fullPage: true });
      await page.getByRole('tab', { name: 'Recap settings', exact: true }).press('ArrowLeft');
      assert.equal(await page.getByRole('tab', { name: 'Notebook history', exact: true }).getAttribute('aria-selected'), 'true');
      await page.getByRole('tab', { name: 'Notebook history', exact: true }).press('Home');
      assert.equal(await page.getByRole('tab', { name: 'Notebook', exact: true }).getAttribute('aria-selected'), 'true');
      await page.getByRole('button', { name: 'Edit notebook', exact: true }).click();
      await page.getByRole('textbox', { name: 'Where we left off', exact: true }).fill('An unsaved edit.');
      await page.getByRole('tab', { name: 'Recap settings', exact: true }).click();
      await page.getByRole('tab', { name: 'Notebook', exact: true }).click();
      assert.equal(await page.getByRole('textbox', { name: 'Where we left off', exact: true }).inputValue(), 'An unsaved edit.', 'unsaved edits survive changing internal tabs');
      await page.evaluate(() => { (window as any).active = 'parent'; (window as any).emit('CHAT_SWITCHED'); });
      await page.getByRole('heading', { name: 'The quiet things', exact: true }).waitFor();
      await page.evaluate(id => { (window as any).active = id; (window as any).emit('CHAT_SWITCHED'); }, child);
      await page.getByRole('textbox', { name: 'Where we left off', exact: true }).waitFor();
      assert.equal(await page.getByRole('textbox', { name: 'Where we left off', exact: true }).inputValue(), 'An unsaved edit.', 'unsaved edits survive switching chats');
      await page.evaluate(() => (window as any).dispose());
      assert.equal(await page.locator('.sk-root').count(), 0); assert.equal(await page.locator('#composer button').count(), 0); assert.deepEqual(errors, []);
      console.log(JSON.stringify({ width, mobile: width === 390, theme: !!process.env.THEME_CSS, savesAcrossReload: true, reviewsBeforeSaving: true, earlyBranchIsolated: true, plansSeparate: true, historyReadable: true, preferencesPersist: true, unsavedDraftRetained: true, noOverflow: true, cleanTeardown: true }));
    } finally { await page.close(); }
  }
} finally { await browser.close(); await server.stop(true); }
