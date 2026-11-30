// Scenario for <bk-artwork> galleries + lightbox: no cropping, order kept, keyboard, focus handling.
// Run:  node dev/tools/shot.mjs "http://localhost:5188/dev/harness/index.html?page=artwork&role=approved&sku=BK0701P1&run=a-gallery.mjs" out.png --eval="window.__a"
export default async function (h) {
    const out = { checks: [], failed: [], info: {} };
    const check = (name, ok, extra) => { out.checks.push(name); if (!ok) out.failed.push(name + (extra !== undefined ? ' => ' + JSON.stringify(extra) : '')); };
    for (let i = 0; i < 50 && !h.qa('.gal__item img').length; i++) await h.wait(100);
    // wait for images
    for (let i = 0; i < 60; i++) { if (h.qa('.gal__item img').every(im => im.complete && im.naturalWidth)) break; await h.wait(100); }
    await h.wait(300);

    const imgs = h.qa('.gal__item img');
    check('galleries contain images', imgs.length >= 6, imgs.length);
    const bad = [];
    imgs.forEach((im, k) => {
        const cs = getComputedStyle(im);
        const nat = im.naturalHeight / im.naturalWidth;
        const rend = im.getBoundingClientRect().height / im.getBoundingClientRect().width;
        if (cs.objectFit === 'cover' || cs.objectFit === 'fill' || cs.objectFit === 'none' || cs.objectFit === 'scale-down' && false) bad.push(['object-fit', k, cs.objectFit]);
        if (Math.abs(rend - nat) / nat > 0.03) bad.push(['ratio', k, +rend.toFixed(3), +nat.toFixed(3)]);
        if (cs.height === cs.width) { /* square only allowed when the image itself is square */ if (Math.abs(nat - 1) > 0.03) bad.push(['forced-square', k]); }
    });
    check('no gallery image is cropped or stretched (object-fit + rendered ratio == natural ratio)', bad.length === 0, bad);
    out.info.shapes = imgs.map(im => (im.naturalWidth + 'x' + im.naturalHeight));
    const shapes = new Set(imgs.map(im => Math.round(im.naturalHeight / im.naturalWidth * 10)));
    check('gallery mixes square, landscape and portrait', shapes.size >= 3, [...shapes]);

    // order: items are placed shortest-column in the order given -> the first N items sit in distinct columns, top row first
    const preview = h.q('[data-gal=prev]');
    const order = Array.from(preview.querySelectorAll('.gal__item img')).map(im => im.getAttribute('alt'));
    check('preview gallery keeps the order given (1,2,3 appear as columns fill)', /preview 1 of 3/.test(order[0]) && order.length === 3, order);
    const tops = Array.from(preview.querySelectorAll('.gal__item')).map(f => Math.round(f.getBoundingClientRect().top));
    check('first row: items 1 and 2 start at the same top (side by side)', Math.abs(tops[0] - tops[1]) < 3, tops);

    // lightbox
    const firstBtn = preview.querySelector('.gal__open');
    firstBtn.focus();
    firstBtn.click();
    await h.wait(300);
    const lb = h.q('.lb');
    check('lightbox opens as a modal dialog', !!lb && lb.getAttribute('role') === 'dialog' && lb.getAttribute('aria-modal') === 'true');
    check('page behind is inert', h.q('#shell').inert === true);
    const lim = h.q('.lb__stage img');
    const lcs = getComputedStyle(lim);
    const r = lim.getBoundingClientRect();
    check('lightbox image is object-fit:contain', lcs.objectFit === 'contain', lcs.objectFit);
    check('lightbox image fits the viewport (nothing cut off)', r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, [r.left, r.top, r.right, r.bottom, innerWidth, innerHeight]);
    await new Promise(res => { if (lim.complete) res(); else lim.onload = res; });
    check('lightbox keeps the natural ratio', Math.abs((r.height / r.width) - (lim.naturalHeight / lim.naturalWidth)) / (lim.naturalHeight / lim.naturalWidth) < 0.03, [r.height / r.width, lim.naturalHeight / lim.naturalWidth]);
    check('counter shows 1 / 3', h.q('#lbcount').textContent === '1 / 3', h.q('#lbcount').textContent);
    const key = k => h.root().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true }));
    key('ArrowRight'); await h.wait(150);
    check('ArrowRight -> 2 / 3', h.q('#lbcount').textContent === '2 / 3');
    key('ArrowLeft'); key('ArrowLeft'); await h.wait(150);
    check('ArrowLeft wraps -> 3 / 3', h.q('#lbcount').textContent === '3 / 3', h.q('#lbcount').textContent);
    // focus trap: Tab from the last focusable goes to the first
    const foc = Array.from(h.q('#layer').querySelectorAll('button:not([disabled])'));
    foc[foc.length - 1].focus();
    const ev = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, composed: true, cancelable: true });
    foc[foc.length - 1].dispatchEvent(ev);
    check('Tab wraps inside the lightbox (focus trap)', ev.defaultPrevented && h.root().activeElement === foc[0], h.root().activeElement && h.root().activeElement.className);
    key('Escape'); await h.wait(150);
    check('Esc closes the lightbox', !h.q('.lb') && h.q('#shell').inert === false);
    check('focus returns to the image that opened it', h.root().activeElement === firstBtn);

    // swipe
    h.q('[data-gal=prev] .gal__open').click(); await h.wait(200);
    const stage = h.q('.lb__stage');
    stage.dispatchEvent(new PointerEvent('pointerdown', { clientX: 400, bubbles: true, composed: true }));
    stage.dispatchEvent(new PointerEvent('pointerup', { clientX: 200, bubbles: true, composed: true }));
    await h.wait(150);
    check('swipe left -> next image', h.q('#lbcount').textContent === '2 / 3', h.q('#lbcount').textContent);
    key('Escape'); await h.wait(100);

    // video inline + in lightbox
    const vids = h.qa('video');
    check('videos are inline <video controls playsinline>', vids.length >= 1 && vids.every(v => v.controls && v.hasAttribute('playsinline')), vids.length);
    const expand = h.q('.gal__expand');
    if (expand) {
        expand.click(); await h.wait(300);
        check('video opens in the lightbox with controls', !!h.q('.lb__stage video') && h.q('.lb__stage video').controls);
        key('Escape'); await h.wait(100);
    }

    out.passed = out.checks.length - out.failed.length;
    out.total = out.checks.length;
    window.__a = out;
}
