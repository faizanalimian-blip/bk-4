// Web methods for Katarina's admin pages (Access / Collections / Artworks), called through
// public/bk/admin-controller.js. All writes happen here, never from the browser.
//
// ADMIN SWITCH: while ADMIN_CHECK in backend/bk/config.js is false (testing as normal pages) these methods only need a
// logged-in member. Set it to true before the pages go live: then every call also requires the site's Admin role.
//
// Wix needs the function passed to webMethod() written inline (see portfolio.web.js).
// WIX RULE: write the permission as Permissions.SiteMember (or .Anyone / .Admin) directly inside webMethod(...), never through a
// variable, and write the function inline too. Wix reads these statically; with a variable it dropped EVERY method in the file
// (the page then saw them all as undefined). dev/test/backend.test.mjs fails if this rule is broken.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import {
    COLLECTION_IDS, F, STATUS, CHOICES, SKU_HINT, SITE_URL, PAGES, ADMIN_CHECK, UPLOAD
} from 'backend/bk/config';
import { run, BkError } from 'backend/bk/errors';
import { assertAdmin } from 'backend/bk/access';
import { emailBuyer } from 'backend/bk/notify';
import { queryAll, findBySku } from 'backend/bk/store';
import {
    cleanStr, isSku, plainToHtml, htmlToPlain, normalizeMedia, mediaToStorage, isStorableMediaSrc,
    uniqCI, sortAlpha, toISODate, toISODateTime, toTime, naturalCompare, refId
} from 'backend/bk/text';

const OPTS = { suppressAuth: true };
const C = F.collection;
const W = F.artwork;
const A = F.access;
const arr = v => (Array.isArray(v) ? v : []);

// ---------- DTOs (admin sees everything, including hidden items and notes) ----------
function accessDto(r) {
    return {
        id: r._id, email: r[A.email] || '', memberId: r[A.memberId] || '', name: r[A.name] || '', company: r[A.company] || '',
        website: r[A.website] || '', message: r[A.message] || '', status: r[A.status] || STATUS.MEMBER,
        joinedAt: toISODateTime(r[A.joinedAt]), requestedAt: toISODateTime(r[A.requestedAt]),
        approvedAt: toISODateTime(r[A.approvedAt]), notes: r[A.notes] || '',
        position: r[A.position] || '', contactEmail: r[A.contactEmail] || '', consentAt: toISODateTime(r[A.consentAt]),
        rejectReason: r[A.rejectReason] || ''
    };
}

function collectionRow(c, arts) {
    const mine = arts.filter(a => refId(a[W.collection]) === c._id);
    return {
        id: c._id, sku: c[C.sku] || '', title: c[C.title] || '', mainImage: c[C.mainImage] || '',
        season: c[C.season] || '', designTrend: c[C.designTrend] || '', category: c[C.category] || '',
        year: toISODate(c[C.year]), visible: c[C.visible] === true,
        added: toISODateTime(c._createdDate), edited: toISODateTime(c._updatedDate),
        artworkCount: mine.length, visibleArtworkCount: mine.filter(a => a[W.visible] === true).length
    };
}

function collectionEdit(c) {
    return {
        id: c._id, title: c[C.title] || '', sku: c[C.sku] || '', mainImage: c[C.mainImage] || '',
        story: htmlToPlain(c[C.story]), size: c[C.size] || '', format: c[C.format] || '',
        images: normalizeMedia(c[C.images]), year: toISODate(c[C.year]), category: c[C.category] || '',
        season: c[C.season] || '', designTrend: c[C.designTrend] || '', visible: c[C.visible] === true,
        notes: c[C.notes] || '',
        added: toISODateTime(c._createdDate), edited: toISODateTime(c._updatedDate)
    };
}

function artworkRow(a, colById) {
    const c = colById.get(refId(a[W.collection])) || {};
    return {
        id: a._id, sku: a[W.sku] || '', title: a[W.title] || '', thumbnail: a[W.thumbnail] || '',
        collectionId: refId(a[W.collection]), collectionTitle: c[C.title] || '(missing collection)', collectionSku: c[C.sku] || '',
        mainColor: a[W.mainColor] || '', colors: arr(a[W.colors]), tags: arr(a[W.tags]),
        isHero: a[W.isHero] === true, visible: a[W.visible] === true, previewCount: arr(a[W.previews]).length,
        added: toISODateTime(a._createdDate), edited: toISODateTime(a._updatedDate)
    };
}

function artworkEdit(a) {
    return {
        id: a._id, title: a[W.title] || '', sku: a[W.sku] || '', collectionId: refId(a[W.collection]),
        type: a[W.type] || '', format: a[W.format] || '', mainColor: a[W.mainColor] || '',
        description: htmlToPlain(a[W.description]), thumbnail: a[W.thumbnail] || '',
        previews: normalizeMedia(a[W.previews]), colors: arr(a[W.colors]), tags: arr(a[W.tags]),
        mockups: normalizeMedia(a[W.mockups]), studio: normalizeMedia(a[W.studio]),
        isHero: a[W.isHero] === true, visible: a[W.visible] === true, notes: a[W.notes] || '',
        added: toISODateTime(a._createdDate), edited: toISODateTime(a._updatedDate)
    };
}

// ---------- validation helpers ----------
function fail(fields, message) {
    throw new BkError('VALIDATION', message || 'Please check the highlighted fields.', fields);
}

function mediaList(list, max, label, fields, key) {
    const out = [];
    for (const item of arr(list)) {
        const src = mediaToStorage(item);
        if (!src) continue;
        if (!isStorableMediaSrc(src)) { fields[key] = label + ' contains an item that is not an uploaded file.'; return []; }
        out.push(src);
    }
    if (out.length > max) fields[key] = label + ' can hold at most ' + max + ' items.';
    return out;
}

function cleanList(list, maxItems, maxLen) {
    return uniqCI(arr(list).map(v => cleanStr(v, maxLen))).slice(0, maxItems);
}

function parseYear(v, fields) {
    const s = cleanStr(v, 10);
    if (!s) return null;
    const iso = /^\d{4}$/.test(s) ? s + '-01-01' : s;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || isNaN(new Date(iso + 'T00:00:00Z').getTime())) {
        fields.year = 'Use a year (2026) or a date (2026-09-01).';
        return null;
    }
    return new Date(iso + 'T00:00:00Z');
}

// ---------- overview ----------
export const getOverview = webMethod(Permissions.SiteMember, async (...args) => run(async () => {
    const [access, cols, arts] = await Promise.all([
        queryAll(COLLECTION_IDS.ACCESS), queryAll(COLLECTION_IDS.COLLECTIONS), queryAll(COLLECTION_IDS.ARTWORKS)
    ]);
    const counts = { member: 0, requested: 0, approved: 0, rejected: 0 };
    access.forEach(r => { const s = r[A.status] || STATUS.MEMBER; if (counts[s] !== undefined) counts[s] += 1; });
    return {
        adminCheck: ADMIN_CHECK, access: counts,
        collections: { total: cols.length, hidden: cols.filter(c => c[C.visible] !== true).length },
        artworks: { total: arts.length, hidden: arts.filter(a => a[W.visible] !== true).length }
    };
}, args, assertAdmin));

// ---------- access (approve / reject buyers) ----------
export const listAccess = webMethod(Permissions.SiteMember, async (...args) => run(async (filter = {}) => {
    const rows = (await queryAll(COLLECTION_IDS.ACCESS)).map(accessDto);
    const counts = { member: 0, requested: 0, approved: 0, rejected: 0 };
    rows.forEach(r => { if (counts[r.status] !== undefined) counts[r.status] += 1; });
    const want = cleanStr(filter.status, 20);
    const order = { requested: 0, member: 1, approved: 2, rejected: 3 };
    const items = rows
        .filter(r => !want || want === 'all' || r.status === want)
        .sort((a, b) => ((order[a.status] || 0) - (order[b.status] || 0)) ||
            (String(b.requestedAt || b.joinedAt).localeCompare(String(a.requestedAt || a.joinedAt))));
    return { items, counts };
}, args, assertAdmin));

export const setAccessStatus = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const status = cleanStr(input.status, 20);
    if (Object.values(STATUS).indexOf(status) < 0) throw new BkError('VALIDATION', 'Unknown status.');
    const row = await wixData.get(COLLECTION_IDS.ACCESS, cleanStr(input.id, 60), OPTS);
    if (!row) throw new BkError('NOT_FOUND', 'This person was not found.');
    const before = row[A.status];
    row[A.status] = status;
    if (status === STATUS.APPROVED && before !== STATUS.APPROVED) row[A.approvedAt] = new Date();
    if (input.notes !== undefined) row[A.notes] = cleanStr(input.notes, 1000);
    // an optional reason travels with every rejection / removal (kept for the studio, passed to the e-mail)
    if (status === STATUS.REJECTED) row[A.rejectReason] = cleanStr(input.reason, 500);
    else if (status === STATUS.APPROVED) row[A.rejectReason] = '';
    const saved = await wixData.update(COLLECTION_IDS.ACCESS, row, OPTS);
    console.log('[BK] access changed: ' + (saved[A.email] || saved._id) + ' ' + before + ' -> ' + status);

    let emailed = false;
    const reason = saved[A.rejectReason] || '';
    const vars = { name: saved[A.name] || '', reason, reasonLine: reason ? 'Note from the studio: ' + reason : '', portalUrl: SITE_URL + PAGES.portfolio };
    if (saved[A.memberId] && String(saved[A.memberId]).indexOf('SAMPLE-') !== 0) {
        if (status === STATUS.APPROVED && before !== STATUS.APPROVED) emailed = await emailBuyer('buyerApproved', saved[A.memberId], vars);
        if (status === STATUS.REJECTED && before !== STATUS.REJECTED) emailed = await emailBuyer('buyerRejected', saved[A.memberId], vars);
    }
    return { item: accessDto(saved), emailed };
}, args, assertAdmin));

// ---------- collections ----------
export const listCollections = webMethod(Permissions.SiteMember, async (...args) => run(async () => {
    const [cols, arts] = await Promise.all([queryAll(COLLECTION_IDS.COLLECTIONS), queryAll(COLLECTION_IDS.ARTWORKS)]);
    const items = cols
        .sort((a, b) => (toTime(b[C.year]) - toTime(a[C.year])) || naturalCompare(a[C.title], b[C.title]))
        .map(c => collectionRow(c, arts));
    return { items };
}, args, assertAdmin));

export const getCollectionForEdit = webMethod(Permissions.SiteMember, async (...args) => run(async (id) => {
    const c = await wixData.get(COLLECTION_IDS.COLLECTIONS, cleanStr(id, 60), OPTS);
    if (!c) throw new BkError('NOT_FOUND', 'Collection not found.');
    return collectionEdit(c);
}, args, assertAdmin));

export const saveCollection = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const id = cleanStr(input.id, 60);
    const fields = {};
    const title = cleanStr(input.title, 150);
    const sku = cleanStr(input.sku, 40);
    const category = cleanStr(input.category, 60);
    const season = cleanStr(input.season, 40);
    const designTrend = cleanStr(input.designTrend, 60);
    const size = cleanStr(input.size, 20);
    const format = cleanStr(input.format, 20);
    const mainImage = mediaToStorage(input.mainImage);

    if (!title) fields.title = 'Collection name is required.';
    if (!sku) fields.sku = 'Collection SKU is required.';
    else if (!isSku(sku)) fields.sku = 'Use letters, numbers, dots, dashes only, for example BK0701C1.';
    else {
        const clash = await findBySku('collection', sku, id);
        if (clash) fields.sku = 'This SKU is already used by "' + clash[C.title] + '".';
    }
    if (CHOICES.categories.indexOf(category) < 0) fields.category = 'Please choose a category.';
    if (!season) fields.season = 'Season is required (one per collection).';
    if (size && CHOICES.sizes.indexOf(size) < 0) fields.size = 'Choose Full, Midi or Mini.';
    if (format && CHOICES.formats.indexOf(format) < 0) fields.format = 'Choose Vector or Raster.';
    if (!mainImage) fields.mainImage = 'The main image (mood board) is required.';
    else if (!isStorableMediaSrc(mainImage)) fields.mainImage = 'The main image is not an uploaded file.';
    const year = parseYear(input.year, fields);
    const images = mediaList(input.images, 60, 'Collection images', fields, 'images');
    if (Object.keys(fields).length) fail(fields);

    const data = {
        [C.title]: title, [C.sku]: sku, [C.mainImage]: mainImage, [C.story]: plainToHtml(cleanStr(input.story, 6000)),
        [C.size]: size, [C.format]: format, [C.images]: images, [C.year]: year, [C.category]: category,
        [C.season]: season, [C.designTrend]: designTrend, [C.visible]: input.visible !== false,
        [C.notes]: cleanStr(input.notes, 1000)
    };
    let saved;
    if (id) {
        const existing = await wixData.get(COLLECTION_IDS.COLLECTIONS, id, OPTS);
        if (!existing) throw new BkError('NOT_FOUND', 'Collection not found.');
        saved = await wixData.update(COLLECTION_IDS.COLLECTIONS, Object.assign({}, existing, data), OPTS);
    } else {
        saved = await wixData.insert(COLLECTION_IDS.COLLECTIONS, data, OPTS);
    }
    return { id: saved._id, item: collectionEdit(saved) };
}, args, assertAdmin));

export const setCollectionVisible = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const c = await wixData.get(COLLECTION_IDS.COLLECTIONS, cleanStr(input.id, 60), OPTS);
    if (!c) throw new BkError('NOT_FOUND', 'Collection not found.');
    c[C.visible] = input.visible === true;
    await wixData.update(COLLECTION_IDS.COLLECTIONS, c, OPTS);
    return { id: c._id, visible: c[C.visible] };
}, args, assertAdmin));

export const deleteCollection = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const id = cleanStr(input.id, 60);
    const c = await wixData.get(COLLECTION_IDS.COLLECTIONS, id, OPTS);
    if (!c) throw new BkError('NOT_FOUND', 'Collection not found.');
    const arts = (await queryAll(COLLECTION_IDS.ARTWORKS)).filter(a => refId(a[W.collection]) === id);
    if (arts.length) {
        throw new BkError('HAS_ARTWORKS', 'This collection still has ' + arts.length + ' artwork' + (arts.length === 1 ? '' : 's') +
            '. Hide the collection instead, or move or delete its artworks first.');
    }
    await wixData.remove(COLLECTION_IDS.COLLECTIONS, id, OPTS);
    return { id };
}, args, assertAdmin));

// ---------- artworks ----------
export const listArtworks = webMethod(Permissions.SiteMember, async (...args) => run(async (filter = {}) => {
    const [cols, arts] = await Promise.all([queryAll(COLLECTION_IDS.COLLECTIONS), queryAll(COLLECTION_IDS.ARTWORKS)]);
    const colById = new Map(cols.map(c => [c._id, c]));
    const q = cleanStr(filter.q, 80).toLowerCase();
    const collectionId = cleanStr(filter.collectionId, 60);
    const vis = cleanStr(filter.visibility, 10);
    const items = arts
        .filter(a => !collectionId || refId(a[W.collection]) === collectionId)
        .filter(a => vis === 'visible' ? a[W.visible] === true : vis === 'hidden' ? a[W.visible] !== true : true)
        .filter(a => !q || String(a[W.title] || '').toLowerCase().indexOf(q) >= 0 || String(a[W.sku] || '').toLowerCase().indexOf(q) >= 0)
        .sort((a, b) => naturalCompare(a[W.sku], b[W.sku]))
        .map(a => artworkRow(a, colById));
    return { items, total: arts.length };
}, args, assertAdmin));

export const getArtworkForEdit = webMethod(Permissions.SiteMember, async (...args) => run(async (id) => {
    const a = await wixData.get(COLLECTION_IDS.ARTWORKS, cleanStr(id, 60), OPTS);
    if (!a) throw new BkError('NOT_FOUND', 'Artwork not found.');
    return artworkEdit(a);
}, args, assertAdmin));

export const saveArtwork = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const id = cleanStr(input.id, 60);
    const fields = {};
    const title = cleanStr(input.title, 150);
    const sku = cleanStr(input.sku, 40);
    const collectionId = cleanStr(input.collectionId, 60);
    const type = cleanStr(input.type, 40);
    const format = cleanStr(input.format, 20);
    const mainColor = cleanStr(input.mainColor, 40);
    const thumbnail = mediaToStorage(input.thumbnail);

    if (!title) fields.title = 'Artwork name is required.';
    if (!sku) fields.sku = 'Artwork SKU is required.';
    else if (!isSku(sku)) fields.sku = 'Use letters, numbers, dots, dashes only, for example BK0701P1.';
    else {
        const clash = await findBySku('artwork', sku, id);
        if (clash) fields.sku = 'This SKU is already used by "' + clash[W.title] + '".';
    }
    if (!collectionId) fields.collectionId = 'Please choose the collection.';
    else if (!(await wixData.get(COLLECTION_IDS.COLLECTIONS, collectionId, OPTS))) fields.collectionId = 'That collection no longer exists.';
    if (type && CHOICES.artworkTypes.indexOf(type) < 0) fields.type = 'Choose Seamless pattern, Illustration or Placement print.';
    if (format && CHOICES.formats.indexOf(format) < 0) fields.format = 'Choose Vector or Raster.';
    if (!thumbnail) fields.thumbnail = 'The thumbnail is required.';
    else if (!isStorableMediaSrc(thumbnail)) fields.thumbnail = 'The thumbnail is not an uploaded file.';
    const previews = mediaList(input.previews, 60, 'Previews', fields, 'previews');
    const mockups = mediaList(input.mockups, 60, 'Mock-ups', fields, 'mockups');
    const studio = mediaList(input.studio, 60, 'Studio', fields, 'studio');
    if (Object.keys(fields).length) fail(fields);

    const data = {
        [W.title]: title, [W.sku]: sku, [W.collection]: collectionId, [W.type]: type, [W.format]: format,
        [W.mainColor]: mainColor, [W.description]: plainToHtml(cleanStr(input.description, 6000)), [W.thumbnail]: thumbnail,
        [W.previews]: previews, [W.colors]: cleanList(input.colors, 20, 40), [W.tags]: cleanList(input.tags, 30, 40),
        [W.mockups]: mockups, [W.studio]: studio, [W.isHero]: input.isHero === true, [W.visible]: input.visible !== false,
        [W.notes]: cleanStr(input.notes, 1000)
    };
    let saved;
    if (id) {
        const existing = await wixData.get(COLLECTION_IDS.ARTWORKS, id, OPTS);
        if (!existing) throw new BkError('NOT_FOUND', 'Artwork not found.');
        saved = await wixData.update(COLLECTION_IDS.ARTWORKS, Object.assign({}, existing, data), OPTS);
    } else {
        saved = await wixData.insert(COLLECTION_IDS.ARTWORKS, data, OPTS);
    }
    return { id: saved._id, item: artworkEdit(saved) };
}, args, assertAdmin));

export const setArtworkVisible = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const a = await wixData.get(COLLECTION_IDS.ARTWORKS, cleanStr(input.id, 60), OPTS);
    if (!a) throw new BkError('NOT_FOUND', 'Artwork not found.');
    a[W.visible] = input.visible === true;
    await wixData.update(COLLECTION_IDS.ARTWORKS, a, OPTS);
    return { id: a._id, visible: a[W.visible] };
}, args, assertAdmin));

// "Licensed: take down": the design leaves the portfolio straight away (visible = false) and the date is noted.
export const takeDownArtwork = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const a = await wixData.get(COLLECTION_IDS.ARTWORKS, cleanStr(input.id, 60), OPTS);
    if (!a) throw new BkError('NOT_FOUND', 'Artwork not found.');
    a[W.visible] = false;
    a[W.notes] = cleanStr((a[W.notes] ? a[W.notes] + '\n' : '') + 'Licensed: taken down ' + new Date().toISOString().slice(0, 10), 1000);
    await wixData.update(COLLECTION_IDS.ARTWORKS, a, OPTS);
    return { id: a._id, visible: false };
}, args, assertAdmin));

export const deleteArtwork = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const id = cleanStr(input.id, 60);
    if (!(await wixData.get(COLLECTION_IDS.ARTWORKS, id, OPTS))) throw new BkError('NOT_FOUND', 'Artwork not found.');
    await wixData.remove(COLLECTION_IDS.ARTWORKS, id, OPTS);
    return { id };
}, args, assertAdmin));

// ---------- data quality ----------
export const checkSku = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const kind = input.kind === 'collection' ? 'collection' : 'artwork';
    const sku = cleanStr(input.sku, 40);
    if (!sku) return { available: false, formatOk: false, message: 'Enter a SKU.' };
    if (!isSku(sku)) return { available: false, formatOk: false, message: 'Use letters, numbers, dots, dashes only.' };
    const clash = await findBySku(kind, sku, cleanStr(input.excludeId, 60));
    const formatOk = SKU_HINT[kind].test(sku);
    if (clash) {
        const name = kind === 'collection' ? clash[C.title] : clash[W.title];
        return { available: false, formatOk, message: 'Already used by "' + name + '".' };
    }
    return { available: true, formatOk, message: formatOk ? 'Available.' : 'Available. Usual format: ' + (kind === 'collection' ? 'BK0701C1' : 'BK0701P1') + '.' };
}, args, assertAdmin));

// Values already in use (so "Smoky" and "Smokey" don't both appear in the buyers' dropdowns) + the fixed choices.
export const getSuggestions = webMethod(Permissions.SiteMember, async (...args) => run(async () => {
    const [cols, arts] = await Promise.all([queryAll(COLLECTION_IDS.COLLECTIONS), queryAll(COLLECTION_IDS.ARTWORKS)]);
    const flat = pick => [].concat.apply([], arts.map(a => arr(a[pick])));
    return {
        seasons: sortAlpha(uniqCI(cols.map(c => c[C.season]))),
        designTrends: sortAlpha(uniqCI(cols.map(c => c[C.designTrend]))),
        trendingColors: sortAlpha(uniqCI(flat(W.colors))),
        useTags: sortAlpha(uniqCI(flat(W.tags))),
        mainColors: sortAlpha(uniqCI(arts.map(a => a[W.mainColor]))),
        choices: CHOICES,
        upload: { maxImageMB: UPLOAD.MAX_IMAGE_MB, maxVideoMB: UPLOAD.MAX_VIDEO_MB, mime: UPLOAD.MIME_ALLOWED }
    };
}, args, assertAdmin));

// Uploads live in backend/dashboard-upload.web.js on purpose: they need @wix/media and @wix/essentials (wix install). Kept in
// their own module, a missing package can only break uploads, never the rest of the admin.
