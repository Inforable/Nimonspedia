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

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../../uploads/chat');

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
    fileSize: 5 * 1024 * 1024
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
    res.status(error.message.includes('Unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to fetch chat rooms'
    });
  }
});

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
    res.status(error.message.includes('Unauthorized') ? 403 : 404).json({
      success: false,
      message: error.message || 'Failed to fetch chat room'
    });
  }
});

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
    res.status(error.message.includes('Unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to create chat room'
    });
  }
});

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
    res.status(error.message.includes('Unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to fetch messages'
    });
  }
});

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
    res.status(error.message.includes('Unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to send message'
    });
  }
});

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
    res.status(error.message.includes('Unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to mark messages as read'
    });
  }
});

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
    res.status(error.message.includes('Unauthorized') || error.message.includes('not found') ? 403 : 500).json({
      success: false,
      message: error.message || 'Failed to delete message'
    });
  }
});

router.post('/upload-image', authMiddleware, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const filePath = await chatService.uploadChatImage(req.file);

    const relativePath = '/uploads/chat/' + path.basename(filePath);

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
    if (req.file && req.file.path) {
      fs.unlinkSync(req.file.path);
    }

    res.status(400).json({
      success: false,
      message: error.message || 'Failed to upload image'
    });
  }
});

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
    res.status(500).json({
      success: false,
      message: 'Failed to fetch unread count'
    });
  }
});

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
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch available stores'
    });
  }
});

router.get('/feature-check', authMiddleware, async (req, res) => {
  try {
    const { user_id } = req.user;

    const result = await chatService.checkChatFeatureFlag(user_id);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to check chat feature status'
    });
  }
});

export default router;
