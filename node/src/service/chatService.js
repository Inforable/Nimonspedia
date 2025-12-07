import chatRepository from '../repository/chatRepository.js';
import featureFlagService from './featureFlagService.js';
import pool from '../config/database.js';

/**
 * Chat Service
 * Business logic for chat functionality
 */
class ChatService {
  /**
   * Check if user has access to chat feature
   * @param {number} userId - User ID
   * @returns {Promise<Object>} { enabled: boolean, reason: string|null }
   */
  async checkChatFeatureFlag(userId) {
    try {
      // Check global feature flag first
      const globalFlags = await featureFlagService.getGlobalFlags();
      const globalFlag = globalFlags.find(flag => flag.feature_name === 'chat_enabled');

      if (globalFlag && !globalFlag.is_enabled) {
        return {
          enabled: false,
          reason: globalFlag.reason || 'Fitur chat sedang dalam maintenance'
        };
      }

      // Check user-specific feature flag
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
      console.error('Error checking chat feature flag:', error);
      // If error, allow access (fail open)
      return { enabled: true, reason: null };
    }
  }

  /**
   * Validate if user has access to a specific chat room
   * @param {number} userId - User ID
   * @param {number} roomId - Chat room ID
   * @param {string} role - User role ('BUYER' or 'SELLER')
   * @returns {Promise<boolean>} Has access
   */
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

  /**
   * Create or get existing chat room
   * @param {number} storeId - Store ID
   * @param {number} buyerId - Buyer user ID
   * @param {number} requesterId - User ID making the request
   * @param {string} requesterRole - Role of requester
   * @returns {Promise<Object>} Chat room
   */
  async createOrGetChatRoom(storeId, buyerId, requesterId, requesterRole) {
    // Check feature flag
    const featureCheck = await this.checkChatFeatureFlag(requesterId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    // Validate requester is buyer or seller of the store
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

    // Create or get chat room
    const room = await chatRepository.createChatRoom(storeId, buyerId);
    const fullRoom = await chatRepository.getChatRoomById(room.room_id);

    return fullRoom;
  }

  /**
   * Get user's chat rooms with search
   * @param {number} userId - User ID
   * @param {string} role - User role
   * @param {string} search - Search query
   * @param {number} page - Page number
   * @param {number} limit - Results per page
   * @returns {Promise<Object>} { rooms: Array, total: number, page: number, limit: number }
   */
  async getUserChatRooms(userId, role, search = '', page = 1, limit = 20) {
    // Check feature flag
    const featureCheck = await this.checkChatFeatureFlag(userId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    const offset = (page - 1) * limit;
    const rooms = await chatRepository.getUserChatRooms(userId, role, search, limit, offset);

    // Get total count for pagination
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

  /**
   * Get messages from a chat room with pagination
   * @param {number} userId - User ID
   * @param {string} role - User role
   * @param {number} roomId - Chat room ID
   * @param {number} cursor - Message ID cursor for pagination
   * @param {number} limit - Results limit
   * @returns {Promise<Object>} { messages: Array, hasMore: boolean }
   */
  async getMessagesWithPagination(userId, role, roomId, cursor = null, limit = 50) {
    // Check feature flag
    const featureCheck = await this.checkChatFeatureFlag(userId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    // Validate access
    const hasAccess = await this.validateChatAccess(userId, roomId, role);
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this chat room');
    }

    // Fetch messages
    const messages = await chatRepository.getMessages(roomId, limit + 1, cursor);

    // Check if there are more messages
    const hasMore = messages.length > limit;
    if (hasMore) {
      messages.pop(); // Remove extra message
    }

    return {
      messages,
      hasMore,
      nextCursor: messages.length > 0 ? messages[0].message_id : null
    };
  }

  /**
   * Send a message
   * @param {number} userId - Sender user ID
   * @param {string} role - Sender role
   * @param {number} roomId - Chat room ID
   * @param {string} messageType - Message type ('text', 'image', 'item_preview')
   * @param {string} content - Message content
   * @param {number} productId - Product ID (for item_preview)
   * @returns {Promise<Object>} Created message with full details
   */
  async sendMessage(userId, role, roomId, messageType, content, productId = null) {
    // Check feature flag
    const featureCheck = await this.checkChatFeatureFlag(userId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    // Validate access
    const hasAccess = await this.validateChatAccess(userId, roomId, role);
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this chat room');
    }

    // Validate message type
    const validTypes = ['text', 'image', 'item_preview'];
    if (!validTypes.includes(messageType)) {
      throw new Error('Invalid message type');
    }

    // Validate content
    if (!content || content.trim() === '') {
      throw new Error('Message content cannot be empty');
    }

    // Validate product_id for item_preview
    if (messageType === 'item_preview' && !productId) {
      throw new Error('Product ID is required for item preview messages');
    }

    // Create message
    const message = await chatRepository.createMessage(
      roomId,
      userId,
      messageType,
      content,
      productId
    );

    // Update room's last_message_at
    await chatRepository.updateLastMessageAt(roomId);

    // Get full message details
    const fullMessage = await chatRepository.getMessageById(message.message_id);

    // Get room details for recipient info
    const room = await chatRepository.getChatRoomById(roomId);

    return {
      message: fullMessage,
      room
    };
  }

  /**
   * Mark messages as read
   * @param {number} userId - User ID
   * @param {string} role - User role
   * @param {number} roomId - Chat room ID
   * @returns {Promise<number>} Number of messages marked as read
   */
  async markMessagesAsRead(userId, role, roomId) {
    // Validate access
    const hasAccess = await this.validateChatAccess(userId, roomId, role);
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this chat room');
    }

    // Mark all unread messages in the room as read
    const count = await chatRepository.markRoomMessagesAsRead(roomId, userId);

    return count;
  }

  /**
   * Delete a message
   * @param {number} userId - User ID
   * @param {number} messageId - Message ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteMessage(userId, messageId) {
    // Check feature flag
    const featureCheck = await this.checkChatFeatureFlag(userId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    // Delete message (only if user is the sender)
    const success = await chatRepository.deleteMessage(messageId, userId);

    if (!success) {
      throw new Error('Message not found or you are not authorized to delete it');
    }

    return true;
  }

  /**
   * Get unread message count for a room
   * @param {number} userId - User ID
   * @param {string} role - User role
   * @param {number} roomId - Chat room ID
   * @returns {Promise<number>} Unread count
   */
  async getUnreadCount(userId, role, roomId) {
    // Validate access
    const hasAccess = await this.validateChatAccess(userId, roomId, role);
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this chat room');
    }

    return await chatRepository.getUnreadCount(roomId, userId);
  }

  /**
   * Get total unread count for user across all rooms
   * @param {number} userId - User ID
   * @param {string} role - User role
   * @returns {Promise<number>} Total unread count
   */
  async getTotalUnreadCount(userId, role) {
    return await chatRepository.getTotalUnreadCount(userId, role);
  }

  /**
   * Upload chat image
   * @param {Object} file - File object from multer
   * @returns {Promise<string>} File path
   */
  async uploadChatImage(file) {
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new Error('Invalid file type. Only images are allowed.');
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      throw new Error('File size too large. Maximum 5MB allowed.');
    }

    // Return the file path (assuming multer already saved it)
    return file.path.replace(/\\/g, '/'); // Normalize path for Windows
  }

  /**
   * Get chat room details
   * @param {number} userId - User ID
   * @param {string} role - User role
   * @param {number} roomId - Chat room ID
   * @returns {Promise<Object>} Chat room details
   */
  async getChatRoomDetails(userId, role, roomId) {
    // Check feature flag
    const featureCheck = await this.checkChatFeatureFlag(userId);
    if (!featureCheck.enabled) {
      throw new Error(featureCheck.reason);
    }

    // Validate access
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

  /**
   * Get list of stores for buyer to start new chat
   * @param {number} buyerId - Buyer user ID
   * @param {string} search - Search query
   * @param {number} limit - Results limit
   * @returns {Promise<Array>} List of stores
   */
  async getAvailableStores(buyerId, search = '', limit = 20) {
    // Check feature flag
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
