// Scenario: admin Access tab (reject with a reason at every stage, new details) and the Added / Last edited times.
// Run:  node dev/tools/shot.mjs "http://localhost:5188/dev/harness/index.html?page=admin&role=admin&run=c-admin.mjs&h=1400" out.png --eval="window.__a"
export default async function (h) {
    const out = { checks: [], failed: [] };
    const check = (name, ok, extra) => { out.checks.push(name); if (!ok) out.failed.push(name + (extra !== undefined ? ' => ' + JSON.stringify(extra) : '')); };
    const text = () => h.root().textContent.replace(/\s+/g, ' ');
    const db = globalThis.__db;
    const tab = async (t) => { h.click('[data-act=tab][data-tab=' + t + ']'); await h.wait(250); };
    const card = id => h.q('.person[data-id="' + id + '"]');

    await h.wait(1000);
    h.click('[data-view="adminAccess"]');
    await h.wait(700);

    // ---- request card shows what the new form collects
    await tab('requested');
    const r1 = card('r1');
    check('request card: position, contact e-mail and the consent date', !!r1 && /Head of Design/.test(r1.textContent) && /licensing@atelier\.example/.test(r1.textContent) && /Accepted Terms & Privacy Policy/.test(r1.textContent), r1 && r1.textContent.replace(/\s+/g, ' ').slice(0, 300));

    // ---- Reject on a request: dialog with an optional reason
    h.click('.person[data-id="r1"] [data-act=reject]');
    await h.wait(250);
    const box = h.q('#rej-reason');
    check('reject opens a dialog with an optional reason box', !!box && /Reason \(optional\)/.test(text()) && !box.required);
    check('the reason box is focused', h.root().activeElement === box);
    box.value = '  Not a licensing business.  ';
    h.click('[data-dlg=ok]');
    await h.wait(700);
    const row1 = db.MemberAccess.find(r => r._id === 'r1');
    check('reject saves the reason (trimmed) and the status', row1.status === 'rejected' && row1.rejectReason === 'Not a licensing business.', row1);

    // ---- the Rejected tab shows the reason
    await tab('rejected');
    check('Rejected tab shows "Reason given"', /Reason given:\s*Not a licensing business\./.test(card('r1').textContent) && /Reason given:\s*Not a licensing business\./.test(card('r5').textContent), card('r1').textContent.replace(/\s+/g, ' '));

    // ---- Cancel keeps everything as it was
    await tab('requested');
    h.click('.person[data-id="r2"] [data-act=reject]');
    await h.wait(250);
    h.q('#rej-reason').value = 'should not be saved';
    h.click('[data-dlg=cancel]');
    await h.wait(300);
    check('cancel changes nothing', db.MemberAccess.find(r => r._id === 'r2').status === 'requested' && !db.MemberAccess.find(r => r._id === 'r2').rejectReason);

    // ---- Esc closes without saving too
    h.click('.person[data-id="r2"] [data-act=reject]');
    await h.wait(250);
    h.root().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await h.wait(250);
    check('Esc closes the dialog without rejecting', !h.q('#rej-reason') && db.MemberAccess.find(r => r._id === 'r2').status === 'requested');

    // ---- a member who never asked can be rejected as well (earlier stage)
    await tab('member');
    check('Members tab now has Reject next to Approve', !!h.q('.person[data-id="r3"] [data-act=reject]') && !!h.q('.person[data-id="r3"] [data-act=approve]'));
    h.click('.person[data-id="r3"] [data-act=reject]');
    await h.wait(250);
    h.q('#rej-reason').value = 'Competitor.';
    h.click('[data-dlg=ok]');
    await h.wait(600);
    check('member rejected with reason', db.MemberAccess.find(r => r._id === 'r3').status === 'rejected' && db.MemberAccess.find(r => r._id === 'r3').rejectReason === 'Competitor.');

    // ---- an approved buyer can be removed, with a reason (later stage)
    await tab('approved');
    h.click('.person[data-id="r4"] [data-act=remove]');
    await h.wait(250);
    check('Remove access also asks for a reason', !!h.q('#rej-reason') && /Remove access\?/.test(text()));
    h.q('#rej-reason').value = 'Contract ended.';
    h.click('[data-dlg=ok]');
    await h.wait(600);
    check('removed with reason', db.MemberAccess.find(r => r._id === 'r4').status === 'rejected' && db.MemberAccess.find(r => r._id === 'r4').rejectReason === 'Contract ended.');

    // ---- approving again clears the old reason
    await tab('rejected');
    h.click('.person[data-id="r5"] [data-act=approve]');
    await h.wait(600);
    check('approve again clears the reason', db.MemberAccess.find(r => r._id === 'r5').status === 'approved' && db.MemberAccess.find(r => r._id === 'r5').rejectReason === '');

    // ---- Collections: Added / Last edited (exact, read-only)
    h.click('[data-view="adminCollections"]');
    await h.wait(900);
    const stamps = h.qa('.row__stamp');
    check('every collection row shows Added + Last edited with a time', stamps.length >= 4 && stamps.every(s => /^Added \d{1,2} \w{3} \d{4}, \d{2}:\d{2}( · Last edited \d{1,2} \w{3} \d{4}, \d{2}:\d{2})?$/.test(s.textContent.trim())), stamps.map(s => s.textContent));
    h.click('[data-act=edit]');
    await h.wait(900);
    check('collection edit page shows the stamp and has no field to change it', !!h.q('.page__head .row__stamp') && !h.q('[name=added], [name=created], #f-added'));

    // ---- Artworks: same, hidden ones too; Placement print offered
    h.click('[data-act=back]');
    await h.wait(400);
    h.click('[data-view="adminArtworks"]');
    await h.wait(900);
    const aStamps = h.qa('.row__stamp');
    check('every artwork row shows Added / Last edited (hidden ones included)', aStamps.length >= 13 && h.qa('.row--hidden .row__stamp').length >= 1, aStamps.length);
    h.click('[data-act=edit]');
    await h.wait(900);
    const opts = Array.from(h.q('#f-type').options).map(o => o.textContent.trim());
    check('Artwork type offers Placement print', opts.includes('Placement print') && opts.includes('Seamless pattern') && opts.includes('Illustration'), opts);
    check('artwork edit page shows the stamp', !!h.q('.page__head .row__stamp'));

    out.passed = out.checks.length - out.failed.length; out.total = out.checks.length;
    window.__a = out;
}
