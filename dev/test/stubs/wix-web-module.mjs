export const Permissions = { Anyone: 'anyone', SiteMember: 'siteMember', Admin: 'admin' };
export const webMethod = (permission, fn) => { const f = (...a) => fn(...a); f.permission = permission; return f; };
