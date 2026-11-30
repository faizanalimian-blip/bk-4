// Scenario for <bk-portfolio>: exercises every filter, both views, the no-results flow and the adaptation enquiry.
// Run:  node dev/tools/shot.mjs "http://localhost:5188/dev/harness/index.html?page=portfolio&role=approved&run=a-filters.mjs" out.png --eval="window.__a"
export default async function (h) {
    const out = { checks: [], failed: [] };
    const check = (name, ok, extra) => { out.checks.push(name); if (!ok) out.failed.push(name + (extra !== undefined ? ' => ' + JSON.stringify(extra) : '')); };
    const wait = () => h.wait(60);
    const sel = async (id, v) => { const s = h.q('#' + id); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); await wait(); };
    const typeQ = async v => { const i = h.q('#f-q'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); await wait(); };
    const view = async v => { h.click('[data-act=view][data-v=' + v + ']'); await wait(); };
    const chip = async v => { h.click('[data-act=cat][data-v="' + v + '"]'); await wait(); };
    const tag = async v => { h.click('[data-act=tag][data-v="' + v + '"]'); await wait(); };
    const clear = async () => { const c = h.q('[data-act=clear-filters]'); if (c) { c.click(); await wait(); } };
    const titles = () => h.qa('.crow__title, .card__title').map(x => x.textContent.trim()).sort();
    const optionTexts = id => Array.from(h.q('#' + id).options).map(o => o.textContent);

    // approved people see the welcome screen first: press Enter
    for (let i = 0; i < 40 && !h.q('[data-act=enter]') && !h.q('#results'); i++) await h.wait(100);
    { const b = h.q('[data-act=enter]'); if (b) b.click(); }
    // wait for the approved view
    for (let i = 0; i < 40 && !h.q('#results'); i++) await h.wait(100);
    check('approved view rendered', !!h.q('#results'));

    check('collections first, newest first', JSON.stringify(h.qa('.crow__title').map(x => x.textContent)) === JSON.stringify(['Quiet House', 'Velvet Hour', 'Little Wanderers']), h.qa('.crow__title').map(x => x.textContent));
    const colorOpts = optionTexts('f-color');
    check('colour options built from visible items only', !colorOpts.some(o => /Only-hidden|Secret/.test(o)) && colorOpts.includes('Smoky amethyst'), colorOpts);
    check('trend options have no blank / "No trend"', optionTexts('f-trend').join('|') === 'Any trend|Nautical|Romantic evening', optionTexts('f-trend'));
    check('season options', optionTexts('f-season').join('|') === 'Any season|A/W28|S/S28', optionTexts('f-season'));
    check('no empty option text anywhere', ['f-color', 'f-trend', 'f-season'].every(id => optionTexts(id).every(t => t.trim())));
    check('no "No trend" label rendered', !/no trend/i.test(h.root().textContent));

    // trending colour: a collection matches when ANY visible artwork has it
    await sel('f-color', 'Smoky amethyst');
    check('colour: collections = Velvet Hour (via Midnight Peony) + Quiet House (via Delft Garden)', JSON.stringify(titles()) === JSON.stringify(['Quiet House', 'Velvet Hour']), titles());
    await view('artworks');
    check('colour kept across views; artworks = Delft Garden + Midnight Peony', JSON.stringify(titles()) === JSON.stringify(['Delft Garden', 'Midnight Peony']), titles());
    check('select value kept when switching views', h.q('#f-color').value === 'Smoky amethyst');
    await view('collections');
    await clear();

    // season + trend
    await sel('f-season', 'S/S28');
    check('season S/S28 -> Quiet House + Little Wanderers', JSON.stringify(titles()) === JSON.stringify(['Little Wanderers', 'Quiet House']), titles());
    await sel('f-trend', 'Nautical');
    check('season + trend (AND) -> Little Wanderers', JSON.stringify(titles()) === JSON.stringify(['Little Wanderers']), titles());
    await clear();
    check('clear filters resets selects and results', h.q('#f-season').value === '' && h.q('#f-trend').value === '' && h.qa('.crow').length === 3);

    // keyword
    await typeQ('paisley');
    check('keyword "paisley" (collections) -> Velvet Hour', JSON.stringify(titles()) === JSON.stringify(['Velvet Hour']), titles());
    await view('artworks');
    check('keyword "paisley" (artworks) -> Silk Road Paisley', JSON.stringify(titles()) === JSON.stringify(['Silk Road Paisley']), titles());
    await typeQ('BK0702P');
    check('keyword by SKU prefix (artworks)', h.qa('.card').length === 4, h.qa('.card').length);
    await typeQ('velvet hour');
    check('keyword matches collection title in artworks view (every word)', h.qa('.card').length === 4, h.qa('.card').length);
    await typeQ('');
    check('empty keyword -> all 11 visible artworks', h.qa('.card').length === 11, h.qa('.card').length);
    check('hidden artworks never listed', !h.qa('.card__title').some(t => /hidden/i.test(t.textContent)));

    // category chips + tags
    await view('collections');
    await chip('Lifestyle & Home');
    check('category chip -> Quiet House only', JSON.stringify(titles()) === JSON.stringify(['Quiet House']), titles());
    await chip('All');
    await tag('Scarves');
    check('use tag Scarves matches collections via their artworks (3)', h.qa('.crow').length === 3, h.qa('.crow').length);
    check('tag pill pressed', h.q('[data-act=tag][data-v=Scarves]').getAttribute('aria-pressed') === 'true');
    await tag('Scarves');
    check('tag toggles off on second click', h.q('[data-act=tag][data-v=Scarves]').getAttribute('aria-pressed') === 'false' && h.qa('.crow').length === 3);
    await tag('Kids wear');
    await chip('Fashion');
    await sel('f-color', 'Sage green');
    check('combined tag + category + colour -> Little Wanderers', JSON.stringify(titles()) === JSON.stringify(['Little Wanderers']), titles());
    await clear();

    // no results -> adaptation flow
    await sel('f-season', 'A/W28');
    await typeQ('zzzz');
    check('no-results state shows the adaptation prompt', !!h.q('.empty') && /Can't find it\? I can adapt a design to your brief/.test(h.q('.adapt').textContent), h.q('.empty') && h.q('.empty').textContent.slice(0, 80));
    h.click('[data-act=adapt]');
    await h.wait(250);
    const dlg = h.q('.modal');
    check('adaptation dialog opens', !!dlg && dlg.getAttribute('role') === 'dialog' && dlg.getAttribute('aria-modal') === 'true');
    const msg = h.q('#fe-message').value;
    check('message prefilled with the active brief', /Season: A\/W28/.test(msg) && /Keyword: zzzz/.test(msg), msg);
    check('no SKU field for a free brief', !h.q('#fe-sku'));
    check('name/email prefilled from the member', h.q('#fe-name').value === 'Demo Buyer' && h.q('#fe-email').value === 'demo.buyer@example.com');
    check('focus is inside the dialog', h.root().activeElement && h.q('.modal').contains(h.root().activeElement));
    h.q('#fe-email').value = 'bad';
    h.q('form[data-form=enquiry] button[type=submit]').click();
    await h.wait(200);
    check('client validation: bad e-mail flagged', /valid e-mail/.test(h.q('#fe-email-err').textContent), h.q('#fe-email-err').textContent);
    h.q('#fe-email').value = 'demo.buyer@example.com';
    h.q('form[data-form=enquiry] button[type=submit]').click();
    await h.wait(700);
    const rows = globalThis.__db.PortfolioEnquiries || [];
    check('enquiry saved in PortfolioEnquiries (adaptation, no SKU)', rows.length === 1 && rows[0].type === 'adaptation' && rows[0].sku === '', rows);
    check('success state "Thank you. We reply ..."', /Thank you\./.test(h.q('.confirm').textContent) && /We reply within 2 working days/.test(h.q('.confirm').textContent), h.q('.confirm') && h.q('.confirm').textContent);
    // Esc closes and restores focus to the trigger
    h.root().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
    await h.wait(150);
    check('Esc closes the dialog', !h.q('.modal'));
    check('focus restored to the Ask-about-an-adaptation button', h.root().activeElement && h.root().activeElement.getAttribute('data-act') === 'adapt');

    out.passed = out.checks.length - out.failed.length;
    out.total = out.checks.length;
    window.__a = out;
}
