// BK Admin - Access  (/bk-admin-access)
// The whole admin lives here: ONE custom element with Access / Collections / Artworks tabs.
// Custom element tag: bk-admin   Element ID: #adminAccess
// Normal page while testing; no admin check until ADMIN_CHECK is switched on in backend/bk/config.js.
// All logic lives in the element and in backend/dashboard.web.js; this page only connects them.
import { initAdmin } from "public/bk/admin-controller";

$w.onReady(() => {
    initAdmin($w("#adminAccess"));
});
