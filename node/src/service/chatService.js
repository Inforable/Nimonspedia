import chatRepository from '../repository/chatRepository.js';
import StoreRepository from '../repository/storeRepository.js';
import featureFlagService from './featureFlagService.js';

class ChatService {
    async checkChatFeatureFlag(userId) {
        try {
            const globalFlags = await featureFlagService.getGlobalFlags();
            const globalFlag = globalFlags.find(flag => flag.featureName === 'chat_enabled');

            if (globalFlag && !globalFlag.isEnabled) {
                return {
                    enabled: false,
                    reason: globalFlag.reason || 'Fitur chat sedang dalam maintenance'
                };
            }

            const userFlags = await featureFlagService.getUserFlags(userId);
            const userFlag = userFlags.find(flag => flag.featureName === 'chat_enabled');

            if (userFlag && !userFlag.isEnabled) {
                return {
                    enabled: false,
                    reason: userFlag.reason || 'Akses chat Anda telah dinonaktifkan'
                };
            }

            return { enabled: true, reason: null };
        } catch (error) {
            console.error("Feature Flag Error:", error);
            return { enabled: true, reason: null };
        }
    }

    async validateChatAccess(userId, roomId, role) {
        const room = await chatRepository.getChatRoomById(roomId);
        if (!room) return false;

        const normalizedRole = role?.toUpperCase();
        if (normalizedRole === 'BUYER') return room.buyerId === userId;
        else if (normalizedRole === 'SELLER') return room.sellerId === userId;

        return false;
    }

    async createOrGetChatRoom(storeId, buyerId, requesterId, requesterRole) {
        const featureCheck = await this.checkChatFeatureFlag(requesterId);
        if (!featureCheck.enabled) throw new Error(featureCheck.reason);

        if (requesterRole === 'BUYER' && buyerId !== requesterId) {
            throw new Error('Unauthorized: Buyer can only create chat for themselves');
        }

        if (requesterRole === 'SELLER') {
            const store = await StoreRepository.findById(storeId);

            if (!store || store.userId !== requesterId) {
                throw new Error('Unauthorized: Seller can only access their own store chats');
            }
        }

        const room = await chatRepository.createChatRoom(storeId, buyerId);
        const fullRoom = await chatRepository.getChatRoomById(room.roomId);
        return fullRoom.toJSON ? fullRoom.toJSON() : fullRoom;
    }

    async getUserChatRooms(userId, role, search = '', page = 1, limit = 20) {
        const featureCheck = await this.checkChatFeatureFlag(userId);
        if (!featureCheck.enabled) throw new Error(featureCheck.reason);

        const offset = (page - 1) * limit;

        const rooms = await chatRepository.getUserChatRooms(userId, role, search, limit, offset);

        const total = await chatRepository.countUserChatRooms(userId, role, search);

        // Explicitly serialize rooms to ensure toJSON() is called
        const serializedRooms = rooms.map(room => room.toJSON ? room.toJSON() : room);

        return {
            rooms: serializedRooms,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        };
    }

    async getMessagesWithPagination(userId, role, roomId, cursor = null, limit = 50) {
        const featureCheck = await this.checkChatFeatureFlag(userId);
        if (!featureCheck.enabled) throw new Error(featureCheck.reason);

        const hasAccess = await this.validateChatAccess(userId, roomId, role);
        if (!hasAccess) throw new Error('Unauthorized: You do not have access to this chat room');

        const messages = await chatRepository.getMessages(roomId, limit + 1, cursor);

        const hasMore = messages.length > limit;
        if (hasMore) messages.pop();

        // Debug logging
        console.log('[chatService] Got', messages.length, 'messages from repository');
        if (messages.length > 0) {
            console.log('[chatService] First message:', messages[0]);
            console.log('[chatService] Has toJSON?', typeof messages[0].toJSON);
        }

        // Explicitly serialize messages to ensure toJSON() is called
        const serializedMessages = messages.map(msg => msg.toJSON ? msg.toJSON() : msg);

        console.log('[chatService] After serialization, first message:', serializedMessages[0]);

        return {
            messages: serializedMessages,
            hasMore,
            nextCursor: messages.length > 0 ? messages[0].messageId : null
        };
    }

    async sendMessage(userId, role, roomId, messageType, content, productId = null) {
        const featureCheck = await this.checkChatFeatureFlag(userId);
        if (!featureCheck.enabled) throw new Error(featureCheck.reason);

        const hasAccess = await this.validateChatAccess(userId, roomId, role);
        if (!hasAccess) throw new Error('Unauthorized: You do not have access to this chat room');

        const validTypes = ['text', 'image', 'item_preview'];
        if (!validTypes.includes(messageType)) throw new Error('Invalid message type');
        if (!content || content.trim() === '') throw new Error('Message content cannot be empty');
        if (messageType === 'item_preview' && !productId) throw new Error('Product ID is required for item preview messages');

        const message = await chatRepository.createMessage(roomId, userId, messageType, content, productId);
        await chatRepository.updateLastMessageAt(roomId);

        const fullMessage = await chatRepository.getMessageById(message.messageId);
        const room = await chatRepository.getChatRoomById(roomId);

        // Explicitly serialize to ensure toJSON() is called
        return {
            message: fullMessage.toJSON ? fullMessage.toJSON() : fullMessage,
            room: room.toJSON ? room.toJSON() : room
        };
    }

    async markMessagesAsRead(userId, role, roomId) {
        const hasAccess = await this.validateChatAccess(userId, roomId, role);
        if (!hasAccess) throw new Error('Unauthorized: You do not have access to this chat room');
        return await chatRepository.markRoomMessagesAsRead(roomId, userId);
    }

    async deleteMessage(userId, messageId) {
        const featureCheck = await this.checkChatFeatureFlag(userId);
        if (!featureCheck.enabled) throw new Error(featureCheck.reason);

        const success = await chatRepository.deleteMessage(messageId, userId);
        if (!success) throw new Error('Message not found or you are not authorized to delete it');
        return true;
    }

    async getUnreadCount(userId, role, roomId) {
        const hasAccess = await this.validateChatAccess(userId, roomId, role);
        if (!hasAccess) throw new Error('Unauthorized: You do not have access to this chat room');
        return await chatRepository.getUnreadCount(roomId, userId);
    }

    async getTotalUnreadCount(userId, role) {
        return await chatRepository.getTotalUnreadCount(userId, role);
    }

    async uploadChatImage(file) {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.mimetype)) throw new Error('Invalid file type. Only images are allowed.');
        
        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) throw new Error('File size too large. Maximum 5MB allowed.');

        return file.path.replace(/\\/g, '/');
    }

    async getChatRoomDetails(userId, role, roomId) {
        const featureCheck = await this.checkChatFeatureFlag(userId);
        if (!featureCheck.enabled) throw new Error(featureCheck.reason);

        const hasAccess = await this.validateChatAccess(userId, roomId, role);
        if (!hasAccess) throw new Error('Unauthorized: You do not have access to this chat room');

        const room = await chatRepository.getChatRoomById(roomId);
        if (!room) throw new Error('Chat room not found');
        return room;
    }

    async getAvailableStores(buyerId, search = '', limit = 20) {
        const featureCheck = await this.checkChatFeatureFlag(buyerId);
        if (!featureCheck.enabled) throw new Error(featureCheck.reason);

        const stores = await StoreRepository.findAllWithChatStatus(buyerId, search, limit);
        return stores;
    }
}

export default new ChatService();