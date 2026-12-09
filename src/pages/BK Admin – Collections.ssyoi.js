// BK Admin - Collections  (/bk-admin-collections)
// Custom element tag: bk-admin-collections   Element ID: #adminCollections
// No longer used (the admin is one page now: BK Admin). Delete this page in the editor.
// All logic lives in the element and in backend/dashboard.web.js; this page only connects them.
import { initAdmin } from "public/bk/admin-controller";

$w.onReady(() => {
    initAdmin($w("#adminCollections"));
});
