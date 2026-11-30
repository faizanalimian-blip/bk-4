/*
 * BK PATTERNS: one place for every setting, field ID and whitelist.
 * Code uses field IDs (never labels), so Katarina can rename labels in the CMS safely.
 */

// ---------- collections ----------
export const COLLECTION_IDS = {
    COLLECTIONS: 'LicensingCollections',
    ARTWORKS: 'LicensingArtworks',
    ACCESS: 'MemberAccess',
    ENQUIRIES: 'PortfolioEnquiries'
};

// ---------- CMS field IDs ----------
export const F = {
    collection: {
        title: 'title', sku: 'collectionSku', mainImage: 'mainImage', story: 'story',
        size: 'collectionSize', format: 'artworkFormat', images: 'collectionImages', year: 'year',
        category: 'category', season: 'season', designTrend: 'designTrend',
        visible: 'visible', notes: 'internalNotes'
    },
    artwork: {
        title: 'title', sku: 'artworkSku', collection: 'collection', type: 'artworkType',
        format: 'artworkFormat', mainColor: 'mainColor', description: 'description',
        thumbnail: 'thumbnail', previews: 'previews', colors: 'trendingColors', tags: 'useTags',
        mockups: 'mockups', studio: 'studio', isHero: 'isHero', visible: 'visible', notes: 'internalNotes'
    },
    access: {
        email: 'title', memberId: 'memberId', name: 'name', company: 'company', website: 'website',
        message: 'message', status: 'status', joinedAt: 'joinedAt', requestedAt: 'requestedAt',
        approvedAt: 'approvedAt', notes: 'internalNotes',
        position: 'position', contactEmail: 'contactEmail', consentAt: 'consentAt', rejectReason: 'rejectReason'
    },
    enquiry: {
        title: 'title', type: 'type', sku: 'sku', itemTitle: 'itemTitle', name: 'name', email: 'email',
        company: 'company', message: 'message', memberId: 'memberId', submittedAt: 'submittedAt'
    }
};

// ---------- the four states a person can be in (stored in MemberAccess.status) ----------
export const STATUS = { MEMBER: 'member', REQUESTED: 'requested', APPROVED: 'approved', REJECTED: 'rejected' };
export const STATES = { VISITOR: 'visitor', ...STATUS };

// ---------- ADMIN SWITCH ----------
// While the admin pages are normal pages used for testing, this stays false: the admin web methods
// then only need a logged-in member. BEFORE LIVE (when the pages become proper dashboard pages) set it
// to true. Then every dashboard.web.js call also requires the site's Admin role.
export const ADMIN_CHECK = false;

// ---------- access rules ----------
// Members who already hold the old Wix role "Approved Licensing Client" are treated as approved
// (and copied into MemberAccess the first time they open the portfolio). Turn off once migrated.
export const HONOR_LEGACY_WIX_ROLE = true;
export const LEGACY_ROLE_NAME = 'Approved Licensing Client';
// The site owner (Wix "Admin" role) can always preview the portfolio.
export const ADMIN_ROLE_NAME = 'Admin';

// ---------- legal pages the request form must link to (site-relative paths, open in a new tab) ----------
// The consent box on the request form is mandatory (legal requirement in the studio's country).
// Note: the Wix slugs are leftovers from copied pages; "copy-of-privacy-policy" IS the Terms and Conditions page.
export const LEGAL_LINKS = { terms: '/copy-of-privacy-policy', privacy: '/general-5' };

// ---------- copy shown to buyers ----------
// TODO(owner): confirm the reply time the request form should promise.
export const REPLY_TIME_TEXT = 'within 2 working days';

// The locked landing screen says how big the portfolio is ("18 original designs in 3 collections, across Fashion and Lifestyle & Home").
// That is only two counts and the category names, never a title, SKU or picture. Set to false to hide even that.
export const PUBLIC_SUMMARY = true;

// ---------- URLs ----------
export const SITE_URL = 'https://www.bkpatterns.com';
export const PAGES = {
    portfolio: '/private-portfolio',
    collection: '/private-collection',
    artwork: '/private-artwork',
    adminAccess: '/bk-admin-access'
};

// ---------- e-mail (Wix Triggered Emails) ----------
// Create each template in Dashboard > Developer Tools > Triggered Emails with EXACTLY these template IDs, paste the HTML,
// publish. The HTML files and the variable lists live in the untracked "email-templates" folder next to this repo.
// A template that does not exist yet (or an empty ID) means that e-mail is skipped and logged; nothing breaks, and
// requests and enquiries are always saved in the CMS first.
// TESTING: ADMIN_NOTIFY_EMAIL is the studio's real inbox. Point it at your own address while you test, then set it back.
// TODO(before live): set back to 'contact@bkpatterns.com' (currently the developer's test address).
export const ADMIN_NOTIFY_EMAIL = 'faizanalimian@gmail.com';
export const EMAIL_TEMPLATES = {
    adminAccessRequest: 'bk_admin_access_request',     // to Katarina: a buyer asked for access
    adminEnquiry: 'bk_admin_enquiry',                  // to Katarina: licensing / adaptation enquiry
    buyerRequestReceived: 'bk_buyer_request_received', // to buyer: thanks, request received (optional)
    buyerApproved: 'bk_buyer_approved',                // to buyer: you are in, here is the link
    buyerRejected: 'bk_buyer_rejected'                 // to buyer: request not approved (optional)
};

// ---------- uploads ----------
export const MEDIA_FOLDER = 'BK Portfolio';
export const UPLOAD = {
    MAX_IMAGE_MB: 25,
    MAX_VIDEO_MB: 500,
    MIME_ALLOWED: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime', 'video/webm']
};

// ---------- form choices ----------
export const CHOICES = {
    categories: ['Fashion', 'Lifestyle & Home'],
    sizes: ['Full', 'Midi', 'Mini'],
    formats: ['Vector', 'Raster'],
    artworkTypes: ['Seamless pattern', 'Illustration', 'Placement print']
};
// SKU hint only (never blocks a save): collections BK0701C1, artworks BK0701P1.
export const SKU_HINT = { collection: /^BK\d{4}C\d+$/i, artwork: /^BK\d{4}P\d+$/i };

// ---------- DISPLAY_FIELDS: the ONLY keys that may leave the server toward a buyer ----------
// internalNotes, visible and system fields are deliberately absent. pick() enforces this on every DTO.
export const DISPLAY_FIELDS = {
    collectionCard: ['sku', 'title', 'mainImage', 'story', 'season', 'designTrend', 'category', 'size', 'format',
        'year', 'artworkCount', 'colors', 'tags', 'thumbs'],
    artworkCard: ['sku', 'title', 'thumbnail', 'collectionSku', 'collectionTitle', 'mainColor', 'colors', 'tags',
        'category', 'season', 'designTrend', 'isHero', 'type', 'format'],
    collectionDetail: ['sku', 'title', 'mainImage', 'story', 'size', 'format', 'category', 'season', 'designTrend',
        'year', 'images'],
    artworkDetail: ['sku', 'title', 'collectionSku', 'collectionTitle', 'type', 'format', 'mainColor', 'description',
        'thumbnail', 'previews', 'colors', 'tags', 'mockups', 'studio', 'isHero', 'category', 'season', 'designTrend']
};

export function pick(obj, keys) {
    const out = {};
    for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
    return out;
}
