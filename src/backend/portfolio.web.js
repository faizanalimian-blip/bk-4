// Web methods the buyer-side custom elements call (through public/bk/portfolio-controller.js).
// Rule: nothing here trusts the browser. Every data method re-checks "approved" on the server and
// returns only the DISPLAY_FIELDS whitelist (see backend/bk/store.js).
//
// Wix needs the function passed to webMethod() written inline, so each method is
//   webMethod(permission, async (...args) => run(async (input) => {...}, args))
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { COLLECTION_IDS, F, STATUS, STATES, REPLY_TIME_TEXT, PUBLIC_SUMMARY, LEGAL_LINKS, SITE_URL, PAGES } from 'backend/bk/config';
import { run, BkError } from 'backend/bk/errors';
import { getAccess, assertApproved, assertMember } from 'backend/bk/access';
import { emailAdmin, emailBuyer } from 'backend/bk/notify';
import { buildPortfolio, buildCollection, buildArtwork, loadVisible, publicSummary } from 'backend/bk/store';
import { cleanStr, isEmail, isSku, toISODateTime } from 'backend/bk/text';

const OPTS = { suppressAuth: true };
const A = F.access;
const E = F.enquiry;

function normalizeWebsite(raw) {
    const v = cleanStr(raw, 200);
    if (!v) return '';
    const withScheme = /^https?:\/\//i.test(v) ? v : 'https://' + v;
    return /^https?:\/\/[^\s/$.?#]+\.[^\s]{2,}$/i.test(withScheme) ? withScheme : null;
}

// Anyone may ask "what am I?". A visitor simply gets "visitor".
export const getAccessState = webMethod(Permissions.Anyone, async (...args) => run(async () => {
    const a = await getAccess();
    console.log('[BK] getAccessState: ' + a.state + (a.member ? ' (member ' + a.member.id + ')' : ' (not logged in)'));
    const row = a.row || {};
    // counts and category names for the locked landing screen; a failure here must never block the screen
    let summary = null;
    if (PUBLIC_SUMMARY && a.state !== STATES.APPROVED) {
        try { summary = await publicSummary(); } catch (e) { console.warn('[BK] summary failed: ' + (e && e.message)); }
    }
    return {
        state: a.state,
        isAdmin: a.isAdmin,
        member: a.member ? { firstName: a.member.firstName, name: a.member.name, email: a.member.email } : null,
        // what this person typed in the request form (their own data), for the welcome and status screens
        profile: a.member ? { name: cleanStr(row[A.name], 120), company: cleanStr(row[A.company], 120), requestedAt: toISODateTime(row[A.requestedAt]) } : null,
        summary,
        legal: LEGAL_LINKS,
        replyTime: REPLY_TIME_TEXT
    };
}, args));

// A logged-in member asks Katarina for access.
export const requestAccess = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const a = await assertMember();
    if (a.state === STATES.APPROVED) return { state: STATES.APPROVED };
    if (a.state === STATES.REQUESTED) return { state: STATES.REQUESTED };
    if (a.state === STATES.REJECTED) throw new BkError('REJECTED', 'Your earlier request was not approved. Please contact the studio.');

    // same fields as the studio's own request form (the "Access request to Portfolio" page)
    const firstName = cleanStr(input.firstName, 60);
    const lastName = cleanStr(input.lastName, 60);
    const name = (firstName + ' ' + lastName).trim();
    const company = cleanStr(input.company, 120);
    const website = normalizeWebsite(input.website);
    const contactEmail = cleanStr(input.email, 200).toLowerCase();
    const position = cleanStr(input.position, 120);
    const message = cleanStr(input.message, 1500);
    const fields = {};
    if (!firstName) fields.firstName = 'Please enter your first name.';
    if (!lastName) fields.lastName = 'Please enter your last name.';
    if (!company) fields.company = 'Please enter your registered company name.';
    if (!website) fields.website = website === null ? 'Please enter a valid website, for example www.example.com.' : 'Please enter your company website or official social media profile.';
    if (!isEmail(contactEmail)) fields.email = 'Please enter a valid e-mail address.';
    if (!position) fields.position = 'Please enter your position in the company.';
    if (input.consent !== true) fields.consent = 'Please accept the Terms and Conditions and Privacy Policy to continue.';
    if (Object.keys(fields).length) throw new BkError('VALIDATION', 'Please check the highlighted fields.', fields);

    const row = a.row;
    row[A.name] = name;
    row[A.company] = company;
    row[A.website] = website;
    row[A.contactEmail] = contactEmail;
    row[A.position] = position;
    row[A.message] = message;
    row[A.consentAt] = new Date();   // proof of when the Terms and Privacy Policy were accepted
    row[A.status] = STATUS.REQUESTED;
    row[A.requestedAt] = new Date();
    await wixData.update(COLLECTION_IDS.ACCESS, row, OPTS);

    await emailAdmin('adminAccessRequest', {
        name, email: a.member.email, contactEmail, position, company, website, message, adminUrl: SITE_URL + PAGES.adminAccess
    });
    await emailBuyer('buyerRequestReceived', a.member.id, { name, replyTime: REPLY_TIME_TEXT });
    return { state: STATES.REQUESTED };
}, args));

// ---------- approved buyers only, from here on ----------
export const getPortfolio = webMethod(Permissions.SiteMember, async (...args) => run(async () => {
    await assertApproved();
    return buildPortfolio();
}, args));

export const getCollection = webMethod(Permissions.SiteMember, async (...args) => run(async (sku) => {
    await assertApproved();
    if (!isSku(sku)) throw new BkError('NOT_FOUND', 'This collection is not available.');
    const data = await buildCollection(sku);
    if (!data) throw new BkError('NOT_FOUND', 'This collection is not available.');
    return data;
}, args));

export const getArtwork = webMethod(Permissions.SiteMember, async (...args) => run(async (sku) => {
    await assertApproved();
    if (!isSku(sku)) throw new BkError('NOT_FOUND', 'This artwork is not available.');
    const data = await buildArtwork(sku);
    if (!data) throw new BkError('NOT_FOUND', 'This artwork is not available.');
    return data;
}, args));

const ENQUIRY_LABELS = { licensing: 'Licensing enquiry', adaptation: 'Adaptation enquiry' };

// Licensing / adaptation enquiry, prefilled with the SKU. Saved first (never lost), then e-mailed to Katarina.
export const submitEnquiry = webMethod(Permissions.SiteMember, async (...args) => run(async (input = {}) => {
    const a = await assertApproved();
    const type = ENQUIRY_LABELS[input.type] ? input.type : 'licensing';
    const sku = cleanStr(input.sku, 40);
    const name = cleanStr(input.name, 120);
    const email = cleanStr(input.email, 200).toLowerCase();
    const company = cleanStr(input.company, 120);
    const message = cleanStr(input.message, 3000);
    const fields = {};
    // An adaptation request from the "no results" screen has no SKU (it is a free brief); everything else needs one.
    if (sku ? !isSku(sku) : type !== 'adaptation') fields.sku = 'Missing design reference.';
    if (name.length < 2) fields.name = 'Please enter your name.';
    if (!isEmail(email)) fields.email = 'Please enter a valid e-mail address.';
    if (message.length < 5) fields.message = 'Please tell us a little about your request.';
    if (Object.keys(fields).length) throw new BkError('VALIDATION', 'Please check the highlighted fields.', fields);

    // a SKU, when given, must be a visible artwork or collection (a hidden or made-up SKU is refused)
    let itemTitle = 'Custom brief (no specific design)';
    if (sku) {
        const { cols, arts } = await loadVisible();
        const art = arts.find(x => String(x[F.artwork.sku]).toLowerCase() === sku.toLowerCase());
        const col = cols.find(x => String(x[F.collection.sku]).toLowerCase() === sku.toLowerCase());
        if (!art && !col) throw new BkError('NOT_FOUND', 'This design is no longer available.');
        itemTitle = art ? art[F.artwork.title] : col[F.collection.title];
    }

    await wixData.insert(COLLECTION_IDS.ENQUIRIES, {
        [E.title]: ENQUIRY_LABELS[type] + ' - ' + sku + ' - ' + name,
        [E.type]: type, [E.sku]: sku, [E.itemTitle]: itemTitle, [E.name]: name, [E.email]: email,
        [E.company]: company, [E.message]: message, [E.memberId]: a.member ? a.member.id : '',
        [E.submittedAt]: new Date()
    }, OPTS);

    const emailed = await emailAdmin('adminEnquiry', {
        enquiryType: ENQUIRY_LABELS[type], sku, itemTitle, name, email, company, message,
        memberEmail: a.member ? a.member.email : ''
    });
    return { sent: true, emailed, replyTime: REPLY_TIME_TEXT };
}, args));
