class ChatRoom {
    constructor(data) {
        this.roomId = data.room_id;
        this.storeId = data.store_id;
        this.buyerId = data.buyer_id;
        this.lastMessageAt = data.last_message_at ? new Date(data.last_message_at) : null;
        this.updatedAt = new Date(data.updated_at);
        this.partnerName = data.partner_name || data.store_name || data.buyer_name || 'Unknown';
        this.partnerImage = data.partner_image || data.store_logo_path || null;
        // Cuplikan pesan terakhir
        this.lastMessage = data.last_message_content || null;
        this.lastMessageType = data.last_message_type || 'text';
        // Badge unread count
        this.unreadCount = Number(data.unread_count || 0);
    }

    toJSON() {
        return {
            roomId: this.roomId,
            storeId: this.storeId,
            buyerId: this.buyerId,
            partnerName: this.partnerName,
            partnerImage: this.partnerImage,
            lastMessage: this.lastMessage,
            lastMessageType: this.lastMessageType,
            unreadCount: this.unreadCount,
            lastMessageAt: this.lastMessageAt
        };
    }
}

export default ChatRoom;