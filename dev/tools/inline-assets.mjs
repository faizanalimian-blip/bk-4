// Inlines the prototype's pre-blurred teaser images and paper textures into the element files, between markers:
//     /*BK:TEASERS:START*/ ... /*BK:TEASERS:END*/        -> 'data:image/webp;base64,...', 'data:...', ...
//     /*BK:PAPER_CREAM:START*/ ... /*BK:PAPER_CREAM:END*/ -> 'data:image/webp;base64,...'
//     /*BK:PAPER_NAVY:START*/ ... /*BK:PAPER_NAVY:END*/
// Safe to run again (it replaces whatever is between the markers). Run from the repo folder:
//     node dev/tools/inline-assets.mjs
import fs from 'node:fs';
import path from 'node:path';

const repo = path.resolve(import.meta.dirname, '..', '..');
const assets = path.resolve(repo, '..', 'private-portfolio-prototype', 'private-portfolio-prototype', 'assets', 'img');
const uri = f => 'data:image/webp;base64,' + fs.readFileSync(f).toString('base64');

const teasers = fs.readdirSync(path.join(assets, 'teasers')).filter(f => f.endsWith('.webp')).sort()
    .map(f => "'" + uri(path.join(assets, 'teasers', f)) + "'");
const blocks = {
    TEASERS: ' ' + teasers.join(',\n    ') + ' ',
    PAPER_CREAM: " '" + uri(path.join(assets, 'paper-cream.webp')) + "' ",
    PAPER_NAVY: " '" + uri(path.join(assets, 'paper-navy.webp')) + "' "
};

const dir = path.join(repo, 'src', 'public', 'custom-elements');
for (const file of ['bk-portfolio.js', 'bk-admin.js']) {
    const p = path.join(dir, file);
    if (!fs.existsSync(p)) { console.log('skip (missing):', file); continue; }
    let s = fs.readFileSync(p, 'utf8');
    let n = 0;
    for (const [name, body] of Object.entries(blocks)) {
        const re = new RegExp('(/\\*BK:' + name + ':START\\*/)[\\s\\S]*?(/\\*BK:' + name + ':END\\*/)');
        if (re.test(s)) { s = s.replace(re, (m, a, b) => a + body + b); n++; }
    }
    fs.writeFileSync(p, s);
    console.log(file + ': replaced ' + n + ' marker block(s), ' + (Buffer.byteLength(s) / 1024).toFixed(0) + ' KB');
}
