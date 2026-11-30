// Scenario: edge states for the three buyer elements.
// Run:  node dev/tools/shot.mjs "http://localhost:5188/dev/harness/index.html?page=portfolio&role=approved&run=a-states.mjs" out.png --eval="window.__a"
export default async function (h) {
    const out = { checks: [], failed: [] };
    const check = (name, ok, extra) => { out.checks.push(name); if (!ok) out.failed.push(name + (extra !== undefined ? ' => ' + JSON.stringify(extra) : '')); };

    // log every rpc call the elements make
    const log = (window.__rpcLog = []);
    let beforeCall = null;
    const orig = EventTarget.prototype.dispatchEvent;
    EventTarget.prototype.dispatchEvent = function (ev) {
        if (ev && ev.type === 'rpc') { log.push(ev.detail.method); if (beforeCall) beforeCall(ev.detail.method); }
        return orig.call(this, ev);
    };
    const settle = async (ms = 700) => { await h.wait(ms); };
    const go = async (page, role, sku) => {
        log.length = 0;
        await h.setRole(role, { silent: true });
        h.state.page = page; h.state.query = sku ? { sku } : {};
        await h.mount();
        await settle();
    };
    const text = () => h.root().textContent.replace(/\s+/g, ' ');
    // approved people land on the welcome screen first; this clicks "Enter Private Portfolio" when it is showing
    const enter = async (root) => { const b = (root || h.root()).querySelector('[data-act=enter]'); if (b) { b.click(); await h.wait(250); } };
    const db = globalThis.__db;

    // ---- hidden / unknown SKUs -> friendly "isn't available", no data leaked
    await go('artwork', 'approved', 'BK0703P4');
    check('hidden artwork -> "isn\'t available"', /This artwork isn't available/.test(text()) && !/Tea Party/.test(text()), text().slice(0, 160));
    check('not-found offers a way back', !!h.q('a.btn[href="/private-portfolio"]'));
    await go('artwork', 'approved', 'BK0704P1');
    check('artwork inside a hidden collection -> not available', /isn't available/.test(text()));
    await go('collection', 'approved', 'BK0704C1');
    check('hidden collection -> not available', /This collection isn't available/.test(text()) && !/Hidden Collection/.test(text()));
    await go('artwork', 'approved', '../etc/passwd');
    check('malformed SKU -> not available', /isn't available/.test(text()));
    await go('collection', 'approved', '');
    check('missing ?sku -> not available', /isn't available/.test(text()));

    // ---- direct URL for people without access: gate, and NO data call is made
    for (const role of ['visitor', 'member', 'requested', 'rejected']) {
        await go('artwork', role, 'BK0701P1');
        const dataCalls = log.filter(m => !['getAccessState', 'requestAccess'].includes(m));
        check('direct artwork URL as ' + role + ': landing shown, no data call', !!h.q('.landing') && !h.q('.gal') && dataCalls.length === 0, { calls: log });
        check('direct URL as ' + role + ': nothing of the artwork in the DOM', !/Midnight Peony|Velvet Hour/.test(text()));
    }
    await go('collection', 'visitor', 'BK0701C1');
    check('direct collection URL as visitor: sign-up and log-in buttons', !!h.q('[data-act=signup]') && !!h.q('[data-act=login]'));
    check('visitor swatches use only the inlined teasers (no network images)', h.qa('.archive-rail.is-veiled .mini-swatch__img').length === 5 && h.qa('.archive-rail.is-veiled .mini-swatch__img').every(s => /^background-image:\s*url\(data:image\/webp/.test(s.getAttribute('style') || '') || /gradient/.test(s.getAttribute('style') || '')) && !h.qa('img').length);

    // ---- the landing for each kind of person (as in the prototype)
    await go('portfolio', 'visitor');
    check('visitor: two columns, request + sign in, veiled rail, public counts only', !!h.q('.access') && /New to BK PATTERNS\?/.test(text()) && /Already have portfolio access\?/.test(text()) && !!h.q('[data-act=signup]') && !!h.q('[data-act=login]') && /11 original designs in 3 collections, across Fashion and Lifestyle & Home/.test(text()), text().slice(0, 260));
    check('visitor: no titles, SKUs or network images anywhere', !/Velvet Hour|Quiet House|BK07\d\d[CP]\d/.test(text()) && !h.qa('img').length);
    await go('portfolio', 'member');
    check('member (never asked): card with the steps and the request form', !!h.q('.status-card') && h.q('.steps-line .is-now b').textContent === 'Request access' && !!h.q('form[data-form=access]') && h.q('#state-title').textContent === 'Access request to Portfolio' && /doesn't have portfolio access yet/.test(text()));
    await go('portfolio', 'requested');
    check('requested: being reviewed, request date, step 2 is current', /Your access request is being reviewed/.test(text()) && h.q('.steps-line .is-done b').textContent === 'Request received' && h.q('.steps-line .is-now b').textContent === 'Under review' && /20[0-9]{2}/.test(h.q('.steps-line .is-done span:last-child').textContent), text().slice(0, 300));
    check('requested: can contact the studio (mailto) and log out', !!h.q('a[href^="mailto:"]') && !!h.q('[data-act=logout]'));
    await go('portfolio', 'rejected');
    check('rejected: polite message and a way to contact the studio', /earlier request wasn't approved/.test(text()) && !!h.q('a[href^="mailto:"]'));

    // ---- login events from the gate
    await go('collection', 'visitor', 'BK0701C1');
    let loginDetail = null;
    h.state.el.addEventListener('login', e => { loginDetail = e.detail; });
    h.click('[data-act=signup]');
    check('"Create an account" fires login {mode:signup}', loginDetail && loginDetail.mode === 'signup', loginDetail);
    await settle(900);
    check('after login the element reloads on its own (session attribute) and shows the request form', !!h.q('form[data-form=access]'), text().slice(0, 100));

    // ---- access revoked in the middle of a session -> data call says NO_ACCESS -> gate
    await go('portfolio', 'approved');
    check('approved: the welcome screen comes first (name, company, five real swatches, no listing yet)', /Welcome back, Demo Buyer/.test(text()) && /Demo Co/.test(text()) && h.qa('.archive-rail:not(.is-veiled) .mini-swatch').length === 5 && !h.qa('.crow').length, text().slice(0, 200));
    check('welcome swatches are the real artworks (network images), the locked ones are not', h.qa('.archive-rail:not(.is-veiled) .mini-swatch__img').every(s => /url\("?[^d]/.test(s.getAttribute('style') || '')), h.qa('.mini-swatch__img').map(s => s.getAttribute('style')));
    check('welcome shows the counts and the Enter button', /11 designs/i.test(text()) && /3 collections/i.test(text()) && !!h.q('[data-act=enter]'));
    await enter();
    check('Enter Private Portfolio opens the listing', h.qa('.crow').length === 3 && !h.q('.landing'));
    log.length = 0;
    beforeCall = m => { if (m === 'getPortfolio') { const r = db.MemberAccess.find(x => x.memberId === 'demo-member'); if (r) r.status = 'rejected'; } };
    h.state.el.setAttribute('session', 'again-' + Date.now());
    await settle(900);
    beforeCall = null;
    check('revoked mid-load: the gate replaces the data (rejected message)', /earlier request wasn't approved/.test(text()) && !h.qa('.crow').length, text().slice(0, 120));

    // ---- owner (Admin role) can preview the portfolio
    await go('portfolio', 'admin');
    await enter();
    check('site owner (Admin) sees the portfolio', h.qa('.crow').length === 3);

    // ---- nothing loads before `session`; links respect `pages`; auto-height
    const stage = document.querySelector('#stage');
    log.length = 0;
    const el = document.createElement('bk-portfolio');
    el.setAttribute('static-base', '/__media');
    el.setAttribute('pages', JSON.stringify({ portfolio: '/p', collection: '/c', artwork: '/a' }));
    stage.innerHTML = ''; stage.appendChild(el);
    await h.wait(500);
    check('element does NOT call the server before `session` is set', log.length === 0, log);
    check('shows a loading skeleton meanwhile', !!el.shadowRoot.querySelector('.sk'));
    h.state.el = el;
    await h.setRole('approved', { silent: true });
    // answer rpc like the controller does
    el.addEventListener('rpc', async e => {
        const { id, method, args } = e.detail;
        const api = await import('/src/backend/portfolio.web.js');
        const reply = await api[method](...(args || []));
        el.setAttribute('rpc-result', JSON.stringify({ id, reply }));
    });
    el.setAttribute('session', 'member');
    await h.wait(900);
    await enter(el.shadowRoot);
    check('after `session` it loads', log.includes('getAccessState') && el.shadowRoot.querySelectorAll('.crow').length === 3, log);
    check('links use the `pages` attribute', el.shadowRoot.querySelector('.crow__title a').getAttribute('href') === '/c?sku=BK0703C1', el.shadowRoot.querySelector('.crow__title a').getAttribute('href'));
    check('thumbnail links go straight to the artwork', /^\/a\?sku=BK0703P/.test(el.shadowRoot.querySelector('.tthumb').getAttribute('href')));

    // ---- navigate event + modified clicks
    const nav = [];
    el.addEventListener('navigate', e => nav.push(e.detail.url));
    const a = el.shadowRoot.querySelector('.tthumb');
    const plain = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, button: 0 });
    a.dispatchEvent(plain);
    check('plain click -> navigate event, default prevented', nav.length === 1 && /^\/a\?sku=/.test(nav[0]) && plain.defaultPrevented, nav);
    const ctrl = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, button: 0, ctrlKey: true });
    a.dispatchEvent(ctrl);
    check('ctrl-click is left to the browser (new tab)', nav.length === 1 && !ctrl.defaultPrevented);

    // ---- fixed-height box scrolls inside; auto-height grows instead
    const shell = el.shadowRoot.getElementById('shell');
    check('fixed-height box: content scrolls inside (nothing clipped)', shell.scrollHeight > shell.clientHeight + 100 && getComputedStyle(shell).overflowY === 'auto', [shell.scrollHeight, shell.clientHeight]);
    el.setAttribute('auto-height', 'true');
    await h.wait(200);
    // (the harness page forces #stage > * to height:100%, like a Wix box would; what matters is that the inner scroller stops clipping)
    check('auto-height="true": the inner scroll box becomes natural height (content is not clipped)', getComputedStyle(shell).overflowY === 'visible' && shell.getBoundingClientRect().height > stage.clientHeight + 100, [getComputedStyle(shell).overflowY, shell.getBoundingClientRect().height, stage.clientHeight]);
    el.removeAttribute('auto-height');

    EventTarget.prototype.dispatchEvent = orig;
    out.passed = out.checks.length - out.failed.length; out.total = out.checks.length;
    window.__a = out;
}
