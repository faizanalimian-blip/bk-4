// Page code for the three buyer pages calls this:
//   import { initPortfolio } from 'public/bk/portfolio-controller';
//   $w.onReady(() => initPortfolio($w('#portfolio')));          // /private-portfolio
//   $w.onReady(() => initPortfolio($w('#collection')));         // /private-collection?sku=...
//   $w.onReady(() => initPortfolio($w('#artwork')));            // /private-artwork?sku=...
import { getAccessState, requestAccess, getPortfolio, getCollection, getArtwork, submitEnquiry } from 'backend/portfolio.web';
import { connect } from 'public/bk/bridge';

// Named imports (not "import * as"): the standard way to call web methods in Velo.
const PORTFOLIO_API = { getAccessState, requestAccess, getPortfolio, getCollection, getArtwork, submitEnquiry };

export function initPortfolio(element) {
    connect(element, PORTFOLIO_API);
}
