class ChatRoom {
    constructor(data) {
        this.roomId = data.room_id;
        this.storeId = data.store_id;
        this.buyerId = data.buyer_id;
        this.sellerId = data.seller_id;
        this.lastMessageAt = data.last_message_at ? new Date(data.last_message_at) : null;
        this.updatedAt = new Date(data.updated_at);
        this.partnerName = data.chat_partner_name || data.partner_name || data.store_name || data.buyer_name || 'Unknown';
        this.partnerImage = data.chat_partner_logo || data.partner_image || data.store_logo_path || null;
        // Cuplikan pesan terakhir
        this.lastMessage = data.last_message_content || null;
        this.lastMessageType = data.last_message_type || 'text';
        // Badge unread count
        this.unreadCount = Number(data.unread_count || 0);
    }

    toJSON() {
        return {
            room_id: this.roomId,
            store_id: this.storeId,
            buyer_id: this.buyerId,
            seller_id: this.sellerId,
            chat_partner_name: this.partnerName,
            chat_partner_logo: this.partnerImage,
            last_message_content: this.lastMessage,
            last_message_type: this.lastMessageType,
            unread_count: this.unreadCount,
            last_message_at: this.lastMessageAt
        };
    }
}

export default ChatRoom;