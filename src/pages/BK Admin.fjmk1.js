// BK Admin  (DASHBOARD page, /bk-admin): the studio's admin, shown inside the Wix dashboard.
// Same element and code as the open test page /bk-admin-access: ONE custom element with Access / Collections / Artworks tabs.
// Custom element: Velo file bk-admin.js, tag name bk-admin, element ID #adminAccess.
// Only the site owner and collaborators can open a dashboard page, and it appears in the dashboard only after the site is published.
// Go-live: the admin web methods switch to Permissions.Admin (see docs/SETUP.md), so only site admins can call them.
import { initAdmin } from "public/bk/admin-controller";

$w.onReady(() => {
    initAdmin($w("#adminAccess"));
});
