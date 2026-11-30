/*
 * BK PATTERNS: studio admin custom elements.
 *   <bk-admin>   the whole studio admin on ONE page, with three tabs:
 *                  Access       approve / reject buyers
 *                  Collections  add, edit, hide, delete collections
 *                  Artworks     add, edit, hide, take down, delete artworks (with multi-file uploads)
 *
 * One plain script, no imports. The page controller (public/bk/admin-controller.js) answers the element's "rpc" events.
 *
 * Attributes (all optional except that the controller sets "session" once its listeners are attached):
 *   session       set by the controller; the element loads nothing until it is present (a changed value reloads)
 *   rpc-result    JSON {id, reply}: the answer to an "rpc" event
 *   pages         JSON {adminAccess, portfolio, ...} page URLs
 *   static-base   base URL for Wix images   (default https://static.wixstatic.com/media)
 *   video-base    base URL for Wix videos   (default https://video.wixstatic.com/video)
 *   auto-height   "true": grow to the content instead of scrolling inside a fixed-height box
 * Events fired:   rpc {id, method, args}   navigate {url}   login {mode}
 */
(function () {
    'use strict';

    // ---------- switches ----------
    const ADD_COLOURWAY = true; // "Add colourway" shortcut (new artwork prefilled from an existing one). Confirm scope with Sohaib.

    // ---------- inlined paper textures (filled by dev/tools/inline-assets.mjs; the look is fine when empty) ----------
    const PAPER_CREAM = /*BK:PAPER_CREAM:START*/ 'data:image/webp;base64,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' /*BK:PAPER_CREAM:END*/;
    const PAPER_NAVY = /*BK:PAPER_NAVY:START*/ 'data:image/webp;base64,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' /*BK:PAPER_NAVY:END*/;

    // ---------- constants ----------
    const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Jost:wght@400;500&family=Libre+Baskerville:wght@400;700&display=swap';
    const DEFAULT_PAGES = {
        adminAccess: '/bk-admin-access',
        portfolio: '/private-portfolio', collection: '/private-collection', artwork: '/private-artwork'
    };
    const DEFAULT_STATIC_BASE = 'https://static.wixstatic.com/media';
    const DEFAULT_VIDEO_BASE = 'https://video.wixstatic.com/video';
    const DEFAULT_SUGGEST = {
        seasons: [], designTrends: [], trendingColors: [], useTags: [], mainColors: [],
        choices: { categories: ['Fashion', 'Lifestyle & Home'], sizes: ['Full', 'Midi', 'Mini'], formats: ['Vector', 'Raster'], artworkTypes: ['Seamless pattern', 'Illustration', 'Placement print'] },
        upload: { maxImageMB: 25, maxVideoMB: 500, mime: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime', 'video/webm'] }
    };
    const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const EXT_MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
    const MAX_GALLERY = 60;
    const CONCURRENCY = 3;
    const UPLOAD_HINT = 'Upload web-size previews (about 1600 px) with your watermark already applied. Never upload production files.';

    // ---------- small helpers ----------
    const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    let uidCounter = 0;
    const nextId = p => p + (++uidCounter);
    const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

    function fmtDate(iso) {
        const d = new Date(iso);
        return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    // exact local date and time, e.g. "21 Nov 2026, 14:32" (the CMS records it automatically; nobody can edit it)
    function stamp(iso) {
        const d = new Date(iso);
        if (!iso || isNaN(d.getTime())) return '';
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }
    function stampLine(o) {
        const a = stamp(o && o.added), e = stamp(o && o.edited);
        return a ? 'Added ' + a + (e && e !== a ? ' · Last edited ' + e : '') : '';
    }
    function when(iso) {
        const t = new Date(iso).getTime();
        if (!t) return '';
        const mins = Math.round((Date.now() - t) / 60000);
        if (mins < 1) return 'just now';
        if (mins < 60) return plural(mins, 'minute', 'minutes') + ' ago';
        const hrs = Math.round(mins / 60);
        if (hrs < 24) return plural(hrs, 'hour', 'hours') + ' ago';
        const days = Math.round(hrs / 24);
        return days < 30 ? plural(days, 'day', 'days') + ' ago' : fmtDate(iso);
    }

    // edit distance (case-insensitive) used for "Did you mean ...?" hints
    function lev(a, b) {
        a = String(a).toLowerCase(); b = String(b).toLowerCase();
        if (a === b) return 0;
        if (Math.abs(a.length - b.length) > 3) return 99;
        let prev = []; for (let j = 0; j <= b.length; j++) prev[j] = j;
        for (let i = 1; i <= a.length; i++) {
            const cur = [i];
            for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            prev = cur;
        }
        return prev[b.length];
    }
    // the existing value that `value` is probably a misspelling of ('' when there is none)
    function nearMatch(value, list) {
        const v = String(value || '').trim();
        if (v.length < 3 || !list || !list.length) return '';
        if (list.indexOf(v) >= 0) return '';
        const vl = v.toLowerCase();
        for (const c of list) if (c.toLowerCase() === vl) return c; // same word, different capitals
        const limit = v.length >= 7 ? 2 : 1;
        let best = '', bestD = 99;
        for (const c of list) {
            let d = lev(v, c);
            if (v.indexOf(' ') < 0 && c.indexOf(' ') > 0) { const f = lev(v, c.split(/\s+/)[0]); if (f >= 1) d = Math.min(d, f); }
            if (d >= 1 && d <= limit && d < bestD) { best = c; bestD = d; }
        }
        return best;
    }

    // ---------- media ----------
    function normItem(v) {
        if (!v) return null;
        if (typeof v === 'object') {
            const src = v.src || v.url || v.uri || '';
            if (!src) return null;
            const it = { type: v.type === 'video' || /^wix:video:|\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(src) ? 'video' : 'image', src };
            if (v.w && v.h) { it.w = +v.w; it.h = +v.h; } else { const m = dimsFromHash(src); if (m) { it.w = m.w; it.h = m.h; } }
            if (v.poster) it.poster = v.poster;
            return it;
        }
        return normItem({ src: String(v) });
    }
    function dimsFromHash(src) {
        const w = /[#&]originWidth=(\d+)/.exec(src), h = /[#&]originHeight=(\d+)/.exec(src);
        return w && h ? { w: +w[1], h: +h[1] } : null;
    }
    function mediaName(it) {
        const s = String(it.src).split('#')[0];
        let n = /^wix:(?:image|video):\/\/v1\/[^/]+\/([^/]+)/.exec(s);
        n = n ? n[1] : s.split('/').pop();
        try { n = decodeURIComponent(n); } catch (e) { /* keep as is */ }
        return n || 'file';
    }
    // a displayable URL for a stored value; images are always "fit" (never cropped)
    function mediaUrl(src, w, h, host) {
        src = String(src || '');
        const sb = (host.getAttribute('static-base') || DEFAULT_STATIC_BASE).replace(/\/$/, '');
        const vb = (host.getAttribute('video-base') || DEFAULT_VIDEO_BASE).replace(/\/$/, '');
        let m = /^wix:image:\/\/v1\/([^/#]+)\/?([^#]*)/.exec(src);
        if (m) return sb + '/' + m[1] + '/v1/fit/w_' + w + ',h_' + h + ',q_85,enc_auto/' + (m[2] || 'image');
        m = /^wix:video:\/\/v1\/([^/#]+)/.exec(src);
        if (m) return vb + '/' + m[1] + '/720p/mp4/file.mp4';
        return src;
    }
    function posterUrl(it, host) {
        const p = String(it.poster || '');
        if (!p) return '';
        if (/^(https?:|\/)/i.test(p)) return p;
        return mediaUrl('wix:image://v1/' + p + '/poster', 480, 480, host);
    }

    // ---------- icons ----------
    const IC = {
        plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', up: '<path d="M5 15l7-7 7 7"/>',
        upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', play: '<path d="M8 5l11 7-11 7z"/>',
        trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
        eyeoff: '<path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.7M6.3 7.7A17 17 0 002 12s4 7 10 7a9.5 9.5 0 004-.9"/>',
        edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
        alert: '<path d="M12 4l9 16H3L12 4zM12 10v4M12 17v.01"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
        link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1"/>',
        film: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M8 5v14M16 5v14M3 10h5M3 14h5M16 10h5M16 14h5"/>'
    };
    const icon = n => '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + IC[n] + '</svg>';

    // ---------- styles ----------
    const CSS = `
:host { display: block; width: 100%; height: 100%; --navy: #243359; --navy-deep: #1b2747; --navy-ink: #141d36; --cream: #FFFAF0; --cream-2: #f6efe1; --cream-3: #efe6d4;
  --paper-edge: #e4dccb; --grey-2: #CCC8C0; --ink: #333230; --ink-soft: #57544f; --muted: #6b6862; --gold-1: #8a6a2f; --gold-2: #e9cf7a; --gold-3: #b08a3e; --gold-line: #c3a35a;
  --gold-grad: linear-gradient(120deg, #8a6a2f 0%, #e9cf7a 48%, #b08a3e 100%); --ok: #2f6a4a; --ok-bg: #e3efe6; --warn: #8a5a17; --warn-bg: #f6ead2; --bad: #a3413a; --bad-bg: #f6e1de;
  --serif: "Libre Baskerville", Baskerville, Georgia, "Times New Roman", serif; --label: "Jost", "Futura", "Century Gothic", "Helvetica Neue", Arial, sans-serif; --ease: cubic-bezier(.2, .7, .2, 1);
  font-family: var(--serif); color: var(--ink); line-height: 1.6; }
:host([auto-height="true"]) { height: auto; }
*, *::before, *::after { box-sizing: border-box; }
button, input, select, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
[hidden] { display: none !important; }
.sr { position: absolute !important; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.shell { height: 100%; overflow-y: auto; overflow-x: hidden; background: var(--cream) ${PAPER_CREAM ? 'url("' + PAPER_CREAM + '") repeat' : ''}; background-size: 600px 600px; container-type: inline-size; container-name: shell; scroll-behavior: smooth; }
:host([auto-height="true"]) .shell { height: auto; overflow: visible; }
a { color: var(--navy); text-decoration-color: var(--gold-line); text-underline-offset: 3px; }
:focus-visible { outline: 2px solid var(--gold-3); outline-offset: 2px; }

/* top bar */
.top { position: sticky; top: 0; z-index: 30; }
.top__bar { background: var(--navy) ${PAPER_NAVY ? 'url("' + PAPER_NAVY + '")' : ''}; background-size: 400px; color: var(--cream); border-bottom: 2px solid var(--gold-3); }
.top__in { max-width: 1120px; margin: 0 auto; padding: .55rem 1.2rem; display: flex; align-items: center; gap: .6rem 1.6rem; flex-wrap: wrap; }
.brand { display: flex; align-items: baseline; gap: .7rem; white-space: nowrap; }
.brand b { font-weight: 400; letter-spacing: .22em; font-size: .95rem; background: var(--gold-grad); -webkit-background-clip: text; background-clip: text; color: transparent; }
.brand small { font-family: var(--label); font-size: .66rem; letter-spacing: .2em; text-transform: uppercase; color: rgba(255, 250, 240, .7); }
.tabs { display: flex; gap: .2rem; flex-wrap: wrap; margin-right: auto; }
.tab { position: relative; display: inline-flex; align-items: center; gap: .5rem; min-height: 44px; padding: .5rem 1rem; color: rgba(255, 250, 240, .82); text-decoration: none; font-family: var(--label); font-size: .78rem; letter-spacing: .14em; text-transform: uppercase; border-bottom: 3px solid transparent; }
.tab:hover { color: #fff; }
.tab[aria-current="page"] { color: #fff; border-bottom-color: var(--gold-2); }
.badge { min-width: 22px; height: 22px; padding: 0 .4rem; border-radius: 11px; background: var(--gold-grad); color: var(--navy-ink); font: 500 .74rem/22px var(--label); text-align: center; letter-spacing: 0; }
.viewsite { font-family: var(--label); font-size: .72rem; letter-spacing: .12em; text-transform: uppercase; color: rgba(255, 250, 240, .75); text-decoration: none; min-height: 44px; display: inline-flex; align-items: center; }
.viewsite:hover { color: #fff; }
.notice { background: var(--warn-bg); color: var(--warn); border-bottom: 1px solid #e3cf9f; font-family: var(--label); font-size: .78rem; letter-spacing: .04em; padding: .35rem 1.2rem; text-align: center; }

/* page */
.page { max-width: 1120px; margin: 0 auto; padding: 1.8rem 1.2rem 3rem; }
.page__head { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem 2rem; flex-wrap: wrap; margin-bottom: 1.4rem; }
.page__head h1 { margin: 0; font-weight: 400; font-size: clamp(1.7rem, 4cqw, 2.3rem); color: var(--navy); line-height: 1.15; }
.lede { margin: .35rem 0 0; color: var(--ink-soft); font-size: .95rem; max-width: 46rem; }
.crumb { margin-bottom: .8rem; }
.eyebrow { font-family: var(--label); font-size: .68rem; letter-spacing: .24em; text-transform: uppercase; color: var(--gold-1); }

/* buttons */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: .5rem; min-height: 46px; padding: .65rem 1.3rem; border: 1px solid var(--navy); border-radius: 2px; background: var(--navy); color: var(--cream); font-family: var(--serif); font-size: .9rem; letter-spacing: .03em; text-decoration: none; text-align: center; transition: background .2s var(--ease), box-shadow .2s var(--ease), transform .2s var(--ease); }
.btn:hover { background: var(--navy-deep); box-shadow: 0 10px 22px -14px rgba(36, 51, 89, .9); transform: translateY(-1px); }
.btn:active { transform: none; box-shadow: none; }
.btn--gold { background: var(--gold-grad); color: var(--navy-ink); border-color: var(--gold-3); }
.btn--gold:hover { background: linear-gradient(120deg, #9a7838 0%, #f0da8e 48%, #bd9747 100%); }
.btn--ghost { background: transparent; color: var(--navy); }
.btn--ghost:hover { background: rgba(36, 51, 89, .06); }
.btn--danger { background: var(--bad); border-color: var(--bad); color: #fff; }
.btn--danger:hover { background: #8b342d; }
.btn--dangerline { background: transparent; border-color: var(--bad); color: var(--bad); }
.btn--dangerline:hover { background: var(--bad-bg); }
.btn--sm { min-height: 40px; padding: .45rem 1rem; font-size: .84rem; }
.btn svg { flex: none; }
.btn[disabled], .btn[aria-disabled="true"] { opacity: .55; cursor: not-allowed; transform: none; box-shadow: none; }
.link { background: none; border: 0; padding: 0; font: inherit; color: var(--navy); text-decoration: underline; text-decoration-color: var(--gold-line); text-underline-offset: 4px; cursor: pointer; min-height: 32px; }
.link:hover { text-decoration-thickness: 2px; }

/* cards, pills, chips */
.card { background: rgba(255, 255, 255, .78); border: 1px solid var(--paper-edge); box-shadow: 0 1px 0 rgba(36, 51, 89, .05), 0 10px 24px -18px rgba(36, 51, 89, .4); }
.pill { display: inline-flex; align-items: center; gap: .35rem; padding: .18rem .7rem; border-radius: 999px; font-family: var(--label); font-size: .7rem; letter-spacing: .1em; text-transform: uppercase; white-space: nowrap; }
.pill--ok { color: var(--ok); background: var(--ok-bg); }
.pill--warn { color: var(--warn); background: var(--warn-bg); }
.pill--bad { color: var(--bad); background: var(--bad-bg); }
.pill--navy { color: var(--navy); background: #e6e9f2; }
.pill--gold { color: var(--gold-1); background: #f5ecd0; }
.chips { display: flex; flex-wrap: wrap; gap: .5rem; }
.chip { display: inline-flex; align-items: center; gap: .5rem; min-height: 42px; border: 1px solid var(--grey-2); background: transparent; border-radius: 2px; padding: .4rem 1rem; font-family: var(--serif); font-size: .86rem; color: var(--ink); transition: border-color .2s, background .2s, color .2s; }
.chip small { font-family: var(--label); font-size: .72rem; color: var(--muted); letter-spacing: .05em; }
.chip:hover { border-color: var(--navy); }
.chip[aria-pressed="true"] { background: var(--navy); border-color: var(--navy); color: var(--cream); }
.chip[aria-pressed="true"] small { color: var(--gold-2); }
.mini { display: inline-block; font-family: var(--label); font-size: .72rem; letter-spacing: .04em; color: var(--ink-soft); border: 1px solid var(--grey-2); padding: .05rem .55rem; border-radius: 999px; background: rgba(255, 255, 255, .6); }

/* tools */
.tools { display: flex; gap: .7rem 1rem; align-items: center; flex-wrap: wrap; margin: 0 0 1.1rem; }
.tools select, .tools input { min-height: 44px; border: 1px solid var(--grey-2); border-radius: 2px; background: #fffdf8; padding: .45rem .8rem; font-size: .9rem; max-width: 100%; }
.tools input[type=search] { width: 320px; max-width: 100%; }
.tools label:has(input[type=search]) { max-width: 100%; }
.tools label { display: grid; gap: .15rem; font-family: var(--label); font-size: .66rem; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-soft); }
.tools .push { margin-left: auto; }

/* list rows */
.list { display: grid; gap: .9rem; }
.row { display: grid; grid-template-columns: 112px minmax(0, 1fr) auto; gap: 1rem 1.2rem; align-items: center; padding: .85rem; }
.row__thumb { width: 112px; height: 84px; background: var(--cream-2); display: grid; place-items: center; overflow: hidden; border: 1px solid var(--paper-edge); }
.row__thumb img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
.row__thumb .none { font-family: var(--label); font-size: .66rem; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
.row__main { min-width: 0; }
.row__title { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; margin: 0 0 .15rem; font-size: 1.08rem; font-weight: 400; color: var(--navy); }
.row__sku { font-family: var(--label); font-size: .76rem; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
.row__meta { font-size: .86rem; color: var(--ink-soft); margin: .2rem 0 0; }
.row__tags { display: flex; flex-wrap: wrap; gap: .3rem; margin-top: .4rem; }
.row__actions { display: flex; flex-wrap: wrap; gap: .45rem; justify-content: flex-end; max-width: 420px; }
.row--hidden .row__thumb img { opacity: .55; }
.row--hidden .row__title { color: var(--ink-soft); }

/* empty / skeleton / banners */
.empty { text-align: center; padding: 2.6rem 1.2rem; color: var(--ink-soft); border: 1px dashed var(--grey-2); background: rgba(255, 255, 255, .5); }
.empty h2 { margin: 0 0 .4rem; font-weight: 400; color: var(--navy); font-size: 1.2rem; }
.empty p { margin: .2rem auto 1rem; max-width: 34rem; font-size: .93rem; }
.skel { display: grid; gap: .9rem; padding: 1.8rem 1.2rem; max-width: 1120px; margin: 0 auto; }
.skel i { display: block; height: 84px; background: linear-gradient(90deg, #efe6d4 25%, #f8f1e2 50%, #efe6d4 75%); background-size: 200% 100%; animation: sh 1.5s ease-in-out infinite; border: 1px solid var(--paper-edge); }
.skel i:first-child { height: 40px; width: 38%; }
@keyframes sh { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.banner { display: flex; gap: .7rem; align-items: flex-start; padding: .8rem 1rem; margin: 0 0 1rem; font-size: .9rem; border-left: 4px solid var(--gold-3); background: #fbf4df; color: var(--ink); }
.banner svg { margin-top: .2rem; flex: none; }
.banner--error { border-left-color: var(--bad); background: var(--bad-bg); color: #6c2a24; }
.banner--info { border-left-color: var(--navy); background: #e9ecf4; }
.banner .link { margin-left: .4rem; }

/* people */
.person { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 1rem 1.4rem; padding: 1rem 1.1rem; }
.person__head { display: flex; align-items: center; gap: .7rem; flex-wrap: wrap; }
.person__head h3 { margin: 0; font-size: 1.1rem; font-weight: 400; color: var(--navy); }
.person__meta { margin: .25rem 0 0; font-size: .88rem; color: var(--ink-soft); display: flex; flex-wrap: wrap; gap: .1rem .9rem; }
.person__msg { margin: .6rem 0 0; padding: .5rem .8rem; border-left: 3px solid var(--gold-line); background: rgba(255, 255, 255, .6); font-size: .9rem; font-style: italic; white-space: pre-wrap; overflow-wrap: anywhere; }
.person__reason { margin: .55rem 0 0; font-size: .9rem; color: var(--bad); overflow-wrap: anywhere; white-space: pre-wrap; }
.person__reason b { font-family: var(--label); font-size: .72rem; letter-spacing: .12em; text-transform: uppercase; }
.row__stamp { font-size: .78rem; color: var(--muted); }
.person__dates { margin-top: .55rem; font-family: var(--label); font-size: .74rem; letter-spacing: .06em; color: var(--muted); }
.person__actions { display: flex; flex-direction: column; gap: .5rem; align-items: stretch; min-width: 150px; }
.notes { margin-top: .6rem; font-size: .88rem; }
.notes summary { cursor: pointer; font-family: var(--label); font-size: .72rem; letter-spacing: .14em; text-transform: uppercase; color: var(--ink-soft); min-height: 32px; display: flex; align-items: center; }
.notes textarea { width: 100%; min-height: 70px; margin-top: .4rem; border: 1px solid var(--grey-2); background: #fffdf8; padding: .5rem .7rem; border-radius: 2px; resize: vertical; }
.notes .btn { margin-top: .4rem; }

/* forms */
.form { display: grid; gap: 1.4rem; }
fieldset.group { border: 1px solid var(--paper-edge); background: rgba(255, 255, 255, .62); margin: 0; padding: 1.1rem 1.2rem 1.3rem; min-width: 0; }
fieldset.group > legend { padding: 0 .6rem; font-family: var(--label); font-size: .74rem; letter-spacing: .2em; text-transform: uppercase; color: var(--gold-1); }
.grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 1.2rem; }
.field { display: grid; gap: .35rem; align-content: start; min-width: 0; }
.field--full { grid-column: 1 / -1; }
.field > label, .field > .lbl { font-family: var(--label); font-size: .72rem; letter-spacing: .15em; text-transform: uppercase; color: var(--ink-soft); }
.field > label i, .field > .lbl i { font-style: normal; color: var(--bad); }
.field input[type=text], .field input[type=search], .field select, .field textarea { width: 100%; border: 1px solid var(--grey-2); background: #fffdf8; border-radius: 2px; padding: .65rem .8rem; font-size: .95rem; min-height: 46px; }
.field textarea { min-height: 110px; resize: vertical; }
.field input:focus, .field select:focus, .field textarea:focus { outline: 2px solid var(--gold-3); outline-offset: 0; border-color: var(--gold-3); }
.field [aria-invalid="true"] { border-color: var(--bad); }
.field .help { font-size: .8rem; color: var(--muted); }
.err { font-size: .82rem; color: var(--bad); }
.err:empty { display: none; }
.live { font-size: .82rem; min-height: 1.2em; color: var(--muted); }
.live--ok { color: var(--ok); } .live--bad { color: var(--bad); } .live--warn { color: var(--warn); }
.hint { font-size: .84rem; color: var(--warn); background: var(--warn-bg); padding: .3rem .6rem; display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; }
.hint .link { min-height: 28px; font-weight: 700; }
.switch { display: inline-flex; align-items: center; gap: .8rem; min-height: 46px; cursor: pointer; }
.switch input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.switch .knob { position: relative; width: 48px; height: 28px; border-radius: 14px; background: var(--grey-2); transition: background .2s; flex: none; }
.switch .knob::after { content: ""; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .3); transition: transform .2s var(--ease); }
.switch input:checked + .knob { background: var(--ok); }
.switch input:checked + .knob::after { transform: translateX(20px); }
.switch input:focus-visible + .knob { outline: 2px solid var(--gold-3); outline-offset: 2px; }
.switch .txt { font-size: .93rem; }
.savebar { position: sticky; bottom: 0; z-index: 12; display: flex; gap: .8rem; justify-content: flex-end; align-items: center; flex-wrap: wrap; padding: .8rem 1.2rem; margin: 1.6rem -1.2rem -3rem; background: rgba(255, 250, 240, .96); border-top: 1px solid var(--paper-edge); backdrop-filter: blur(4px); }
.savebar .note { margin-right: auto; font-size: .84rem; color: var(--muted); }

/* media field */
.mf { display: grid; gap: .7rem; }
.mf-drop { display: flex; align-items: center; gap: .9rem 1.2rem; flex-wrap: wrap; border: 2px dashed var(--grey-2); background: rgba(255, 253, 248, .8); padding: .9rem 1rem; transition: border-color .2s, background .2s; }
.mf-drop.is-over { border-color: var(--gold-3); background: #fbf4df; }
.mf-drop .sub { font-size: .84rem; color: var(--ink-soft); }
.mf-file { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.mf-msgs { list-style: none; margin: 0; padding: 0; display: grid; gap: .35rem; }
.mf-msgs li { display: flex; gap: .6rem; align-items: center; background: var(--bad-bg); color: #6c2a24; font-size: .84rem; padding: .35rem .6rem; }
.mf-msgs li button { margin-left: auto; background: none; border: 0; color: inherit; min-width: 32px; min-height: 32px; }
.mf-tiles { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: .8rem; align-items: start; }
.mf--single .mf-tiles { grid-template-columns: minmax(150px, 220px); }
.tile { position: relative; background: #fff; border: 1px solid var(--paper-edge); display: grid; gap: 0; }
.tile.is-drag { opacity: .45; }
.tile.is-over { outline: 2px dashed var(--gold-3); outline-offset: 2px; }
.tile__media { position: relative; background: var(--cream-2); display: grid; place-items: center; min-height: 80px; overflow: hidden; cursor: grab; }
.tile__media img, .tile__media video { display: block; width: 100%; height: auto; object-fit: contain; background: transparent; }
.tile__media.has-ratio { min-height: 0; width: 100%; }
.tile__media.has-ratio img, .tile__media.has-ratio video { height: 100%; }
.tile, .tile__media, .tile__body { min-width: 0; }
.tile__media .playbadge { position: absolute; right: .4rem; bottom: .4rem; width: 30px; height: 30px; border-radius: 50%; background: rgba(20, 29, 54, .78); color: #fff; display: grid; place-items: center; }
.tile__media .vidfallback { display: grid; place-items: center; gap: .3rem; padding: 1.4rem .6rem; aspect-ratio: 16 / 9; width: 100%; background: var(--navy-ink); color: var(--cream); font-family: var(--label); font-size: .7rem; letter-spacing: .12em; text-transform: uppercase; }
.tile__pos { position: absolute; left: .35rem; top: .35rem; min-width: 24px; height: 24px; padding: 0 .35rem; border-radius: 12px; background: rgba(20, 29, 54, .8); color: #fff; font: 500 .72rem/24px var(--label); text-align: center; }
.tile__body { padding: .35rem .45rem .45rem; display: grid; gap: .3rem; }
.tile__name { font-size: .74rem; color: var(--ink-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--label); letter-spacing: .02em; }
.tile__ctl { display: flex; gap: .25rem; align-items: center; }
.tile__ctl button { min-width: 38px; min-height: 38px; display: grid; place-items: center; border: 1px solid var(--grey-2); background: #fffdf8; border-radius: 2px; padding: 0; color: var(--navy); }
.tile__ctl button:hover:not([disabled]) { border-color: var(--navy); }
.tile__ctl button[disabled] { opacity: .35; cursor: not-allowed; }
.tile__ctl .grow { flex: 1; }
.tile__ctl .del { color: var(--bad); }
.tile__ctl .del:hover { background: var(--bad-bg); border-color: var(--bad); }
.tile__state { font-size: .76rem; color: var(--ink-soft); }
.tile--error .tile__state { color: var(--bad); }
.bar { height: 6px; background: var(--cream-3); overflow: hidden; border-radius: 3px; }
.bar > i { display: block; height: 100%; width: 0; background: var(--gold-grad); transition: width .15s linear; }
.bar--wait > i { width: 40% !important; animation: slide 1.1s ease-in-out infinite alternate; }
@keyframes slide { from { margin-left: 0; } to { margin-left: 60%; } }
.tile__over { position: absolute; inset: 0; background: rgba(255, 250, 240, .72); display: grid; place-items: center; font-family: var(--label); font-size: .74rem; letter-spacing: .12em; text-transform: uppercase; color: var(--navy); }
.mf-count { font-size: .82rem; color: var(--muted); }
.mf-msgs:empty, .mf-tiles:empty, .mf-count:empty { display: none; }

/* tags field */
.tf { display: flex; flex-wrap: wrap; gap: .4rem; align-items: center; border: 1px solid var(--grey-2); background: #fffdf8; border-radius: 2px; padding: .35rem .5rem; min-height: 48px; }
.tf:focus-within { outline: 2px solid var(--gold-3); border-color: var(--gold-3); }
.tf-chip { display: inline-flex; align-items: center; gap: .2rem; background: #e6e9f2; color: var(--navy); border-radius: 999px; padding: .1rem .2rem .1rem .75rem; font-size: .86rem; }
.tf-chip button { background: none; border: 0; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; color: var(--navy); padding: 0; }
.tf-chip button:hover { background: rgba(36, 51, 89, .15); }
.tf input { flex: 1; min-width: 9rem; border: 0 !important; background: transparent !important; outline: none !important; min-height: 36px !important; padding: .2rem .3rem !important; font-size: .95rem; }
.tfhints { display: grid; gap: .3rem; }

/* dialog + toast */
.layer { position: fixed; inset: 0; z-index: 400; display: none; align-items: center; justify-content: center; padding: 1rem; }
.layer.open { display: flex; }
.scrim { position: absolute; inset: 0; background: rgba(20, 29, 54, .55); backdrop-filter: blur(2px); }
.dlg { position: relative; width: min(520px, 100%); max-height: calc(100vh - 2rem); overflow: auto; background: var(--cream) ${PAPER_CREAM ? 'url("' + PAPER_CREAM + '")' : ''}; background-size: 600px; padding: 1.6rem 1.6rem 1.3rem; box-shadow: 0 40px 80px -30px rgba(0, 0, 0, .55); border-top: 4px solid var(--gold-3); }
.dlg h2 { margin: 0 0 .6rem; font-weight: 400; font-size: 1.3rem; color: var(--navy); }
.dlg-body { font-size: .95rem; color: var(--ink-soft); }
.dlg-body p { margin: 0 0 .7rem; }
.dlg-body .tip { background: #fbf4df; padding: .5rem .7rem; border-left: 3px solid var(--gold-3); }
.dlg-foot { display: flex; gap: .6rem; justify-content: flex-end; flex-wrap: wrap; margin-top: 1rem; }
.toast { position: fixed; left: 1.2rem; bottom: 1.2rem; z-index: 500; display: flex; gap: .7rem; align-items: center; max-width: min(92vw, 540px); background: var(--navy-ink); color: var(--cream); padding: .75rem 1rem; border-radius: 3px; font-size: .9rem; box-shadow: 0 20px 40px -20px rgba(0, 0, 0, .6); opacity: 0; transform: translateY(16px); pointer-events: none; transition: opacity .25s var(--ease), transform .25s var(--ease); }
.toast.show { opacity: 1; transform: none; pointer-events: auto; }
.toast::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--gold-2); flex: none; }
.toast--error::before { background: #ff8f84; }
.toast button { background: none; border: 1px solid rgba(255, 250, 240, .5); color: var(--cream); padding: .25rem .8rem; border-radius: 2px; min-height: 34px; }
.toast button:hover { background: rgba(255, 250, 240, .12); }

/* narrow boxes (phones, narrow Wix elements) */
@container shell (max-width: 760px) {
  .row { grid-template-columns: 84px minmax(0, 1fr); }
  .row__thumb { width: 84px; height: 66px; }
  .row__actions { grid-column: 1 / -1; justify-content: flex-start; max-width: none; }
  .person { grid-template-columns: minmax(0, 1fr); }
  .person__actions { flex-direction: row; flex-wrap: wrap; min-width: 0; }
  .person__actions .btn { flex: 1 1 140px; }
  .grid2 { grid-template-columns: minmax(0, 1fr); }
  .brand small { display: none; }
  .tools .push { margin-left: 0; }
  .viewsite { display: none; }
}
@container shell (max-width: 480px) {
  .page { padding: 1.2rem .9rem 3rem; }
  .savebar { margin-left: -.9rem; margin-right: -.9rem; padding: .7rem .9rem; }
  .savebar .btn { flex: 1 1 130px; }
  .mf-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mf--single .mf-tiles { grid-template-columns: minmax(0, 220px); }
  .tab { padding: .5rem .6rem; letter-spacing: .08em; }
}
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; } }
`;

    function ensureFonts() {
        if (document.querySelector('link[data-bk-fonts]')) return;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = FONT_HREF;
        link.setAttribute('data-bk-fonts', '');
        document.head.appendChild(link);
    }

    function putFile(url, file, mime, onProgress, hold) {
        return new Promise((resolve, reject) => {
            const x = new XMLHttpRequest();
            hold.xhr = x;
            x.open('PUT', url);
            x.setRequestHeader('Content-Type', mime);
            x.upload.onprogress = e => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
            x.onload = () => {
                if (x.status >= 200 && x.status < 300) {
                    try { resolve(JSON.parse(x.responseText)); } catch (e) { reject(new Error('The upload service gave an unexpected answer.')); }
                } else reject(new Error('The upload was refused (' + x.status + '). Please try again.'));
            };
            x.onerror = () => reject(new Error('Network problem while uploading. Please check your connection and try again.'));
            x.onabort = () => reject(new Error('cancelled'));
            x.send(file);
        });
    }

    // =====================================================================
    // MediaField: multi-file uploader + gallery editor (real aspect ratios, reorder, remove with undo)
    // =====================================================================
    class MediaField {
        constructor(owner, opts) {
            this.o = owner;
            this.opts = Object.assign({ multi: true, video: true, max: MAX_GALLERY, name: '', label: '', onChange: null }, opts);
            this.id = nextId('mf');
            this.slots = [];
            this.msgs = [];
            this.active = 0;
            this.dragUid = '';
            const accept = this.opts.video ? DEFAULT_SUGGEST.upload.mime.join(',') : IMAGE_MIME.join(',');
            this.el = document.createElement('div');
            this.el.className = 'mf' + (this.opts.multi ? '' : ' mf--single');
            this.el.innerHTML =
                '<div class="mf-drop" data-mf-drop>' +
                '<button type="button" class="btn btn--ghost btn--sm" data-mf="choose" aria-describedby="' + this.id + '-help">' + icon('upload') + '<span data-mf-label></span></button>' +
                '<input class="mf-file" type="file" tabindex="-1" aria-hidden="true" ' + (this.opts.multi ? 'multiple ' : '') + 'accept="' + accept + '">' +
                '<span class="sub" id="' + this.id + '-help">or drop ' + (this.opts.multi ? 'files' : 'an image') + ' here. ' + (this.opts.video ? 'Images and videos.' : 'Images only.') + '</span>' +
                '</div><ul class="mf-msgs" data-mf-msgs></ul><ul class="mf-tiles" data-mf-tiles></ul><div class="mf-count" data-mf-count aria-live="polite"></div>';
            this.$drop = this.el.querySelector('[data-mf-drop]');
            this.$input = this.el.querySelector('input[type=file]');
            this.$msgs = this.el.querySelector('[data-mf-msgs]');
            this.$tiles = this.el.querySelector('[data-mf-tiles]');
            this.$count = this.el.querySelector('[data-mf-count]');
            this.$label = this.el.querySelector('[data-mf-label]');
            this.$input.addEventListener('change', () => { const f = Array.from(this.$input.files || []); this.$input.value = ''; if (f.length) this.addFiles(f); });
            this.el.addEventListener('click', e => this.onClick(e));
            this.el.addEventListener('dragstart', e => this.onDragStart(e));
            this.el.addEventListener('dragover', e => this.onDragOver(e));
            this.el.addEventListener('dragleave', e => { if (!this.el.contains(e.relatedTarget)) this.$drop.classList.remove('is-over'); });
            this.el.addEventListener('drop', e => this.onDrop(e));
            this.el.addEventListener('dragend', () => this.clearDrag());
            // a video that can't show a preview frame falls back to the "Video" tile underneath (no inline handlers)
            this.el.addEventListener('error', e => { if (e.target && e.target.tagName === 'VIDEO') e.target.remove(); }, true);
            this.renderTiles();
        }

        limits() { return (this.o.sg && this.o.sg.upload) || DEFAULT_SUGGEST.upload; }
        label() { return this.opts.label || 'file'; }

        setValue(v) {
            this.slots.forEach(s => this.revoke(s));
            const arr = (Array.isArray(v) ? v : (v ? [v] : [])).map(normItem).filter(Boolean);
            this.slots = arr.map(it => ({ uid: nextId('s'), status: 'done', item: it, name: mediaName(it) }));
            this.renderTiles();
        }
        getValue() {
            const items = this.slots.filter(s => s.status === 'done').map(s => {
                const it = { type: s.item.type, src: s.item.src };
                if (s.item.w && s.item.h) { it.w = s.item.w; it.h = s.item.h; }
                if (s.item.poster) it.poster = s.item.poster;
                return it;
            });
            return this.opts.multi ? items : (items[0] || null);
        }
        busy() { return this.slots.some(s => s.status === 'queued' || s.status === 'uploading' || s.status === 'processing'); }
        focus() { const b = this.el.querySelector('[data-mf="choose"]'); if (b) b.focus(); }
        revoke(s) { if (s.preview) { try { URL.revokeObjectURL(s.preview); } catch (e) { /* ignore */ } s.preview = ''; } }
        changed() { this.o.clearFieldError(this.opts.name); if (this.opts.onChange) this.opts.onChange(); }

        // ----- adding files -----
        addFiles(files) {
            const lim = this.limits();
            const allowed = this.opts.video ? lim.mime : lim.mime.filter(m => m.indexOf('image/') === 0);
            const msgs = [];
            let ok = [];
            files.forEach(f => {
                const ext = (f.name.split('.').pop() || '').toLowerCase();
                const mime = f.type || EXT_MIME[ext] || '';
                if (allowed.indexOf(mime) < 0) {
                    msgs.push('“' + f.name + '” can’t be used here. Use ' + (this.opts.video ? 'JPG, PNG, WebP, GIF, MP4, MOV or WebM files.' : 'JPG, PNG, WebP or GIF images.'));
                    return;
                }
                const isVid = mime.indexOf('video/') === 0;
                const maxMB = isVid ? lim.maxVideoMB : lim.maxImageMB;
                if (f.size > maxMB * 1048576) {
                    msgs.push('“' + f.name + '” is too large (' + (f.size / 1048576).toFixed(1) + ' MB; the limit is ' + maxMB + ' MB).');
                    return;
                }
                ok.push({ file: f, mime });
            });
            if (!this.opts.multi) {
                if (ok.length > 1) { msgs.push('Only one image fits here, so the first file was used.'); ok = ok.slice(0, 1); }
            } else {
                const room = Math.max(0, this.opts.max - this.slots.length);
                if (ok.length > room) { msgs.push('Only ' + room + ' more can be added here (limit ' + this.opts.max + '). The rest were skipped.'); ok = ok.slice(0, room); }
            }
            this.msgs = msgs;
            if (!this.opts.multi && ok.length) {
                const prev = this.slots[0];
                if (prev && (prev.status === 'uploading' || prev.status === 'processing' || prev.status === 'queued')) this.cancel(prev);
                const keep = prev && prev.status === 'done' ? prev : (prev && prev.replaces) || null;
                this.slots = [];
                const s = this.makeSlot(ok[0]);
                s.replaces = keep;
                this.slots = [s];
            } else {
                ok.forEach(x => this.slots.push(this.makeSlot(x)));
            }
            this.renderMsgs();
            this.renderTiles();
            this.changed();
            this.pump();
        }
        makeSlot(x) {
            const isImg = x.mime.indexOf('image/') === 0;
            let preview = '';
            if (isImg) { try { preview = URL.createObjectURL(x.file); } catch (e) { preview = ''; } }
            return { uid: nextId('s'), status: 'queued', file: x.file, mime: x.mime, name: x.file.name, progress: 0, preview, error: '' };
        }

        // ----- upload queue (3 at a time; the slot order is the order of selection) -----
        pump() {
            while (this.active < CONCURRENCY) {
                const s = this.slots.find(x => x.status === 'queued');
                if (!s) break;
                this.active += 1;
                this.run(s).catch(() => { /* handled inside */ }).then(() => { this.active -= 1; this.pump(); });
            }
        }
        async run(s) {
            try {
                s.status = 'uploading'; s.progress = 0; s.error = '';
                this.patch(s);
                const r = await this.o.call('getUploadUrl', { fileName: s.name, mimeType: s.mime, size: s.file.size });
                if (s.cancelled) return;
                if (!r.ok) throw new Error(r.message || 'Could not start the upload.');
                const base = r.data.uploadUrl;
                const url = base + (base.indexOf('?') >= 0 ? '&' : '?') + 'filename=' + encodeURIComponent(s.name);
                const res = await putFile(url, s.file, s.mime, p => { s.progress = p; this.patchProgress(s); }, s);
                if (s.cancelled) return;
                const f = res && res.file;
                const fid = f && (f.id || f._id); // REST answers "id", the SDK descriptor says "_id": accept both
                if (!fid) throw new Error('The upload service gave an unexpected answer.');
                const kind = String(f.mediaType || '').toUpperCase();
                let item = null;
                if (kind === 'IMAGE' && String(f.operationStatus || 'READY').toUpperCase() === 'READY') {
                    const im = (f.media && f.media.image && (f.media.image.image || f.media.image)) || {};
                    const w = +im.width || 0, h = +im.height || 0;
                    item = { type: 'image', src: 'wix:image://v1/' + fid + '/' + encodeURIComponent(f.displayName || s.name) + (w && h ? '#originWidth=' + w + '&originHeight=' + h : '') };
                    if (w && h) { item.w = w; item.h = h; }
                } else {
                    item = await this.waitUntilReady(s, fid);
                    if (s.cancelled) return;
                }
                s.item = item; s.status = 'done'; s.progress = 1;
                this.revoke(s);
                this.afterDone(s); // keeps the file name the owner chose
            } catch (e) {
                if (s.cancelled || (e && e.message === 'cancelled')) return;
                s.status = 'error';
                s.error = (e && e.message) || 'Upload failed.';
                this.patch(s);
                this.changed();
            }
        }
        async waitUntilReady(s, fileId) {
            s.status = 'processing';
            this.patch(s);
            const t0 = Date.now();
            while (Date.now() - t0 < 120000) {
                if (s.cancelled) return null;
                const r = await this.o.call('getFileInfo', fileId);
                if (r.ok && r.data.status === 'READY') {
                    const d = r.data;
                    if (d.type === 'other' || !d.src) throw new Error('This kind of file can’t be used here.');
                    const it = { type: d.type, src: d.src };
                    if (d.w && d.h) { it.w = d.w; it.h = d.h; }
                    if (d.poster) it.poster = d.poster;
                    return it;
                }
                if (r.ok && r.data.status === 'FAILED') throw new Error('Wix could not process this file. Try a different file.');
                if (!r.ok && r.code !== 'TIMEOUT' && r.code !== 'ERROR') throw new Error(r.message || 'Could not check the file.');
                await sleep(1500);
            }
            throw new Error('Processing is taking too long. Please try again.');
        }
        afterDone(s) {
            this.patch(s);
            this.renderCount();
            if (!this.busy()) this.o.announce(this.opts.multi ? 'All files are uploaded.' : 'Image uploaded.');
            this.changed();
        }

        cancel(s) {
            s.cancelled = true;
            if (s.xhr) { try { s.xhr.abort(); } catch (e) { /* ignore */ } }
            this.revoke(s);
        }

        // ----- clicks -----
        onClick(e) {
            const b = e.target.closest('[data-mf]');
            if (!b) return;
            const act = b.getAttribute('data-mf');
            const uid = b.getAttribute('data-uid');
            if (act === 'choose') { this.$input.click(); return; }
            if (act === 'dismiss') { this.msgs.splice(+b.getAttribute('data-i'), 1); this.renderMsgs(); return; }
            const s = this.slots.find(x => x.uid === uid);
            if (!s) return;
            if (act === 'earlier') this.move(uid, -1);
            else if (act === 'later') this.move(uid, 1);
            else if (act === 'remove' || act === 'cancel') this.remove(uid);
            else if (act === 'retry') { s.status = 'queued'; s.error = ''; s.cancelled = false; this.patch(s); this.pump(); }
        }

        move(uid, dir) {
            const i = this.slots.findIndex(x => x.uid === uid), j = i + dir;
            if (i < 0 || j < 0 || j >= this.slots.length) return;
            const t = this.slots[i]; this.slots[i] = this.slots[j]; this.slots[j] = t;
            this.renderTiles();
            const want = dir < 0 ? 'earlier' : 'later';
            const btn = this.el.querySelector('[data-mf="' + want + '"][data-uid="' + uid + '"]:not([disabled])') || this.el.querySelector('[data-mf="' + (dir < 0 ? 'later' : 'earlier') + '"][data-uid="' + uid + '"]:not([disabled])');
            if (btn) btn.focus();
            this.o.announce('Moved “' + t.name + '” to position ' + (j + 1) + ' of ' + this.slots.length + '.');
            this.changed();
        }

        remove(uid) {
            const i = this.slots.findIndex(x => x.uid === uid);
            if (i < 0) return;
            const s = this.slots[i];
            const wasDone = s.status === 'done';
            if (!wasDone) this.cancel(s);
            this.slots.splice(i, 1);
            if (!this.opts.multi && s.replaces) this.slots = [s.replaces];
            this.renderTiles();
            this.changed();
            if (wasDone) {
                this.o.toast('“' + s.name + '” removed.', {
                    action: { label: 'Undo', fn: () => { if (this.opts.multi) this.slots.splice(Math.min(i, this.slots.length), 0, s); else this.slots = [s]; this.renderTiles(); this.changed(); this.o.announce('Restored.'); } }
                });
            }
            this.pump();
        }

        // ----- drag and drop: files into the zone, tiles to reorder -----
        hasFiles(e) { return e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0; }
        onDragStart(e) {
            const li = e.target.closest && e.target.closest('.tile');
            if (!li || li.getAttribute('draggable') !== 'true') return;
            this.dragUid = li.getAttribute('data-uid');
            li.classList.add('is-drag');
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', 'bk-tile'); } catch (err) { /* ignore */ }
        }
        onDragOver(e) {
            if (this.dragUid) {
                const li = e.target.closest && e.target.closest('.tile');
                if (li && li.getAttribute('data-uid') !== this.dragUid) {
                    e.preventDefault();
                    this.$tiles.querySelectorAll('.is-over').forEach(n => n.classList.remove('is-over'));
                    li.classList.add('is-over');
                }
            } else if (this.hasFiles(e)) {
                e.preventDefault();
                this.$drop.classList.add('is-over');
            }
        }
        onDrop(e) {
            if (this.dragUid) {
                const li = e.target.closest && e.target.closest('.tile');
                if (li && li.getAttribute('data-uid') !== this.dragUid) {
                    e.preventDefault();
                    const rect = li.getBoundingClientRect();
                    const after = e.clientX > rect.left + rect.width / 2;
                    const from = this.slots.findIndex(x => x.uid === this.dragUid);
                    const moved = this.slots.splice(from, 1)[0];
                    let to = this.slots.findIndex(x => x.uid === li.getAttribute('data-uid'));
                    if (after) to += 1;
                    this.slots.splice(to, 0, moved);
                    this.clearDrag();
                    this.renderTiles();
                    this.o.announce('Moved “' + moved.name + '” to position ' + (to + 1) + ' of ' + this.slots.length + '.');
                    this.changed();
                    return;
                }
                this.clearDrag();
            } else if (this.hasFiles(e)) {
                e.preventDefault();
                this.$drop.classList.remove('is-over');
                this.addFiles(Array.from(e.dataTransfer.files || []));
            }
        }
        clearDrag() {
            this.dragUid = '';
            this.$drop.classList.remove('is-over');
            this.$tiles.querySelectorAll('.is-drag, .is-over').forEach(n => n.classList.remove('is-drag', 'is-over'));
        }

        // ----- rendering -----
        renderMsgs() {
            this.$msgs.innerHTML = this.msgs.map((m, i) => '<li role="alert">' + icon('alert') + '<span>' + esc(m) + '</span><button type="button" data-mf="dismiss" data-i="' + i + '" aria-label="Dismiss message">' + icon('x') + '</button></li>').join('');
        }
        renderCount() {
            const total = this.slots.length;
            const done = this.slots.filter(s => s.status === 'done').length;
            let t = '';
            if (this.busy()) t = 'Uploading… ' + done + ' of ' + total + ' ready';
            else if (this.opts.multi) t = total ? plural(total, 'item', 'items') + ' (the first is shown first)' : 'Nothing added yet.';
            this.$count.textContent = t;
            this.$label.textContent = this.opts.multi ? 'Choose files' : (this.slots.length ? 'Replace image' : 'Choose image');
        }
        tileHTML(s, i, n) {
            const done = s.status === 'done';
            const nm = esc(s.name);
            let media;
            if (done && s.item.type === 'video') {
                const url = mediaUrl(s.item.src, 480, 480, this.o);
                const poster = posterUrl(s.item, this.o);
                media = '<div class="tile__media" data-mf-media><div class="vidfallback">' + icon('film') + '<span>Video</span></div>' +
                    '<video muted playsinline preload="metadata" ' + (poster ? 'poster="' + esc(poster) + '" ' : '') + 'src="' + esc(url) + '#t=0.1" aria-hidden="true" tabindex="-1" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#141d36"></video>' +
                    '<span class="playbadge">' + icon('play') + '</span></div>';
            } else if (done) {
                const it = s.item;
                const r = it.w && it.h ? ' style="aspect-ratio:' + it.w + ' / ' + it.h + '"' : '';
                media = '<div class="tile__media' + (r ? ' has-ratio' : '') + '"' + r + '><img src="' + esc(mediaUrl(it.src, 480, 480, this.o)) + '" alt="' + nm + '" loading="lazy" draggable="false"></div>';
            } else {
                media = '<div class="tile__media">' + (s.preview ? '<img src="' + esc(s.preview) + '" alt="" draggable="false">' : '<div class="vidfallback">' + icon('film') + '<span>Video</span></div>') + (s.preview && s.status !== 'error' ? '<div class="tile__over">' + esc(s.status === 'queued' ? 'Waiting' : s.status === 'processing' ? 'Processing' : Math.round(s.progress * 100) + '%') + '</div>' : '') + '</div>';
            }
            let body;
            if (done) {
                const mv = this.opts.multi
                    ? '<button type="button" data-mf="earlier" data-uid="' + s.uid + '" aria-label="Move “' + nm + '” earlier (now ' + (i + 1) + ' of ' + n + ')" title="Move earlier"' + (i === 0 ? ' disabled' : '') + '>' + icon('left') + '</button>' +
                    '<button type="button" data-mf="later" data-uid="' + s.uid + '" aria-label="Move “' + nm + '” later (now ' + (i + 1) + ' of ' + n + ')" title="Move later"' + (i === n - 1 ? ' disabled' : '') + '>' + icon('right') + '</button>' : '';
                body = '<div class="tile__ctl">' + mv + '<span class="grow"></span><button type="button" class="del" data-mf="remove" data-uid="' + s.uid + '" aria-label="Remove “' + nm + '”" title="Remove">' + icon('x') + '</button></div>';
            } else if (s.status === 'error') {
                body = '<div class="tile__state" role="alert">' + esc(s.error) + '</div><div class="tile__ctl"><button type="button" class="grow" data-mf="retry" data-uid="' + s.uid + '" style="padding:0 .6rem">Try again</button><button type="button" class="del" data-mf="remove" data-uid="' + s.uid + '" aria-label="Remove “' + nm + '”" title="Remove">' + icon('x') + '</button></div>';
            } else {
                const wait = s.status === 'processing' || s.status === 'queued';
                body = '<div class="bar' + (s.status === 'processing' ? ' bar--wait' : '') + '" role="progressbar" aria-label="Uploading ' + nm + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(s.progress * 100) + '"><i style="width:' + (wait && s.status !== 'processing' ? 0 : Math.round(s.progress * 100)) + '%"></i></div>' +
                    '<div class="tile__ctl"><span class="tile__state grow">' + (s.status === 'queued' ? 'Waiting…' : s.status === 'processing' ? 'Wix is processing…' : 'Uploading…') + '</span><button type="button" class="del" data-mf="cancel" data-uid="' + s.uid + '" aria-label="Cancel upload of “' + nm + '”" title="Cancel">' + icon('x') + '</button></div>';
            }
            return '<li class="tile tile--' + s.status + '" data-uid="' + s.uid + '"' + (done && this.opts.multi ? ' draggable="true"' : '') + '>' + media +
                (this.opts.multi ? '<span class="tile__pos" aria-hidden="true">' + (i + 1) + '</span>' : '') +
                '<div class="tile__body"><div class="tile__name" title="' + nm + '">' + nm + '</div>' + body + '</div></li>';
        }
        renderTiles() {
            const n = this.slots.length;
            this.$tiles.innerHTML = this.slots.map((s, i) => this.tileHTML(s, i, n)).join('');
            this.renderCount();
        }
        patch(s) {
            const li = this.$tiles.querySelector('[data-uid="' + s.uid + '"]');
            if (!li) return;
            const i = this.slots.indexOf(s);
            const tmp = document.createElement('div');
            tmp.innerHTML = this.tileHTML(s, i, this.slots.length);
            li.replaceWith(tmp.firstElementChild);
            this.renderCount();
        }
        patchProgress(s) {
            const li = this.$tiles.querySelector('[data-uid="' + s.uid + '"]');
            if (!li) return;
            const pct = Math.round(s.progress * 100);
            const bar = li.querySelector('.bar');
            if (bar) { bar.setAttribute('aria-valuenow', pct); bar.firstElementChild.style.width = pct + '%'; }
            const over = li.querySelector('.tile__over');
            if (over && s.status === 'uploading') over.textContent = pct + '%';
        }
    }

    // =====================================================================
    // TagsField: multi-value chips input with type-ahead and "did you mean" hints
    // =====================================================================
    class TagsField {
        constructor(owner, opts) {
            this.o = owner;
            this.opts = Object.assign({ name: '', label: '', listKey: '', max: 30, maxLen: 40, placeholder: 'Type and press Enter', onChange: null }, opts);
            this.values = [];
            this.id = nextId('tf');
            this.el = document.createElement('div');
            this.el.innerHTML = '<div class="tf"><span data-tf-chips style="display:contents"></span><input type="text" data-tf-in list="' + this.id + '-dl" aria-label="' + esc(this.opts.label) + ': type a value and press Enter" placeholder="' + esc(this.opts.placeholder) + '" autocomplete="off"></div>' +
                '<datalist id="' + this.id + '-dl"></datalist><div class="tfhints" data-tf-hints aria-live="polite"></div>';
            this.$chips = this.el.querySelector('[data-tf-chips]');
            this.$in = this.el.querySelector('[data-tf-in]');
            this.$dl = this.el.querySelector('datalist');
            this.$hints = this.el.querySelector('[data-tf-hints]');
            this.$in.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); this.commit(this.$in.value); }
                else if (e.key === 'Backspace' && !this.$in.value && this.values.length) { /* deliberate: no accidental deletes */ }
            });
            this.$in.addEventListener('input', () => { if (this.$in.value.indexOf(',') >= 0) this.commit(this.$in.value); else this.renderHints(); });
            this.$in.addEventListener('change', () => this.commit(this.$in.value));
            this.$in.addEventListener('blur', () => { if (this.$in.value.trim()) this.commit(this.$in.value); });
            this.el.addEventListener('click', e => {
                const b = e.target.closest('[data-tf]');
                if (!b) return;
                const act = b.getAttribute('data-tf');
                if (act === 'remove') { this.values.splice(+b.getAttribute('data-i'), 1); this.render(); this.changed(); this.$in.focus(); }
                else if (act === 'use') this.useSuggestion(b);
            });
            this.render();
        }
        list() { return (this.o.sg && this.o.sg[this.opts.listKey]) || []; }
        changed() { this.o.clearFieldError(this.opts.name); if (this.opts.onChange) this.opts.onChange(); }
        setValue(arr) { this.values = (Array.isArray(arr) ? arr : []).map(v => String(v).trim()).filter(Boolean); this.$in.value = ''; this.render(); }
        getValue() { const v = this.values.slice(); const p = this.$in.value.trim(); if (p && !v.some(x => x.toLowerCase() === p.toLowerCase())) v.push(p); return v; }
        commit(raw) {
            const parts = String(raw).split(',').map(s => s.trim().slice(0, this.opts.maxLen)).filter(Boolean);
            parts.forEach(p => {
                if (this.values.length >= this.opts.max) return;
                if (!this.values.some(x => x.toLowerCase() === p.toLowerCase())) this.values.push(p);
            });
            this.$in.value = '';
            this.render();
            if (parts.length) this.changed();
        }
        useSuggestion(b) {
            const to = b.getAttribute('data-to');
            if (b.getAttribute('data-kind') === 'pending') { this.$in.value = ''; this.commit(to); this.$in.focus(); return; }
            const i = +b.getAttribute('data-i');
            this.values[i] = to;
            const seen = new Set();
            this.values = this.values.filter(v => { const k = v.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
            this.render();
            this.changed();
        }
        render() {
            this.$chips.innerHTML = this.values.map((v, i) => '<span class="tf-chip">' + esc(v) + '<button type="button" data-tf="remove" data-i="' + i + '" aria-label="Remove ' + esc(v) + '">' + icon('x') + '</button></span>').join('');
            const have = new Set(this.values.map(v => v.toLowerCase()));
            this.$dl.innerHTML = this.list().filter(v => !have.has(v.toLowerCase())).map(v => '<option value="' + esc(v) + '"></option>').join('');
            this.renderHints();
        }
        renderHints() {
            const list = this.list();
            const out = [];
            this.values.forEach((v, i) => { const m = nearMatch(v, list); if (m && this.values.indexOf(m) < 0) out.push('<div class="hint">“' + esc(v) + '” looks like “' + esc(m) + '”. <button type="button" class="link" data-tf="use" data-kind="chip" data-i="' + i + '" data-to="' + esc(m) + '">Use “' + esc(m) + '”</button></div>'); });
            const p = this.$in.value.trim();
            const pm = p ? nearMatch(p, list) : '';
            if (pm && this.values.indexOf(pm) < 0) out.push('<div class="hint">Did you mean “' + esc(pm) + '”? <button type="button" class="link" data-tf="use" data-kind="pending" data-to="' + esc(pm) + '">Use “' + esc(pm) + '”</button></div>');
            this.$hints.innerHTML = out.join('');
        }
        focus() { this.$in.focus(); }
    }

    const SKELETON = '<div class="skel" aria-busy="true" aria-label="Loading"><i></i><i></i><i></i><i></i></div>';

    // =====================================================================
    // Shared base: RPC bridge, chrome (top bar), dialogs, toast, form helpers
    // =====================================================================
    class BkAdminBase extends HTMLElement {
        static get observedAttributes() { return ['session', 'rpc-result', 'pages', 'static-base', 'video-base', 'auto-height']; }

        constructor() {
            super();
            this.root = this.attachShadow({ mode: 'open' });
            this.pending = new Map();
            this.seq = 0;
            this.ov = null;
            this.sg = null;
            this.fv = null;
            this._dlg = null;
            this._startToken = 0;
            this._toastTimer = 0;
            this.built = false;
        }

        get pageKey() { return 'adminAccess'; }
        $(sel) { return this.root.querySelector(sel); }
        pages() { let p = {}; try { p = JSON.parse(this.getAttribute('pages') || '{}'); } catch (e) { p = {}; } return Object.assign({}, DEFAULT_PAGES, p); }

        connectedCallback() {
            ensureFonts();
            if (!this.built) this.build();
            if (this.getAttribute('session')) this.start();
        }

        attributeChangedCallback(name, oldV, v) {
            if (name === 'rpc-result') {
                if (!v) return;
                let msg = null;
                try { msg = JSON.parse(v); } catch (e) { return; }
                const w = msg && this.pending.get(msg.id);
                if (w) { this.pending.delete(msg.id); clearTimeout(w.timer); w.resolve(msg.reply || { ok: false, code: 'ERROR', message: 'No answer from the server.' }); }
            } else if (name === 'session') {
                if (v && this.built && this.isConnected) this.start();
            } else if (name === 'pages') {
                if (this.built) this.renderChrome();
            }
        }

        build() {
            this.built = true;
            this.root.innerHTML = '<style>' + CSS + '</style>' +
                '<div class="shell" id="shell"><div class="top" id="top"></div><main id="main" tabindex="-1"></main></div>' +
                '<div class="layer" id="layer"></div><div class="toast" id="toast" role="status" aria-live="polite"></div><div class="sr" id="live" aria-live="polite"></div>';
            this.$shell = this.$('#shell'); this.$main = this.$('#main'); this.$layer = this.$('#layer'); this.$toast = this.$('#toast'); this.$live = this.$('#live');
            this.renderChrome();
            this.$main.innerHTML = SKELETON;
            this.root.addEventListener('click', e => this.onClick(e));
            this.root.addEventListener('keydown', e => this.onKey(e));
            // editing a field clears its server error straight away
            const edited = e => { const n = e.target; if (n && n.name) this.clearFieldError(n.name); };
            this.root.addEventListener('input', edited);
            this.root.addEventListener('change', edited);
        }
        clearFieldError(name) {
            if (!name) return;
            const slot = this.$('[data-err="' + name + '"]');
            if (slot) slot.textContent = '';
            const ctl = this.$('[name="' + name + '"]');
            if (ctl && ctl.getAttribute('aria-invalid') === 'true') ctl.removeAttribute('aria-invalid');
        }

        // ---------- RPC (same bridge as the Heyday portal) ----------
        // callBoot is for the first read only (startup): the page code may attach its listener a moment after the element starts
        // (Wix renders the page on the server first), so a read nobody answered is sent again. Writes never use it.
        call(method, ...args) { return this.rpc(method, args, false); }
        callBoot(method) { return this.rpc(method, [], true); }
        rpc(method, args, retry) {
            return new Promise(resolve => {
                const id = (++this.seq) + '-' + Date.now();
                const send = () => this.dispatchEvent(new CustomEvent('rpc', { detail: { id, method, args } }));
                let again = 0;
                const poll = retry ? setInterval(() => {
                    if (!this.pending.has(id) || ++again > 9) { clearInterval(poll); return; }
                    send();
                }, 2000) : 0;
                const timer = setTimeout(() => {
                    clearInterval(poll);
                    this.pending.delete(id);
                    resolve({ ok: false, code: 'TIMEOUT', message: 'This is taking longer than expected. Please check your connection and try again.' });
                }, 90000);
                this.pending.set(id, { resolve: reply => { clearInterval(poll); resolve(reply); }, timer });
                send();
            });
        }

        // ---------- start / load ----------
        async start() {
            const token = ++this._startToken;
            this.fv = null;
            this.renderChrome();
            this.setMain(SKELETON);
            const r = await this.callBoot('getOverview');
            if (token !== this._startToken) return;
            if (!r.ok) { this.showBlocked(r); return; }
            this.ov = r.data;
            this.renderChrome();
            await this.showMain();
        }
        showBlocked(r) {
            if (r.code === 'NOT_ADMIN') {
                this.setMain('<section class="page"><div class="empty"><h2>This page is for the studio owner</h2><p>Please sign in with the studio owner’s account to manage the portfolio.</p><button type="button" class="btn btn--gold" data-act="login">Sign In</button></div></section>');
            } else if (r.code === 'NO_ACCESS' || r.code === 'NOT_LOGGED_IN') {
                // While the admin check is off (testing) any logged-in member can use this page, so this only means "not logged in yet".
                this.setMain('<section class="page"><div class="empty"><h2>Please sign in</h2><p>Sign in to manage the portfolio.</p><button type="button" class="btn btn--gold" data-act="login">Sign In</button></div></section>');
            } else this.showError(r);
        }
        showError(r) {
            this.setMain('<section class="page"><div class="empty"><h2>Something went wrong</h2><p>' + esc((r && r.message) || 'Please try again.') + '</p>' + this.debugBox(r) + '<button type="button" class="btn" data-act="retry">Try again</button></div></section>');
        }
        // Testing aid: the page code sets debug="true" while DEBUG is on in public/bk/pages.js.
        debugBox(r) {
            if (this.getAttribute('debug') !== 'true' || !r || !r.detail) return '';
            return '<pre style="text-align:left;white-space:pre-wrap;max-width:40rem;margin:1rem auto;padding:.75rem 1rem;background:#f3e3e3;border:1px solid #e0b9b9;font:12px/1.5 ui-monospace,Consolas,monospace;color:#4a1f1f">Technical details (testing only)\n' + esc(r.detail) + '</pre>';
        }
        setMain(html) { this.$main.innerHTML = html; this.$shell.scrollTop = 0; }

        // ---------- chrome ----------
        renderChrome() {
            const p = this.pages();
            const tabs = [['adminAccess', 'Access'], ['adminCollections', 'Collections'], ['adminArtworks', 'Artworks']];
            const pend = this.ov && this.ov.access ? +this.ov.access.requested || 0 : 0;
            this.$('#top').innerHTML =
                '<div class="top__bar"><div class="top__in"><div class="brand"><b>BK PATTERNS</b><small>Studio admin</small></div>' +
                '<nav class="tabs" aria-label="Admin sections">' + tabs.map(t =>
                    '<a class="tab" href="#" data-view="' + t[0] + '"' + (t[0] === this.pageKey ? ' aria-current="page"' : '') + '>' + t[1] +
                    (t[0] === 'adminAccess' && pend ? ' <span class="badge" aria-label="' + plural(pend, 'request', 'requests') + ' waiting">' + pend + '</span>' : '') + '</a>').join('') + '</nav>' +
                '<a class="viewsite" href="' + esc(p.portfolio) + '" data-nav>View portfolio ↗</a></div></div>' +
                (this.ov && this.ov.adminCheck === false ? '<div class="notice" role="status">Testing mode: the admin check is switched off.</div>' : '');
        }
        syncBadge(requested) {
            if (!this.ov) this.ov = { access: {} };
            this.ov.access = Object.assign({}, this.ov.access, { requested });
            this.renderChrome();
        }

        // ---------- clicks, keys ----------
        onClick(e) {
            const tab = e.target.closest('a[data-view]');
            if (tab) { e.preventDefault(); this.switchView(tab.getAttribute('data-view')); return; }
            const nav = e.target.closest('a[data-nav]');
            if (nav) { this.onNav(e, nav); return; }
            const tb = e.target.closest('[data-toast-act]');
            if (tb) { const fn = this._toastFn; this.hideToast(); if (fn) fn(); return; }
            const dl = e.target.closest('[data-dlg]');
            if (dl) { this.closeDialog(dl.getAttribute('data-dlg')); return; }
            const act = e.target.closest('[data-act]');
            if (act) this.onAct(act.getAttribute('data-act'), act, e);
        }
        async onNav(e, a) {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            if (this.isDirty() && !(await this.confirmDiscard())) return;
            this.dispatchEvent(new CustomEvent('navigate', { detail: { url: a.getAttribute('href') } }));
        }
        // One page, three sections. The three section classes below share this base but each has its own
        // showMain / onAct / form code, so switching section swaps the element's prototype to that section's
        // class (all three extend this base, so the shadow DOM, bridge and dialogs carry over untouched).
        async switchView(key) {
            if (!VIEWS[key]) return;
            if (this.isDirty() && !(await this.confirmDiscard())) return;
            this.fv = null;
            if (key !== this.pageKey) {
                Object.setPrototypeOf(this, VIEWS[key].prototype);
                this.renderChrome();
                this.setMain(SKELETON);
            }
            this.showMain(); // clicking the section you are already in goes back to its list
        }
        onAct(act, el) {
            if (act === 'retry') this.start();
            else if (act === 'login') this.dispatchEvent(new CustomEvent('login', { detail: { mode: 'login' } }));
            else if (act === 'use-sugg') {
                const input = this.$('[name="' + el.getAttribute('data-field') + '"]');
                if (input) { input.value = el.getAttribute('data-val'); input.dispatchEvent(new Event('input', { bubbles: true })); input.focus(); }
            }
        }
        onKey(e) {
            if (!this._dlg) return;
            if (e.key === 'Escape') { e.preventDefault(); this.closeDialog(null); return; }
            if (e.key !== 'Tab') return;
            const f = Array.from(this.$layer.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(n => !n.disabled && n.offsetParent !== null);
            if (!f.length) { e.preventDefault(); return; }
            const first = f[0], last = f[f.length - 1], cur = this.root.activeElement;
            if (e.shiftKey && (cur === first || !this.$layer.contains(cur))) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && (cur === last || !this.$layer.contains(cur))) { e.preventDefault(); first.focus(); }
        }

        // ---------- toast / announce ----------
        toast(msg, o = {}) {
            const t = this.$toast;
            clearTimeout(this._toastTimer);
            t.className = 'toast' + (o.error ? ' toast--error' : '');
            t.innerHTML = '<span></span>' + (o.action ? '<button type="button" data-toast-act>' + esc(o.action.label) + '</button>' : '');
            t.firstElementChild.textContent = msg;
            this._toastFn = o.action ? o.action.fn : null;
            void t.offsetWidth;
            t.classList.add('show');
            this._toastTimer = setTimeout(() => this.hideToast(), o.action ? 8000 : (o.error ? 7000 : 4500));
        }
        hideToast() { clearTimeout(this._toastTimer); this.$toast.classList.remove('show'); this._toastFn = null; }
        announce(text) { const l = this.$live; l.textContent = ''; setTimeout(() => { l.textContent = text; }, 40); }

        // ---------- dialogs ----------
        // buttons: [{id, label, kind}] kinds: ghost | gold | danger | primary. Resolves with the button id, or null (Esc / click outside).
        dialog(o) {
            return new Promise(resolve => {
                if (this._dlg) this.closeDialog(null);
                const prev = this.root.activeElement;
                const btns = o.buttons || [{ id: 'ok', label: 'OK', kind: 'primary' }];
                this.$layer.innerHTML = '<div class="scrim" data-dlg=""></div><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby="dlg-b" tabindex="-1">' +
                    '<h2 id="dlg-t">' + esc(o.title) + '</h2><div class="dlg-body" id="dlg-b">' + (o.body || '') + '</div><div class="dlg-foot">' +
                    btns.map(b => '<button type="button" class="btn btn--sm ' + ({ ghost: 'btn--ghost', gold: 'btn--gold', danger: 'btn--danger', dangerline: 'btn--dangerline' }[b.kind] || '') + '" data-dlg="' + esc(b.id) + '">' + esc(b.label) + '</button>').join('') + '</div></div>';
                this.$layer.classList.add('open');
                this._dlg = { resolve, prev, collect: o.collect };
                const want = o.focusSel ? this.$layer.querySelector(o.focusSel) : (o.focus ? this.$layer.querySelector('[data-dlg="' + o.focus + '"]') : null);
                (want || this.$layer.querySelector('.dlg-foot button') || this.$layer.querySelector('.dlg')).focus();
            });
        }
        closeDialog(result) {
            const d = this._dlg;
            if (!d) return;
            this._dlg = null;
            this._dlgData = d.collect ? d.collect(this.$layer) : null;   // read typed text before the box is cleared
            this.$layer.classList.remove('open');
            this.$layer.innerHTML = '';
            if (d.prev && d.prev.focus && d.prev.isConnected) { try { d.prev.focus(); } catch (e) { /* ignore */ } }
            d.resolve(result === '' ? null : result);
        }
        async confirmDiscard() {
            return (await this.dialog({
                title: 'Leave without saving?', body: '<p>You have changes that are not saved yet. If you leave now they will be lost.</p>', focus: 'keep',
                buttons: [{ id: 'keep', label: 'Keep editing', kind: 'ghost' }, { id: 'discard', label: 'Discard changes', kind: 'danger' }]
            })) === 'discard';
        }

        // ---------- shared data ----------
        async ensureSugg(force) {
            if (this.sg && !force && !this.sgStale) return this.sg;
            const r = await this.call('getSuggestions');
            if (r.ok) {
                const d = r.data || {};
                this.sg = Object.assign({}, DEFAULT_SUGGEST, d, { choices: Object.assign({}, DEFAULT_SUGGEST.choices, d.choices), upload: Object.assign({}, DEFAULT_SUGGEST.upload, d.upload) });
                this.sgStale = false;
            } else if (!this.sg) this.sg = DEFAULT_SUGGEST;
            return this.sg;
        }

        // ---------- form helpers ----------
        isDirty() { return !!(this.fv && this.fv.collect && JSON.stringify(this.fv.collect()) !== this.fv.snapshot); }
        fieldHTML(name, label, inner, o = {}) {
            return '<div class="field' + (o.full ? ' field--full' : '') + '" data-field="' + name + '">' +
                (o.plainLabel ? '<span class="lbl" id="lbl-' + name + '">' : '<label for="f-' + name + '" id="lbl-' + name + '">') + esc(label) + (o.required ? ' <i aria-hidden="true">*</i><span class="sr"> (required)</span>' : '') + (o.plainLabel ? '</span>' : '</label>') +
                inner + (o.help ? '<div class="help" id="help-' + name + '">' + o.help + '</div>' : '') + (o.live ? '<div class="live" data-live="' + name + '" aria-live="polite"></div>' : '') +
                '<div class="err" data-err="' + name + '" role="alert"></div></div>';
        }
        textHTML(name, value, o = {}) {
            return '<input type="text" id="f-' + name + '" name="' + name + '" value="' + esc(value) + '" autocomplete="off"' + (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + (o.maxlength ? ' maxlength="' + o.maxlength + '"' : '') + (o.list ? ' list="dl-' + name + '"' : '') + (o.describedby ? ' aria-describedby="' + o.describedby + '"' : '') + '>' +
                (o.list ? '<datalist id="dl-' + name + '">' + (o.options || []).map(v => '<option value="' + esc(v) + '"></option>').join('') + '</datalist><div class="tfhints" data-hint="' + name + '" aria-live="polite"></div>' : '');
        }
        selectHTML(name, options, value, blank) {
            const opts = options.slice();
            if (value && opts.indexOf(value) < 0) opts.push(value);
            return '<select id="f-' + name + '" name="' + name + '">' + (blank ? '<option value="">' + esc(blank) + '</option>' : '') + opts.map(v => '<option value="' + esc(v) + '"' + (v === value ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select>';
        }
        switchHTML(name, label, checked) {
            return '<label class="switch"><input type="checkbox" role="switch" name="' + name + '"' + (checked ? ' checked' : '') + '><span class="knob"></span><span class="txt">' + esc(label) + '</span></label>';
        }
        val(name) { const n = this.$('[name="' + name + '"]'); return n ? (n.type === 'checkbox' ? n.checked : n.value) : ''; }
        clearErrors() {
            this.root.querySelectorAll('[data-err]').forEach(n => { n.textContent = ''; });
            this.root.querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
            const fe = this.$('#formerr'); if (fe) fe.hidden = true;
        }
        showErrors(fields) {
            let first = '';
            Object.keys(fields || {}).forEach(k => {
                const slot = this.$('[data-err="' + k + '"]');
                if (!slot) return;
                slot.textContent = fields[k];
                const ctl = this.$('[name="' + k + '"]');
                if (ctl) ctl.setAttribute('aria-invalid', 'true');
                if (!first) first = k;
            });
            if (first) this.focusField(first);
            return first;
        }
        focusField(name) {
            const wrap = this.$('[data-field="' + name + '"]');
            if (!wrap) return;
            const ctl = wrap.querySelector('[name="' + name + '"]');
            const mf = this.fv && this.fv.media && this.fv.media[name];
            const tf = this.fv && this.fv.tags && this.fv.tags[name];
            wrap.scrollIntoView({ block: 'center', behavior: 'smooth' });
            if (ctl) ctl.focus({ preventScroll: true }); else if (mf) mf.focus(); else if (tf) tf.focus();
        }
        showFormError(r) {
            const fe = this.$('#formerr');
            if (!fe) { this.toast(r.message || 'Something went wrong.', { error: true }); return; }
            fe.hidden = false;
            fe.innerHTML = icon('alert') + '<span>' + esc(r.message || 'Something went wrong. Please try again.') + '</span>';
            fe.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
        wireSku(kind, excludeId) {
            const input = this.$('[name="sku"]'), live = this.$('[data-live="sku"]');
            if (!input || !live) return;
            let timer = 0, seq = 0;
            const run = async () => {
                const v = input.value.trim();
                if (!v) { live.textContent = ''; live.className = 'live'; return; }
                const my = ++seq;
                live.className = 'live'; live.textContent = 'Checking…';
                const r = await this.call('checkSku', { kind, sku: v, excludeId: excludeId || '' });
                if (my !== seq) return;
                if (!r.ok) { live.textContent = ''; return; }
                const d = r.data;
                live.className = 'live ' + (!d.available ? 'live--bad' : d.formatOk ? 'live--ok' : 'live--warn');
                live.textContent = (d.available ? '✓ ' : '✕ ') + d.message;
                if (!d.available) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
            };
            input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 400); });
        }
        wireHints(map) {
            const refresh = (name, key) => {
                const input = this.$('[name="' + name + '"]'), slot = this.$('[data-hint="' + name + '"]');
                if (!input || !slot) return;
                const m = nearMatch(input.value, (this.sg && this.sg[key]) || []);
                slot.innerHTML = m ? '<div class="hint">Did you mean “' + esc(m) + '”? <button type="button" class="link" data-act="use-sugg" data-field="' + name + '" data-val="' + esc(m) + '">Use “' + esc(m) + '”</button></div>' : '';
            };
            Object.keys(map).forEach(name => {
                const input = this.$('[name="' + name + '"]');
                if (!input) return;
                input.addEventListener('input', () => refresh(name, map[name]));
                refresh(name, map[name]);
            });
        }
        mediaBusy() { const f = this.fv; return !!(f && f.media && Object.keys(f.media).some(k => f.media[k].busy())); }
        mount(name, field) { const slot = this.$('[data-mount="' + name + '"]'); if (slot) slot.appendChild(field.el); }
        takeSnapshot() { if (this.fv) this.fv.snapshot = JSON.stringify(this.fv.collect()); }
        setSaving(on, label) {
            const b = this.$('#save');
            if (!b) return;
            b.disabled = on; b.setAttribute('aria-busy', on ? 'true' : 'false');
            b.textContent = on ? 'Saving…' : label;
        }
    }

    // =====================================================================
    // <bk-admin-access>: approve / reject buyers
    // =====================================================================
    const STATUS_LABEL = { requested: ['Waiting for approval', 'warn'], member: ['Signed up, no request yet', 'navy'], approved: ['Approved', 'ok'], rejected: ['Not approved', 'bad'] };
    const STATUS_ORDER = { requested: 0, member: 1, approved: 2, rejected: 3 };

    class BkAdminAccess extends BkAdminBase {
        get pageKey() { return 'adminAccess'; }

        async showMain() {
            this.setMain(SKELETON);
            const r = await this.call('listAccess', { status: 'all' });
            if (!r.ok) { this.showError(r); return; }
            this.items = r.data.items || [];
            this.tab = this.tab || 'requested';
            this.q = this.q || '';
            this.sortItems();
            this.setMain('<section class="page"><div class="page__head"><div><div class="eyebrow">Who can see the portfolio</div><h1>Access</h1>' +
                '<p class="lede">People who sign up on the site appear here. Approve a buyer and they can open the portfolio; reject or remove them and they can’t.</p></div></div>' +
                '<div class="chips" id="acc-tabs" role="group" aria-label="Show"></div>' +
                '<div class="tools" style="margin-top:1rem"><label>Search<input type="search" id="acc-q" placeholder="Name, e-mail or company" value="' + esc(this.q) + '"></label></div>' +
                '<div class="list" id="acc-list" role="list"></div></section>');
            this.$('#acc-q').addEventListener('input', e => { this.q = e.target.value; this.renderList(); });
            this.renderTabs();
            this.renderList();
            this.syncBadge(this.counts().requested);
        }

        counts() {
            const c = { requested: 0, member: 0, approved: 0, rejected: 0 };
            this.items.forEach(i => { if (c[i.status] !== undefined) c[i.status] += 1; });
            c.all = this.items.length;
            return c;
        }
        sortItems() {
            this.items.sort((a, b) => ((STATUS_ORDER[a.status] || 0) - (STATUS_ORDER[b.status] || 0)) || String(b.requestedAt || b.joinedAt).localeCompare(String(a.requestedAt || a.joinedAt)));
        }
        renderTabs() {
            const c = this.counts();
            const tabs = [['requested', 'Requests'], ['member', 'Members'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'All']];
            this.$('#acc-tabs').innerHTML = tabs.map(t => '<button type="button" class="chip" data-act="tab" data-tab="' + t[0] + '" aria-pressed="' + (this.tab === t[0]) + '">' + t[1] + ' <small>' + c[t[0]] + '</small></button>').join('');
        }
        renderList() {
            const q = this.q.trim().toLowerCase();
            const list = this.items.filter(i => (this.tab === 'all' || i.status === this.tab) &&
                (!q || (i.name + ' ' + i.email + ' ' + i.company).toLowerCase().indexOf(q) >= 0));
            const box = this.$('#acc-list');
            if (!list.length) {
                const msgs = {
                    requested: ['No new requests right now', 'When a buyer asks for access, they will appear here for you to approve.'],
                    member: ['Nobody is waiting in the wings', 'People who have signed up on the site but haven’t asked for access yet will show here.'],
                    approved: ['No approved buyers yet', 'Buyers you approve will be listed here.'],
                    rejected: ['No one has been turned down', 'Anyone you reject or remove will be listed here, in case you change your mind.'],
                    all: ['No one has signed up yet', 'Once buyers create an account on the site, they will appear here.']
                };
                const m = q ? ['No one matches “' + this.q.trim() + '”', 'Try a different name, e-mail or company, or look in the “All” tab.'] : msgs[this.tab];
                box.innerHTML = '<div class="empty"><h2>' + esc(m[0]) + '</h2><p>' + esc(m[1]) + '</p></div>';
                return;
            }
            box.innerHTML = list.map(i => this.personHTML(i)).join('');
        }
        personHTML(i) {
            const st = STATUS_LABEL[i.status] || STATUS_LABEL.member;
            const site = /^https?:\/\//i.test(i.website) ? '<a href="' + esc(i.website) + '" target="_blank" rel="noopener noreferrer">' + esc(i.website.replace(/^https?:\/\//i, '').replace(/\/$/, '')) + ' ' + icon('link') + '</a>' : '';
            const dates = ['Signed up ' + (i.joinedAt ? when(i.joinedAt) : ''), i.requestedAt ? 'Asked for access ' + when(i.requestedAt) : '', i.consentAt ? 'Accepted Terms & Privacy Policy ' + stamp(i.consentAt) : '', i.approvedAt && i.status === 'approved' ? 'Approved ' + when(i.approvedAt) : ''].filter(s => s && s.trim() !== 'Signed up').join(' · ');
            let acts = '';
            if (i.status === 'requested') acts = '<button type="button" class="btn btn--gold btn--sm" data-act="approve" data-id="' + esc(i.id) + '">' + icon('check') + 'Approve</button><button type="button" class="btn btn--dangerline btn--sm" data-act="reject" data-id="' + esc(i.id) + '">Reject</button>';
            else if (i.status === 'member') acts = '<button type="button" class="btn btn--gold btn--sm" data-act="approve" data-id="' + esc(i.id) + '">' + icon('check') + 'Approve</button><button type="button" class="btn btn--dangerline btn--sm" data-act="reject" data-id="' + esc(i.id) + '">Reject</button>';
            else if (i.status === 'approved') acts = '<button type="button" class="btn btn--dangerline btn--sm" data-act="remove" data-id="' + esc(i.id) + '">Remove access</button>';
            else acts = '<button type="button" class="btn btn--gold btn--sm" data-act="approve" data-id="' + esc(i.id) + '">' + icon('check') + 'Approve again</button>';
            return '<article class="card person" role="listitem" data-id="' + esc(i.id) + '"><div><div class="person__head"><h3>' + esc(i.name || i.email) + '</h3><span class="pill pill--' + st[1] + '">' + st[0] + '</span></div>' +
                '<div class="person__meta"><a href="mailto:' + esc(i.email) + '">' + esc(i.email) + '</a>' + (i.company ? '<span>' + esc(i.company) + '</span>' : '') + (i.position ? '<span>' + esc(i.position) + '</span>' : '') + (site ? '<span>' + site + '</span>' : '') +
                (i.contactEmail && i.contactEmail.toLowerCase() !== String(i.email).toLowerCase() ? '<span>Contact: <a href="mailto:' + esc(i.contactEmail) + '">' + esc(i.contactEmail) + '</a></span>' : '') + '</div>' +
                (i.message ? '<blockquote class="person__msg">' + esc(i.message) + '</blockquote>' : '') +
                (i.status === 'rejected' && i.rejectReason ? '<p class="person__reason"><b>Reason given:</b> ' + esc(i.rejectReason) + '</p>' : '') +
                '<div class="person__dates">' + esc(dates) + '</div>' +
                '<details class="notes"' + (i.notes ? ' open' : '') + '><summary>Internal note (only you see this)</summary><textarea aria-label="Internal note for ' + esc(i.name || i.email) + '" maxlength="1000">' + esc(i.notes) + '</textarea>' +
                '<button type="button" class="btn btn--ghost btn--sm" data-act="savenote" data-id="' + esc(i.id) + '">Save note</button></details></div>' +
                '<div class="person__actions">' + acts + '</div></article>';
        }

        onAct(act, el, e) {
            if (act === 'tab') { this.tab = el.getAttribute('data-tab'); this.renderTabs(); this.renderList(); return; }
            const id = el.getAttribute('data-id');
            if (act === 'approve') return this.setStatus(id, 'approved', el);
            if (act === 'reject') return this.confirmThen(id, 'rejected', el, 'Reject this request?', n => '<p>' + esc(n) + ' will not be able to open the portfolio.</p><p>You can approve them again later from the “Rejected” tab.</p>', 'Reject');
            if (act === 'remove') return this.confirmThen(id, 'rejected', el, 'Remove access?', n => '<p>' + esc(n) + ' will no longer be able to open the portfolio.</p><p>You can approve them again later from the “Rejected” tab.</p>', 'Remove access');
            if (act === 'savenote') return this.saveNote(id, el);
            super.onAct(act, el, e);
        }
        async confirmThen(id, status, btn, title, body, okLabel) {
            const it = this.items.find(x => x.id === id);
            if (!it) return;
            // every rejection / removal can carry a short reason (optional): saved with the person and sent in the e-mail
            const reasonBox = '<div class="field" style="margin-top:.9rem"><label for="rej-reason">Reason (optional)</label>' +
                '<textarea id="rej-reason" rows="3" maxlength="500" placeholder="A short explanation for ' + esc(it.name || it.email) + '…"></textarea>' +
                '<span class="help">Saved here and included in the e-mail they receive. Leave empty to send none.</span></div>';
            const res = await this.dialog({
                title, body: body(it.name || it.email) + reasonBox, focusSel: '#rej-reason',
                collect: layer => { const t = layer.querySelector('#rej-reason'); return { reason: t ? t.value.trim() : '' }; },
                buttons: [{ id: 'cancel', label: 'Cancel', kind: 'ghost' }, { id: 'ok', label: okLabel, kind: 'danger' }]
            });
            if (res === 'ok') this.setStatus(id, status, btn, this._dlgData && this._dlgData.reason);
        }
        busyCard(btn, on) {
            const card = btn.closest('.person');
            if (card) card.querySelectorAll('button').forEach(b => { b.disabled = on; });
        }
        async setStatus(id, status, btn, reason) {
            const it = this.items.find(x => x.id === id);
            if (!it) return;
            const card = this.$('.person[data-id="' + id + '"]');
            const note = card && card.querySelector('textarea');
            const payload = { id, status };
            if (note && note.value !== (it.notes || '')) payload.notes = note.value;
            if (status === 'rejected') payload.reason = reason || '';
            this.busyCard(btn, true);
            const r = await this.call('setAccessStatus', payload);
            if (!r.ok) { this.busyCard(btn, false); this.toast(r.message || 'That didn’t work. Please try again.', { error: true }); return; }
            Object.assign(it, r.data.item);
            this.sortItems();
            this.renderTabs();
            this.renderList();
            this.syncBadge(this.counts().requested);
            const nm = it.name || it.email;
            if (status === 'approved') this.toast(r.data.emailed ? 'Approved. ' + nm + ' was e-mailed the link.' : 'Approved. (No e-mail was sent: the e-mail template isn’t set up yet.)');
            else this.toast(nm + (status === 'rejected' ? ' was removed from the portfolio.' : ' was updated.'));
            this.announce('Done.');
        }
        async saveNote(id, btn) {
            const it = this.items.find(x => x.id === id);
            const card = this.$('.person[data-id="' + id + '"]');
            const ta = card && card.querySelector('textarea');
            if (!it || !ta) return;
            this.busyCard(btn, true);
            const r = await this.call('setAccessStatus', { id, status: it.status, notes: ta.value });
            this.busyCard(btn, false);
            if (!r.ok) { this.toast(r.message || 'Could not save the note.', { error: true }); return; }
            Object.assign(it, r.data.item);
            this.toast('Note saved.');
        }
    }

    // =====================================================================
    // <bk-admin-collections>
    // =====================================================================
    class BkAdminCollections extends BkAdminBase {
        get pageKey() { return 'adminCollections'; }

        async showMain() {
            this.fv = null;
            this.setMain(SKELETON);
            const r = await this.call('listCollections');
            if (!r.ok) { this.showError(r); return; }
            this.items = r.data.items || [];
            this.renderList();
        }

        renderList() {
            const head = '<div class="page__head"><div><div class="eyebrow">Your portfolio</div><h1>Collections</h1><p class="lede">A collection is a story: a mood board, a season and the artworks inside it. Hidden collections (and their artworks) are invisible to buyers.</p></div>' +
                '<button type="button" class="btn btn--gold" data-act="add">' + icon('plus') + 'Add collection</button></div>';
            if (!this.items.length) {
                this.setMain('<section class="page">' + head + '<div class="empty"><h2>No collections yet</h2><p>Add your first collection: a name, a SKU, a season and a mood board image.</p><button type="button" class="btn btn--gold" data-act="add">' + icon('plus') + 'Add collection</button></div></section>');
                return;
            }
            this.setMain('<section class="page">' + head + '<div class="banner banner--error" id="listerr" role="alert" hidden></div><div class="list" role="list">' + this.items.map(c => this.rowHTML(c)).join('') + '</div></section>');
        }
        rowHTML(c) {
            const img = c.mainImage ? '<img src="' + esc(mediaUrl(c.mainImage, 320, 240, this)) + '" alt="">' : '<span class="none">No image</span>';
            const meta = [c.season, c.designTrend, c.category].filter(Boolean).map(esc).join(' · ');
            return '<article class="card row' + (c.visible ? '' : ' row--hidden') + '" role="listitem" data-id="' + esc(c.id) + '"><div class="row__thumb">' + img + '</div>' +
                '<div class="row__main"><h3 class="row__title">' + esc(c.title) + ' <span class="pill pill--' + (c.visible ? 'ok' : 'warn') + '">' + (c.visible ? 'Visible' : 'Hidden') + '</span></h3>' +
                '<div class="row__sku">' + esc(c.sku) + '</div><p class="row__meta">' + meta + '</p>' +
                '<p class="row__meta">' + plural(c.artworkCount, 'artwork', 'artworks') + (c.artworkCount ? ' (' + c.visibleArtworkCount + ' visible)' : '') + (c.year ? ' · ' + esc(c.year.slice(0, 4)) : '') + '</p>' +
                (stampLine(c) ? '<p class="row__meta row__stamp">' + esc(stampLine(c)) + '</p>' : '') + '</div>' +
                '<div class="row__actions"><button type="button" class="btn btn--sm" data-act="edit" data-id="' + esc(c.id) + '">' + icon('edit') + 'Edit</button>' +
                '<button type="button" class="btn btn--ghost btn--sm" data-act="toggle" data-id="' + esc(c.id) + '">' + icon(c.visible ? 'eyeoff' : 'eye') + (c.visible ? 'Hide' : 'Show') + '</button>' +
                '<button type="button" class="btn btn--dangerline btn--sm" data-act="delete" data-id="' + esc(c.id) + '">' + icon('trash') + 'Delete</button></div></article>';
        }

        onAct(act, el, e) {
            const id = el.getAttribute('data-id');
            if (act === 'add') return this.openForm(null);
            if (act === 'edit') return this.openForm(id);
            if (act === 'toggle') return this.toggle(id, el);
            if (act === 'delete') return this.remove(id);
            if (act === 'back' || act === 'cancel') return this.leaveForm();
            if (act === 'save') return this.save();
            super.onAct(act, el, e);
        }

        async toggle(id, btn) {
            const c = this.items.find(x => x.id === id);
            if (!c) return;
            btn.disabled = true;
            const r = await this.call('setCollectionVisible', { id, visible: !c.visible });
            if (!r.ok) { btn.disabled = false; this.toast(r.message || 'That didn’t work.', { error: true }); return; }
            c.visible = r.data.visible;
            this.renderList();
            this.toast(c.visible ? '“' + c.title + '” is visible to buyers again.' : '“' + c.title + '” is hidden from buyers.');
        }
        async remove(id) {
            const c = this.items.find(x => x.id === id);
            if (!c) return;
            const btns = [{ id: 'cancel', label: 'Cancel', kind: 'ghost' }];
            if (c.visible) btns.push({ id: 'hide', label: 'Hide instead', kind: 'gold' });
            btns.push({ id: 'delete', label: 'Delete permanently', kind: 'danger' });
            const res = await this.dialog({
                title: 'Delete “' + c.title + '”?', focus: 'cancel', buttons: btns,
                body: '<p>This permanently deletes the collection. It can’t be undone.</p><p class="tip"><b>Tip:</b> ' + (c.visible ? 'Hiding it instead removes it from the portfolio straight away and keeps everything safe, so you can bring it back any time.' : 'It is already hidden, so buyers can’t see it. You can keep it as it is.') + '</p>'
            });
            if (res === 'hide') { const btn = this.$('.row[data-id="' + id + '"] [data-act="toggle"]'); if (btn) this.toggle(id, btn); return; }
            if (res !== 'delete') return;
            const r = await this.call('deleteCollection', { id });
            if (r.ok) { this.items = this.items.filter(x => x.id !== id); this.renderList(); this.toast('“' + c.title + '” was deleted.'); return; }
            await this.dialog({ title: r.code === 'HAS_ARTWORKS' ? 'This collection can’t be deleted yet' : 'Could not delete', body: '<p>' + esc(r.message || 'Something went wrong.') + '</p>', buttons: [{ id: 'ok', label: 'OK', kind: 'primary' }] });
        }

        // ---------- form ----------
        async openForm(id) {
            this.setMain(SKELETON);
            const [sg, r] = await Promise.all([this.ensureSugg(), id ? this.call('getCollectionForEdit', id) : Promise.resolve({ ok: true, data: null })]);
            if (!r.ok) { this.showError(r); return; }
            this.renderForm(r.data, sg);
        }
        renderForm(d, sg) {
            const isNew = !d;
            const v = d || { title: '', sku: '', category: '', season: '', designTrend: '', size: '', format: '', year: '', story: '', notes: '', visible: true, mainImage: '', images: [] };
            const ch = sg.choices;
            this.setMain('<section class="page"><div class="crumb"><button type="button" class="link" data-act="back">← Back to collections</button></div>' +
                '<div class="page__head"><div><div class="eyebrow">' + (isNew ? 'New' : 'Editing') + '</div><h1>' + (isNew ? 'Add a collection' : esc(v.title || 'Edit collection')) + '</h1>' +
                '<p class="lede">Fields marked <b style="color:var(--bad)">*</b> are required.</p>' + (!isNew && stampLine(v) ? '<p class="row__stamp">' + esc(stampLine(v)) + '</p>' : '') + '</div></div>' +
                '<form class="form" id="form" novalidate autocomplete="off"><div class="banner banner--error" id="formerr" role="alert" hidden></div>' +
                '<fieldset class="group"><legend>The basics</legend><div class="grid2">' +
                this.fieldHTML('title', 'Collection name', this.textHTML('title', v.title, { maxlength: 150 }), { required: true }) +
                this.fieldHTML('sku', 'Collection SKU', this.textHTML('sku', v.sku, { maxlength: 40, placeholder: 'BK0701C1', describedby: 'help-sku' }), { required: true, live: true, help: 'Used in links and enquiries. Usual format: BK0701C1.' }) +
                this.fieldHTML('category', 'Category', this.selectHTML('category', ch.categories, v.category, 'Choose…'), { required: true }) +
                this.fieldHTML('season', 'Season', this.textHTML('season', v.season, { list: true, options: sg.seasons, maxlength: 40, placeholder: 'A/W28' }), { required: true, help: 'One season per collection. Type a new one any time (for example A/W29): it is added to the list automatically. Pick an existing one to keep the spelling the same.' }) +
                this.fieldHTML('designTrend', 'Design trend', this.textHTML('designTrend', v.designTrend, { list: true, options: sg.designTrends, maxlength: 60, placeholder: 'Optional, for example Nautical' }), { help: 'Optional. Leave empty if this collection follows no trend.' }) +
                this.fieldHTML('size', 'Collection size', this.selectHTML('size', ch.sizes, v.size, 'Not set')) +
                this.fieldHTML('format', 'Artwork format', this.selectHTML('format', ch.formats, v.format, 'Not set')) +
                this.fieldHTML('year', 'Year', this.textHTML('year', v.year, { maxlength: 10, placeholder: '2026 or 2026-09-01' }), { help: 'Newest collections are shown first.' }) +
                '</div></fieldset>' +
                '<fieldset class="group"><legend>The story</legend>' + this.fieldHTML('story', 'Short collection story', '<textarea id="f-story" name="story" maxlength="6000">' + esc(v.story) + '</textarea>', { full: true, help: 'Plain text. Leave a blank line between paragraphs.' }) + '</fieldset>' +
                '<fieldset class="group"><legend>Images</legend><p class="help" style="margin:0 0 1rem;font-size:.84rem;color:var(--muted)">' + esc(UPLOAD_HINT) + '</p><div class="grid2">' +
                this.fieldHTML('mainImage', 'Main image (the mood board)', '<div data-mount="mainImage"></div>', { required: true, plainLabel: true, full: true, help: 'The first thing buyers see.' }) +
                this.fieldHTML('images', 'Collection images and videos', '<div data-mount="images"></div>', { plainLabel: true, full: true, help: 'Mock-ups and studio images. Drag to reorder, or use the arrow buttons.' }) +
                '</div></fieldset>' +
                '<fieldset class="group"><legend>Visibility and notes</legend><div class="grid2">' +
                '<div class="field field--full">' + this.switchHTML('visible', 'Visible in the portfolio', v.visible) + '<div class="help">Switch off to hide it (and its artworks) from buyers without deleting anything.</div></div>' +
                this.fieldHTML('notes', 'Internal notes', '<textarea id="f-notes" name="notes" maxlength="1000">' + esc(v.notes) + '</textarea>', { full: true, help: 'Only you see this. It never reaches a buyer.' }) +
                '</div></fieldset></form>' +
                '<div class="savebar"><span class="note" id="savenote"></span><button type="button" class="btn btn--ghost" data-act="cancel">Cancel</button><button type="button" class="btn btn--gold" id="save" data-act="save">Save collection</button></div></section>');

            const fv = this.fv = { kind: 'collection', id: d ? d.id : '', media: {}, tags: {}, snapshot: '' };
            fv.media.mainImage = new MediaField(this, { name: 'mainImage', label: 'main image', multi: false, video: false, onChange: () => this.onFormChange() });
            fv.media.images = new MediaField(this, { name: 'images', label: 'collection images', multi: true, video: true, onChange: () => this.onFormChange() });
            this.mount('mainImage', fv.media.mainImage); this.mount('images', fv.media.images);
            fv.media.mainImage.setValue(v.mainImage || null);
            fv.media.images.setValue(v.images);
            fv.collect = () => ({
                id: fv.id, title: this.val('title').trim(), sku: this.val('sku').trim(), category: this.val('category'), season: this.val('season').trim(),
                designTrend: this.val('designTrend').trim(), size: this.val('size'), format: this.val('format'), year: this.val('year').trim(), story: this.val('story'),
                notes: this.val('notes'), visible: !!this.val('visible'), mainImage: fv.media.mainImage.getValue(), images: fv.media.images.getValue()
            });
            this.wireSku('collection', fv.id);
            this.wireHints({ season: 'seasons', designTrend: 'designTrends' });
            this.$('#form').addEventListener('submit', e => { e.preventDefault(); this.save(); });
            this.takeSnapshot();
            const first = this.$('[name="title"]'); if (first && isNew) first.focus({ preventScroll: true });
        }
        onFormChange() { /* hook: dirty state is computed on demand */ }
        async leaveForm() {
            if (this.isDirty() && !(await this.confirmDiscard())) return;
            this.fv = null;
            this.showMain();
        }
        async save() {
            const fv = this.fv;
            if (!fv) return;
            if (this.mediaBusy()) { this.toast('Please wait for the uploads to finish first.', { error: true }); return; }
            this.clearErrors();
            const payload = fv.collect();
            this.setSaving(true, 'Save collection');
            const r = await this.call('saveCollection', payload);
            this.setSaving(false, 'Save collection');
            if (r.ok) {
                this.sgStale = true;
                this.fv = null;
                await this.showMain();
                this.toast('“' + (r.data.item.title || payload.title) + '” was saved.');
                return;
            }
            if (r.code === 'VALIDATION' && r.fields) {
                const map = { sku: 'sku', title: 'title', category: 'category', season: 'season', size: 'size', format: 'format', year: 'year', mainImage: 'mainImage', images: 'images' };
                const f = {}; Object.keys(r.fields).forEach(k => { f[map[k] || k] = r.fields[k]; });
                this.showErrors(f);
                this.toast('Please check the highlighted fields.', { error: true });
                return;
            }
            this.showFormError(r);
        }
    }

    // =====================================================================
    // <bk-admin-artworks>
    // =====================================================================
    class BkAdminArtworks extends BkAdminBase {
        constructor() {
            super();
            this.f = { collectionId: '', visibility: 'all', q: '' };
            this.cols = [];
            this.items = [];
            this._reloadSeq = 0;
        }
        get pageKey() { return 'adminArtworks'; }
        filterArgs() { return { collectionId: this.f.collectionId, visibility: this.f.visibility === 'all' ? '' : this.f.visibility, q: this.f.q.trim() }; }

        async showMain() {
            this.fv = null;
            this.setMain(SKELETON);
            const [cr, ar] = await Promise.all([this.call('listCollections'), this.call('listArtworks', this.filterArgs())]);
            if (!cr.ok) { this.showError(cr); return; }
            if (!ar.ok) { this.showError(ar); return; }
            this.cols = cr.data.items || [];
            this.items = ar.data.items || [];
            this.total = ar.data.total || 0;
            this.renderShell();
            this.renderRows();
        }
        async reload() {
            const my = ++this._reloadSeq;
            const r = await this.call('listArtworks', this.filterArgs());
            if (my !== this._reloadSeq) return;
            if (!r.ok) { this.toast(r.message || 'Could not load the artworks.', { error: true }); return; }
            this.items = r.data.items || [];
            this.total = r.data.total || 0;
            this.renderRows();
        }
        renderShell() {
            const f = this.f;
            this.setMain('<section class="page"><div class="page__head"><div><div class="eyebrow">Your portfolio</div><h1>Artworks</h1>' +
                '<p class="lede">Every colourway is its own artwork with its own SKU. When a design is licensed, use “Licensed: take down” and it leaves the portfolio straight away.</p></div>' +
                '<button type="button" class="btn btn--gold" data-act="add">' + icon('plus') + 'Add artwork</button></div>' +
                '<div class="tools"><label>Collection<select id="flt-col"><option value="">All collections</option>' + this.cols.map(c => '<option value="' + esc(c.id) + '"' + (c.id === f.collectionId ? ' selected' : '') + '>' + esc(c.title) + ' (' + esc(c.sku) + ')</option>').join('') + '</select></label>' +
                '<label>Show<select id="flt-vis"><option value="all"' + (f.visibility === 'all' ? ' selected' : '') + '>All artworks</option><option value="visible"' + (f.visibility === 'visible' ? ' selected' : '') + '>Visible only</option><option value="hidden"' + (f.visibility === 'hidden' ? ' selected' : '') + '>Hidden only</option></select></label>' +
                '<label>Search<input type="search" id="flt-q" placeholder="Name or SKU" value="' + esc(f.q) + '"></label></div>' +
                '<div class="banner banner--error" id="listerr" role="alert" hidden></div><div class="list" id="art-list" role="list" aria-live="polite"></div></section>');
            this.$('#flt-col').addEventListener('change', e => { this.f.collectionId = e.target.value; this.reload(); });
            this.$('#flt-vis').addEventListener('change', e => { this.f.visibility = e.target.value; this.reload(); });
            let t = 0;
            this.$('#flt-q').addEventListener('input', e => { this.f.q = e.target.value; clearTimeout(t); t = setTimeout(() => this.reload(), 250); });
        }
        renderRows() {
            const box = this.$('#art-list');
            if (!box) return;
            if (!this.items.length) {
                const filtered = this.f.collectionId || this.f.visibility !== 'all' || this.f.q.trim();
                box.innerHTML = filtered
                    ? '<div class="empty"><h2>No artworks match</h2><p>Try a different collection, visibility or search.</p><button type="button" class="btn btn--ghost" data-act="clear">Clear filters</button></div>'
                    : '<div class="empty"><h2>No artworks yet</h2><p>Add your first artwork: pick its collection, give it a SKU and a thumbnail.</p><button type="button" class="btn btn--gold" data-act="add">' + icon('plus') + 'Add artwork</button></div>';
                return;
            }
            box.innerHTML = this.items.map(a => this.rowHTML(a)).join('');
        }
        rowHTML(a) {
            const img = a.thumbnail ? '<img src="' + esc(mediaUrl(a.thumbnail, 320, 240, this)) + '" alt="">' : '<span class="none">No image</span>';
            const chips = a.colors.map(c => '<span class="mini">' + esc(c) + '</span>').concat(a.tags.map(t => '<span class="mini" style="background:#eef0f7">' + esc(t) + '</span>')).join('');
            const id = esc(a.id);
            return '<article class="card row' + (a.visible ? '' : ' row--hidden') + '" role="listitem" data-id="' + id + '"><div class="row__thumb">' + img + '</div>' +
                '<div class="row__main"><h3 class="row__title">' + esc(a.title) + ' ' + (a.isHero ? '<span class="pill pill--gold">Hero</span> ' : '') + '<span class="pill pill--' + (a.visible ? 'ok' : 'warn') + '">' + (a.visible ? 'Visible' : 'Hidden') + '</span></h3>' +
                '<div class="row__sku">' + esc(a.sku) + '</div><p class="row__meta">' + esc(a.collectionTitle) + ' · ' + plural(a.previewCount, 'preview', 'previews') + '</p>' +
                (stampLine(a) ? '<p class="row__meta row__stamp">' + esc(stampLine(a)) + '</p>' : '') +
                (chips ? '<div class="row__tags">' + chips + '</div>' : '') + '</div>' +
                '<div class="row__actions"><button type="button" class="btn btn--sm" data-act="edit" data-id="' + id + '">' + icon('edit') + 'Edit</button>' +
                '<button type="button" class="btn btn--ghost btn--sm" data-act="toggle" data-id="' + id + '">' + icon(a.visible ? 'eyeoff' : 'eye') + (a.visible ? 'Hide' : 'Show') + '</button>' +
                (ADD_COLOURWAY ? '<button type="button" class="btn btn--ghost btn--sm" data-act="colourway" data-id="' + id + '">' + icon('copy') + 'Add colourway</button>' : '') +
                (a.visible ? '<button type="button" class="btn btn--dangerline btn--sm" data-act="takedown" data-id="' + id + '">Licensed: take down</button>' : '') +
                '<button type="button" class="btn btn--dangerline btn--sm" data-act="delete" data-id="' + id + '">' + icon('trash') + 'Delete</button></div></article>';
        }

        onAct(act, el, e) {
            const id = el.getAttribute('data-id');
            if (act === 'add') return this.openForm(null, null);
            if (act === 'edit') return this.openForm(id, null);
            if (act === 'colourway') return this.colourwayFromList(id);
            if (act === 'colourway-form') return this.colourwayFromForm();
            if (act === 'toggle') return this.toggle(id, el);
            if (act === 'takedown') return this.takeDown(id);
            if (act === 'delete') return this.remove(id);
            if (act === 'clear') { this.f = { collectionId: '', visibility: 'all', q: '' }; this.renderShell(); this.reload(); return; }
            if (act === 'back' || act === 'cancel') return this.leaveForm();
            if (act === 'save') return this.save();
            super.onAct(act, el, e);
        }

        async toggle(id, btn) {
            const a = this.items.find(x => x.id === id);
            if (!a) return;
            btn.disabled = true;
            const r = await this.call('setArtworkVisible', { id, visible: !a.visible });
            if (!r.ok) { btn.disabled = false; this.toast(r.message || 'That didn’t work.', { error: true }); return; }
            this.toast(r.data.visible ? '“' + a.title + '” is visible to buyers again.' : '“' + a.title + '” is hidden from buyers.');
            this.reload();
        }
        async takeDown(id) {
            const a = this.items.find(x => x.id === id);
            if (!a) return;
            const res = await this.dialog({
                title: 'Licensed: take down “' + a.title + '”?', focus: 'cancel',
                body: '<p>This design has been licensed, so it will <b>leave the portfolio immediately</b>. Buyers will no longer see it anywhere (lists, search or direct links).</p><p>A note “Licensed: taken down” with today’s date is saved on the artwork, and nothing is deleted. You can bring it back later with “Show”.</p>',
                buttons: [{ id: 'cancel', label: 'Cancel', kind: 'ghost' }, { id: 'ok', label: 'Take down now', kind: 'danger' }]
            });
            if (res !== 'ok') return;
            const r = await this.call('takeDownArtwork', { id });
            if (!r.ok) { this.toast(r.message || 'That didn’t work.', { error: true }); return; }
            this.toast('“' + a.title + '” has left the portfolio.');
            this.reload();
        }
        async remove(id) {
            const a = this.items.find(x => x.id === id);
            if (!a) return;
            const btns = [{ id: 'cancel', label: 'Cancel', kind: 'ghost' }];
            if (a.visible) btns.push({ id: 'hide', label: 'Hide instead', kind: 'gold' });
            btns.push({ id: 'delete', label: 'Delete permanently', kind: 'danger' });
            const res = await this.dialog({
                title: 'Delete “' + a.title + '”?', focus: 'cancel', buttons: btns,
                body: '<p>This permanently deletes the artwork (' + esc(a.sku) + '). It can’t be undone.</p><p class="tip"><b>Tip:</b> If it has been licensed, use “Licensed: take down” instead. If you just want it out of sight, hide it. Both keep your data.</p>'
            });
            if (res === 'hide') { const btn = this.$('.row[data-id="' + id + '"] [data-act="toggle"]'); if (btn) this.toggle(id, btn); return; }
            if (res !== 'delete') return;
            const r = await this.call('deleteArtwork', { id });
            if (!r.ok) { this.toast(r.message || 'Could not delete.', { error: true }); return; }
            this.toast('“' + a.title + '” was deleted.');
            this.reload();
        }

        // ---------- colourway shortcut ----------
        prefillFrom(d) {
            return { fromTitle: d.title, collectionId: d.collectionId, type: d.type, format: d.format, mainColor: d.mainColor, colors: (d.colors || []).slice(), tags: (d.tags || []).slice() };
        }
        async colourwayFromList(id) {
            this.setMain(SKELETON);
            const r = await this.call('getArtworkForEdit', id);
            if (!r.ok) { this.showError(r); return; }
            this.openForm(null, this.prefillFrom(r.data));
        }
        async colourwayFromForm() {
            const fv = this.fv;
            if (!fv || !fv.original) return;
            if (this.isDirty() && !(await this.confirmDiscard())) return;
            this.openForm(null, this.prefillFrom(fv.original));
        }

        // ---------- form ----------
        async openForm(id, prefill) {
            this.setMain(SKELETON);
            const [sg, cr, r] = await Promise.all([this.ensureSugg(), this.call('listCollections'), id ? this.call('getArtworkForEdit', id) : Promise.resolve({ ok: true, data: null })]);
            if (!cr.ok) { this.showError(cr); return; }
            if (!r.ok) { this.showError(r); return; }
            this.cols = cr.data.items || this.cols;
            this.renderForm(r.data, sg, prefill);
        }
        renderForm(d, sg, prefill) {
            const isNew = !d;
            const v = d || { title: '', sku: '', collectionId: '', type: '', format: '', mainColor: '', description: '', thumbnail: '', previews: [], colors: [], tags: [], mockups: [], studio: [], isHero: false, visible: true, notes: '' };
            if (prefill) Object.assign(v, { collectionId: prefill.collectionId, type: prefill.type, format: prefill.format, mainColor: prefill.mainColor, colors: prefill.colors, tags: prefill.tags });
            const ch = sg.choices;
            const colOpts = '<option value="">Choose a collection…</option>' + this.cols.map(c => '<option value="' + esc(c.id) + '"' + (c.id === v.collectionId ? ' selected' : '') + '>' + esc(c.title) + ' (' + esc(c.sku) + ')' + (c.visible ? '' : ' [hidden]') + '</option>').join('');
            const heading = prefill ? 'Add a colourway' : (isNew ? 'Add an artwork' : esc(v.title || 'Edit artwork'));
            this.setMain('<section class="page"><div class="crumb"><button type="button" class="link" data-act="back">← Back to artworks</button></div>' +
                '<div class="page__head"><div><div class="eyebrow">' + (prefill ? 'New colourway' : isNew ? 'New' : 'Editing') + '</div><h1>' + (prefill ? heading : (isNew ? heading : heading)) + '</h1>' +
                '<p class="lede">Fields marked <b style="color:var(--bad)">*</b> are required.</p>' + (!isNew && !prefill && stampLine(v) ? '<p class="row__stamp">' + esc(stampLine(v)) + '</p>' : '') + '</div>' +
                (ADD_COLOURWAY && !isNew ? '<button type="button" class="btn btn--ghost" data-act="colourway-form">' + icon('copy') + 'Add colourway</button>' : '') + '</div>' +
                (prefill ? '<div class="banner banner--info" role="status">' + icon('info') + '<span>This is a new colourway of “' + esc(prefill.fromTitle) + '”. We copied the collection, type, format, colours and tags. <b>Please change the colour fields</b> and give it its own SKU, name and images.</span></div>' : '') +
                '<form class="form" id="form" novalidate autocomplete="off"><div class="banner banner--error" id="formerr" role="alert" hidden></div>' +
                '<fieldset class="group"><legend>Where it belongs</legend><div class="grid2">' +
                this.fieldHTML('collectionId', 'Collection', '<select id="f-collectionId" name="collectionId">' + colOpts + '</select>', { required: true, full: true }) + '</div></fieldset>' +
                '<fieldset class="group"><legend>Details</legend><div class="grid2">' +
                this.fieldHTML('title', 'Artwork name', this.textHTML('title', v.title, { maxlength: 150 }), { required: true }) +
                this.fieldHTML('sku', 'Artwork SKU', this.textHTML('sku', v.sku, { maxlength: 40, placeholder: 'BK0701P1' }), { required: true, live: true, help: 'Every colourway needs its own SKU. Usual format: BK0701P1.' }) +
                this.fieldHTML('type', 'Artwork type', this.selectHTML('type', ch.artworkTypes, v.type, 'Not set')) +
                this.fieldHTML('format', 'Artwork format', this.selectHTML('format', ch.formats, v.format, 'Not set')) +
                this.fieldHTML('mainColor', 'Main colour', this.textHTML('mainColor', v.mainColor, { list: true, options: sg.mainColors, maxlength: 40, placeholder: 'A plain colour, for example navy' }), { full: true, help: 'One plain colour word, used for search.' }) +
                '</div></fieldset>' +
                '<fieldset class="group"><legend>Colours and tags</legend><div class="grid2">' +
                this.fieldHTML('colors', 'Trending colours', '<div data-mount="colors"></div>', { plainLabel: true, full: true, help: 'Several allowed, for example Smoky amethyst. Press Enter after each one. Buyers can search by these.' }) +
                this.fieldHTML('tags', 'Use tags', '<div data-mount="tags"></div>', { plainLabel: true, full: true, help: 'What it can be used for: Scarves, Kids wear, Wallpaper… Press Enter after each one.' }) +
                '</div></fieldset>' +
                '<fieldset class="group"><legend>Description</legend>' + this.fieldHTML('description', 'Artwork description', '<textarea id="f-description" name="description" maxlength="6000">' + esc(v.description) + '</textarea>', { full: true, help: 'Optional. Plain text; leave a blank line between paragraphs.' }) + '</fieldset>' +
                '<fieldset class="group"><legend>Images</legend><p style="margin:0 0 1rem;font-size:.84rem;color:var(--muted)">' + esc(UPLOAD_HINT) + '</p><div class="grid2">' +
                this.fieldHTML('thumbnail', 'Thumbnail (shown on cards)', '<div data-mount="thumbnail"></div>', { required: true, plainLabel: true, full: true }) +
                this.fieldHTML('previews', 'Previews', '<div data-mount="previews"></div>', { plainLabel: true, full: true, help: 'This artwork’s preview images. Drag to reorder, or use the arrow buttons.' }) +
                this.fieldHTML('mockups', 'Mock-ups', '<div data-mount="mockups"></div>', { plainLabel: true, full: true, help: 'Images and videos, any shape.' }) +
                this.fieldHTML('studio', 'Studio', '<div data-mount="studio"></div>', { plainLabel: true, full: true, help: 'Images and videos, any shape.' }) +
                '</div></fieldset>' +
                '<fieldset class="group"><legend>Visibility and notes</legend><div class="grid2">' +
                '<div class="field">' + this.switchHTML('isHero', 'Hero artwork', v.isHero) + '<div class="help">Shown first in its collection.</div></div>' +
                '<div class="field">' + this.switchHTML('visible', 'Visible in the portfolio', v.visible) + '<div class="help">Switch off to hide it from buyers.</div></div>' +
                this.fieldHTML('notes', 'Internal notes', '<textarea id="f-notes" name="notes" maxlength="1000">' + esc(v.notes) + '</textarea>', { full: true, help: 'Only you see this. It never reaches a buyer.' }) +
                '</div></fieldset></form>' +
                '<div class="savebar"><span class="note" id="savenote"></span><button type="button" class="btn btn--ghost" data-act="cancel">Cancel</button><button type="button" class="btn btn--gold" id="save" data-act="save">Save artwork</button></div></section>');

            const fv = this.fv = { kind: 'artwork', id: d ? d.id : '', original: d, media: {}, tags: {}, snapshot: '' };
            const mk = (name, label, multi, video) => { fv.media[name] = new MediaField(this, { name, label, multi, video, onChange: () => this.onFormChange() }); this.mount(name, fv.media[name]); };
            mk('thumbnail', 'thumbnail', false, false);
            mk('previews', 'previews', true, false);
            mk('mockups', 'mock-ups', true, true);
            mk('studio', 'studio', true, true);
            fv.media.thumbnail.setValue(v.thumbnail || null);
            fv.media.previews.setValue(v.previews);
            fv.media.mockups.setValue(v.mockups);
            fv.media.studio.setValue(v.studio);
            fv.tags.colors = new TagsField(this, { name: 'colors', label: 'Trending colours', listKey: 'trendingColors', max: 20, placeholder: 'Type a colour and press Enter', onChange: () => this.onFormChange() });
            fv.tags.tags = new TagsField(this, { name: 'tags', label: 'Use tags', listKey: 'useTags', max: 30, placeholder: 'Type a tag and press Enter', onChange: () => this.onFormChange() });
            this.mount('colors', fv.tags.colors); this.mount('tags', fv.tags.tags);
            fv.tags.colors.setValue(v.colors); fv.tags.tags.setValue(v.tags);
            fv.collect = () => ({
                id: fv.id, collectionId: this.val('collectionId'), title: this.val('title').trim(), sku: this.val('sku').trim(), type: this.val('type'), format: this.val('format'),
                mainColor: this.val('mainColor').trim(), description: this.val('description'), colors: fv.tags.colors.getValue(), tags: fv.tags.tags.getValue(),
                isHero: !!this.val('isHero'), visible: !!this.val('visible'), notes: this.val('notes'),
                thumbnail: fv.media.thumbnail.getValue(), previews: fv.media.previews.getValue(), mockups: fv.media.mockups.getValue(), studio: fv.media.studio.getValue()
            });
            this.wireSku('artwork', fv.id);
            this.wireHints({ mainColor: 'mainColors' });
            this.$('#form').addEventListener('submit', e => { e.preventDefault(); this.save(); });
            // a colourway starts "dirty": it is a new artwork the owner has not saved yet
            this.takeSnapshot();
            if (prefill) fv.snapshot = '';
            const first = this.$(prefill ? '[name="sku"]' : '[name="title"]'); if (first && (isNew || prefill)) first.focus({ preventScroll: true });
        }
        onFormChange() { /* hook: dirty state is computed on demand */ }
        async leaveForm() {
            if (this.isDirty() && !(await this.confirmDiscard())) return;
            this.fv = null;
            this.showMain();
        }
        async save() {
            const fv = this.fv;
            if (!fv) return;
            if (this.mediaBusy()) { this.toast('Please wait for the uploads to finish first.', { error: true }); return; }
            this.clearErrors();
            const payload = fv.collect();
            this.setSaving(true, 'Save artwork');
            const r = await this.call('saveArtwork', payload);
            this.setSaving(false, 'Save artwork');
            if (r.ok) {
                this.sgStale = true;
                this.fv = null;
                await this.showMain();
                this.toast('“' + (r.data.item.title || payload.title) + '” was saved.');
                return;
            }
            if (r.code === 'VALIDATION' && r.fields) {
                this.showErrors(r.fields);
                this.toast('Please check the highlighted fields.', { error: true });
                return;
            }
            this.showFormError(r);
        }
    }

    // =====================================================================
    // <bk-admin>: the one element on the one admin page. Starts on Access; the tabs switch section in place.
    // =====================================================================
    const VIEWS = { adminAccess: BkAdminAccess, adminCollections: BkAdminCollections, adminArtworks: BkAdminArtworks };

    class BkAdmin extends BkAdminAccess {
        constructor() {
            super();
            // state the Artworks section expects from its own constructor
            this.f = { collectionId: '', visibility: 'all', q: '' };
            this.cols = [];
            this.items = [];
            this._reloadSeq = 0;
        }
    }

    if (!customElements.get('bk-admin')) customElements.define('bk-admin', BkAdmin);
})();
