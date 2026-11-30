// Reading the CMS and shaping what leaves the server. Every buyer-facing object goes through pick() with
// DISPLAY_FIELDS, so internalNotes, visible and system fields can never reach a browser by accident.
import wixData from 'wix-data';
import { COLLECTION_IDS, F, DISPLAY_FIELDS, pick } from 'backend/bk/config';
import { sanitizeHtml, stripHtml, normalizeMedia, uniqCI, sortAlpha, toISODate, toISODateTime, toTime, naturalCompare, refId } from 'backend/bk/text';

const OPTS = { suppressAuth: true };
const C = F.collection;
const W = F.artwork;

export async function queryAll(collectionId, build) {
    let q = wixData.query(collectionId);
    if (build) q = build(q);
    let res = await q.limit(1000).find(OPTS);
    const items = res.items.slice();
    while (res.hasNext()) {
        res = await res.next();
        items.push.apply(items, res.items);
    }
    return items;
}

const arr = v => (Array.isArray(v) ? v : []);
const isTrue = v => v === true;

// ---------- what buyers may see: visible artworks inside visible collections only ----------
export async function loadVisible() {
    const cols = (await queryAll(COLLECTION_IDS.COLLECTIONS, q => q.eq(C.visible, true)));
    const byId = new Map(cols.map(c => [c._id, c]));
    const arts = (await queryAll(COLLECTION_IDS.ARTWORKS, q => q.eq(W.visible, true)))
        .filter(a => isTrue(a[W.visible]) && byId.has(refId(a[W.collection])));
    return { cols: cols.filter(c => isTrue(c[C.visible])), arts, byId };
}

function newestFirst(a, b) {
    return (toTime(b[C.year]) - toTime(a[C.year])) || naturalCompare(a[C.title], b[C.title]);
}
function heroFirst(a, b) {
    return ((b[W.isHero] === true) - (a[W.isHero] === true)) || naturalCompare(a[W.title], b[W.title]);
}

export function artworkCard(a, col) {
    return pick({
        sku: a[W.sku], title: a[W.title], thumbnail: a[W.thumbnail] || '',
        collectionSku: col[C.sku], collectionTitle: col[C.title],
        mainColor: a[W.mainColor] || '', colors: uniqCI(arr(a[W.colors])), tags: uniqCI(arr(a[W.tags])),
        category: col[C.category] || '', season: col[C.season] || '', designTrend: col[C.designTrend] || '',
        isHero: a[W.isHero] === true, type: a[W.type] || '', format: a[W.format] || ''
    }, DISPLAY_FIELDS.artworkCard);
}

export function collectionCard(c, arts) {
    const sorted = arts.slice().sort(heroFirst);
    return pick({
        sku: c[C.sku], title: c[C.title], mainImage: c[C.mainImage] || '',
        story: stripHtml(c[C.story], 320),
        season: c[C.season] || '', designTrend: c[C.designTrend] || '', category: c[C.category] || '',
        size: c[C.size] || '', format: c[C.format] || '', year: toISODate(c[C.year]),
        artworkCount: arts.length,
        // a collection matches a colour / tag when ANY of its visible artworks has it
        colors: uniqCI([].concat.apply([], arts.map(a => arr(a[W.colors])))),
        tags: uniqCI([].concat.apply([], arts.map(a => arr(a[W.tags])))),
        thumbs: sorted.slice(0, 8).map(a => ({ sku: a[W.sku], title: a[W.title], thumbnail: a[W.thumbnail] || '' }))
    }, DISPLAY_FIELDS.collectionCard);
}

export function filterOptions(cols, arts) {
    return {
        colors: sortAlpha(uniqCI([].concat.apply([], arts.map(a => arr(a[W.colors]))))),
        trends: sortAlpha(uniqCI(cols.map(c => c[C.designTrend]))),
        seasons: sortAlpha(uniqCI(cols.map(c => c[C.season]))),
        categories: sortAlpha(uniqCI(cols.map(c => c[C.category]))),
        tags: sortAlpha(uniqCI([].concat.apply([], arts.map(a => arr(a[W.tags])))))
    };
}

export async function buildPortfolio() {
    const { cols, arts } = await loadVisible();
    const byCol = new Map();
    arts.forEach(a => { const id = refId(a[W.collection]); if (!byCol.has(id)) byCol.set(id, []); byCol.get(id).push(a); });
    const colById = new Map(cols.map(c => [c._id, c]));
    const collections = cols.slice().sort(newestFirst).map(c => collectionCard(c, byCol.get(c._id) || []));
    const artworks = arts
        .slice()
        .sort((a, b) => naturalCompare(a[W.title], b[W.title]))
        .map(a => artworkCard(a, colById.get(refId(a[W.collection]))));
    // newest change in anything buyers can see, for "last updated" on the welcome screen
    let updated = '';
    cols.concat(arts).forEach(x => { const t = toISODateTime(x._updatedDate); if (t > updated) updated = t; });
    return { collections, artworks, options: filterOptions(cols, arts), updated };
}

// Only counts and category names: what the locked landing screen may say about the portfolio (see PUBLIC_SUMMARY in config).
export async function publicSummary() {
    const { cols, arts } = await loadVisible();
    return { designs: arts.length, collections: cols.length, categories: sortAlpha(uniqCI(cols.map(c => c[C.category]))) };
}

export async function buildCollection(sku) {
    const { cols, arts } = await loadVisible();
    const c = cols.find(x => String(x[C.sku]).toLowerCase() === String(sku).toLowerCase());
    if (!c) return null;
    const mine = arts.filter(a => refId(a[W.collection]) === c._id).sort(heroFirst);
    return {
        collection: pick({
            sku: c[C.sku], title: c[C.title], mainImage: c[C.mainImage] || '', story: sanitizeHtml(c[C.story]),
            size: c[C.size] || '', format: c[C.format] || '', category: c[C.category] || '',
            season: c[C.season] || '', designTrend: c[C.designTrend] || '', year: toISODate(c[C.year]),
            images: normalizeMedia(c[C.images])
        }, DISPLAY_FIELDS.collectionDetail),
        artworks: mine.map(a => artworkCard(a, c))
    };
}

export async function buildArtwork(sku) {
    const { cols, arts } = await loadVisible();
    const a = arts.find(x => String(x[W.sku]).toLowerCase() === String(sku).toLowerCase());
    if (!a) return null;
    const c = cols.find(x => x._id === refId(a[W.collection]));
    const siblings = arts.filter(x => refId(x[W.collection]) === c._id && x._id !== a._id).sort(heroFirst);
    return {
        artwork: pick({
            sku: a[W.sku], title: a[W.title], collectionSku: c[C.sku], collectionTitle: c[C.title],
            type: a[W.type] || '', format: a[W.format] || '', mainColor: a[W.mainColor] || '',
            description: sanitizeHtml(a[W.description]), thumbnail: a[W.thumbnail] || '',
            previews: normalizeMedia(a[W.previews]), colors: uniqCI(arr(a[W.colors])), tags: uniqCI(arr(a[W.tags])),
            mockups: normalizeMedia(a[W.mockups]), studio: normalizeMedia(a[W.studio]),
            isHero: a[W.isHero] === true, category: c[C.category] || '', season: c[C.season] || '',
            designTrend: c[C.designTrend] || ''
        }, DISPLAY_FIELDS.artworkDetail),
        siblings: siblings.map(x => artworkCard(x, c))
    };
}

export async function findBySku(kind, sku, excludeId) {
    const id = kind === 'collection' ? COLLECTION_IDS.COLLECTIONS : COLLECTION_IDS.ARTWORKS;
    const field = kind === 'collection' ? C.sku : W.sku;
    const items = await queryAll(id);
    const want = String(sku || '').trim().toLowerCase();
    return items.find(i => i._id !== excludeId && String(i[field] || '').trim().toLowerCase() === want) || null;
}
