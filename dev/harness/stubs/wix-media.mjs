// Browser stand-in for @wix/media: upload URLs point at the local dev server; descriptors come from it too.
export const files = {
    generateFileUploadUrl: async (mime, opts) => ({ uploadUrl: location.origin + '/__upload/' + encodeURIComponent(opts.fileName) }),
    getFileDescriptor: async id => {
        const r = await fetch('/__file/' + encodeURIComponent(id));
        if (!r.ok) throw new Error('no such file');
        return r.json();
    }
};
