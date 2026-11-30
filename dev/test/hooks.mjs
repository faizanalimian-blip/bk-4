// Node module-resolution hooks: maps Velo specifiers to local files / stubs so backend code runs in plain Node.
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const stub = n => pathToFileURL(path.join(root, 'dev', 'test', 'stubs', n)).href;
const MAP = {
    'wix-data': stub('wix-data.mjs'),
    'wix-web-module': stub('wix-web-module.mjs'),
    'wix-members-backend': stub('wix-members-backend.mjs'),
    'wix-crm-backend': stub('wix-crm-backend.mjs'),
    '@wix/media': stub('wix-media.mjs'),
    '@wix/essentials': stub('wix-essentials.mjs')
};

export async function resolve(specifier, context, next) {
    if (MAP[specifier]) return { url: MAP[specifier], shortCircuit: true };
    if (specifier.startsWith('backend/')) {
        const p = path.join(root, 'src', 'backend', specifier.slice('backend/'.length) + '.js');
        return { url: pathToFileURL(p).href, shortCircuit: true };
    }
    return next(specifier, context);
}
