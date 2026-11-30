// A tiny in-memory stand-in for wix-data: query chain, insert, update, get, remove.
const db = (globalThis.__db = globalThis.__db || {});
let n = 0;
const clone = v => (v instanceof Date ? new Date(v) : Array.isArray(v) ? v.map(clone) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)])) : v);
const table = id => (db[id] = db[id] || []);

function builder(col) {
    const filters = []; let sorts = []; let lim = 50;
    const b = {
        eq(f, v) { filters.push(it => it[f] === v); return b; },
        ascending(f) { sorts.push([f, 1]); return b; },
        descending(f) { sorts.push([f, -1]); return b; },
        limit(x) { lim = x; return b; },
        async find() {
            let items = table(col).filter(it => filters.every(fn => fn(it)));
            for (const [f, d] of sorts.slice().reverse()) items = items.slice().sort((a, c) => (a[f] > c[f] ? 1 : a[f] < c[f] ? -1 : 0) * d);
            items = items.slice(0, lim).map(clone);
            return { items, hasNext: () => false, next: async () => ({ items: [], hasNext: () => false }) };
        }
    };
    return b;
}

const wixData = {
    query: builder,
    async insert(col, item) {
        const row = { ...clone(item), _id: 'id' + (++n), _createdDate: new Date(Date.now() + n) };
        table(col).push(row); return clone(row);
    },
    async update(col, item) {
        const t = table(col); const i = t.findIndex(r => r._id === item._id);
        if (i < 0) throw new Error('no such item'); t[i] = clone(item); return clone(t[i]);
    },
    async get(col, id) { const r = table(col).find(x => x._id === id); return r ? clone(r) : null; },
    async remove(col, id) { const t = table(col); const i = t.findIndex(r => r._id === id); if (i >= 0) t.splice(i, 1); return {}; }
};
export default wixData;
