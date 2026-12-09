// Run:  node --import ./dev/test/register.mjs --test dev/test/
// Exercises the real backend code against an in-memory database. No Wix site needed.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.__bk = { member: null, roles: [], descriptors: {} };
globalThis.__sentMail = [];
const db = (globalThis.__db = {});

const portfolio = await import('backend/portfolio.web');
const dashboard = await import('backend/dashboard.web');
const uploads = await import('backend/dashboard-upload.web');
const text = await import('backend/bk/text');
const cfg = await import('backend/bk/config');
const { COLLECTION_IDS: ID } = cfg;

const U = 'https://picsum.photos/seed/';
const NOTE = 'SAMPLE internal note';
const asMember = (id, email, roles = []) => { globalThis.__bk.member = { _id: id, loginEmail: email, contactDetails: { firstName: 'Test', lastName: id } }; globalThis.__bk.roles = roles; };
const askFor = (o = {}) => ({ firstName: 'Maya', lastName: 'Lee', company: 'Brand Co', website: 'brand.com', email: 'maya@brand.com', position: 'Buyer', message: '', consent: true, ...o });
const asVisitor = () => { globalThis.__bk.member = null; globalThis.__bk.roles = []; };

function seed() {
    for (const k of Object.keys(db)) delete db[k];
    const d = new Date('2026-09-01T00:00:00Z');
    db[ID.COLLECTIONS] = [
        { _id: 'c1', title: 'Velvet Hour', collectionSku: 'C1', mainImage: U + 'a/10/10', story: '<p>Story <script>alert(1)</script><b onclick="x()">bold</b></p>', category: 'Fashion', season: 'A/W28', designTrend: 'Nautical', collectionSize: 'Full', artworkFormat: 'Raster', collectionImages: [U + 'g1/10/10', { src: 'wix:image://v1/abc~mv2.jpg/x.jpg#originWidth=800&originHeight=1200', type: 'image' }], year: d, visible: true, internalNotes: NOTE },
        { _id: 'c2', title: 'Quiet House', collectionSku: 'C2', mainImage: U + 'b/10/10', story: '<p>Calm</p>', category: 'Lifestyle & Home', season: 'S/S28', collectionSize: 'Midi', artworkFormat: 'Vector', year: new Date('2026-10-01T00:00:00Z'), visible: true, internalNotes: NOTE },
        { _id: 'c3', title: 'Hidden Collection', collectionSku: 'C3', mainImage: U + 'c/10/10', category: 'Fashion', season: 'A/W29', designTrend: 'Secret', visible: false, internalNotes: NOTE }
    ];
    const art = (o) => ({ artworkType: 'Seamless pattern', artworkFormat: 'Raster', mainColor: 'Navy', thumbnail: U + o.artworkSku + '/10/10', trendingColors: [], useTags: [], previews: [U + 'p/10/10', 'https://x.test/clip.mp4'], visible: true, isHero: false, internalNotes: NOTE, ...o });
    db[ID.ARTWORKS] = [
        art({ _id: 'a1', title: 'Peony', artworkSku: 'P1', collection: 'c1', trendingColors: ['Smoky amethyst', 'Midnight navy'], useTags: ['Womenswear'], isHero: true }),
        art({ _id: 'a2', title: 'Paisley', artworkSku: 'P2', collection: 'c1', trendingColors: ['smoky AMETHYST'], useTags: ['Scarves'] }),
        art({ _id: 'a3', title: 'Tiles', artworkSku: 'P3', collection: 'c2', trendingColors: ['Cobalt'], useTags: ['Wallpaper'] }),
        art({ _id: 'a4', title: 'Hidden art', artworkSku: 'P4', collection: 'c2', trendingColors: ['Smoky amethyst', 'Only-hidden-colour'], visible: false }),
        art({ _id: 'a5', title: 'In hidden collection', artworkSku: 'P5', collection: 'c3', trendingColors: ['Secret colour'] })
    ];
    [db[ID.COLLECTIONS], db[ID.ARTWORKS]].forEach(t => t.forEach(r => { r._createdDate = d; }));   // the CMS sets this automatically
    db[ID.ACCESS] = [];
    db[ID.ENQUIRIES] = [];
    globalThis.__sentMail.length = 0;
}

test.beforeEach(() => { seed(); asVisitor(); });

const codeOf = r => (r.ok ? 'OK' : r.code);

// ---------- access states ----------
test('visitor: sees state "visitor" and gets NO data from any data method', async () => {
    assert.equal((await portfolio.getAccessState()).data.state, 'visitor');
    for (const call of [() => portfolio.getPortfolio(), () => portfolio.getCollection('C1'), () => portfolio.getArtwork('P1'), () => portfolio.submitEnquiry({ sku: 'P1' })]) {
        const r = await call();
        assert.equal(r.ok, false);
        assert.equal(r.code, 'NO_ACCESS');
        assert.equal(r.data, undefined);
    }
    assert.equal(db[ID.ACCESS].length, 0, 'a visitor must not create rows');
});

test('member who never requested: row created as "member", still no data', async () => {
    asMember('m1', 'maya@brand.com');
    assert.equal((await portfolio.getAccessState()).data.state, 'member');
    assert.equal(db[ID.ACCESS].length, 1);
    assert.equal(db[ID.ACCESS][0].status, 'member');
    await portfolio.getAccessState(); // second call must not duplicate
    assert.equal(db[ID.ACCESS].length, 1);
    assert.equal(codeOf(await portfolio.getPortfolio()), 'NO_ACCESS');
    assert.equal(codeOf(await portfolio.getArtwork('P1')), 'NO_ACCESS');
});

test('request access: validates, saves, moves to "requested", still no data, admin e-mail attempted', async () => {
    asMember('m1', 'maya@brand.com');
    await portfolio.getAccessState();
    const bad = await portfolio.requestAccess({ firstName: '', lastName: '', company: '', website: 'not a site', email: 'nope', position: '' });
    assert.equal(bad.ok, false);
    assert.equal(bad.code, 'VALIDATION');
    assert.ok(['firstName', 'lastName', 'company', 'website', 'email', 'position', 'consent'].every(k => bad.fields[k]), JSON.stringify(bad.fields));
    const ok = await portfolio.requestAccess(askFor({ message: 'Hello' }));
    assert.equal(ok.data.state, 'requested');
    assert.equal(db[ID.ACCESS][0].status, 'requested');
    assert.equal(db[ID.ACCESS][0].website, 'https://brand.com');
    assert.equal((await portfolio.getAccessState()).data.state, 'requested');
    assert.equal(codeOf(await portfolio.getPortfolio()), 'NO_ACCESS');
    assert.equal((await portfolio.requestAccess(askFor())).data.state, 'requested');
});

test('approved by admin: portfolio opens; legacy Wix role and site owner also count as approved', async () => {
    asMember('m1', 'maya@brand.com');
    await portfolio.getAccessState();
    await portfolio.requestAccess(askFor());
    const rowId = db[ID.ACCESS][0]._id;
    const set = await dashboard.setAccessStatus({ id: rowId, status: 'approved' });
    assert.equal(set.ok, true);
    assert.ok(db[ID.ACCESS][0].approvedAt);
    assert.equal((await portfolio.getAccessState()).data.state, 'approved');
    assert.equal((await portfolio.getPortfolio()).ok, true);

    asMember('m2', 'old@client.com', [{ name: 'Approved Licensing Client' }]);
    assert.equal((await portfolio.getAccessState()).data.state, 'approved');
    assert.equal(db[ID.ACCESS].find(r => r.memberId === 'm2').status, 'approved', 'legacy role copied into CMS');

    asMember('owner', 'owner@bk.com', [{ name: 'Admin' }]);
    const st = (await portfolio.getAccessState()).data;
    assert.equal(st.state, 'approved');
    assert.equal(st.isAdmin, true);
});

test('rejected member gets no data and cannot re-request', async () => {
    asMember('m1', 'x@y.com');
    await portfolio.getAccessState();
    await portfolio.requestAccess(askFor({ firstName: 'Xavier', lastName: 'Ng', company: 'Co' }));
    await dashboard.setAccessStatus({ id: db[ID.ACCESS][0]._id, status: 'rejected' });
    assert.equal((await portfolio.getAccessState()).data.state, 'rejected');
    assert.equal(codeOf(await portfolio.getPortfolio()), 'NO_ACCESS');
    assert.equal(codeOf(await portfolio.requestAccess(askFor({ firstName: 'Xavier', lastName: 'Ng', company: 'Co' }))), 'REJECTED');
});

test('request access: the Terms and Privacy Policy box is mandatory and its date is stored', async () => {
    asMember('m1', 'maya@brand.com');
    await portfolio.getAccessState();
    const noBox = await portfolio.requestAccess(askFor({ consent: false }));
    assert.equal(noBox.code, 'VALIDATION');
    assert.ok(noBox.fields.consent, 'refused without the tick');
    const strBox = await portfolio.requestAccess(askFor({ consent: 'true' }));
    assert.ok(strBox.fields && strBox.fields.consent, 'only a real boolean true counts');
    assert.equal(db[ID.ACCESS][0].status, 'member', 'nothing is saved while the box is unticked');
    assert.equal(db[ID.ACCESS][0].consentAt, undefined);
    const ok = await portfolio.requestAccess(askFor({ position: 'Head of licensing', email: 'Buyer@Brand.com' }));
    assert.equal(ok.ok, true, JSON.stringify(ok));
    const row = db[ID.ACCESS][0];
    assert.ok(row.consentAt instanceof Date, 'when the box was ticked is stored');
    assert.equal(row.name, 'Maya Lee');
    assert.equal(row.position, 'Head of licensing');
    assert.equal(row.contactEmail, 'buyer@brand.com');
    const mail = globalThis.__sentMail.find(m => m.id === cfg.EMAIL_TEMPLATES.adminAccessRequest);
    assert.equal(mail.vars.position, 'Head of licensing');
    assert.equal(mail.vars.contactEmail, 'buyer@brand.com');
    const dto = (await dashboard.listAccess({ status: 'all' })).data.items[0];
    assert.equal(dto.position, 'Head of licensing');
    assert.match(dto.consentAt, /^[0-9]{4}-[0-9]{2}-[0-9]{2}T/);
    assert.deepEqual((await portfolio.getAccessState()).data.legal, cfg.LEGAL_LINKS);
});

test('reject with a reason at every stage: saved, e-mailed, cleared again on approval', async () => {
    // a member who never asked can be rejected too
    asMember('m1', 'maya@brand.com');
    await portfolio.getAccessState();
    const id = db[ID.ACCESS][0]._id;
    const r1 = await dashboard.setAccessStatus({ id, status: 'rejected', reason: '  Not a licensing business  ' });
    assert.equal(r1.ok, true);
    assert.equal(db[ID.ACCESS][0].rejectReason, 'Not a licensing business');
    assert.equal(r1.data.item.rejectReason, 'Not a licensing business');
    const rej = globalThis.__sentMail.find(m => m.id === 'bk_buyer_rejected');
    assert.equal(rej.vars.reason, 'Not a licensing business');
    assert.equal(rej.vars.reasonLine, 'Note from the studio: Not a licensing business');
    // the buyer is told nothing of the reason through the portfolio API
    assert.ok(!JSON.stringify((await portfolio.getAccessState()).data).includes('licensing business'));
    // approve again clears the old reason
    await dashboard.setAccessStatus({ id, status: 'approved' });
    assert.equal(db[ID.ACCESS][0].rejectReason, '');
    // removing an approved buyer (a later stage) with a reason, and with a very long one
    await dashboard.setAccessStatus({ id, status: 'rejected', reason: 'x'.repeat(900) });
    assert.equal(db[ID.ACCESS][0].rejectReason.length, 500, 'capped at 500 characters');
    // no reason is fine
    await dashboard.setAccessStatus({ id, status: 'approved' });
    await dashboard.setAccessStatus({ id, status: 'rejected' });
    assert.equal(db[ID.ACCESS][0].rejectReason, '');
});

test('dashboard shows the automatic Added / Last edited time and accepts "Placement print"', async () => {
    const cols = (await dashboard.listCollections()).data.items;
    assert.ok(cols.every(c => /^[0-9]{4}-/.test(c.added)), 'every collection row carries its created time');
    const arts = (await dashboard.listArtworks({})).data.items;
    assert.ok(arts.every(a => /^[0-9]{4}-/.test(a.added)), 'every artwork row carries its created time (hidden ones too)');
    assert.ok(arts.some(a => !a.visible));
    assert.match((await dashboard.getArtworkForEdit('a4')).data.added, /^[0-9]{4}-/);
    assert.match((await dashboard.getCollectionForEdit('c3')).data.added, /^[0-9]{4}-/);
    // the time cannot be set from the form
    const saved = await dashboard.saveArtwork({ title: 'Placed', sku: 'BK0802P1', collectionId: 'c1', type: 'Placement print', thumbnail: 'wix:image://v1/abc~mv2.jpg/t.jpg', added: '2000-01-01T00:00:00.000Z' });
    assert.equal(saved.ok, true, JSON.stringify(saved));
    const stored = db[ID.ARTWORKS].find(a => a._id === saved.data.id);
    assert.equal(stored.artworkType, 'Placement print');
    assert.notEqual(new Date(stored._createdDate).getFullYear(), 2000);
    assert.equal((await dashboard.saveArtwork({ title: 'X', sku: 'BK0802P2', collectionId: 'c1', type: 'Poster', thumbnail: 'wix:image://v1/abc~mv2.jpg/t.jpg' })).code, 'VALIDATION');
    assert.ok(cfg.CHOICES.artworkTypes.includes('Placement print'));
});

// ---------- what an approved buyer receives ----------
async function approvedBuyer() {
    asMember('m9', 'buyer@brand.com');
    await portfolio.getAccessState();
    db[ID.ACCESS][0].status = 'approved';
}

test('payloads contain ONLY whitelisted fields: no internalNotes, no "visible", no ids, no hidden items', async () => {
    await approvedBuyer();
    const p = await portfolio.getPortfolio();
    const c = await portfolio.getCollection('C1');
    const a = await portfolio.getArtwork('P1');
    const all = JSON.stringify([p, c, a]);
    for (const banned of ['internalNotes', '"visible"', NOTE, '_id', '_owner', 'memberId', 'Hidden art', 'Hidden Collection', 'Secret', 'Only-hidden-colour', 'In hidden collection']) {
        assert.equal(all.includes(banned), false, 'leaked: ' + banned);
    }
    for (const card of p.data.collections) assert.deepEqual(Object.keys(card).filter(k => !cfg.DISPLAY_FIELDS.collectionCard.includes(k)), []);
    for (const card of p.data.artworks) assert.deepEqual(Object.keys(card).filter(k => !cfg.DISPLAY_FIELDS.artworkCard.includes(k)), []);
    assert.deepEqual(Object.keys(c.data.collection).filter(k => !cfg.DISPLAY_FIELDS.collectionDetail.includes(k)), []);
    assert.deepEqual(Object.keys(a.data.artwork).filter(k => !cfg.DISPLAY_FIELDS.artworkDetail.includes(k)), []);
});

test('hidden items never appear: lists, filter options, direct lookups, enquiries', async () => {
    await approvedBuyer();
    const p = (await portfolio.getPortfolio()).data;
    assert.deepEqual(p.collections.map(c => c.sku), ['C2', 'C1'], 'newest first, hidden collection absent');
    assert.deepEqual(p.artworks.map(a => a.sku).sort(), ['P1', 'P2', 'P3']);
    assert.equal(p.options.colors.includes('Only-hidden-colour'), false);
    assert.equal(p.options.colors.includes('Secret colour'), false);
    assert.equal(p.options.trends.includes('Secret'), false);
    assert.equal(p.options.seasons.includes('A/W29'), false);
    assert.equal(codeOf(await portfolio.getArtwork('P4')), 'NOT_FOUND');
    assert.equal(codeOf(await portfolio.getArtwork('P5')), 'NOT_FOUND');
    assert.equal(codeOf(await portfolio.getCollection('C3')), 'NOT_FOUND');
    assert.equal(codeOf(await portfolio.getCollection('nope')), 'NOT_FOUND');
    assert.equal(codeOf(await portfolio.getCollection('../etc')), 'NOT_FOUND');
    assert.equal(codeOf(await portfolio.submitEnquiry({ type: 'licensing', sku: 'P4', name: 'Bo', email: 'bo@x.com', message: 'hello there' })), 'NOT_FOUND');
});

test('trending colour: a collection matches via ANY visible artwork; hidden artwork colours do not count; options are de-duplicated', async () => {
    await approvedBuyer();
    const p = (await portfolio.getPortfolio()).data;
    const col = Object.fromEntries(p.collections.map(c => [c.sku, c]));
    assert.ok(col.C1.colors.includes('Smoky amethyst'));
    assert.equal(col.C2.colors.some(c => /smoky/i.test(c)), false, 'P4 is hidden, so C2 must not match Smoky amethyst');
    assert.equal(p.options.colors.filter(c => /smoky amethyst/i.test(c)).length, 1, 'case variants collapse into one option');
    assert.equal(col.C1.artworkCount, 2);
    assert.deepEqual(col.C1.thumbs.map(t => t.sku), ['P1', 'P2'], 'hero first');
});

test('empty Design Trend: no blank option, value is an empty string', async () => {
    await approvedBuyer();
    const p = (await portfolio.getPortfolio()).data;
    assert.equal(p.collections.find(c => c.sku === 'C2').designTrend, '');
    assert.deepEqual(p.options.trends, ['Nautical']);
});

test('rich text is sanitised, gallery items are normalised with dimensions', async () => {
    await approvedBuyer();
    const c = (await portfolio.getCollection('C1')).data.collection;
    assert.equal(c.story.includes('<script'), false);
    assert.equal(/onclick/i.test(c.story), false);
    assert.ok(c.story.includes('<b>bold</b>'));
    assert.deepEqual(c.images[1], { type: 'image', src: 'wix:image://v1/abc~mv2.jpg/x.jpg#originWidth=800&originHeight=1200', w: 800, h: 1200 });
    const a = (await portfolio.getArtwork('P1')).data;
    assert.equal(a.artwork.previews[1].type, 'video');
    assert.deepEqual(a.siblings.map(s => s.sku), ['P2'], 'colourways of the same collection');
    assert.equal(a.artwork.category, 'Fashion');
});

test('enquiry: validated, saved to the CMS, e-mailed to the studio with the configured template and variables', async () => {
    await approvedBuyer();
    const bad = await portfolio.submitEnquiry({ type: 'licensing', sku: 'P1', name: '', email: 'nope', message: 'x' });
    assert.equal(bad.code, 'VALIDATION');
    const ok = await portfolio.submitEnquiry({ type: 'adaptation', sku: 'P1', name: 'Bo Li', email: 'BO@x.com', company: 'X', message: 'Can you do it in green?' });
    assert.equal(ok.ok, true);
    assert.equal(ok.data.emailed, true);
    const mail = globalThis.__sentMail.find(m => m.id === cfg.EMAIL_TEMPLATES.adminEnquiry);
    assert.ok(mail, 'admin e-mail handed to Wix with the configured template ID');
    assert.equal(mail.id, 'bk_admin_enquiry');
    assert.equal(mail.to, 'contact-admin');
    assert.deepEqual([mail.vars.sku, mail.vars.email, mail.vars.enquiryType, mail.vars.itemTitle], ['P1', 'bo@x.com', 'Adaptation enquiry', 'Peony']);
    assert.ok(Object.values(mail.vars).every(v => typeof v === 'string'), 'every variable is a string');
    assert.equal(db[ID.ENQUIRIES].length, 1);
    assert.equal(db[ID.ENQUIRIES][0].sku, 'P1');
    assert.equal(db[ID.ENQUIRIES][0].email, 'bo@x.com');
    assert.match(db[ID.ENQUIRIES][0].title, /Adaptation enquiry - P1 - Bo Li/);
});

test('adaptation enquiry from the "no results" screen works without a SKU; other types still need one', async () => {
    await approvedBuyer();
    const ok = await portfolio.submitEnquiry({ type: 'adaptation', sku: '', name: 'Bo Li', email: 'bo@x.com', message: 'Looking for navy florals for S/S28' });
    assert.equal(ok.ok, true, JSON.stringify(ok));
    assert.equal(db[ID.ENQUIRIES].at(-1).itemTitle, 'Custom brief (no specific design)');
    const bad = await portfolio.submitEnquiry({ type: 'licensing', sku: '', name: 'Bo Li', email: 'bo@x.com', message: 'hello there' });
    assert.equal(bad.code, 'VALIDATION');
});

test('a missing e-mail template in Wix never loses a request or an enquiry', async () => {
    globalThis.__mailFail = true;
    try {
        asMember('m1', 'maya@brand.com');
        await portfolio.getAccessState();
        const req = await portfolio.requestAccess(askFor());
        assert.equal(req.ok, true, JSON.stringify(req));
        assert.equal(db[ID.ACCESS][0].status, 'requested', 'the request is saved even though no e-mail could be sent');
        db[ID.ACCESS][0].status = 'approved';
        const enq = await portfolio.submitEnquiry({ type: 'licensing', sku: 'P1', name: 'Maya Lee', email: 'maya@brand.com', message: 'Interested in P1' });
        assert.equal(enq.ok, true);
        assert.equal(enq.data.emailed, false);
        assert.equal(db[ID.ENQUIRIES].length, 1, 'the enquiry is saved in the CMS');
        const rowId = db[ID.ACCESS][0]._id;
        db[ID.ACCESS][0].status = 'requested';
        const ap = await dashboard.setAccessStatus({ id: rowId, status: 'approved' });
        assert.equal(ap.ok, true);
        assert.equal(ap.data.emailed, false, 'approval still succeeds; the admin is told no e-mail was sent');
        assert.equal(db[ID.ACCESS][0].status, 'approved');
    } finally { globalThis.__mailFail = false; }
});

test('approving a real member e-mails them the portfolio link; rejecting sends the polite no', async () => {
    db[ID.ACCESS] = [
        { _id: 'r1', title: 'a@x.com', memberId: 'm1', name: 'Ana', status: 'requested' },
        { _id: 'r2', title: 'b@x.com', memberId: 'm2', name: 'Ben', status: 'requested' }
    ];
    const a = await dashboard.setAccessStatus({ id: 'r1', status: 'approved' });
    assert.equal(a.data.emailed, true);
    const m = globalThis.__sentMail.find(x => x.id === 'bk_buyer_approved');
    assert.deepEqual([m.kind, m.to, m.vars.name], ['member', 'm1', 'Ana']);
    assert.equal(m.vars.portalUrl, 'https://www.bkpatterns.com/private-portfolio');
    const r = await dashboard.setAccessStatus({ id: 'r2', status: 'rejected' });
    assert.equal(r.data.emailed, true);
    assert.ok(globalThis.__sentMail.find(x => x.id === 'bk_buyer_rejected' && x.to === 'm2'));
    const again = await dashboard.setAccessStatus({ id: 'r1', status: 'approved' });
    assert.equal(again.data.emailed, false, 'no second e-mail when the status did not change');
});

// ---------- dashboard ----------
test('dashboard: duplicate SKU blocked, required fields enforced, hidden-by-default is not assumed', async () => {
    const base = { title: 'New', sku: 'C1', category: 'Fashion', season: 'A/W30', mainImage: 'https://x.test/a.jpg' };
    const dup = await dashboard.saveCollection(base);
    assert.equal(dup.code, 'VALIDATION');
    assert.match(dup.fields.sku, /already used by "Velvet Hour"/);
    const empty = await dashboard.saveCollection({});
    assert.ok(['title', 'sku', 'category', 'season', 'mainImage'].every(k => empty.fields[k]), JSON.stringify(empty.fields));
    const ok = await dashboard.saveCollection({ ...base, sku: 'BK0801C1', story: 'One.\n\nTwo <b>x</b>' });
    assert.equal(ok.ok, true);
    assert.equal(db[ID.COLLECTIONS].at(-1).story, '<p>One.</p><p>Two &lt;b&gt;x&lt;/b&gt;</p>');
    const edit = await dashboard.saveCollection({ ...base, id: ok.data.id, sku: 'BK0801C1', title: 'Renamed' });
    assert.equal(edit.ok, true);
    assert.equal(db[ID.COLLECTIONS].find(c => c._id === ok.data.id).title, 'Renamed');
    assert.equal(db[ID.COLLECTIONS].find(c => c._id === ok.data.id).internalNotes, '', 'update keeps full item shape');

    const artBad = await dashboard.saveArtwork({ title: 'A', sku: 'p1', collectionId: 'c1', thumbnail: 'https://x.test/t.jpg' });
    assert.match(artBad.fields.sku, /already used/, 'SKU check ignores case');
    const artOk = await dashboard.saveArtwork({ title: 'A', sku: 'BK0801P1', collectionId: ok.data.id, thumbnail: 'wix:image://v1/abc~mv2.jpg/t.jpg', previews: [{ src: 'wix:image://v1/q~mv2.jpg/p.jpg', w: 400, h: 600 }], colors: ['Teal', 'teal', ' '], tags: ['Kids wear'] });
    assert.equal(artOk.ok, true, JSON.stringify(artOk));
    const stored = db[ID.ARTWORKS].find(a => a._id === artOk.data.id);
    assert.deepEqual(stored.trendingColors, ['Teal']);
    assert.equal(stored.previews[0], 'wix:image://v1/q~mv2.jpg/p.jpg#originWidth=400&originHeight=600');
    assert.equal(stored.collection, ok.data.id);
    const badMedia = await dashboard.saveArtwork({ title: 'A', sku: 'ZZ1', collectionId: 'c1', thumbnail: 'https://x.test/t.jpg', previews: ['javascript:alert(1)'] });
    assert.ok(badMedia.fields.previews);
});

test('"Licensed: take down" removes the artwork from the portfolio at once; hiding a collection hides its artworks', async () => {
    await approvedBuyer();
    assert.equal((await portfolio.getPortfolio()).data.artworks.some(a => a.sku === 'P3'), true);
    const td = await dashboard.takeDownArtwork({ id: 'a3' });
    assert.equal(td.ok, true);
    assert.match(db[ID.ARTWORKS].find(a => a._id === 'a3').internalNotes, /Licensed: taken down \d{4}-\d{2}-\d{2}/);
    assert.equal((await portfolio.getPortfolio()).data.artworks.some(a => a.sku === 'P3'), false);
    assert.equal(codeOf(await portfolio.getArtwork('P3')), 'NOT_FOUND');

    await dashboard.setCollectionVisible({ id: 'c1', visible: false });
    const p = (await portfolio.getPortfolio()).data;
    assert.deepEqual(p.collections.map(c => c.sku), ['C2'], 'only the still-visible collection remains');
    assert.equal(p.artworks.length, 0, 'artworks of a hidden collection are hidden too (P3 was taken down)');
});

test('delete: a collection with artworks cannot be deleted; an empty one can', async () => {
    const blocked = await dashboard.deleteCollection({ id: 'c1' });
    assert.equal(blocked.code, 'HAS_ARTWORKS');
    db[ID.ARTWORKS] = db[ID.ARTWORKS].filter(a => a.collection !== 'c1');
    assert.equal((await dashboard.deleteCollection({ id: 'c1' })).ok, true);
    assert.equal(db[ID.COLLECTIONS].some(c => c._id === 'c1'), false);
});

test('dashboard lists include hidden items; suggestions, SKU check and uploads work', async () => {
    const list = (await dashboard.listArtworks({})).data;
    assert.equal(list.items.length, 5);
    assert.equal((await dashboard.listArtworks({ visibility: 'hidden' })).data.items.length, 1, 'only P4 is flagged hidden');
    assert.equal((await dashboard.listArtworks({ q: 'peony' })).data.items.length, 1);
    assert.equal((await dashboard.listArtworks({ collectionId: 'c2' })).data.items.length, 2);
    const cols = (await dashboard.listCollections()).data.items;
    assert.equal(cols.find(c => c.id === 'c1').artworkCount, 2);
    const s = (await dashboard.getSuggestions()).data;
    assert.ok(s.seasons.includes('A/W29'), 'suggestions include hidden items so spelling stays consistent');
    assert.equal(s.trendingColors.filter(c => /smoky amethyst/i.test(c)).length, 1);
    assert.equal((await dashboard.checkSku({ kind: 'artwork', sku: 'P1' })).data.available, false);
    const free = (await dashboard.checkSku({ kind: 'artwork', sku: 'BK0701P9' })).data;
    assert.deepEqual([free.available, free.formatOk], [true, true]);
    assert.equal((await dashboard.checkSku({ kind: 'artwork', sku: 'weird sku!' })).data.available, false);
    const up = await uploads.getUploadUrl({ fileName: 'a.jpg', mimeType: 'image/jpeg', size: 1000 });
    assert.match(up.data.uploadUrl, /^https:\/\/upload\./);
    assert.equal(codeOf(await uploads.getUploadUrl({ fileName: 'a.exe', mimeType: 'application/x-msdownload' })), 'FILE_TYPE');
    assert.equal(codeOf(await uploads.getUploadUrl({ fileName: 'a.jpg', mimeType: 'image/jpeg', size: 99 * 1048576 })), 'FILE_TOO_BIG');
    globalThis.__bk.descriptors['img1'] = { _id: 'img1', displayName: 'Peony 1.jpg', mediaType: 'IMAGE', operationStatus: 'READY', media: { image: { image: { width: 370, height: 226 } } } };
    const info = (await uploads.getFileInfo('img1')).data;
    assert.equal(info.src, 'wix:image://v1/img1/Peony%201.jpg#originWidth=370&originHeight=226');
    globalThis.__bk.descriptors['vid1.mp4'] = { _id: 'vid1', displayName: 'a.mp4', mediaType: 'VIDEO', operationStatus: 'PENDING', media: { video: {} } };
    assert.equal((await uploads.getFileInfo('vid1.mp4')).data.status, 'PENDING');
});

test('access admin: counts, ordering, approve sends the buyer e-mail only for real members', async () => {
    db[ID.ACCESS] = [
        { _id: 'r1', title: 'a@x.com', memberId: 'm1', name: 'A', status: 'member', joinedAt: new Date('2026-01-01') },
        { _id: 'r2', title: 'b@x.com', memberId: 'm2', name: 'B', status: 'requested', requestedAt: new Date('2026-02-01'), joinedAt: new Date('2026-01-02') },
        { _id: 'r3', title: 's@x.invalid', memberId: 'SAMPLE-MEMBER-1', name: 'S', status: 'requested', requestedAt: new Date('2026-03-01') }
    ];
    const l = (await dashboard.listAccess({})).data;
    assert.deepEqual(l.counts, { member: 1, requested: 2, approved: 0, rejected: 0 });
    assert.equal(l.items[0].status, 'requested');
    assert.equal((await dashboard.listAccess({ status: 'member' })).data.items.length, 1);
    const approve = await dashboard.setAccessStatus({ id: 'r3', status: 'approved' });
    assert.equal(approve.data.emailed, false, 'sample members are never e-mailed');
    assert.equal(codeOf(await dashboard.setAccessStatus({ id: 'r2', status: 'banana' })), 'VALIDATION');
    assert.equal(codeOf(await dashboard.setAccessStatus({ id: 'nope', status: 'approved' })), 'NOT_FOUND');
});

// ---------- pure helpers ----------
test('sanitizeHtml blocks scripts, event handlers and javascript: links', () => {
    const out = text.sanitizeHtml('<p onclick="x()">Hi</p><a href="javascript:alert(1)">bad</a><a href="https://ok.com" onmouseover="x()">ok</a><img src=x onerror=alert(1)><iframe src="//e"></iframe><style>*{}</style>');
    assert.equal(/onclick|onmouseover|onerror|javascript:|<img|<iframe|<style/i.test(out), false, out);
    assert.ok(out.includes('<a href="https://ok.com"'));
});

test('media: dims come from the URI hash or object settings; videos detected; storage keeps dims', () => {
    assert.deepEqual(text.normalizeMediaItem('wix:image://v1/a~mv2.png/n.png#originWidth=10&originHeight=20'), { type: 'image', src: 'wix:image://v1/a~mv2.png/n.png#originWidth=10&originHeight=20', w: 10, h: 20 });
    assert.equal(text.normalizeMediaItem('https://x.test/v.MOV').type, 'video');
    assert.equal(text.normalizeMediaItem({ src: 'wix:video://v1/abc/n#posterUri=p.jpg&posterWidth=1920&posterHeight=1080' }).poster, 'p.jpg');
    assert.equal(text.normalizeMediaItem({ url: 'https://x.test/a.jpg', settings: { width: 5, height: 6 } }).w, 5);
    assert.equal(text.normalizeMedia(null).length, 0);
    assert.equal(text.mediaToStorage({ src: 'wix:image://v1/a/n.jpg', w: 3, h: 4 }), 'wix:image://v1/a/n.jpg#originWidth=3&originHeight=4');
});

test('every web method states its permission inline (Wix reads it statically; a variable hides the whole file)', async () => {
    const fs = await import('node:fs');
    const dir = new URL('../../src/backend/', import.meta.url);
    const files = fs.readdirSync(dir).filter(n => n.endsWith('.web.js'));
    assert.ok(files.length >= 3, 'found the web modules');
    for (const name of files) {
        const lines = fs.readFileSync(new URL(name, dir), 'utf8').split('\n');
        const src = lines.filter(l => !l.trim().startsWith('//')).join('\n'); // comments may mention webMethod(...)
        const calls = [...src.matchAll(/webMethod\(\s*([^,)]*)/g)].map(m => m[1].trim());
        assert.ok(calls.length > 0, name + ' has web methods');
        for (const arg of calls) assert.match(arg, /^Permissions\.(Anyone|SiteMember|Admin)$/, name + ': webMethod() must start with Permissions.X, found "' + arg + '"');
    }
});

test('every admin web method is Permissions.Admin (Wix refuses non-admins) and none relies on a role check of our own', async () => {
    const fs = await import('node:fs');
    const dir = new URL('../../src/backend/', import.meta.url);
    for (const name of ['dashboard.web.js', 'dashboard-upload.web.js']) {
        const src = fs.readFileSync(new URL(name, dir), 'utf8').split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
        const calls = [...src.matchAll(/webMethod\(\s*([^,)]*)/g)].map(m => m[1].trim());
        assert.ok(calls.length >= 2, name + ' has web methods');
        for (const arg of calls) assert.equal(arg, 'Permissions.Admin', name + ': every admin method must be Permissions.Admin, found "' + arg + '"');
        assert.ok(!/assertAdmin/.test(src), name + ' must not call a role check of its own');
    }
    const portfolioSrc = fs.readFileSync(new URL('portfolio.web.js', dir), 'utf8');
    assert.ok(!/Permissions\.Admin/.test(portfolioSrc.split('\n').filter(l => !l.trim().startsWith('//')).join('\n')), 'buyer methods are not admin-only');
});

test('landing data: locked people get only counts and category names; the member gets their own profile; approved gets a last-updated date', async () => {
    const v = (await portfolio.getAccessState()).data;
    assert.equal(v.state, 'visitor');
    assert.equal(v.profile, null);
    assert.deepEqual(v.summary, { designs: 3, collections: 2, categories: ['Fashion', 'Lifestyle & Home'] }, 'only visible items are counted');
    assert.ok(!/Peony|Paisley|Tiles|Hidden|P1|P2|P3|C1|C2/.test(JSON.stringify(v)), 'no title or SKU in the public summary');

    asMember('m9', 'maya@brand.com');
    await portfolio.getAccessState();
    await portfolio.requestAccess(askFor());
    const r = (await portfolio.getAccessState()).data;
    assert.equal(r.state, 'requested');
    assert.equal(r.profile.name, 'Maya Lee');
    assert.equal(r.profile.company, 'Brand Co');
    assert.match(r.profile.requestedAt, /^[0-9]{4}-[0-9]{2}-[0-9]{2}T/, 'request date is an ISO string the page can format');
    assert.equal(r.summary.designs, 3);

    await dashboard.setAccessStatus({ id: db[ID.ACCESS][0]._id, status: 'approved' });
    const a = (await portfolio.getAccessState()).data;
    assert.equal(a.state, 'approved');
    assert.equal(a.summary, null, 'approved people read the real numbers from the portfolio instead');
    const p = (await portfolio.getPortfolio()).data;
    assert.equal(typeof p.updated, 'string');
});
