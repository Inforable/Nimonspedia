import pool from '../config/database.js';
import ChatRoom from '../model/chatRoom.js';
import ChatMessage from '../model/chatMessage.js';

class ChatRepository {
  async createChatRoom(storeId, buyerId) {
    const query = `
      INSERT INTO chat_rooms (store_id, buyer_id, created_at, updated_at)
      VALUES ($1, $2, NOW(), NOW())
      ON CONFLICT (store_id, buyer_id) DO UPDATE
      SET updated_at = NOW()
      RETURNING room_id, store_id, buyer_id, last_message_at, created_at, updated_at
    `;

    const result = await pool.query(query, [storeId, buyerId]);
    return new ChatRoom(result.rows[0]);
  }

  async getChatRoomById(roomId) {
    const query = `
      SELECT
        cr.room_id,
        cr.store_id,
        cr.buyer_id,
        cr.last_message_at,
        cr.created_at,
        cr.updated_at,
        s.store_name,
        s.store_logo_path as store_logo,
        u.name as buyer_name,
        seller.user_id as seller_id,
        seller.name as seller_name,
        s.store_name as chat_partner_name,
        s.store_logo_path as chat_partner_logo
      FROM chat_rooms cr
      JOIN stores s ON cr.store_id = s.store_id
      JOIN users u ON cr.buyer_id = u.user_id
      JOIN users seller ON s.user_id = seller.user_id
      WHERE cr.room_id = $1
    `;

    const result = await pool.query(query, [roomId]);
    return result.rows[0] ? new ChatRoom(result.rows[0]) : null;
  }

  async getChatRoomByStoreAndBuyer(storeId, buyerId) {
    const query = `
      SELECT
        cr.room_id,
        cr.store_id,
        cr.buyer_id,
        cr.last_message_at,
        cr.created_at,
        cr.updated_at,
        s.store_name,
        s.store_logo_path as store_logo,
        u.name as buyer_name,
        seller.user_id as seller_id,
        seller.name as seller_name
      FROM chat_rooms cr
      JOIN stores s ON cr.store_id = s.store_id
      JOIN users u ON cr.buyer_id = u.user_id
      JOIN users seller ON s.user_id = seller.user_id
      WHERE cr.store_id = $1 AND cr.buyer_id = $2
    `;

    const result = await pool.query(query, [storeId, buyerId]);
    return result.rows[0] ? new ChatRoom(result.rows[0]) : null;
  }

  async getUserChatRooms(userId, role, search = '', limit = 20, offset = 0) {
      let query;
      let params;

      if (role === 'BUYER') {
        query = `
          SELECT
            cr.room_id,
            cr.store_id,
            cr.buyer_id,
            cr.last_message_at,
            cr.created_at,
            cr.updated_at,
            s.store_name as chat_partner_name,
            s.store_logo_path as chat_partner_logo,
            seller.user_id as partner_id,
            seller.user_id as seller_id,
            lm.content as last_message_content,
            lm.message_type as last_message_type,
            (
              SELECT COUNT(*)
              FROM chat_messages
              WHERE room_id = cr.room_id
              AND sender_id != $1
              AND is_read = false
            ) as unread_count
          FROM chat_rooms cr
          JOIN stores s ON cr.store_id = s.store_id
          JOIN users seller ON s.user_id = seller.user_id
          LEFT JOIN LATERAL (
            SELECT content, message_type
            FROM chat_messages
            WHERE room_id = cr.room_id
            ORDER BY created_at DESC
            LIMIT 1
          ) lm ON true
          WHERE cr.buyer_id = $1
          ${search ? 'AND s.store_name ILIKE $4' : ''}
          ORDER BY cr.last_message_at DESC NULLS LAST, cr.created_at DESC
          LIMIT $2 OFFSET $3
        `;
        params = search
          ? [userId, limit, offset, `%${search}%`]
          : [userId, limit, offset];
      } else {
        query = `
          SELECT
            cr.room_id,
            cr.store_id,
            cr.buyer_id,
            cr.last_message_at,
            cr.created_at,
            cr.updated_at,
            u.name as chat_partner_name,
            NULL as chat_partner_logo,
            u.user_id as partner_id,
            seller.user_id as seller_id,
            lm.content as last_message_content,
            lm.message_type as last_message_type,
            (
              SELECT COUNT(*)
              FROM chat_messages
              WHERE room_id = cr.room_id
              AND sender_id != $1
              AND is_read = false
            ) as unread_count
          FROM chat_rooms cr
          JOIN users u ON cr.buyer_id = u.user_id
          JOIN stores s ON cr.store_id = s.store_id
          JOIN users seller ON s.user_id = seller.user_id
          LEFT JOIN LATERAL (
            SELECT content, message_type
            FROM chat_messages
            WHERE room_id = cr.room_id
            ORDER BY created_at DESC
            LIMIT 1
          ) lm ON true
          WHERE seller.user_id = $1
          ${search ? 'AND u.name ILIKE $4' : ''}
          ORDER BY cr.last_message_at DESC NULLS LAST, cr.created_at DESC
          LIMIT $2 OFFSET $3
        `;
        params = search
          ? [userId, limit, offset, `%${search}%`]
          : [userId, limit, offset];
      }

      const result = await pool.query(query, params);
      return result.rows.map(row => new ChatRoom(row));
  }

  async updateLastMessageAt(roomId) {
    const query = `
      UPDATE chat_rooms
      SET last_message_at = NOW(), updated_at = NOW()
      WHERE room_id = $1
    `;

    await pool.query(query, [roomId]);
  }

  async getMessages(roomId, limit = 50, cursor = null) {
    let query = `
      SELECT
        cm.message_id,
        cm.room_id,
        cm.sender_id,
        cm.message_type,
        cm.content,
        cm.product_id,
        cm.is_read,
        cm.created_at,
        u.name as sender_name,
        p.product_name,
        p.main_image_path as product_image,
        p.price as product_price
      FROM chat_messages cm
      JOIN users u ON cm.sender_id = u.user_id
      LEFT JOIN products p ON cm.product_id = p.product_id
      WHERE cm.room_id = $1
    `;

    const params = [roomId];

    if (cursor) {
      query += ` AND cm.message_id < $2`;
      params.push(cursor);
    }

    query += ` ORDER BY cm.created_at DESC, cm.message_id DESC LIMIT $${params.length + 1}`;
    params.push(limit);

    const result = await pool.query(query, params);

    return result.rows.reverse().map(row => new ChatMessage(row));
  }

  async createMessage(roomId, senderId, messageType, content, productId = null) {
    const query = `
      INSERT INTO chat_messages
        (room_id, sender_id, message_type, content, product_id, is_read, created_at)
      VALUES ($1, $2, $3, $4, $5, false, NOW())
      RETURNING message_id, room_id, sender_id, message_type, content, product_id, is_read, created_at
    `;

    const result = await pool.query(query, [roomId, senderId, messageType, content, productId]);
    return new ChatMessage(result.rows[0]);
  }

  async markMessageAsRead(messageId) {
    const query = `
      UPDATE chat_messages
      SET is_read = true
      WHERE message_id = $1
    `;

    await pool.query(query, [messageId]);
  }

  async markRoomMessagesAsRead(roomId, userId) {
    const query = `
      UPDATE chat_messages
      SET is_read = true
      WHERE room_id = $1
      AND sender_id != $2
      AND is_read = false
      RETURNING message_id
    `;

    const result = await pool.query(query, [roomId, userId]);
    return result.rowCount;
  }

  async getUnreadCount(roomId, userId) {
    const query = `
      SELECT COUNT(*) as count
      FROM chat_messages
      WHERE room_id = $1
      AND sender_id != $2
      AND is_read = false
    `;

    const result = await pool.query(query, [roomId, userId]);
    return parseInt(result.rows[0].count);
  }

  async deleteMessage(messageId, userId) {
    const query = `
      DELETE FROM chat_messages
      WHERE message_id = $1 AND sender_id = $2
      RETURNING message_id
    `;

    const result = await pool.query(query, [messageId, userId]);
    return result.rowCount > 0;
  }

  async getMessageById(messageId) {
    const query = `
      SELECT
        cm.message_id,
        cm.room_id,
        cm.sender_id,
        cm.message_type,
        cm.content,
        cm.product_id,
        cm.is_read,
        cm.created_at,
        u.name as sender_name
      FROM chat_messages cm
      JOIN users u ON cm.sender_id = u.user_id
      WHERE cm.message_id = $1
    `;

    const result = await pool.query(query, [messageId]);
    return result.rows[0] ? new ChatMessage(result.rows[0]) : null;
  }

  async getTotalUnreadCount(userId, role) {
    let query;

    if (role === 'BUYER') {
      query = `
        SELECT COUNT(*) as count
        FROM chat_messages cm
        JOIN chat_rooms cr ON cm.room_id = cr.room_id
        WHERE cr.buyer_id = $1
        AND cm.sender_id != $1
        AND cm.is_read = false
      `;
    } else {
      query = `
        SELECT COUNT(*) as count
        FROM chat_messages cm
        JOIN chat_rooms cr ON cm.room_id = cr.room_id
        JOIN stores s ON cr.store_id = s.store_id
        WHERE s.user_id = $1
        AND cm.sender_id != $1
        AND cm.is_read = false
      `;
    }

    const result = await pool.query(query, [userId]);
    return parseInt(result.rows[0].count);
  }

  async countUserChatRooms(userId, role, search = '') {
    let query;
    let params;

    if (role === 'BUYER') {
      query = `
        SELECT COUNT(*) as count
        FROM chat_rooms cr
        JOIN stores s ON cr.store_id = s.store_id
        WHERE cr.buyer_id = $1
        ${search ? 'AND s.store_name ILIKE $2' : ''}
      `;
      params = search ? [userId, `%${search}%`] : [userId];
    } else {
      query = `
        SELECT COUNT(*) as count
        FROM chat_rooms cr
        JOIN stores s ON cr.store_id = s.store_id
        WHERE s.user_id = $1
        ${search ? 'AND s.store_name ILIKE $2' : ''}
      `;
      params = search ? [userId, `%${search}%`] : [userId];
    }

    const result = await pool.query(query, params);
    return parseInt(result.rows[0].count);
  }
}

export default new ChatRepository();
