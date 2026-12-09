// BK Admin - Access  (/bk-admin-access)
// The whole admin lives here: ONE custom element with Access / Collections / Artworks tabs.
// Custom element tag: bk-admin   Element ID: #adminAccess
// Fallback page. The admin web methods are Permissions.Admin, so it only works for a site admin signed in on the site;
// the BK Admin dashboard page (/bk-admin) is the normal way in. Delete this page once the dashboard page is verified.
// All logic lives in the element and in backend/dashboard.web.js; this page only connects them.
import { initAdmin } from "public/bk/admin-controller";

$w.onReady(() => {
    initAdmin($w("#adminAccess"));
});
