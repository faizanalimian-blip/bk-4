// Private Collection  (/private-collection?sku=BK0701C1)
// Custom element tag: bk-collection   Element ID: #collection
// All logic lives in the element and in backend/portfolio.web.js; this page only connects them.
import { initPortfolio } from "public/bk/portfolio-controller";

$w.onReady(() => {
    initPortfolio($w("#collection"));
});
