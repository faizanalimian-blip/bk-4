const sent = (globalThis.__sentMail = globalThis.__sentMail || []);
export const contacts = {
    queryContacts: () => ({ eq: () => ({ limit: () => ({ find: async () => ({ items: [{ _id: 'contact-admin' }] }) }) }) }),
    createContact: async () => ({ _id: 'contact-admin' })
};
export const triggeredEmails = {
    emailContact: async (id, contactId, o) => { if (globalThis.__mailFail) throw new Error('template not found'); sent.push({ kind: 'contact', id, to: contactId, vars: o.variables }); },
    emailMember: async (id, memberId, o) => { if (globalThis.__mailFail) throw new Error('template not found'); sent.push({ kind: 'member', id, to: memberId, vars: o.variables }); }
};
