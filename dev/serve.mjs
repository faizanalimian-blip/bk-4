// Local preview server for the BK custom elements. Run from the repo folder:
//     node dev/serve.mjs            then open  http://localhost:5188/
// It serves the repo files (adding ".js" to extension-less imports, like Velo does), the prototype's pattern images,
// generated placeholder images, and a stand-in for the Wix Media Manager upload (PUT /__upload/<name>).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const protoAssets = path.resolve(root, '..', 'private-portfolio-prototype', 'private-portfolio-prototype', 'assets');
const PORT = Number(process.env.PORT || 5188);
const MIME = {
    '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html; charset=utf-8', '.css': 'text/css',
    '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime'
};
const uploads = new Map();
let nUp = 0;

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

function placeholderSvg(seed, w, h) {
    const hu = hash(seed) % 360;
    const hu2 = (hu + 40) % 360;
    const cells = [];
    const step = Math.max(40, Math.round(Math.min(w, h) / 6));
    for (let y = 0; y < h + step; y += step) {
        for (let x = (Math.round(y / step) % 2) * (step / 2); x < w + step; x += step) {
            const r = step * (0.18 + ((hash(seed + x + ',' + y) % 100) / 100) * 0.16);
            cells.push('<circle cx="' + x + '" cy="' + y + '" r="' + r.toFixed(1) + '" fill="hsl(' + hu2 + ' 55% 80% / .75)"/>');
        }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
        '<rect width="100%" height="100%" fill="hsl(' + hu + ' 45% 38%)"/>' + cells.join('') +
        '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="' + Math.round(step / 3) +
        '" fill="#fff" fill-opacity=".85">' + w + '×' + h + '</text></svg>';
}

function imageSize(b) {
    try {
        if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
        if (b.toString('ascii', 0, 3) === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
        if (b[0] === 0xff && b[1] === 0xd8) {
            let i = 2;
            while (i < b.length) {
                if (b[i] !== 0xff) { i++; continue; }
                const m = b[i + 1];
                if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
                i += 2 + b.readUInt16BE(i + 2);
            }
        }
        if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
            const k = b.toString('ascii', 12, 16);
            if (k === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
            if (k === 'VP8L') { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
            if (k === 'VP8X') return { w: (b.readUIntLE(24, 3)) + 1, h: (b.readUIntLE(27, 3)) + 1 };
        }
    } catch (e) { /* unknown format */ }
    return { w: 0, h: 0 };
}

function descriptor(u, origin, rest) {
    const abs = origin + '/__media/' + u.id;
    const isVideo = u.mime.startsWith('video/');
    const ready = !isVideo || Date.now() - u.at > 2500; // videos "process" for 2.5 s so the polling path is exercised
    const d = {
        [rest ? 'id' : '_id']: u.id, displayName: u.name, url: abs, mediaType: isVideo ? 'VIDEO' : 'IMAGE',
        operationStatus: ready ? 'READY' : 'PENDING', sizeInBytes: String(u.bytes.length), thumbnailUrl: abs,
        media: {}
    };
    if (isVideo) d.media.video = { resolutions: [{ url: abs, format: 'mp4', height: 720, width: 1280, quality: '720p' }] };
    else d.media.image = { image: { id: u.id, url: abs, width: u.w, height: u.h, filename: u.name } };
    return d;
}

function send(res, code, body, type) {
    res.writeHead(code, { 'Content-Type': type || 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
}

function serveFile(res, file) {
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
    send(res, 200, fs.readFileSync(file), MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
    return true;
}

const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const p = decodeURIComponent(url.pathname);

    if (req.method === 'PUT' && p.startsWith('/__upload/')) {
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => {
            const bytes = Buffer.concat(chunks);
            const name = url.searchParams.get('filename') || p.slice('/__upload/'.length) || 'file';
            const mime = req.headers['content-type'] || 'application/octet-stream';
            const ext = (path.extname(name) || '.' + (mime.split('/')[1] || 'bin')).toLowerCase();
            const id = 'up' + (++nUp) + '_' + hash(name + nUp).toString(16) + '~mv2' + ext;
            const dim = imageSize(bytes);
            const u = { id, name, mime, bytes, w: dim.w, h: dim.h, at: Date.now() };
            uploads.set(id, u);
            send(res, 200, JSON.stringify({ file: descriptor(u, 'http://' + req.headers.host, true) }), 'application/json');
        });
        return;
    }
    if (p.startsWith('/__file/')) {
        const u = uploads.get(p.slice('/__file/'.length));
        return u ? send(res, 200, JSON.stringify(descriptor(u, 'http://' + req.headers.host, false)), 'application/json') : send(res, 404, 'not found');
    }
    if (p.startsWith('/__media/')) {
        const id = p.slice('/__media/'.length).split('/')[0];
        const u = uploads.get(id);
        if (u) return send(res, 200, u.bytes, u.mime);
        const m = /w_(\d+),h_(\d+)/.exec(p);
        return send(res, 200, placeholderSvg(id, m ? +m[1] : 900, m ? +m[2] : 700), 'image/svg+xml');
    }
    if (p.startsWith('/__ph/')) {
        const [seed, w, h] = p.slice('/__ph/'.length).split('/');
        return send(res, 200, placeholderSvg(seed || 'x', Math.min(+w || 800, 3000), Math.min(+h || 600, 3000)), 'image/svg+xml');
    }
    if (p.startsWith('/__proto/')) {
        const f = path.resolve(protoAssets, '.' + p.slice('/__proto'.length));
        if (f.startsWith(protoAssets) && serveFile(res, f)) return;
        return send(res, 404, 'not found');
    }
    if (p === '/' || p === '') { res.writeHead(302, { Location: '/dev/harness/index.html' }); return res.end(); }

    let f = path.resolve(root, '.' + p);
    if (!f.startsWith(root)) return send(res, 403, 'forbidden');
    if (!fs.existsSync(f) && fs.existsSync(f + '.js')) f += '.js'; // "backend/bk/config" -> config.js, "portfolio.web" -> portfolio.web.js
    if (!serveFile(res, f)) send(res, 404, 'not found: ' + p);
});

server.listen(PORT, () => console.log('BK preview: http://localhost:' + PORT + '/   (Ctrl+C to stop)'));
