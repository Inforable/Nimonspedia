import chatService from '../service/chatService.js';
import { sanitizeData } from '../util/sanitizer.js';
import fs from 'fs';
import path from 'path';

class ChatController {
    // GET /api/chat/rooms
    async getRooms(req, res) {
        try {
            const userId = req.user.id; 
            const role = req.user.role; 
            
            const { search, page, limit } = sanitizeData(req.query);

            const result = await chatService.getUserChatRooms(
                userId,
                role,
                search || '',
                parseInt(page) || 1,
                parseInt(limit) || 20
            );

            res.json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to fetch chat rooms'
            });
        }
    }

    // GET /api/chat/rooms/:roomId
    async getRoomDetails(req, res) {
        try {
            const userId = req.user.id;
            const role = req.user.role;
            const { roomId } = sanitizeData(req.params);

            const room = await chatService.getChatRoomDetails(userId, role, parseInt(roomId));

            res.json({ success: true, data: room });
        } catch (error) {
            const status = error.message.includes('not found') ? 404 : 403;
            res.status(status).json({
                success: false,
                message: error.message || 'Failed to fetch chat room'
            });
        }
    }

    // POST /api/chat/rooms
    async createRoom(req, res) {
        try {
            const userId = req.user.id;
            const role = req.user.role;
            
            const { store_id, buyer_id } = sanitizeData(req.body);

            if (!store_id || !buyer_id) {
                return res.status(400).json({
                    success: false,
                    message: 'store_id and buyer_id are required'
                });
            }

            const room = await chatService.createOrGetChatRoom(
                parseInt(store_id),
                parseInt(buyer_id),
                userId,
                role
            );

            res.status(201).json({ success: true, data: room });
        } catch (error) {
            const status = error.message.includes('Unauthorized') || error.message.includes('Fitur') ? 403 : 500;
            res.status(status).json({
                success: false,
                message: error.message || 'Failed to create chat room'
            });
        }
    }

    // GET /api/chat/rooms/:roomId/messages
    async getMessages(req, res) {
        try {
            const userId = req.user.id;
            const role = req.user.role;
            const { roomId } = sanitizeData(req.params);
            const { cursor, limit } = sanitizeData(req.query);

            const result = await chatService.getMessagesWithPagination(
                userId,
                role,
                parseInt(roomId),
                cursor ? parseInt(cursor) : null,
                parseInt(limit) || 50
            );

            res.json({ success: true, data: result });
        } catch (error) {
            const status = error.message.includes('Unauthorized') ? 403 : 500;
            res.status(status).json({
                success: false,
                message: error.message || 'Failed to fetch messages'
            });
        }
    }

    // POST /api/chat/messages
    async sendMessage(req, res) {
        try {
            const userId = req.user.id;
            const role = req.user.role;
            const { room_id, message_type, content, product_id } = sanitizeData(req.body);

            if (!room_id || !message_type || !content) {
                return res.status(400).json({
                    success: false,
                    message: 'room_id, message_type, and content are required'
                });
            }

            const result = await chatService.sendMessage(
                userId,
                role,
                parseInt(room_id),
                message_type,
                content,
                product_id ? parseInt(product_id) : null
            );

            res.status(201).json({ success: true, data: result });
        } catch (error) {
            const status = error.message.includes('Unauthorized') ? 403 : 400;
            res.status(status).json({
                success: false,
                message: error.message || 'Failed to send message'
            });
        }
    }
    
    // PUT /api/chat/rooms/:roomId/read
    async markAsRead(req, res) {
        try {
            const userId = req.user.id;
            const role = req.user.role;
            const { roomId } = sanitizeData(req.params);

            const count = await chatService.markMessagesAsRead(userId, role, parseInt(roomId));

            res.json({ success: true, data: { marked_count: count } });
        } catch (error) {
            const status = error.message.includes('Unauthorized') ? 403 : 500;
            res.status(status).json({
                success: false,
                message: error.message || 'Failed to mark messages as read'
            });
        }
    }

    // DELETE /api/chat/messages/:messageId
    async deleteMessage(req, res) {
        try {
            const userId = req.user.id;
            const { messageId } = sanitizeData(req.params);

            await chatService.deleteMessage(userId, parseInt(messageId));

            res.json({ success: true, message: 'Message deleted successfully' });
        } catch (error) {
            const status = error.message.includes('Unauthorized') || error.message.includes('not found') ? 403 : 500;
            res.status(status).json({
                success: false,
                message: error.message || 'Failed to delete message'
            });
        }
    }

    // GET /api/chat/unread-count
    async getTotalUnreadCount(req, res) {
        try {
            const userId = req.user.id;
            const role = req.user.role;

            const count = await chatService.getTotalUnreadCount(userId, role);

            res.json({ success: true, data: { unread_count: count } });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: 'Failed to fetch unread count'
            });
        }
    }

    // GET /api/chat/available-stores
    async getAvailableStores(req, res) {
        try {
            const userId = req.user.id;
            const { search, limit } = sanitizeData(req.query);

            const stores = await chatService.getAvailableStores(
                userId,
                search || '',
                parseInt(limit) || 20
            );

            res.json({ success: true, data: stores });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to fetch available stores'
            });
        }
    }

    // GET /api/chat/feature-check
    async checkFeature(req, res) {
        try {
            const userId = req.user.id;
            const result = await chatService.checkChatFeatureFlag(userId);
            res.json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: 'Failed to check chat feature status'
            });
        }
    }
    
    // POST /api/chat/upload-image
    async uploadImage(req, res) {
        try {
            if (!req.file) {
                throw new Error('No file uploaded or file type/size error.');
            }

            const filePath = await chatService.uploadChatImage(req.file);

            // Bersihkan caption
            const caption = sanitizeData(req.body.caption || '');

            // Path relative untuk frontend
            const relativePath = '/uploads/chat/' + path.basename(filePath);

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
    }
}

export default new ChatController();