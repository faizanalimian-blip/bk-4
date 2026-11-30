// Private Artwork  (/private-artwork?sku=BK0701P1)
// Custom element tag: bk-artwork   Element ID: #artwork
// All logic lives in the element and in backend/portfolio.web.js; this page only connects them.
import { initPortfolio } from "public/bk/portfolio-controller";

$w.onReady(() => {
    initPortfolio($w("#artwork"));
});
