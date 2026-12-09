// BK Admin - Artworks  (/bk-admin-artworks)
// Custom element tag: bk-admin-artworks   Element ID: #adminArtworks
// No longer used (the admin is one page now: BK Admin). Delete this page in the editor.
// All logic lives in the element and in backend/dashboard.web.js; this page only connects them.
import { initAdmin } from "public/bk/admin-controller";

$w.onReady(() => {
    initAdmin($w("#adminArtworks"));
});
