// A business error: its code and message are safe to show to the person using the page.
export class BkError extends Error {
    constructor(code, message, fields) {
        super(message);
        this.name = 'BkError';
        this.code = code;
        this.fields = fields || null;
    }
}

// Wix needs the function passed to webMethod() written inline, so every web method is
//   webMethod(permission, async (...args) => run(async (input) => {...}, args))
// run() turns results and errors into one shape the custom elements understand:
//   { ok: true, data }  or  { ok: false, code, message, fields? }
export async function run(fn, args, before) {
    try {
        if (before) await before();
        return { ok: true, data: await fn(...args) };
    } catch (e) {
        if (e && (e instanceof BkError || e.name === 'BkError')) {
            return { ok: false, code: e.code, message: e.message, fields: e.fields || undefined };
        }
        console.error('[BK] unexpected backend error: ' + (e && e.name ? e.name : 'Error') + ': ' + (e && e.message ? e.message : e) + '\n' + (e && e.stack ? e.stack : ''));
        return { ok: false, code: 'ERROR', message: 'Something went wrong. Please try again.' };
    }
}
