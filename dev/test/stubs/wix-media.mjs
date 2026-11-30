export const files = {
    generateFileUploadUrl: async (mime, opts) => ({ uploadUrl: 'https://upload.example.test/' + encodeURIComponent(opts.fileName) }),
    getFileDescriptor: async id => globalThis.__bk.descriptors[id]
};
