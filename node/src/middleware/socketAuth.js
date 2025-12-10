import pool from '../config/database.js';
import jwt from 'jsonwebtoken';

async function socketAuthMiddleware(socket, next) {
  try {
    // PRIORITAS 1: Cek PHP Session dulu (untuk BUYER & SELLER)
    // Session cookies otomatis dikirim oleh browser via withCredentials
    const sessionId = extractSessionId(socket);

    if (sessionId) {
      const user = await authenticateWithSession(sessionId);

      if (user) {
        socket.user = user;
        console.log(`[SocketAuth] ✅ Authenticated via PHP Session: ${user.role} (${user.email})`);
        return next();
      }
    }

    // PRIORITAS 2: Cek JWT (HANYA untuk ADMIN)
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');

    if (token) {
      const user = await authenticateWithJWT(token);

      if (user && user.role === 'ADMIN') {
        socket.user = user;
        console.log(`[SocketAuth] ✅ Authenticated via JWT: ${user.role} (${user.email})`);
        return next();
      } else if (user && user.role !== 'ADMIN') {
        console.warn(`[SocketAuth] ⚠️ JWT used for non-admin user (${user.role}). JWT should only be for ADMIN!`);
        return next(new Error('Authentication error: JWT authentication is only for admin'));
      }
    }

    console.error('[SocketAuth] ❌ Authentication failed: No valid credentials');
    return next(new Error('Authentication error: No valid credentials provided'));

  } catch (error) {
    console.error('[SocketAuth] ❌ Authentication error:', error.message);
    return next(new Error('Authentication error: ' + error.message));
  }
}

function extractSessionId(socket) {
  const cookies = socket.handshake.headers.cookie;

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
    return null;
  }
}

async function authenticateWithJWT(token) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded || !decoded.user_id) {
      return null;
    }

    const userQuery = `
      SELECT user_id, email, name, role, address, balance
      FROM users
      WHERE user_id = $1
    `;

    const userResult = await pool.query(userQuery, [decoded.user_id]);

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
    return null;
  }
}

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

async function authenticateWithSessionSimple(sessionId) {
  try {
    const query = `
      SELECT u.user_id, u.email, u.name, u.role, u.address, u.balance
      FROM users u
      JOIN sessions s ON u.user_id = s.user_id
      WHERE s.session_id = $1
      AND s.expires > NOW()
    `;

    const result = await pool.query(query, [sessionId]);

    if (result.rows.length === 0) {
      return null;
    }

    const user = result.rows[0];

    return {
      user_id: user.user_id,
      email: user.email,
      name: user.name,
      role: user.role,
      address: user.address,
      balance: user.balance
    };

  } catch (error) {
    return null;
  }
}

export default socketAuthMiddleware;
