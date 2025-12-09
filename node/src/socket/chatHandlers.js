import chatService from '../service/chatService.js';
import chatRepository from '../repository/chatRepository.js';
import pushNotificationService from '../service/pushNotificationService.js';

/**
 * Chat WebSocket Event Handlers
 * Handles real-time chat functionality via Socket.io
 */

// Store typing indicators (roomId -> Set of userIds)
const typingIndicators = new Map();

// Store user's active rooms (socketId -> Set of roomIds)
const userRooms = new Map();

/**
 * Setup chat event handlers for a socket
 * @param {Object} io - Socket.io server instance
 * @param {Object} socket - Socket.io socket instance
 */
function setupChatHandlers(io, socket) {
  const userId = socket.user?.user_id;
  const userRole = socket.user?.role;
  const userName = socket.user?.name;

  if (!userId || !userRole) {
    console.error('Socket missing user data:', socket.id);
    return;
  }

  // Initialize user rooms set
  userRooms.set(socket.id, new Set());

  /**
   * Join a chat room
   * Event: 'chat:join_room'
   * Payload: { room_id: number }
   */
  socket.on('chat:join_room', async (data) => {
    try {
      const { room_id } = data;

      if (!room_id) {
        socket.emit('chat:error', { message: 'room_id is required' });
        return;
      }

      // Validate access
      const hasAccess = await chatService.validateChatAccess(userId, room_id, userRole);

      if (!hasAccess) {
        socket.emit('chat:error', { message: 'Unauthorized access to chat room' });
        return;
      }

      // Join Socket.io room
      const roomName = `chat_room_${room_id}`;
      socket.join(roomName);

      // Track user's active rooms
      const rooms = userRooms.get(socket.id) || new Set();
      rooms.add(room_id);
      userRooms.set(socket.id, rooms);

      // Mark messages as read
      await chatService.markMessagesAsRead(userId, userRole, room_id);

      // Notify user they joined
      socket.emit('chat:joined_room', {
        room_id,
        message: 'Successfully joined chat room'
      });

      // Notify other participants
      socket.to(roomName).emit('chat:user_joined', {
        room_id,
        user_id: userId,
        user_name: userName
      });

      console.log(`User ${userId} joined chat room ${room_id}`);
    } catch (error) {
      console.error('Error joining chat room:', error);
      socket.emit('chat:error', { message: error.message || 'Failed to join chat room' });
    }
  });

  /**
   * Leave a chat room
   * Event: 'chat:leave_room'
   * Payload: { room_id: number }
   */
  socket.on('chat:leave_room', async (data) => {
    try {
      const { room_id } = data;

      if (!room_id) {
        return;
      }

      const roomName = `chat_room_${room_id}`;
      socket.leave(roomName);

      // Remove from active rooms
      const rooms = userRooms.get(socket.id);
      if (rooms) {
        rooms.delete(room_id);
      }

      // Clear typing indicator
      clearTypingIndicator(room_id, userId, roomName, io);

      // Notify other participants
      socket.to(roomName).emit('chat:user_left', {
        room_id,
        user_id: userId,
        user_name: userName
      });

      console.log(`User ${userId} left chat room ${room_id}`);
    } catch (error) {
      console.error('Error leaving chat room:', error);
    }
  });

  /**
   * Send a message
   * Event: 'chat:send_message'
   * Payload: { room_id: number, message_type: string, content: string, product_id?: number }
   */
  socket.on('chat:send_message', async (data) => {
    try {
      const { room_id, message_type, content, product_id } = data;

      if (!room_id || !message_type || !content) {
        socket.emit('chat:error', { message: 'Missing required fields' });
        return;
      }

      // Send message via service
      const result = await chatService.sendMessage(
        userId,
        userRole,
        room_id,
        message_type,
        content,
        product_id || null
      );

      const { message, room } = result;

      // Clear typing indicator for sender
      clearTypingIndicator(room_id, userId, `chat_room_${room_id}`, io);

      // Broadcast message to room
      const roomName = `chat_room_${room_id}`;
      io.to(roomName).emit('chat:new_message', {
        message,
        room_id
      });

      // Get recipient ID for push notification
      const recipientId = userRole === 'BUYER' ? room.seller_id : room.buyer_id;
      const recipientName = userRole === 'BUYER' ? room.seller_name : room.buyer_name;

      // Check if recipient is online in this room
      const recipientSockets = await io.in(roomName).fetchSockets();
      const recipientOnline = recipientSockets.some(s => s.user?.user_id === recipientId);

      // Send push notification if recipient is offline
      if (!recipientOnline) {
        console.log(`Sending push notification to user ${recipientId} for new message`);
        try {
          const notificationContent = message_type === 'image' ? '📷 Gambar' :
                                      message_type === 'item_preview' ? '🏷️ Produk' :
                                      content;
          await pushNotificationService.sendChatNotification(
            recipientId,
            userName,
            notificationContent,
            room_id
          );
        } catch (error) {
          console.error('Error sending push notification:', error);
        }
      }

      console.log(`Message sent in room ${room_id} by user ${userId}`);
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('chat:error', { message: error.message || 'Failed to send message' });
    }
  });

  /**
   * Typing indicator start
   * Event: 'chat:typing'
   * Payload: { room_id: number }
   */
  socket.on('chat:typing', async (data) => {
    try {
      const { room_id } = data;

      if (!room_id) {
        return;
      }

      // Validate access
      const hasAccess = await chatService.validateChatAccess(userId, room_id, userRole);

      if (!hasAccess) {
        return;
      }

      const roomName = `chat_room_${room_id}`;

      // Add to typing indicators
      if (!typingIndicators.has(room_id)) {
        typingIndicators.set(room_id, new Set());
      }
      typingIndicators.get(room_id).add(userId);

      // Broadcast typing indicator to others in room
      socket.to(roomName).emit('chat:user_typing', {
        room_id,
        user_id: userId,
        user_name: userName
      });

      // Auto-clear typing indicator after 3 seconds
      setTimeout(() => {
        clearTypingIndicator(room_id, userId, roomName, io);
      }, 3000);

    } catch (error) {
      console.error('Error handling typing indicator:', error);
    }
  });

  /**
   * Typing indicator stop
   * Event: 'chat:stop_typing'
   * Payload: { room_id: number }
   */
  socket.on('chat:stop_typing', async (data) => {
    try {
      const { room_id } = data;

      if (!room_id) {
        return;
      }

      const roomName = `chat_room_${room_id}`;
      clearTypingIndicator(room_id, userId, roomName, io);

    } catch (error) {
      console.error('Error stopping typing indicator:', error);
    }
  });

  /**
   * Mark message as read
   * Event: 'chat:message_read'
   * Payload: { room_id: number, message_id: number }
   */
  socket.on('chat:message_read', async (data) => {
    try {
      const { room_id, message_id } = data;

      if (!room_id) {
        return;
      }

      // Mark messages as read
      await chatService.markMessagesAsRead(userId, userRole, room_id);

      const roomName = `chat_room_${room_id}`;

      // Broadcast read receipt to room
      socket.to(roomName).emit('chat:messages_read', {
        room_id,
        user_id: userId,
        message_id
      });

    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  });

  /**
   * Get unread count for a room
   * Event: 'chat:get_unread_count'
   * Payload: { room_id: number }
   */
  socket.on('chat:get_unread_count', async (data) => {
    try {
      const { room_id } = data;

      if (!room_id) {
        socket.emit('chat:error', { message: 'room_id is required' });
        return;
      }

      const count = await chatService.getUnreadCount(userId, userRole, room_id);

      socket.emit('chat:unread_count', {
        room_id,
        unread_count: count
      });

    } catch (error) {
      console.error('Error getting unread count:', error);
      socket.emit('chat:error', { message: 'Failed to get unread count' });
    }
  });

  /**
   * Handle disconnect
   */
  socket.on('disconnect', () => {
    // Clear all typing indicators for this user
    const rooms = userRooms.get(socket.id);
    if (rooms) {
      rooms.forEach(roomId => {
        const roomName = `chat_room_${roomId}`;
        clearTypingIndicator(roomId, userId, roomName, io);
      });
      userRooms.delete(socket.id);
    }

    console.log(`User ${userId} disconnected from chat`);
  });
}

/**
 * Clear typing indicator for a user in a room
 * @param {number} roomId - Room ID
 * @param {number} userId - User ID
 * @param {string} roomName - Socket.io room name
 * @param {Object} io - Socket.io server instance
 */
function clearTypingIndicator(roomId, userId, roomName, io) {
  const typingUsers = typingIndicators.get(roomId);

  if (typingUsers && typingUsers.has(userId)) {
    typingUsers.delete(userId);

    // If no more typing users, delete the map entry
    if (typingUsers.size === 0) {
      typingIndicators.delete(roomId);
    }

    // Broadcast stop typing to room
    io.to(roomName).emit('chat:user_stop_typing', {
      room_id: roomId,
      user_id: userId
    });
  }
}

/**
 * Get typing users for a room (utility function)
 * @param {number} roomId - Room ID
 * @returns {Array} Array of user IDs currently typing
 */
function getTypingUsers(roomId) {
  const typingUsers = typingIndicators.get(roomId);
  return typingUsers ? Array.from(typingUsers) : [];
}

export {
  setupChatHandlers,
  getTypingUsers
};
