// Upload web methods for the admin page (images and videos into the Media Manager).
// Separate from dashboard.web.js on purpose: backend/bk/upload.js imports @wix/media and @wix/essentials, which must be
// installed first (wix install @wix/media, wix install @wix/essentials). If they are missing, only uploads fail.
//
// Same rule as dashboard.web.js: Permissions.Admin, so only site admins can call these.
// WIX RULE: write the permission as Permissions.Admin (or .SiteMember / .Anyone) directly inside webMethod(...), never through a
// variable, and write the function inline too. Wix reads these statically; with a variable it dropped EVERY method in the file
// (the page then saw them all as undefined). dev/test/backend.test.mjs fails if this rule is broken.
import { Permissions, webMethod } from 'wix-web-module';
import { run } from 'backend/bk/errors';
import { createUploadUrl, describeFile } from 'backend/bk/upload';


export const getUploadUrl = webMethod(Permissions.Admin, async (...args) => run(async (input = {}) => createUploadUrl(input), args));

export const getFileInfo = webMethod(Permissions.Admin, async (...args) => run(async (fileId) => describeFile(fileId), args));
