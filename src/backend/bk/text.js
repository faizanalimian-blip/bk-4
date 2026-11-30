// Pure helpers (no Wix imports) so they can be unit tested with plain Node.

export function cleanStr(v, max) {
    const s = String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
    return max ? s.slice(0, max) : s;
}

export function isEmail(v) {
    return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(String(v || ''));
}

export function isSku(v) {
    return /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/.test(String(v || ''));
}

export function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Keep only a tiny set of formatting tags, and never any attributes except a safe <a href>.
const ALLOWED_TAGS = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'a']);

function safeHref(raw) {
    const h = String(raw || '').trim();
    return /^(https?:\/\/|mailto:|\/)/i.test(h) ? h : '';
}

export function sanitizeHtml(html) {
    if (!html) return '';
    let s = String(html);
    s = s.replace(/<!--[\s\S]*?-->/g, '');
    s = s.replace(/<(script|style|iframe|object|embed|svg|math|form|noscript)\b[\s\S]*?<\/\1\s*>/gi, '');
    let out = '';
    let last = 0;
    const re = /<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
    let m;
    while ((m = re.exec(s))) {
        out += s.slice(last, m.index).replace(/</g, '&lt;').replace(/>/g, '&gt;');
        last = re.lastIndex;
        const closing = m[1] === '/';
        const tag = m[2].toLowerCase();
        if (!ALLOWED_TAGS.has(tag)) continue;
        if (closing) { out += '</' + tag + '>'; continue; }
        if (tag === 'a') {
            const hm = /\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[3] || '');
            const href = safeHref(hm ? (hm[2] || hm[3] || hm[4]) : '');
            out += href ? '<a href="' + escapeHtml(href) + '" rel="noopener noreferrer" target="_blank">' : '<a>';
        } else {
            out += '<' + tag + '>';
        }
    }
    out += s.slice(last).replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return out;
}

export function stripHtml(html, max) {
    const t = String(html || '')
        .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ')
        .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, ' ')
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ').trim();
    if (max && t.length > max) return t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
    return t;
}

// The dashboard edits stories as plain text (blank line = new paragraph); the CMS keeps simple HTML.
export function plainToHtml(text) {
    const paras = String(text || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    return paras.map(p => '<p>' + escapeHtml(p).replace(/\n/g, '<br>') + '</p>').join('');
}

export function htmlToPlain(html) {
    return String(html || '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|h[1-6]|blockquote)>/gi, '\n\n')
        .replace(/<li>/gi, '- ').replace(/<\/li>/gi, '\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
        .replace(/\n{3,}/g, '\n\n').trim();
}

// ---------- media ----------
const VIDEO_EXT = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;

export function hashParams(src) {
    const i = String(src).indexOf('#');
    const out = {};
    if (i < 0) return out;
    String(src).slice(i + 1).split('&').forEach(p => {
        const [k, v] = p.split('=');
        if (k) out[k] = decodeURIComponent(v || '');
    });
    return out;
}

// One gallery/image value (a string, or the object Wix Data may return) -> { type, src, w, h, poster } or null
export function normalizeMediaItem(v) {
    if (!v) return null;
    const isObj = typeof v === 'object';
    const src = isObj ? (v.src || v.url || v.uri || '') : String(v);
    if (!src) return null;
    let type = isObj && (v.type === 'video' || v.type === 'image') ? v.type : '';
    if (!type) type = /^wix:video:/i.test(src) || VIDEO_EXT.test(src) ? 'video' : 'image';
    const h = hashParams(src);
    const settings = (isObj && v.settings) || {};
    const w = Number((isObj && (v.width || settings.width)) || h.originWidth || h.posterWidth || 0) || 0;
    const ht = Number((isObj && (v.height || settings.height)) || h.originHeight || h.posterHeight || 0) || 0;
    const item = { type, src };
    if (w && ht) { item.w = w; item.h = ht; }
    if (type === 'video') {
        const poster = (isObj && v.poster) || h.posterUri || '';
        if (poster) item.poster = poster;
    }
    return item;
}

export function normalizeMedia(value) {
    if (!value) return [];
    const arr = Array.isArray(value) ? value : [value];
    return arr.map(normalizeMediaItem).filter(Boolean);
}

// What the dashboard sends back -> what is stored in the CMS (a plain string per item, in the order she set)
export function mediaToStorage(item) {
    const it = typeof item === 'string' ? { src: item } : (item || {});
    let src = String(it.src || '').trim();
    if (!src) return '';
    if (/^wix:image:\/\//i.test(src) && src.indexOf('#') < 0 && it.w && it.h) {
        src += '#originWidth=' + Math.round(it.w) + '&originHeight=' + Math.round(it.h);
    }
    return src;
}

export function isStorableMediaSrc(src) {
    return /^(wix:(image|video):\/\/v1\/|https:\/\/)/i.test(String(src || ''));
}

// ---------- lists ----------
export function uniqCI(values) {
    const seen = new Map();
    for (const raw of values) {
        const v = cleanStr(raw);
        if (!v) continue;
        const k = v.toLowerCase();
        if (!seen.has(k)) seen.set(k, v);
    }
    return Array.from(seen.values());
}

export function sortAlpha(arr) {
    return arr.slice().sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true }));
}

export function toISODate(v) {
    if (!v) return '';
    let d = null;
    if (v instanceof Date) d = v;
    else if (typeof v === 'object' && v.$date) d = new Date(v.$date);
    else if (typeof v === 'string') d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T00:00:00Z') : new Date(v);
    return d && !isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : '';
}

export function toTime(v) {
    const iso = toISODate(v);
    return iso ? new Date(iso + 'T00:00:00Z').getTime() : 0;
}

export function toISODateTime(v) {
    if (!v) return '';
    const d = v instanceof Date ? v : new Date(typeof v === 'object' && v.$date ? v.$date : v);
    return isNaN(d.getTime()) ? '' : d.toISOString();
}

export function naturalCompare(a, b) {
    return String(a || '').localeCompare(String(b || ''), undefined, { sensitivity: 'base', numeric: true });
}

export function refId(v) {
    if (!v) return '';
    if (typeof v === 'string') return v;
    return String(v._id || v.id || '');
}
