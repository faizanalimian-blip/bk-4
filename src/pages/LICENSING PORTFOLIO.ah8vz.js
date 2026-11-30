// Private Portfolio  (/private-portfolio)
// Custom element tag: bk-portfolio   Element ID: #portfolio
// All logic lives in the element and in backend/portfolio.web.js; this page only connects them.
import { initPortfolio } from "public/bk/portfolio-controller";

$w.onReady(() => {
    initPortfolio($w("#portfolio"));
});
