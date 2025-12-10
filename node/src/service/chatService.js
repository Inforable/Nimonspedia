import chatRepository from '../repository/chatRepository.js';
import featureFlagService from './featureFlagService.js';
import pool from '../config/database.js';

class ChatService {
  async checkChatFeatureFlag(userId) {
    try {
      const globalFlags = await featureFlagService.getGlobalFlags();
      const globalFlag = globalFlags.find(flag => flag.feature_name === 'chat_enabled');

      if (globalFlag && !globalFlag.is_enabled) {
        return {
          enabled: false,
          reason: globalFlag.reason || 'Fitur chat sedang dalam maintenance'
        };
      }

      const userFlags = await featureFlagService.getUserFlags(userId);
      const userFlag = userFlags.find(flag => flag.feature_name === 'chat_enabled');

      if (userFlag && !userFlag.is_enabled) {
        return {
          enabled: false,
          reason: userFlag.reason || 'Akses chat Anda telah dinonaktifkan'
        };
      }

      return { enabled: true, reason: null };
    } catch (error) {
      return { enabled: true, reason: null };
    }
  }

  async validateChatAccess(userId, roomId, role) {
    const room = await chatRepository.getChatRoomById(roomId);

    if (!room) {
      return false;
    }

    if (role === 'BUYER') {
      return room.buyer_id === userId;
    } else if (role === 'SELLER') {
      return room.seller_id === userId;
    }

    return false;
  }

  async createOrGetChatRoom(storeId, buyerId, requesterId, requesterRole) {
    const featureCheck = await this.checkChatFeatureFlag(requesterId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    if (requesterRole === 'BUYER' && buyerId !== requesterId) {
      throw new Error('Unauthorized: Buyer can only create chat for themselves');
    }

    if (requesterRole === 'SELLER') {
      const storeQuery = 'SELECT user_id FROM stores WHERE store_id = $1';
      const storeResult = await pool.query(storeQuery, [storeId]);

      if (!storeResult.rows[0] || storeResult.rows[0].user_id !== requesterId) {
        throw new Error('Unauthorized: Seller can only access their own store chats');
      }
    }

    const room = await chatRepository.createChatRoom(storeId, buyerId);
    const fullRoom = await chatRepository.getChatRoomById(room.room_id);

    return fullRoom;
  }

  async getUserChatRooms(userId, role, search = '', page = 1, limit = 20) {
    const featureCheck = await this.checkChatFeatureFlag(userId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    const offset = (page - 1) * limit;
    const rooms = await chatRepository.getUserChatRooms(userId, role, search, limit, offset);

    let countQuery;
    let countParams;

    if (role === 'BUYER') {
      countQuery = `
        SELECT COUNT(*) as total
        FROM chat_rooms cr
        JOIN stores s ON cr.store_id = s.store_id
        WHERE cr.buyer_id = $1
        ${search ? 'AND s.store_name ILIKE $2' : ''}
      `;
      countParams = search ? [userId, `%${search}%`] : [userId];
    } else {
      countQuery = `
        SELECT COUNT(*) as total
        FROM chat_rooms cr
        JOIN users u ON cr.buyer_id = u.user_id
        JOIN stores s ON cr.store_id = s.store_id
        WHERE s.user_id = $1
        ${search ? 'AND u.name ILIKE $2' : ''}
      `;
      countParams = search ? [userId, `%${search}%`] : [userId];
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    return {
      rooms,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async getMessagesWithPagination(userId, role, roomId, cursor = null, limit = 50) {
    const featureCheck = await this.checkChatFeatureFlag(userId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    const hasAccess = await this.validateChatAccess(userId, roomId, role);
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this chat room');
    }

    const messages = await chatRepository.getMessages(roomId, limit + 1, cursor);

    const hasMore = messages.length > limit;
    if (hasMore) {
      messages.pop();
    }

    return {
      messages,
      hasMore,
      nextCursor: messages.length > 0 ? messages[0].message_id : null
    };
  }

  async sendMessage(userId, role, roomId, messageType, content, productId = null) {
    const featureCheck = await this.checkChatFeatureFlag(userId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    const hasAccess = await this.validateChatAccess(userId, roomId, role);
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this chat room');
    }

    const validTypes = ['text', 'image', 'item_preview'];
    if (!validTypes.includes(messageType)) {
      throw new Error('Invalid message type');
    }

    if (!content || content.trim() === '') {
      throw new Error('Message content cannot be empty');
    }

    if (messageType === 'item_preview' && !productId) {
      throw new Error('Product ID is required for item preview messages');
    }

    const message = await chatRepository.createMessage(
      roomId,
      userId,
      messageType,
      content,
      productId
    );

    await chatRepository.updateLastMessageAt(roomId);

    const fullMessage = await chatRepository.getMessageById(message.message_id);

    const room = await chatRepository.getChatRoomById(roomId);

    return {
      message: fullMessage,
      room
    };
  }

  async markMessagesAsRead(userId, role, roomId) {
    const hasAccess = await this.validateChatAccess(userId, roomId, role);
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this chat room');
    }

    const count = await chatRepository.markRoomMessagesAsRead(roomId, userId);

    return count;
  }

  async deleteMessage(userId, messageId) {
    const featureCheck = await this.checkChatFeatureFlag(userId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    const success = await chatRepository.deleteMessage(messageId, userId);

    if (!success) {
      throw new Error('Message not found or you are not authorized to delete it');
    }

    return true;
  }

  async getUnreadCount(userId, role, roomId) {
    const hasAccess = await this.validateChatAccess(userId, roomId, role);
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this chat room');
    }

    return await chatRepository.getUnreadCount(roomId, userId);
  }

  async getTotalUnreadCount(userId, role) {
    return await chatRepository.getTotalUnreadCount(userId, role);
  }

  async uploadChatImage(file) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new Error('Invalid file type. Only images are allowed.');
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new Error('File size too large. Maximum 5MB allowed.');
    }

    return file.path.replace(/\\/g, '/');
  }

  async getChatRoomDetails(userId, role, roomId) {
    const featureCheck = await this.checkChatFeatureFlag(userId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    const hasAccess = await this.validateChatAccess(userId, roomId, role);
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this chat room');
    }

    const room = await chatRepository.getChatRoomById(roomId);

    if (!room) {
      throw new Error('Chat room not found');
    }

    return room;
  }

  async getAvailableStores(buyerId, search = '', limit = 20) {
    const featureCheck = await this.checkChatFeatureFlag(buyerId);
    if (!featureCheck.enabled) {      throw new Error(featureCheck.reason);
    }

    let query = `
      SELECT
        s.store_id,
        s.store_name,
        s.store_logo_path as logo,
        s.store_description as description,
        u.name as seller_name,
        EXISTS(
          SELECT 1 FROM chat_rooms cr
          WHERE cr.store_id = s.store_id AND cr.buyer_id = $1
        ) as has_chat
      FROM stores s
      JOIN users u ON s.user_id = u.user_id
      WHERE 1=1
    `;

    const params = [buyerId];

    if (search) {
      query += ` AND s.store_name ILIKE $2`;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY s.store_name ASC LIMIT $${params.length + 1}`;
    params.push(limit);

    const result = await pool.query(query, params);
    return result.rows;
  }
}

export default new ChatService();
