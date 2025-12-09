import pool from '../config/database.js';
import jwt from 'jsonwebtoken';

/**
 * Socket.io Authentication Middleware
 * Verifies user authentication for WebSocket connections
 */

/**
 * Authenticate socket connection
 * Supports both session-based (for buyer/seller) and JWT-based (for admin) authentication
 *
 * @param {Object} socket - Socket.io socket instance
 * @param {Function} next - Callback function
 */
async function socketAuthMiddleware(socket, next) {
  try {
    // Check for JWT token first (admin authentication)
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');

    if (token) {
      // JWT authentication (admin)
      const user = await authenticateWithJWT(token);

      if (user) {
        socket.user = user;
        return next();
      }
    }

    // Session-based authentication (buyer/seller)
    const sessionId = extractSessionId(socket);

    if (sessionId) {
      const user = await authenticateWithSession(sessionId);

      if (user) {
        socket.user = user;
        return next();
      }
    }

    // No valid authentication found
    return next(new Error('Authentication error: No valid credentials provided'));

  } catch (error) {
    console.error('Socket authentication error:', error);
    return next(new Error('Authentication error: ' + error.message));
  }
}

/**
 * Extract session ID from socket handshake
 * @param {Object} socket - Socket.io socket instance
 * @returns {string|null} Session ID or null
 */
function extractSessionId(socket) {
  const cookies = socket.handshake.headers.cookie;

  if (!cookies) {
    return null;
  }

  // Parse cookies
  const cookieArray = cookies.split(';').map(c => c.trim());

  // Look for PHPSESSID cookie (adjust cookie name if needed)
  const sessionCookie = cookieArray.find(c => c.startsWith('PHPSESSID='));

  if (sessionCookie) {
    return sessionCookie.split('=')[1];
  }

  return null;
}

/**
 * Authenticate user with PHP session
 * @param {string} sessionId - PHP session ID
 * @returns {Promise<Object|null>} User object or null
 */
async function authenticateWithSession(sessionId) {
  try {
    // Query database for session
    // Note: This assumes sessions are stored in database
    // Adjust based on your actual session storage mechanism

    const sessionQuery = `
      SELECT session_data
      FROM sessions
      WHERE session_id = $1
      AND expires > NOW()
    `;

    const sessionResult = await pool.query(sessionQuery, [sessionId]);

    if (sessionResult.rows.length === 0) {
      console.log('Session not found or expired:', sessionId);
      return null;
    }

    // Parse session data (format depends on how PHP stores it)
    const sessionData = parseSessionData(sessionResult.rows[0].session_data);

    if (!sessionData || !sessionData.user_id) {
      console.log('Invalid session data');
      return null;
    }

    // Get user details
    const userQuery = `
      SELECT user_id, email, name, role, address, balance
      FROM users
      WHERE user_id = $1
    `;

    const userResult = await pool.query(userQuery, [sessionData.user_id]);

    if (userResult.rows.length === 0) {
      console.log('User not found for session');
      return null;
    }

    const user = userResult.rows[0];

    console.log(`User authenticated via session: ${user.email} (${user.role})`);

    return {
      user_id: user.user_id,
      email: user.email,
      name: user.name,
      role: user.role,
      address: user.address,
      balance: user.balance
    };

  } catch (error) {
    console.error('Error authenticating with session:', error);
    return null;
  }
}

/**
 * Authenticate user with JWT token
 * @param {string} token - JWT token
 * @returns {Promise<Object|null>} User object or null
 */
async function authenticateWithJWT(token) {
  try {
    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded || !decoded.user_id) {
      return null;
    }

    // Get user details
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

    console.log(`User authenticated via JWT: ${user.email} (${user.role})`);

    return {
      user_id: user.user_id,
      email: user.email,
      name: user.name,
      role: user.role,
      address: user.address,
      balance: user.balance
    };

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      console.log('Invalid JWT token');
    } else if (error.name === 'TokenExpiredError') {
      console.log('JWT token expired');
    } else {
      console.error('Error authenticating with JWT:', error);
    }
    return null;
  }
}

/**
 * Parse PHP session data
 * PHP session format: key|serialized_value;key|serialized_value;
 *
 * @param {string} sessionData - Raw session data from database
 * @returns {Object} Parsed session object
 */
function parseSessionData(sessionData) {
  try {
    if (!sessionData || sessionData.trim() === '') {
      return {};
    }

    const result = {};

    // Simple parser for PHP session format
    // Format: key|s:length:"value";key|i:number;
    const parts = sessionData.split(';').filter(p => p.trim() !== '');

    parts.forEach(part => {
      const [key, value] = part.split('|');

      if (key && value) {
        const cleanKey = key.trim();

        // Parse different PHP serialization types
        if (value.startsWith('s:')) {
          // String: s:length:"value"
          const match = value.match(/s:\d+:"(.*)"/);
          if (match) {
            result[cleanKey] = match[1];
          }
        } else if (value.startsWith('i:')) {
          // Integer: i:number
          const match = value.match(/i:(\d+)/);
          if (match) {
            result[cleanKey] = parseInt(match[1]);
          }
        } else if (value.startsWith('b:')) {
          // Boolean: b:0 or b:1
          const match = value.match(/b:([01])/);
          if (match) {
            result[cleanKey] = match[1] === '1';
          }
        }
      }
    });

    return result;

  } catch (error) {
    console.error('Error parsing session data:', error);
    return {};
  }
}

/**
 * Alternative: Simple session verification without parsing
 * If sessions are stored differently, use this simpler approach
 *
 * @param {string} sessionId - Session ID
 * @returns {Promise<Object|null>} User object or null
 */
async function authenticateWithSessionSimple(sessionId) {
  try {
    // Simplified approach: directly query user from session table
    // Adjust based on your actual session storage schema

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
    console.error('Error authenticating with session (simple):', error);
    return null;
  }
}

export default socketAuthMiddleware;
