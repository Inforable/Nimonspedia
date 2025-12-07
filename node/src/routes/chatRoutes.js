import express from 'express';
import chatService from '../service/chatService.js';
import authMiddleware from '../middleware/authMiddleware.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Configure multer for image upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../../uploads/chat');

    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'chat-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

/**
 * GET /api/node/chat/rooms
 * Get all chat rooms for the authenticated user
 */
router.get('/rooms', authMiddleware, async (req, res) => {
  try {
    const { user_id, role } = req.user;
    const { search = '', page = 1, limit = 20 } = req.query;

    const result = await chatService.getUserChatRooms(
      user_id,
      role,
      search,
      parseInt(page),
      parseInt(limit)
    );

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error fetching chat rooms:', error);
    res.status(error.message.includes('Unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to fetch chat rooms'
    });
  }
});

/**
 * GET /api/node/chat/rooms/:roomId
 * Get chat room details
 */
router.get('/rooms/:roomId', authMiddleware, async (req, res) => {
  try {
    const { user_id, role } = req.user;
    const { roomId } = req.params;

    const room = await chatService.getChatRoomDetails(user_id, role, parseInt(roomId));

    res.json({
      success: true,
      data: room
    });
  } catch (error) {
    console.error('Error fetching chat room:', error);
    res.status(error.message.includes('Unauthorized') ? 403 : 404).json({
      success: false,
      message: error.message || 'Failed to fetch chat room'
    });
  }
});

/**
 * POST /api/node/chat/rooms
 * Create a new chat room
 */
router.post('/rooms', authMiddleware, async (req, res) => {
  try {
    const { user_id, role } = req.user;
    const { store_id, buyer_id } = req.body;

    if (!store_id || !buyer_id) {
      return res.status(400).json({
        success: false,
        message: 'store_id and buyer_id are required'
      });
    }

    const room = await chatService.createOrGetChatRoom(
      parseInt(store_id),
      parseInt(buyer_id),
      user_id,
      role
    );

    res.status(201).json({
      success: true,
      data: room
    });
  } catch (error) {
    console.error('Error creating chat room:', error);
    res.status(error.message.includes('Unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to create chat room'
    });
  }
});

/**
 * GET /api/node/chat/rooms/:roomId/messages
 * Get messages from a chat room with pagination
 */
router.get('/rooms/:roomId/messages', authMiddleware, async (req, res) => {
  try {
    const { user_id, role } = req.user;
    const { roomId } = req.params;
    const { cursor, limit = 50 } = req.query;

    const result = await chatService.getMessagesWithPagination(
      user_id,
      role,
      parseInt(roomId),
      cursor ? parseInt(cursor) : null,
      parseInt(limit)
    );

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(error.message.includes('Unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to fetch messages'
    });
  }
});

/**
 * POST /api/node/chat/messages
 * Send a message (via REST API, but WebSocket is preferred)
 */
router.post('/messages', authMiddleware, async (req, res) => {
  try {
    const { user_id, role } = req.user;
    const { room_id, message_type, content, product_id } = req.body;

    if (!room_id || !message_type || !content) {
      return res.status(400).json({
        success: false,
        message: 'room_id, message_type, and content are required'
      });
    }

    const result = await chatService.sendMessage(
      user_id,
      role,
      parseInt(room_id),
      message_type,
      content,
      product_id ? parseInt(product_id) : null
    );

    res.status(201).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(error.message.includes('Unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to send message'
    });
  }
});

/**
 * PUT /api/node/chat/rooms/:roomId/read
 * Mark all messages in a room as read
 */
router.put('/rooms/:roomId/read', authMiddleware, async (req, res) => {
  try {
    const { user_id, role } = req.user;
    const { roomId } = req.params;

    const count = await chatService.markMessagesAsRead(user_id, role, parseInt(roomId));

    res.json({
      success: true,
      data: {
        marked_count: count
      }
    });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(error.message.includes('Unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to mark messages as read'
    });
  }
});

/**
 * DELETE /api/node/chat/messages/:messageId
 * Delete a message
 */
router.delete('/messages/:messageId', authMiddleware, async (req, res) => {
  try {
    const { user_id } = req.user;
    const { messageId } = req.params;

    await chatService.deleteMessage(user_id, parseInt(messageId));

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(error.message.includes('Unauthorized') || error.message.includes('not found') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to delete message'
    });
  }
});

/**
 * POST /api/node/chat/upload-image
 * Upload chat image
 */
router.post('/upload-image', authMiddleware, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const filePath = await chatService.uploadChatImage(req.file);

    // Return relative path from uploads directory
    const relativePath = '/uploads/chat/' + path.basename(filePath);

    // Get caption from request body
    const caption = req.body.caption || '';

    res.json({
      success: true,
      data: {
        path: relativePath,
        filename: path.basename(filePath),
        caption: caption
      }
    });
  } catch (error) {
    // Clean up file if upload failed
    if (req.file && req.file.path) {
      fs.unlinkSync(req.file.path);
    }

    console.error('Error uploading image:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to upload image'
    });
  }
});

/**
 * GET /api/node/chat/unread-count
 * Get total unread message count for user
 */
router.get('/unread-count', authMiddleware, async (req, res) => {
  try {
    const { user_id, role } = req.user;

    const count = await chatService.getTotalUnreadCount(user_id, role);

    res.json({
      success: true,
      data: {
        unread_count: count
      }
    });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch unread count'
    });
  }
});

/**
 * GET /api/node/chat/available-stores
 * Get list of stores available for buyer to chat with
 */
router.get('/available-stores', authMiddleware, async (req, res) => {
  try {
    const { user_id, role } = req.user;
    const { search = '', limit = 20 } = req.query;

    if (role !== 'BUYER') {
      return res.status(403).json({
        success: false,
        message: 'Only buyers can access this endpoint'
      });
    }

    const stores = await chatService.getAvailableStores(
      user_id,
      search,
      parseInt(limit)
    );

    res.json({
      success: true,
      data: stores
    });
  } catch (error) {
    console.error('Error fetching available stores:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch available stores'
    });
  }
});

/**
 * GET /api/node/chat/feature-check
 * Check if chat feature is enabled for user
 */
router.get('/feature-check', authMiddleware, async (req, res) => {
  try {
    const { user_id } = req.user;

    const result = await chatService.checkChatFeatureFlag(user_id);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error checking chat feature:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check chat feature status'
    });
  }
});

export default router;
