import { authenticateWithSession, authenticateWithJWT } from '../util/authHelper.js';

function extractSessionId(socket) {
    const cookies = socket.handshake.headers.cookie;
    if (!cookies) return null;
    const cookieArray = cookies.split(';').map(c => c.trim());
    const sessionCookie = cookieArray.find(c => c.startsWith('PHPSESSID='));
    return sessionCookie ? sessionCookie.split('=')[1] : null;
}

async function socketAuthMiddleware(socket, next) {
    try {
        // PHP Session Check
        const sessionId = extractSessionId(socket);
        if (sessionId) {
            const user = await authenticateWithSession(sessionId);
            if (user) {
                socket.user = user;
                return next();
            }
        }

        // JWT Check
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
        if (token) {
            const user = await authenticateWithJWT(token);
            if (user && user.role === 'ADMIN') {
                socket.user = user;
                return next();
            }
        }
        socket.user = { id: null, role: 'guest', name: 'Guest' };
        return next();

    } catch (error) {
        console.error('[SocketAuth] Error:', error.message);
        return next(new Error('Authentication failed'));
    }
}

export default socketAuthMiddleware;