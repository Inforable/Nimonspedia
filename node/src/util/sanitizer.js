import xss from 'xss';

const options = {
    whiteList: {},
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
};

const myXss = new xss.FilterXSS(options);

// Helper function untuk membersihkan input string
export const sanitize = (text) => {
    if (!text) return text;
    if (typeof text !== 'string') return text;
    return myXss.process(text);
};

// Fungsi untuk membersihkan objek
export const sanitizeData = (data) => {
    // Jika String langsung dibersihkan
    if (typeof data === 'string') {
        return sanitize(data);
    }

    // Jika Array, loop dan bersihkan tiap item
    if (Array.isArray(data)) {
        return data.map(item => sanitizeData(item));
    }

    // Jika Object, loop properti dan bersihkan tiap value
    if (typeof data === 'object' && data !== null) {
        const cleanObj = {};
        for (const key in data) {
            // Recurse: Panggil fungsi ini lagi untuk value di dalamnya
            cleanObj[key] = sanitizeData(data[key]);
        }
        return cleanObj;
    }

    // Jika tipe lain, return as is
    return data;
};