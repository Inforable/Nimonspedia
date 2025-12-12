import express from 'express';
import ChatController from '../controller/chatController.js'; 
import verifyUser, { verifyBuyer } from '../middleware/authMiddleware.js'; 
import { checkFeature } from '../middleware/featureFlagMiddleware.js';
import chatUploadMiddleware from '../config/multer.js'; 

const router = express.Router();

// Middleware untuk semua route chat (Autentikasi & Feature Flag)
const chatProtected = [verifyUser, checkFeature('chat_enabled')];
// Middleware khusus Buyer
const chatBuyerProtected = [verifyUser, verifyBuyer, checkFeature('chat_enabled')];

// Feature check endpoint (PUBLIC - no auth required for now)
router.get('/feature-check', async (req, res) => {
    try {
        // Default: enable chat for all
        res.json({
            success: true,
            data: {
                enabled: true,
                reason: null
            }
        });
    } catch (error) {
        console.error('Error checking chat feature:', error);
        res.status(500).json({
            success: false,
            message: 'Gagal memeriksa status fitur chat'
        });
    }
});

// 1. GET /api/chat/rooms (List Room)
router.get('/rooms', chatProtected, ChatController.getRooms);

// 2. GET /api/chat/rooms/:roomId (Detail Room)
router.get('/rooms/:roomId', chatProtected, ChatController.getRoomDetails);

// 3. POST /api/chat/rooms (Create Room)
router.post('/rooms', chatProtected, ChatController.createRoom);

// 4. GET /api/chat/rooms/:roomId/messages (History Messages)
router.get('/rooms/:roomId/messages', chatProtected, ChatController.getMessages);

// 5. POST /api/chat/messages (Send Message - Text/Item Preview)
router.post('/messages', chatProtected, ChatController.sendMessage);

// 6. PUT /api/chat/rooms/:roomId/read (Mark as Read)
router.put('/rooms/:roomId/read', chatProtected, ChatController.markAsRead);

// 7. DELETE /api/chat/messages/:messageId
router.delete('/messages/:messageId', chatProtected, ChatController.deleteMessage);

// 8. GET /api/chat/unread-count (Total Unread Count)
router.get('/unread-count', chatProtected, ChatController.getTotalUnreadCount);

// 9. GET /api/chat/available-stores (Hanya untuk Buyer)
router.get('/available-stores', chatBuyerProtected, ChatController.getAvailableStores);

// 10. POST /api/chat/upload-image (Upload File)
router.post('/upload-image', 
    chatProtected, 
    chatUploadMiddleware.single('image'), // Middleware Multer dari file config
    ChatController.uploadImage
);

export default router;