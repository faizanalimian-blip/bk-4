// Media Manager uploads. The browser uploads the file DIRECTLY to a signed Wix URL (no file ever passes through
// a web method), so one selection can hold many large files.
//
// Needs two packages installed on the site (run once in the repo folder):
//     wix install @wix/media
//     wix install @wix/essentials
import { files } from '@wix/media';
import { auth } from '@wix/essentials';
import { MEDIA_FOLDER, UPLOAD } from 'backend/bk/config';
import { BkError } from 'backend/bk/errors';
import { cleanStr } from 'backend/bk/text';

const elevatedGenerateUrl = auth.elevate(files.generateFileUploadUrl);
const elevatedGetDescriptor = auth.elevate(files.getFileDescriptor);

export async function createUploadUrl({ fileName, mimeType, size }) {
    const name = cleanStr(fileName, 200);
    const mime = cleanStr(mimeType, 100).toLowerCase();
    if (!name) throw new BkError('VALIDATION', 'The file has no name.');
    if (UPLOAD.MIME_ALLOWED.indexOf(mime) < 0) {
        throw new BkError('FILE_TYPE', 'Only JPG, PNG, WebP, GIF images and MP4, MOV, WebM videos can be uploaded.');
    }
    const mb = Number(size || 0) / 1048576;
    const limit = mime.indexOf('video/') === 0 ? UPLOAD.MAX_VIDEO_MB : UPLOAD.MAX_IMAGE_MB;
    if (mb > limit) throw new BkError('FILE_TOO_BIG', '"' + name + '" is too large (limit ' + limit + ' MB).');
    const res = await elevatedGenerateUrl(mime, { fileName: name, filePath: MEDIA_FOLDER });
    if (!res || !res.uploadUrl) throw new BkError('UPLOAD', 'Could not start the upload. Please try again.');
    return { uploadUrl: res.uploadUrl };
}

function bestMp4(video) {
    const list = (video && (video.resolutions || video.resolution || [])) || [];
    const mp4 = list.filter(r => r && r.url && (!r.format || String(r.format).toLowerCase() === 'mp4'));
    mp4.sort((a, b) => (Number(b.height || 0) - Number(a.height || 0)));
    return mp4[0] ? mp4[0].url : '';
}

// The state of an uploaded file. Images are normally READY at once; videos can take a while (PENDING).
export async function describeFile(fileId) {
    const id = cleanStr(fileId, 1000);
    if (!id) throw new BkError('VALIDATION', 'Missing file.');
    const d = await elevatedGetDescriptor(id);
    const fid = d._id || d.id || id;
    const status = String(d.operationStatus || 'READY').toUpperCase();
    const out = { id: fid, status: status === 'FAILED' ? 'FAILED' : (status === 'READY' ? 'READY' : 'PENDING'), name: d.displayName || '' };
    const kind = String(d.mediaType || '').toUpperCase();
    if (kind === 'IMAGE') {
        const im = (d.media && d.media.image && (d.media.image.image || d.media.image)) || {};
        out.type = 'image';
        out.w = Number(im.width || 0) || 0;
        out.h = Number(im.height || 0) || 0;
        out.src = 'wix:image://v1/' + fid + '/' + encodeURIComponent(d.displayName || 'image') +
            (out.w && out.h ? '#originWidth=' + out.w + '&originHeight=' + out.h : '');
    } else if (kind === 'VIDEO') {
        const v = (d.media && d.media.video) || {};
        out.type = 'video';
        const mp4 = bestMp4(v);
        // If Wix does not list the resolutions, fall back to the standard Wix video URL pattern.
        out.src = mp4 || ('https://video.wixstatic.com/video/' + String(fid).replace(/\.[a-z0-9]+$/i, '') + '/720p/mp4/file.mp4');
        out.poster = d.thumbnailUrl || (v.posterImage && v.posterImage.url) || '';
    } else {
        out.type = 'other';
        out.src = '';
    }
    return out;
}
