// Scenario: the request-access form (same fields as the studio's own form + the mandatory Terms / Privacy box).
// Run:  node dev/tools/shot.mjs "http://localhost:5188/dev/harness/index.html?page=portfolio&role=member&run=a-request.mjs" out.png --eval="window.__a"
export default async function (h) {
    const out = { checks: [], failed: [] };
    const check = (name, ok, extra) => { out.checks.push(name); if (!ok) out.failed.push(name + (extra !== undefined ? ' => ' + JSON.stringify(extra) : '')); };
    const calls = [];
    const orig = EventTarget.prototype.dispatchEvent;
    EventTarget.prototype.dispatchEvent = function (ev) { if (ev && ev.type === 'rpc') calls.push(ev.detail.method); return orig.call(this, ev); };
    const text = () => h.root().textContent.replace(/\s+/g, ' ');
    const set = (id, v) => { const el = h.q('#' + id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
    const submit = async () => { h.q('form[data-form=access]').requestSubmit(); await h.wait(500); };

    await h.setRole('member', { silent: true });
    h.state.page = 'portfolio'; h.state.query = {};
    await h.mount();
    await h.wait(800);

    // ---- the fields (as on the studio's "Access request to Portfolio" page)
    const ids = ['fa-firstName', 'fa-lastName', 'fa-company', 'fa-website', 'fa-email', 'fa-position', 'fa-message', 'fa-consent'];
    check('request form has all the fields of the studio form + the consent box', ids.every(id => !!h.q('#' + id)), ids.filter(id => !h.q('#' + id)));
    const label = id => { const l = h.q('label[for=' + id + ']'); return l ? l.textContent.replace(/\s+/g, ' ').replace('*', '').trim() : ''; };
    check('labels match her form', label('fa-firstName') === 'First name' && label('fa-lastName') === 'Last name' && label('fa-company') === 'Registered company name' &&
        label('fa-website') === 'Company website and/or official social media profile' && label('fa-email') === 'Contact person email' && label('fa-position') === 'Contact person position' && label('fa-message') === 'Message', ids.map(label));
    check('contact e-mail is prefilled with the account e-mail', /@/.test(h.q('#fa-email').value), h.q('#fa-email').value);
    check('message is the only optional field', !h.q('#fa-message').required && ['fa-firstName', 'fa-lastName', 'fa-company', 'fa-website', 'fa-email', 'fa-position', 'fa-consent'].every(id => h.q('#' + id).required));

    // ---- consent line: required checkbox, links to the two pages, opens in a new tab, not pre-ticked
    const consent = h.q('#fa-consent');
    check('consent box is a required checkbox and not pre-ticked', consent.type === 'checkbox' && consent.required && !consent.checked);
    const terms = h.q('.field--consent a[href="/copy-of-privacy-policy"]');
    const priv = h.q('.field--consent a[href="/general-5"]');
    check('links to Terms and Conditions and Privacy Policy', !!terms && !!priv && /Terms and Conditions/.test(terms.textContent) && /Privacy Policy/.test(priv.textContent));
    check('legal links open in a new tab and do not lose the form', terms.target === '_blank' && priv.target === '_blank' && /noopener/.test(terms.rel));
    check('consent text reads "I agree to the Terms and Conditions and Privacy Policy"', /I agree to the Terms and Conditions and Privacy Policy/.test(h.q('label.consent').textContent.replace(/\s+/g, ' ')));
    const nav = []; h.state.el.addEventListener('navigate', e => nav.push(e.detail.url));
    terms.addEventListener('click', e => e.preventDefault());   // do not leave the preview
    terms.click();
    check('clicking a legal link does not hijack the page (no navigate event)', nav.length === 0, nav);

    // ---- empty form: every required field complains, nothing is sent
    calls.length = 0;
    await submit();
    check('empty submit: nothing sent to the server', !calls.includes('requestAccess'), calls);
    check('empty submit: the empty required fields show errors (name and e-mail come prefilled from the account)', ['fa-company', 'fa-website', 'fa-position', 'fa-consent'].every(id => h.q('#' + id + '-err').textContent.trim()), ids.map(id => (h.q('#' + id + '-err') || {}).textContent));

    // ---- everything filled but the box unticked
    set('fa-firstName', 'Maya'); set('fa-lastName', 'Lee'); set('fa-company', 'Brand Co'); set('fa-website', 'brand.com'); set('fa-email', 'maya@brand.com'); set('fa-position', 'Buyer');
    calls.length = 0;
    await submit();
    check('unticked: refused with a message on the box, nothing sent', !calls.includes('requestAccess') && /tick this box/i.test(h.q('#fa-consent-err').textContent) && h.q('#fa-consent').getAttribute('aria-invalid') === 'true', h.q('#fa-consent-err').textContent);

    // ---- ticked: sent, stored with the consent date, card switches to "being reviewed"
    h.q('#fa-consent').click();
    await submit();
    await h.wait(400);
    check('ticked: request goes through to "being reviewed"', calls.includes('requestAccess') && /Your access request is being reviewed/.test(text()), text().slice(0, 200));
    const row = globalThis.__db.MemberAccess.find(r => r.contactEmail === 'maya@brand.com');
    check('stored with position, contact e-mail and consent date', !!row && row.contactEmail === 'maya@brand.com' && !!row.consentAt, row);

    EventTarget.prototype.dispatchEvent = orig;
    out.passed = out.checks.length - out.failed.length; out.total = out.checks.length;
    window.__a = out;
}
