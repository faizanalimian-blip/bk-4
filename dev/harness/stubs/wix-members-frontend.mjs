const loginCbs = [];
export const authentication = {
    promptLogin: async ({ mode } = {}) => { await globalThis.__harness.setRole('member', { silent: true }); loginCbs.forEach(cb => cb()); },
    logout: async () => { await globalThis.__harness.setRole('visitor', { silent: true }); },
    onLogin: cb => loginCbs.push(cb)
};
export const currentMember = {
    getMember: async () => (globalThis.__bk.member ? { _id: globalThis.__bk.member._id } : undefined)
};
