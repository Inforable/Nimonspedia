class ChatMessage {
    constructor(data) {
        this.messageId = data.message_id;
        this.roomId = data.room_id;
        this.senderId = data.sender_id;
        this.content = data.content;
        this.messageType = data.message_type || 'text'; // 'text', 'image', 'item_preview'
        this.isRead = data.is_read;
        this.createdAt = new Date(data.created_at);
        
        // Opsinal untuk preview produk
        this.productId = data.product_id || null;
        
        // Handling join data
        this.senderName = data.sender_name || null;
    }
    
    toJSON() {
        return {
            messageId: this.messageId,
            roomId: this.roomId,
            senderId: this.senderId,
            senderName: this.senderName,
            content: this.content,
            type: this.messageType,
            productId: this.productId,
            isRead: this.isRead,
            createdAt: this.createdAt
        };
    }
}

export default ChatMessage;