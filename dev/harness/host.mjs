// Preview harness: mounts the real custom elements with the REAL page controllers and the REAL backend code,
// running over in-memory data (see dev/serve.mjs). URL options:
//   ?page=portfolio|collection|artwork|admin
//   &role=visitor|member|requested|approved|rejected|admin      &sku=BK0701P1      &ssr=1 (simulate the SSR race)
//   &w=1280 (stage width)  &h=800 (stage height)  &run=scenario.mjs (script in dev/harness/scenarios/)
import { initPortfolio } from '/src/public/bk/portfolio-controller.js';
import { initAdmin } from '/src/public/bk/admin-controller.js';
import { seed } from './seed.mjs';

const PAGES = {
    portfolio: { tag: 'bk-portfolio', id: 'portfolio', init: initPortfolio, path: '/private-portfolio' },
    collection: { tag: 'bk-collection', id: 'collection', init: initPortfolio, path: '/private-collection' },
    artwork: { tag: 'bk-artwork', id: 'artwork', init: initPortfolio, path: '/private-artwork' },
    admin: { tag: 'bk-admin', id: 'adminAccess', init: initAdmin, path: '/bk-admin-access' }
};
const ROLES = ['visitor', 'member', 'requested', 'approved', 'rejected', 'admin'];

const params = new URLSearchParams(location.search);
const state = { page: params.get('page') || 'portfolio', role: params.get('role') || 'visitor', query: {}, el: null };
if (params.get('sku')) state.query.sku = params.get('sku');

seed((globalThis.__db = globalThis.__db || {}));
globalThis.__bk = globalThis.__bk || { member: null, roles: [], descriptors: {} };

const $ = s => document.querySelector(s);
const stage = $('#stage');
if (params.get('w')) stage.style.width = params.get('w') + 'px';
if (params.get('h')) stage.style.height = params.get('h') + 'px';

function setRoleSync(role) {
    const db = globalThis.__db;
    state.role = role;
    db.MemberAccess = db.MemberAccess.filter(r => r.memberId !== 'demo-member');
    if (role === 'visitor') { globalThis.__bk.member = null; globalThis.__bk.roles = []; return; }
    globalThis.__bk.member = { _id: 'demo-member', loginEmail: 'demo.buyer@example.com', contactDetails: { firstName: 'Demo', lastName: 'Buyer' } };
    globalThis.__bk.roles = role === 'admin' ? [{ name: 'Admin' }] : [];
    if (role === 'requested' || role === 'approved' || role === 'rejected') {
        db.MemberAccess.push({ _id: 'demo-row', title: 'demo.buyer@example.com', memberId: 'demo-member', name: 'Demo Buyer', company: 'Demo Co', website: 'https://demo.example', message: 'Hello', status: role, joinedAt: new Date(), requestedAt: new Date() });
    }
}

function syncControls() {
    $('#page').value = state.page;
    $('#role').value = state.role;
    const u = new URL(location.href);
    u.searchParams.set('page', state.page);
    u.searchParams.set('role', state.role);
    if (state.query.sku) u.searchParams.set('sku', state.query.sku); else u.searchParams.delete('sku');
    history.replaceState(null, '', u);
}

async function mount() {
    stage.innerHTML = '';
    const def = PAGES[state.page];
    const el = document.createElement(def.tag);
    el.id = def.id;
    el.setAttribute('static-base', '/__media');
    // ?ssr=1 reproduces Wix: the server-rendered page already has session="visitor" on the element, and the page code
    // only attaches its listeners later (?ssrDelay=ms, default 1500). The element must still load.
    const ssr = params.get('ssr');
    if (ssr) el.setAttribute('session', 'visitor');
    stage.appendChild(el);
    state.el = el;
    // the same shape Velo gives page code: $w('#id') with on() and setAttribute()
    const wire = () => def.init({ setAttribute: (k, v) => el.setAttribute(k, v), on: (e, cb) => el.addEventListener(e, cb) });
    if (ssr) setTimeout(wire, Number(params.get('ssrDelay') || 1500)); else wire();
    syncControls();
}

globalThis.__harness = {
    get query() { return state.query; },
    async navigate(url) {
        const u = new URL(url, location.origin);
        const key = Object.keys(PAGES).find(k => PAGES[k].path === u.pathname);
        if (!key) { console.warn('harness: unknown page', url); return; }
        state.page = key;
        state.query = Object.fromEntries(u.searchParams.entries());
        await mount();
    },
    async setRole(role, opts = {}) { setRoleSync(role); if (!opts.silent) await mount(); else syncControls(); },
    state, mount,
    wait: ms => new Promise(r => setTimeout(r, ms)),
    root: () => state.el && state.el.shadowRoot,
    q: sel => (state.el && state.el.shadowRoot ? state.el.shadowRoot.querySelector(sel) : null),
    qa: sel => (state.el && state.el.shadowRoot ? Array.from(state.el.shadowRoot.querySelectorAll(sel)) : []),
    click: sel => { const n = globalThis.__harness.q(sel); if (!n) throw new Error('click: not found ' + sel); n.click(); }
};

$('#page').innerHTML = Object.keys(PAGES).map(k => '<option value="' + k + '">' + PAGES[k].tag + '</option>').join('');
$('#role').innerHTML = ROLES.map(r => '<option value="' + r + '">' + r + '</option>').join('');
$('#page').addEventListener('change', e => { state.page = e.target.value; if (!/^(collection|artwork)$/.test(state.page)) state.query = {}; else if (!state.query.sku) state.query.sku = state.page === 'collection' ? 'BK0701C1' : 'BK0701P1'; mount(); });
$('#role').addEventListener('change', e => { setRoleSync(e.target.value); mount(); });
$('#reset').addEventListener('click', () => { seed(globalThis.__db); setRoleSync($('#role').value); mount(); });

setRoleSync(state.role);
if ((state.page === 'collection' || state.page === 'artwork') && !state.query.sku) state.query.sku = state.page === 'collection' ? 'BK0701C1' : 'BK0701P1';
await mount();

const run = params.get('run');
if (run) {
    try { await (await import('./scenarios/' + run)).default(globalThis.__harness); }
    catch (e) { console.error('scenario failed:', e); document.title = 'SCENARIO FAILED: ' + e.message; }
}
document.documentElement.setAttribute('data-harness-ready', '1');
