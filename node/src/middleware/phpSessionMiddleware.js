import { createClient } from 'redis';

// Initialize Redis client
const redisClient = createClient({
    socket: {
        host: process.env.REDIS_HOST || 'redis',
        port: process.env.REDIS_PORT || 6379
    }
});

redisClient.on('error', (err) => console.error('Redis Client Error:', err));
redisClient.on('connect', () => console.log('✓ Redis connected for session handling'));

// Connect to Redis
await redisClient.connect();

// PHP Session Parser
function parsePhpSession(sessionData) {
    const result = {};
    
    // Parse PHP serialized session data
    // Format: key|value;key|value;
    const regex = /(\w+)\|([^;]*);/g;
    let match;
    
    while ((match = regex.exec(sessionData)) !== null) {
        const key = match[1];
        let value = match[2];
        
        // Try to parse PHP serialized data
        try {
            // Handle simple string format: s:5:"value";
            const stringMatch = value.match(/s:\d+:"([^"]*)"/);
            if (stringMatch) {
                value = stringMatch[1];
            }
            
            // Handle integer format: i:123;
            const intMatch = value.match(/i:(\d+)/);
            if (intMatch) {
                value = parseInt(intMatch[1]);
            }
            
            // Handle boolean format: b:1; or b:0;
            const boolMatch = value.match(/b:([01])/);
            if (boolMatch) {
                value = boolMatch[1] === '1';
            }
        } catch (e) {
            // Keep original value if parsing fails
        }
        
        result[key] = value;
    }
    
    return result;
}

// Read PHP session from Redis
async function readPhpSession(sessionId) {
    try {
        // PHP sessions stored in Redis with key: PHPREDIS_SESSION:sessionId
        const sessionKey = `PHPREDIS_SESSION:${sessionId}`;
        const sessionData = await redisClient.get(sessionKey);
        
        if (!sessionData) {
            return null;
        }
        
        return parsePhpSession(sessionData);
    } catch (error) {
        console.error('Error reading PHP session from Redis:', error);
        return null;
    }
}

// Middleware to verify PHP session
export const verifyPhpSession = async (req, res, next) => {
    // Get session ID from cookie
    const cookies = req.headers.cookie;
    
    if (!cookies) {
        return res.status(401).json({
            success: false,
            message: 'Tidak ada session cookie'
        });
    }
    
    // Parse PHPSESSID from cookie
    const sessionMatch = cookies.match(/PHPSESSID=([^;]+)/);
    
    if (!sessionMatch) {
        return res.status(401).json({
            success: false,
            message: 'Session ID tidak ditemukan'
        });
    }
    
    const sessionId = sessionMatch[1];
    const sessionData = await readPhpSession(sessionId);
    
    if (!sessionData || !sessionData.user_id) {
        console.log('Session data:', sessionData);
        return res.status(401).json({
            success: false,
            message: 'Session tidak valid atau user belum login'
        });
    }
    
    // Attach user data to request
    // PHP session uses user_email, user_name, user_role (with user_ prefix)
    req.user = {
        user_id: sessionData.user_id,
        id: sessionData.user_id,
        email: sessionData.user_email,
        role: sessionData.user_role,
        name: sessionData.user_name
    };
    
    console.log('PHP Session authenticated user:', req.user);
    
    req.sessionId = sessionId;
    next();
};

// Middleware untuk verifikasi role buyer
export const verifyBuyer = async (req, res, next) => {
    await verifyPhpSession(req, res, () => {
        if (req.user.role !== 'BUYER') {
            return res.status(403).json({
                success: false,
                message: 'Akses ditolak. Hanya buyer yang diizinkan.'
            });
        }
        next();
    });
};

// Middleware untuk verifikasi role seller
export const verifySeller = async (req, res, next) => {
    await verifyPhpSession(req, res, () => {
        if (req.user.role !== 'SELLER') {
            return res.status(403).json({
                success: false,
                message: 'Akses ditolak. Hanya seller yang diizinkan.'
            });
        }
        next();
    });
};

// Middleware untuk verifikasi buyer atau seller
export const verifyBuyerOrSeller = async (req, res, next) => {
    await verifyPhpSession(req, res, () => {
        if (req.user.role !== 'BUYER' && req.user.role !== 'SELLER') {
            return res.status(403).json({
                success: false,
                message: 'Akses ditolak. Hanya buyer atau seller yang diizinkan.'
            });
        }
        next();
    });
};

export default verifyPhpSession;
