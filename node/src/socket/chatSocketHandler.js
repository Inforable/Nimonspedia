import chatService from '../service/chatService.js';;
import NotificationService from '../service/notificationService.js';

const typingIndicators = new Map();
const userRooms = new Map();

function setupChatHandlers(io, socket) {
  const userId = socket.user?.id;
  const userRole = socket.user?.role;
  const userName = socket.user?.name;

  if (!userId || !userRole) {
    console.log("Chat Handler: Unauthorized socket connection rejected"); // Debugging
    return;
  }

  userRooms.set(socket.id, new Set());

  // Auto-join user ke personal room untuk notifikasi navbar
  const personalRoom = `user_${userId}`;
  socket.join(personalRoom);
  console.log(`[CHAT] User ${userId} (${userName}) joined personal room: ${personalRoom}`);

  socket.on('chat:join_room', async (data) => {
    try {
      const { room_id } = data;

      if (!room_id) {
        socket.emit('chat:error', { message: 'room_id is required' });
        return;
      }

      const hasAccess = await chatService.validateChatAccess(userId, room_id, userRole);

      if (!hasAccess) {
        socket.emit('chat:error', { message: 'Unauthorized access to chat room' });
        return;
      }

      const roomName = `chat_room_${room_id}`;
      socket.join(roomName);

      const rooms = userRooms.get(socket.id) || new Set();
      rooms.add(room_id);
      userRooms.set(socket.id, rooms);

      await chatService.markMessagesAsRead(userId, userRole, room_id);

      socket.emit('chat:joined_room', {
        room_id,
        message: 'Successfully joined chat room'
      });

      socket.to(roomName).emit('chat:user_joined', {
        room_id,
        user_id: userId,
        user_name: userName
      });

    } catch (error) {
      socket.emit('chat:error', { message: error.message || 'Failed to join chat room' });
    }
  });

  socket.on('chat:leave_room', async (data) => {
    try {
      const { room_id } = data;

      if (!room_id) {
        return;
      }

      const roomName = `chat_room_${room_id}`;
      socket.leave(roomName);

      const rooms = userRooms.get(socket.id);
      if (rooms) {
        rooms.delete(room_id);
      }

      clearTypingIndicator(room_id, userId, roomName, io);

      socket.to(roomName).emit('chat:user_left', {
        room_id,
        user_id: userId,
        user_name: userName
      });

    } catch (error) {
    }
  });

  socket.on('chat:send_message', async (data) => {
    console.log('[CHAT] Received chat:send_message event:', { data, userId, userRole });
    try {
      const { room_id, message_type, content, product_id } = data;

      if (!room_id || !message_type || !content) {
        console.log('[CHAT] Missing required fields:', { room_id, message_type, content });
        socket.emit('chat:error', { message: 'Missing required fields' });
        return;
      }

      const result = await chatService.sendMessage(
        userId,
        userRole,
        room_id,
        message_type,
        content,
        product_id || null
      );

      console.log('[CHAT] Message created:', result.message);

      const { message, room } = result;

      clearTypingIndicator(room_id, userId, `chat_room_${room_id}`, io);

      const roomName = `chat_room_${room_id}`;
      io.to(roomName).emit('chat:new_message', {
        message,
        room_id
      });

      // Determine recipient
      const recipientId = userRole === 'buyer' ? room.sellerId : room.buyerId;

      // Always emit to recipient's personal room for navbar notification update
      const recipientPersonalRoom = `user_${recipientId}`;
      io.to(recipientPersonalRoom).emit('chat:new_message', {
        message,
        room_id,
        for_notification: true
      });

      console.log(`[CHAT] Emitted notification to ${recipientPersonalRoom} for room ${room_id}`);

      // Check if recipient is in the chat room
      const recipientSockets = await io.in(roomName).fetchSockets();
      const recipientOnline = recipientSockets.some(s => s.user?.id === recipientId);

      // Only send push notification if recipient is not online in the chat room
      if (!recipientOnline) {
        try {
          const notificationContent = message_type === 'image' ? 'Gambar' :
                                      message_type === 'item_preview' ? 'Produk' :
                                      content;

          await NotificationService.notifyNewChat(
            recipientId,
            userName,
            notificationContent
          );
        } catch (error) {
            console.error("Failed to send chat push notification:", error);
        }
      }
    } catch (error) {
      console.error('[CHAT] Error sending message:', error);
      socket.emit('chat:error', { message: error.message || 'Failed to send message' });
    }
  });

  socket.on('chat:typing', async (data) => {
    try {
      const { room_id } = data;

      if (!room_id) {
        return;
      }

      const hasAccess = await chatService.validateChatAccess(userId, room_id, userRole);

      if (!hasAccess) {
        return;
      }

      const roomName = `chat_room_${room_id}`;

      if (!typingIndicators.has(room_id)) {
        typingIndicators.set(room_id, new Set());
      }
      typingIndicators.get(room_id).add(userId);

      socket.to(roomName).emit('chat:user_typing', {
        room_id,
        user_id: userId,
        user_name: userName
      });

      setTimeout(() => {
        clearTypingIndicator(room_id, userId, roomName, io);
      }, 3000);

    } catch (error) {
    }
  });

  socket.on('chat:stop_typing', async (data) => {
    try {
      const { room_id } = data;

      if (!room_id) {
        return;
      }

      const roomName = `chat_room_${room_id}`;
      clearTypingIndicator(room_id, userId, roomName, io);

    } catch (error) {
    }
  });

  socket.on('chat:message_read', async (data) => {
    try {
      const { room_id, message_id } = data;

      if (!room_id) {
        return;
      }

      await chatService.markMessagesAsRead(userId, userRole, room_id);

      const roomName = `chat_room_${room_id}`;

      socket.to(roomName).emit('chat:messages_read', {
        room_id,
        user_id: userId,
        message_id
      });

    } catch (error) {
    }
  });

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
      socket.emit('chat:error', { message: 'Failed to get unread count' });
    }
  });

  socket.on('disconnect', () => {
    const rooms = userRooms.get(socket.id);
    if (rooms) {
      rooms.forEach(roomId => {
        const roomName = `chat_room_${roomId}`;
        clearTypingIndicator(roomId, userId, roomName, io);
      });
      userRooms.delete(socket.id);
    }
  });
}

function clearTypingIndicator(roomId, userId, roomName, io) {
  const typingUsers = typingIndicators.get(roomId);

  if (typingUsers && typingUsers.has(userId)) {
    typingUsers.delete(userId);

    if (typingUsers.size === 0) {
      typingIndicators.delete(roomId);
    }

    io.to(roomName).emit('chat:user_stop_typing', {
      room_id: roomId,
      user_id: userId
    });
  }
}

function getTypingUsers(roomId) {
  const typingUsers = typingIndicators.get(roomId);
  return typingUsers ? Array.from(typingUsers) : [];
}

export {
  setupChatHandlers,
  getTypingUsers
};
