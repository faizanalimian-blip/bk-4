// BK Admin - Collections  (/bk-admin-collections)
// Custom element tag: bk-admin-collections   Element ID: #adminCollections
// Normal page while testing; no admin check until ADMIN_CHECK is switched on in backend/bk/config.js.
// All logic lives in the element and in backend/dashboard.web.js; this page only connects them.
import { initAdmin } from "public/bk/admin-controller";

$w.onReady(() => {
    initAdmin($w("#adminCollections"));
});
