import jwt from 'jsonwebtoken';
import pool from '../config/database.js';
import UserRepository from '../repository/userRepository.js';
import redisClient from '../config/redis.js';

// Parse PHP Session
export const parseSessionData = (sessionData) => {
    try {
        if (!sessionData) return {};
        const result = {};
        
        // Regex untuk menangkap pattern: nama_key|serialized_value;
        // Mendukung escaped quotes (\") dan regular quotes (")
        // Contoh: user_id|s:1:\"6\"; atau user_role|s:5:"BUYER";
        const regex = /(\w+)\|(s:\d+:\\"[^"]*\\"|s:\d+:"[^"]*"|i:\d+;|b:[01];|N;)/g;
        
        let match;
        while ((match = regex.exec(sessionData)) !== null) {
            const key = match[1];
            let valueRaw = match[2];
            let valueClean = null;

            // Simple Deserialization Logic
            if (valueRaw.startsWith('s:')) {
                // String dengan escaped quotes: s:1:\"6\"; -> 6
                // atau String dengan regular quotes: s:5:"BUYER"; -> BUYER
                const strMatch = valueRaw.match(/s:\d+:\\"(.*)\\"|s:\d+:"(.*)"/);
                if (strMatch) {
                    // strMatch[1] untuk escaped quotes, strMatch[2] untuk regular quotes
                    valueClean = strMatch[1] !== undefined ? strMatch[1] : strMatch[2];
                }
            } else if (valueRaw.startsWith('i:')) {
                // Integer: i:123; -> 123
                const intMatch = valueRaw.match(/i:(-?\d+)/);
                if (intMatch) valueClean = parseInt(intMatch[1]);
            } else if (valueRaw.startsWith('b:')) {
                // Boolean: b:1; -> true, b:0; -> false
                const boolMatch = valueRaw.match(/b:([01])/);
                if (boolMatch) valueClean = boolMatch[1] === '1';
            }

            if (valueClean !== null) {
                result[key] = valueClean;
            }
        }
        
        return result;
    } catch (error) {
        console.error("Parse Session Error:", error);
        return {};
    }
};

// Authenticate with PHP Session
export const authenticateWithSession = async (sessionId) => {
    try {
        // Cek ke REDIS
        const redisKey = `PHPREDIS_SESSION:${sessionId}`;
        
        // Ambil string raw dari Redis
        const sessionString = await redisClient.get(redisKey);

        // Debugging
        console.log('[AuthHelper DEBUG] Session ID:', sessionId);
        console.log('[AuthHelper DEBUG] Redis Key:', redisKey);
        console.log('[AuthHelper DEBUG] Raw Session String:', sessionString);

        if (!sessionString) {
            console.log('[AuthHelper DEBUG] No session string found in Redis');
            return null;
        }

        // Parse Data Session
        const sessionData = parseSessionData(sessionString);
        console.log('[AuthHelper DEBUG] Parsed Session Data:', JSON.stringify(sessionData, null, 2));
        
        // Pastikan ada user_id
        if (!sessionData || !sessionData.user_id) {
            console.log('[AuthHelper DEBUG] No user_id in session data');
            return null;
        }

        // Ambil Detail User dari Postgres (Repository)
        const user = await UserRepository.findUserById(pool, sessionData.user_id);
        console.log('[AuthHelper DEBUG] User from DB:', user ? 'Found' : 'Not Found');
        
        if (!user) return null;

        return {
            id: user.userId,
            email: user.email,
            name: user.name,
            role: user.role,
            balance: Number(user.balance)
        };
    } catch (error) {
        console.error('[AuthHelper] Redis Auth Error:', error.message);
        return null;
    }
};

// Authenticate with JWT
export const authenticateWithJWT = async (token) => {
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded || !decoded.id) return null;

        const user = await UserRepository.findUserById(pool, decoded.id);
        if (!user) return null;

        return {
            id: user.userId,
            email: user.email,
            name: user.name,
            role: user.role,
            balance: Number(user.balance)
        };
    } catch (error) {
        return null;
    }
};