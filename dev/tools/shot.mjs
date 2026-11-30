// Drive headless Edge/Chrome over the DevTools protocol: load a URL, wait for the harness, optionally run JS,
// print console errors / failed requests, save a screenshot.
//   node dev/tools/shot.mjs "<url>" out.png [--w=1280] [--h=900] [--eval="js expression"] [--eval-file=file.js]
//                                          [--wait=600] [--shot-after-eval] [--selector=css] [--no-shot] [--json]
// --no-harness: for non-harness pages (e.g. the prototype): don't wait for the harness-ready flag.
// --eval / --eval-file run in the page AFTER the harness is ready (awaited); the returned value is printed.
// Use window.__harness (see dev/harness/host.mjs): h.q(sel), h.qa(sel), h.click(sel), h.wait(ms), h.root().
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const url = args.find(a => !a.startsWith('--') && /^(https?|file):/.test(a));
const out = args.find(a => !a.startsWith('--') && !/^(https?|file):/.test(a));
const opt = (name, d) => { const a = args.find(x => x.startsWith('--' + name + '=')); return a ? a.slice(name.length + 3) : d; };
const flag = name => args.includes('--' + name);
if (!url) { console.error('usage: node dev/tools/shot.mjs <url> [out.png] [--w= --h= --eval= --eval-file= --wait=]'); process.exit(2); }

const W = Number(opt('w', 1280));
const H = Number(opt('h', 900));
const PORT = 9300 + Math.floor(Math.random() * 500);
const BROWSERS = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'
];
const exe = BROWSERS.find(p => fs.existsSync(p));
if (!exe) { console.error('No Edge/Chrome found'); process.exit(2); }

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-shot-'));
const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + profile, '--window-size=' + W + ',' + H, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const cleanup = () => { try { proc.kill(); } catch (e) { /* gone */ } setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* locked */ } }, 800); };
process.on('exit', cleanup);

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getTarget() {
    for (let i = 0; i < 60; i++) {
        try {
            const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
            const page = list.find(t => t.type === 'page');
            if (page) return page;
        } catch (e) { /* not up yet */ }
        await sleep(250);
    }
    throw new Error('browser did not start');
}

const target = await getTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0;
const pending = new Map();
const logs = [];
const failed = [];
ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); return; }
    if (m.method === 'Runtime.consoleAPICalled') {
        const t = m.params.type;
        if (['error', 'warning', 'assert'].includes(t)) logs.push(t.toUpperCase() + ': ' + m.params.args.map(a => a.value !== undefined ? String(a.value) : (a.description || a.type)).join(' ').slice(0, 400));
    } else if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        logs.push('EXCEPTION: ' + ((d.exception && (d.exception.description || d.exception.value)) || d.text).toString().slice(0, 500));
    } else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) {
        failed.push(m.params.response.status + ' ' + m.params.response.url);
    } else if (m.method === 'Network.loadingFailed' && !m.params.canceled) {
        failed.push('FAILED ' + (m.params.errorText || '') + ' ' + m.params.requestId);
    }
};
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
    return r.result.value;
};

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 700 });
await send('Page.navigate', { url });
let ready = false;
if (flag('no-harness')) { ready = true; await sleep(1500); }
for (let i = 0; i < 80 && !ready; i++) { await sleep(250); try { ready = await evaluate('document.documentElement.getAttribute("data-harness-ready") === "1"'); } catch (e) { /* loading */ } }
if (!ready) logs.push('HARNESS NOT READY after 20 s');
await sleep(Number(opt('wait', 600)));

let evalResult;
const code = opt('eval-file') ? fs.readFileSync(opt('eval-file'), 'utf8') : opt('eval');
if (code) {
    try { evalResult = await evaluate('(async () => { const h = window.__harness; ' + (/\breturn\b/.test(code) ? code : 'return (' + code + ')') + ' })()'); }
    catch (e) { logs.push('EVAL ERROR: ' + e.message.slice(0, 500)); }
    await sleep(Number(opt('wait', 600)));
}

let selectorRect = null;
if (opt('selector')) selectorRect = await evaluate('(() => { const r = (window.__harness.q(' + JSON.stringify(opt('selector')) + ') || document.querySelector(' + JSON.stringify(opt('selector')) + ') || {getBoundingClientRect: () => null}).getBoundingClientRect(); return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null; })()');

if (out && !flag('no-shot')) {
    const params = { format: 'png' };
    if (selectorRect && selectorRect.width) params.clip = { ...selectorRect, scale: 1 };
    const shot = await send('Page.captureScreenshot', params);
    fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
}

if (evalResult !== undefined) console.log(flag('json') ? JSON.stringify(evalResult) : (typeof evalResult === 'string' ? evalResult : JSON.stringify(evalResult, null, 2)));
if (logs.length) console.log('--- browser console problems:\n' + logs.join('\n'));
if (failed.length) console.log('--- failed requests:\n' + failed.join('\n'));
if (!logs.length && !failed.length) console.log('(no console problems, no failed requests)');
ws.close();
cleanup();
setTimeout(() => process.exit(0), 300);
