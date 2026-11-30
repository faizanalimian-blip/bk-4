// Who is calling, and are they allowed? Everything runs on the server, so the browser can't fake it.
//   visitor   = not logged in (no row)
//   member    = logged in, never asked for access
//   requested = asked, waiting for Katarina
//   approved  = Katarina said yes (or the site owner / an old "Approved Licensing Client")
//   rejected  = Katarina said no
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';
import { COLLECTION_IDS, F, STATUS, STATES, ADMIN_CHECK, HONOR_LEGACY_WIX_ROLE, LEGACY_ROLE_NAME, ADMIN_ROLE_NAME } from 'backend/bk/config';
import { BkError } from 'backend/bk/errors';
import { cleanStr } from 'backend/bk/text';

const OPTS = { suppressAuth: true };
const A = F.access;

export async function getCurrentMember() {
    try {
        const m = await currentMember.getMember({ fieldsets: ['FULL'] });
        return m && m._id ? m : null;
    } catch (e) {
        return null;
    }
}

async function roleNames() {
    try {
        const roles = await currentMember.getRoles();
        const names = [];
        (roles || []).forEach(r => { if (r) { if (r.name) names.push(String(r.name)); if (r.title) names.push(String(r.title)); } });
        return names;
    } catch (e) {
        return [];
    }
}

export function memberView(m) {
    const cd = m.contactDetails || {};
    const email = cleanStr(m.loginEmail || m.email || (Array.isArray(cd.emails) && cd.emails[0]) || '', 200).toLowerCase();
    const first = cleanStr(cd.firstName || m.firstName || (m.profile && m.profile.nickname) || '', 80);
    const last = cleanStr(cd.lastName || m.lastName || '', 80);
    return { id: m._id, email, firstName: first, name: (first + ' ' + last).trim() };
}

async function findRow(memberId) {
    const res = await wixData.query(COLLECTION_IDS.ACCESS).eq(A.memberId, memberId).ascending('_createdDate').limit(1).find(OPTS);
    return res.items[0] || null;
}

// First time a logged-in member shows up we add their row ("member"), so Katarina can see who signed up.
async function ensureRow(mv, names) {
    let row = await findRow(mv.id);
    if (!row) {
        row = await wixData.insert(COLLECTION_IDS.ACCESS, {
            [A.email]: mv.email || mv.id,
            [A.memberId]: mv.id,
            [A.name]: mv.name,
            [A.status]: STATUS.MEMBER,
            [A.joinedAt]: new Date()
        }, OPTS);
    }
    const legacy = HONOR_LEGACY_WIX_ROLE && names.some(n => n.toLowerCase() === LEGACY_ROLE_NAME.toLowerCase());
    if (legacy && row[A.status] !== STATUS.APPROVED && row[A.status] !== STATUS.REJECTED) {
        row[A.status] = STATUS.APPROVED;
        row[A.approvedAt] = new Date();
        row[A.notes] = cleanStr((row[A.notes] || '') + ' [Imported from the Wix role "' + LEGACY_ROLE_NAME + '"]', 1000);
        row = await wixData.update(COLLECTION_IDS.ACCESS, row, OPTS);
    }
    return row;
}

// -> { member, row, state, isAdmin }
export async function getAccess() {
    const m = await getCurrentMember();
    if (!m) return { member: null, row: null, state: STATES.VISITOR, isAdmin: false };
    const mv = memberView(m);
    const names = await roleNames();
    const isAdmin = names.some(n => n.toLowerCase() === ADMIN_ROLE_NAME.toLowerCase());
    const row = await ensureRow(mv, names);
    const state = isAdmin ? STATES.APPROVED : (row[A.status] || STATUS.MEMBER);
    return { member: mv, row, state, isAdmin };
}

export async function assertApproved() {
    const access = await getAccess();
    if (access.state !== STATES.APPROVED) {
        throw new BkError('NO_ACCESS', 'Your account does not have portfolio access.');
    }
    return access;
}

export async function assertMember() {
    const access = await getAccess();
    if (!access.member) throw new BkError('NOT_LOGGED_IN', 'Please log in first.');
    return access;
}

// Used by every dashboard.web.js method. A no-op while ADMIN_CHECK is false (testing).
export async function assertAdmin() {
    if (!ADMIN_CHECK) return;
    const names = await roleNames();
    if (!names.some(n => n.toLowerCase() === ADMIN_ROLE_NAME.toLowerCase())) {
        throw new BkError('NOT_ADMIN', 'This page is for the studio owner only.');
    }
}
