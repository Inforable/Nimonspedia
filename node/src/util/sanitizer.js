import xss from 'xss';

const options = {
    whiteList: {},
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script'],
};

const myXss = new xss.FilterXSS(options);

// Helper function untuk membersihkan input string
export const sanitize = (text) => {
    if (!text) return text;
    if (typeof text !== 'string') return text;
    return myXss.process(text);
};

// Fungsi untuk membersihkan objek
export const sanitizeObject = (obj) => {
    const cleanObj = {};
    for (const key in obj) {
        if (typeof obj[key] === 'string') {
            cleanObj[key] = sanitize(obj[key]);
        } else {
            cleanObj[key] = obj[key];
        }
    }
    return cleanObj;
};