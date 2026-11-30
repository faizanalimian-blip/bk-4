// globalThis.__bk.member = { _id, loginEmail, contactDetails } | null ; globalThis.__bk.roles = [{ name }]
export const currentMember = {
    getMember: async () => globalThis.__bk.member || undefined,
    getRoles: async () => { if (!globalThis.__bk.member) throw new Error('not logged in'); return globalThis.__bk.roles || []; }
};
