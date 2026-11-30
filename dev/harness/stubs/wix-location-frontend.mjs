const loc = {
    get query() { return (globalThis.__harness && globalThis.__harness.query) || {}; },
    to(url) { globalThis.__harness && globalThis.__harness.navigate(url); }
};
export default loc;
