import { authenticateWithSession, authenticateWithJWT } from '../util/authHelper.js';

// Extract cookie helper
function extractSessionId(req) {
    const cookies = req.headers.cookie;
    if (!cookies) return null;
    const cookieArray = cookies.split(';').map(c => c.trim());
    const sessionCookie = cookieArray.find(c => c.startsWith('PHPSESSID='));
    return sessionCookie ? sessionCookie.split('=')[1] : null;
}

const verifyUser = async (req, res, next) => {
    try {
        // Debugging
        console.log('[AuthMiddleware DEBUG] Headers:', req.headers);
        console.log('[AuthMiddleware DEBUG] Cookies:', req.headers.cookie);
        
        // PHP session check (untuk user biasa)
        const sessionId = extractSessionId(req);
        console.log('[AuthMiddleware DEBUG] Extracted Session ID:', sessionId);
        
        if (sessionId) {
            const user = await authenticateWithSession(sessionId);
            console.log('[AuthMiddleware DEBUG] User from session:', user);
            if (user) {
                req.user = user;
                return next();
            }
        }

        // JWT check (untuk admin)
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        if (token) {
            const user = await authenticateWithJWT(token);
            if (user && user.role === 'ADMIN') {
                req.user = user;
                return next();
            }
        }

        console.log('[AuthMiddleware DEBUG] Authentication failed');
        return res.status(401).json({ success: false, message: 'Unauthorized' });

    } catch (error) {
        console.error('[AuthMiddleware DEBUG] Error:', error);
        return res.status(500).json({ success: false, message: 'Auth Error' });
    }
};

export const verifyBuyer = (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    if (req.user.role !== 'BUYER') {
        return res.status(403).json({ success: false, message: 'Forbidden: Hanya untuk Buyer' });
    }
    next();
};

export const verifySeller = (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    if (req.user.role !== 'SELLER') {
        return res.status(403).json({ success: false, message: 'Forbidden: Hanya untuk Seller' });
    }
    next();
};

export const verifyBuyerOrSeller = (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    if (req.user.role !== 'BUYER' && req.user.role !== 'SELLER') {
        return res.status(403).json({ success: false, message: 'Forbidden: Role tidak valid' });
    }
    next();
};

export const verifyAdmin = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'No Token' });

    const user = await authenticateWithJWT(token);
    if (!user || user.role !== 'ADMIN') return res.status(403).json({ success: false, message: 'Forbidden' });

    req.user = user;
    next();
};

export default verifyUser;