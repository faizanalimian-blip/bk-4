// Connects a BK custom element to the backend. Same pattern as the Heyday portal:
//   - the element asks for data by firing an "rpc" event {id, method, args}
//   - this code calls the matching web method (only names listed in `api` are allowed)
//   - the answer goes back through the "rpc-result" attribute
// The element waits for the "session" attribute before it loads anything, so this listener is always attached first.
//
// The allow-list below is only tidiness. The real protection is on the server: every web method checks the caller.
import wixLocationFrontend from 'wix-location-frontend';
import { authentication, currentMember } from 'wix-members-frontend';
import { PAGES, DEBUG } from 'public/bk/pages';

// Console helpers: every line starts with [BK] so you can filter the browser console for it.
const log = (...a) => { if (DEBUG) console.log('[BK]', ...a); };
const short = (v) => { try { const s = JSON.stringify(v); return s && s.length > 200 ? s.slice(0, 200) + '...' : s; } catch (e) { return String(v); } };

export function connect(element, api) {
    element.setAttribute('pages', JSON.stringify(PAGES));
    if (DEBUG) element.setAttribute('debug', 'true');

    // A backend method that did not load shows up here as something other than a function: the first thing to check when a
    // page says "server could not complete this request".
    const names = Object.keys(api);
    const notLoaded = names.filter(k => typeof api[k] !== 'function');
    if (notLoaded.length) console.error('[BK] these backend methods did NOT load (the backend file is probably broken or not deployed on the site):', notLoaded.join(', '));
    else log('connected;', names.length, 'backend methods loaded');

    // ?sku=BK0701P1 on the collection and artwork pages
    const sku = wixLocationFrontend.query && wixLocationFrontend.query.sku;
    if (sku) element.setAttribute('sku', String(sku));

    element.on('rpc', async (event) => {
        const { id, method, args } = event.detail || {};
        const started = Date.now();
        const SERVER_MSG = 'The server could not complete this request. Please try again, and tell the developer if it keeps happening.';
        let reply;
        if (!Object.prototype.hasOwnProperty.call(api, method)) {
            console.error('[BK] the element asked for an unknown action:', method);
            reply = { ok: false, code: 'ERROR', message: 'Unknown action.', detail: 'Unknown action "' + method + '" (the page code does not list it).' };
        } else if (typeof api[method] !== 'function') {
            console.error('[BK] backend method "' + method + '" did not load (typeof ' + typeof api[method] + ')');
            reply = { ok: false, code: 'ERROR', message: SERVER_MSG, detail: method + ': the backend method did not load. Check that the backend file deployed (Wix editor > Backend) and the site logs.' };
        } else {
            try {
                log('->', method, short(args));
                reply = await api[method](...(Array.isArray(args) ? args : []));
                log('<-', method, (reply && reply.ok ? 'ok' : 'FAILED ' + (reply && reply.code) + ' ' + (reply && reply.message)), (Date.now() - started) + 'ms');
            } catch (e) {
                // Wix rejects the call itself when the caller may not use that method (a visitor), but also when the backend
                // module cannot load at all. Only tell the person to log in if they really are logged out.
                let loggedIn = false;
                try { loggedIn = !!(await currentMember.getMember()); } catch (err) { loggedIn = false; }
                const what = (e && e.name ? e.name : 'Error') + ': ' + (e && e.message ? e.message : String(e));
                console.error('[BK] backend call threw: ' + method + ' (' + (Date.now() - started) + 'ms, logged in: ' + loggedIn + ')\n  ' + what +
                    '\n  Usual causes: the backend file failed to load on the site, or the caller is not allowed to run it.', e);
                reply = loggedIn
                    ? { ok: false, code: 'ERROR', message: SERVER_MSG, detail: method + ' threw ' + what + ' (logged in: yes). Look for [BK] lines in the browser console and the Wix site logs.' }
                    : { ok: false, code: 'NO_ACCESS', message: 'Please log in to continue.', detail: method + ' threw ' + what + ' (logged in: no).' };
            }
        }
        element.setAttribute('rpc-result', JSON.stringify({ id, reply }));
    });

    element.on('navigate', (event) => {
        const url = event.detail && event.detail.url;
        if (url) wixLocationFrontend.to(url);
    });

    // "Sign up" / "Log in" buttons inside the element open the normal Wix login popup (no members-only page needed)
    element.on('login', (event) => {
        const mode = event.detail && event.detail.mode === 'signup' ? 'signup' : 'login';
        authentication.promptLogin({ mode }).catch(() => {});
    });

    element.on('logout', () => {
        Promise.resolve(authentication.logout()).catch(() => {}).then(() => wixLocationFrontend.to(PAGES.portfolio));
    });

    authentication.onLogin(() => element.setAttribute('session', 'member-' + Date.now()));

    // The session value must be different every time. Wix renders the page on the server first, and that HTML already
    // carries session="visitor". If the browser then set the same value again, the element would treat it as "nothing
    // changed" and stay on its loading screen. A timestamp makes every set a real change.
    currentMember.getMember()
        .then(member => element.setAttribute('session', (member ? 'member-' : 'visitor-') + Date.now()))
        .catch(() => element.setAttribute('session', 'visitor-' + Date.now()));
}
