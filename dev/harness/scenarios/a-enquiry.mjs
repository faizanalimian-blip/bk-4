// Scenario: enquiry dialogs on the artwork page (licensing + adaptation, SKU prefilled) and the collection page.
// Run (artwork):    ...index.html?page=artwork&role=approved&sku=BK0701P1&run=a-enquiry.mjs      then --eval="window.__a"
// Run (collection): ...index.html?page=collection&role=approved&sku=BK0701C1&run=a-enquiry.mjs
export default async function (h) {
    const out = { checks: [], failed: [] };
    const check = (name, ok, extra) => { out.checks.push(name); if (!ok) out.failed.push(name + (extra !== undefined ? ' => ' + JSON.stringify(extra) : '')); };
    for (let i = 0; i < 50 && !h.q('[data-act=enquire]'); i++) await h.wait(100);
    const isArtwork = h.state.page === 'artwork';
    const SKU = isArtwork ? 'BK0701P1' : 'BK0701C1';
    const rows = () => globalThis.__db.PortfolioEnquiries || [];
    const submit = () => h.q('form[data-form=enquiry] button[type=submit]').click();

    const run = async (type) => {
        const btn = h.q('[data-act=enquire][data-type=' + type + ']');
        btn.focus(); btn.click();
        await h.wait(300);
        check(type + ': dialog opens with the SKU shown read-only', !!h.q('#fe-sku') && h.q('#fe-sku').readOnly && h.q('#fe-sku').value === SKU, h.q('#fe-sku') && h.q('#fe-sku').value);
        check(type + ': the title is shown with the SKU', h.q('.req-ref b') && h.q('.req-ref b').textContent.length > 2 && h.q('.req-ref .tag').textContent === SKU);
        check(type + ': e-mail field has type=email and name/email prefilled', h.q('#fe-email').type === 'email' && h.q('#fe-name').value === 'Demo Buyer' && h.q('#fe-email').value === 'demo.buyer@example.com');
        submit(); await h.wait(250);
        check(type + ': empty message is flagged and focused', /fill this in/.test(h.q('#fe-message-err').textContent) && h.root().activeElement === h.q('#fe-message'), [h.q('#fe-message-err').textContent, h.root().activeElement && h.root().activeElement.id]);
        h.q('#fe-message').value = 'Please send licence terms for ' + type + ' use.';
        h.q('#fe-company').value = 'Brand Co';
        submit(); await h.wait(800);
        const last = rows().at(-1);
        check(type + ': row saved with type + SKU + company', !!last && last.type === type && last.sku === SKU && last.company === 'Brand Co' && last.email === 'demo.buyer@example.com', last);
        check(type + ': success shows "Thank you." and the reply time', /Thank you\./.test(h.q('.confirm').textContent) && /We reply within 2 working days/.test(h.q('.confirm').textContent));
        h.q('.confirm [data-act=close-layer]').click(); await h.wait(200);
        check(type + ': closing returns focus to the button that opened it', h.root().activeElement === btn);
    };

    await run('licensing');
    if (isArtwork) await run('adaptation');
    check('enquiry rows landed in PortfolioEnquiries', rows().length === (isArtwork ? 2 : 1), rows().length);
    out.passed = out.checks.length - out.failed.length; out.total = out.checks.length;
    window.__a = out;
}
