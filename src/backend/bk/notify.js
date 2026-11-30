// E-mail through Wix Triggered Emails. A missing template ID or a failed send is logged and never breaks the action
// (a buyer's request or enquiry is already saved in the CMS before we try to send anything).
import { contacts, triggeredEmails } from 'wix-crm-backend';
import { ADMIN_NOTIFY_EMAIL, EMAIL_TEMPLATES } from 'backend/bk/config';

const OPTS = { suppressAuth: true };
let adminContactIdCache = null;

async function adminContactId() {
    if (adminContactIdCache) return adminContactIdCache;
    const found = await contacts.queryContacts().eq('info.emails.email', ADMIN_NOTIFY_EMAIL).limit(1).find(OPTS);
    if (found.items[0]) {
        adminContactIdCache = found.items[0]._id;
    } else {
        const created = await contacts.createContact({ name: { first: 'BK Patterns', last: 'Studio' }, emails: [{ email: ADMIN_NOTIFY_EMAIL }] }, OPTS);
        adminContactIdCache = created._id;
    }
    return adminContactIdCache;
}

function asStrings(vars) {
    const out = {};
    Object.keys(vars || {}).forEach(k => { out[k] = String(vars[k] === undefined || vars[k] === null ? '' : vars[k]); });
    return out;
}

// Returns true when the e-mail was handed to Wix, false when skipped or failed.
export async function emailAdmin(templateKey, variables) {
    const id = EMAIL_TEMPLATES[templateKey];
    if (!id) { console.warn('[BK] no triggered-email ID for "' + templateKey + '" in backend/bk/config.js, e-mail skipped'); return false; }
    try {
        await triggeredEmails.emailContact(id, await adminContactId(), { variables: asStrings(variables) });
        console.log('[BK] e-mail handed to Wix: ' + templateKey + ' (' + id + ') to ' + ADMIN_NOTIFY_EMAIL);
        return true;
    } catch (e) {
        console.error('[BK] admin e-mail FAILED (' + templateKey + ', template id "' + id + '"): ' + (e && e.message ? e.message : e) + ' (usually: the triggered email with this ID does not exist or is not published in Wix)');
        return false;
    }
}

export async function emailBuyer(templateKey, memberId, variables) {
    const id = EMAIL_TEMPLATES[templateKey];
    if (!id) { console.warn('[BK] no triggered-email ID for "' + templateKey + '" in backend/bk/config.js, e-mail skipped'); return false; }
    try {
        await triggeredEmails.emailMember(id, memberId, { variables: asStrings(variables) });
        console.log('[BK] e-mail handed to Wix: ' + templateKey + ' (' + id + ') to member ' + memberId);
        return true;
    } catch (e) {
        console.error('[BK] buyer e-mail FAILED (' + templateKey + ', template id "' + id + '", member ' + memberId + '): ' + (e && e.message ? e.message : e) + ' (usually: the triggered email with this ID does not exist or is not published in Wix)');
        return false;
    }
}
