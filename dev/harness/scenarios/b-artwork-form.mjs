// Preview scenario: opens the "Add artwork" form and uploads mixed-shape images into Previews in ONE selection.
// Use:  http://localhost:5188/dev/harness/index.html?page=admin&role=admin&run=b-artwork-form.mjs&h=2400
const mk = (w, hh, color, name) => new Promise(res => {
    const c = document.createElement('canvas'); c.width = w; c.height = hh;
    const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, w, hh);
    x.fillStyle = '#fff'; x.font = 'bold ' + Math.round(Math.min(w, hh) / 6) + 'px sans-serif'; x.textAlign = 'center'; x.fillText(name, w / 2, hh / 2);
    c.toBlob(b => res(new File([b], name + '.png', { type: 'image/png' })), 'image/png');
});

export default async function (h) {
    await h.wait(900);
    h.click('[data-view="adminArtworks"]');
    await h.wait(700);
    h.click('[data-act="add"]');
    await h.wait(600);
    const files = await Promise.all([[1200, 800, '#2a6f97', 'wide'], [800, 1200, '#6a994e', 'tall'], [1000, 1000, '#bc4749', 'square'], [1600, 600, '#7b2cbf', 'pano'], [500, 900, '#e09f3e', 'slim']].map(a => mk(...a)));
    const input = h.q('[data-mount="previews"] input[type=file]');
    const dt = new DataTransfer();
    files.forEach(f => dt.items.add(f));
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await h.wait(1200);
}
