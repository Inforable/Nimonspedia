import jwt from 'jsonwebtoken';
import pool from '../config/database.js';

// Helper function to extract session ID from cookies
function extractSessionId(req) {
    const cookies = req.headers.cookie;

    if (!cookies) {
        return null;
    }

    const cookieArray = cookies.split(';').map(c => c.trim());
    const sessionCookie = cookieArray.find(c => c.startsWith('PHPSESSID='));

    if (sessionCookie) {
        return sessionCookie.split('=')[1];
    }

    return null;
}

// Helper function to parse PHP session data
function parseSessionData(sessionData) {
    try {
        if (!sessionData || sessionData.trim() === '') {
            return {};
        }

        const result = {};
        const parts = sessionData.split(';').filter(p => p.trim() !== '');

        parts.forEach(part => {
            const [key, value] = part.split('|');

            if (key && value) {
                const cleanKey = key.trim();

                if (value.startsWith('s:')) {
                    const match = value.match(/s:\d+:"(.*)"/);
                    if (match) {
                        result[cleanKey] = match[1];
                    }
                } else if (value.startsWith('i:')) {
                    const match = value.match(/i:(\d+)/);
                    if (match) {
                        result[cleanKey] = parseInt(match[1]);
                    }
                } else if (value.startsWith('b:')) {
                    const match = value.match(/b:([01])/);
                    if (match) {
                        result[cleanKey] = match[1] === '1';
                    }
                }
            }
        });

        return result;
    } catch (error) {
        return {};
    }
}

// Helper function to authenticate with PHP session
async function authenticateWithSession(sessionId) {
    try {
        const sessionQuery = `
            SELECT session_data
            FROM sessions
            WHERE session_id = $1
            AND expires > NOW()
        `;

        const sessionResult = await pool.query(sessionQuery, [sessionId]);

        if (sessionResult.rows.length === 0) {
            return null;
        }

        const sessionData = parseSessionData(sessionResult.rows[0].session_data);

        if (!sessionData || !sessionData.user_id) {
            return null;
        }

        const userQuery = `
            SELECT user_id, email, name, role, address, balance
            FROM users
            WHERE user_id = $1
        `;

        const userResult = await pool.query(userQuery, [sessionData.user_id]);

        if (userResult.rows.length === 0) {
            return null;
        }

        const user = userResult.rows[0];

        return {
            user_id: user.user_id,
            email: user.email,
            name: user.name,
            role: user.role,
            address: user.address,
            balance: user.balance
        };
    } catch (error) {
        console.error('[AuthMiddleware] Session auth error:', error);
        return null;
    }
}

// Helper function to authenticate with JWT
async function authenticateWithJWT(token) {
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded || !decoded.user_id) {
            return null;
        }

        return {
            user_id: decoded.user_id,
            email: decoded.email,
            name: decoded.name,
            role: decoded.role,
            address: decoded.address,
            balance: decoded.balance
        };
    } catch (error) {
        return null;
    }
}

// General user authentication middleware
const verifyUser = async (req, res, next) => {
    try {
        // PRIORITAS 1: Cek PHP Session dulu (untuk BUYER & SELLER)
        const sessionId = extractSessionId(req);

        if (sessionId) {
            const user = await authenticateWithSession(sessionId);

            if (user) {
                req.user = user;
                console.log(`[AuthMiddleware] ✅ Authenticated via PHP Session: ${user.role} (${user.email})`);
                return next();
            }
        }

        // PRIORITAS 2: Cek JWT (HANYA untuk ADMIN)
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (token) {
            const user = await authenticateWithJWT(token);

            if (user && user.role === 'ADMIN') {
                req.user = user;
                console.log(`[AuthMiddleware] ✅ Authenticated via JWT: ${user.role} (${user.email})`);
                return next();
            } else if (user && user.role !== 'ADMIN') {
                console.warn(`[AuthMiddleware] ⚠️ JWT used for non-admin user (${user.role}). JWT should only be for ADMIN!`);
                return res.status(403).json({
                    success: false,
                    message: 'JWT authentication is only for admin'
                });
            }
        }

        // Tidak ada credentials yang valid
        console.error('[AuthMiddleware] ❌ Authentication failed: No valid credentials');
        return res.status(401).json({
            success: false,
            message: 'Akses ditolak. Silakan login terlebih dahulu.'
        });
    } catch (error) {
        console.error('[AuthMiddleware] ❌ Authentication error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan saat autentikasi.'
        });
    }
};

// Admin authentication middleware (JWT only)
export const verifyAdmin = async (req, res, next) => {
    try {
        // Ambil token dari header Authorization
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Akses ditolak. Token tidak ditemukan.'
            });
        }

        const user = await authenticateWithJWT(token);

        if (!user) {
            return res.status(403).json({
                success: false,
                message: 'Token tidak valid.'
            });
        }

        // Cek role
        if (user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                message: 'Akses ditolak. Anda bukan admin.'
            });
        }

        // Simpan data admin ke request object
        req.user = user;
        console.log(`[AuthMiddleware] ✅ Admin authenticated via JWT: ${user.email}`);
        next();
    } catch (error) {
        console.error('[AuthMiddleware] ❌ Admin auth error:', error.message);
        return res.status(403).json({
            success: false,
            message: 'Token tidak valid.'
        });
    }
};

export default verifyUser;
