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

        // Handling product preview data
        if (data.product_name) {
            this.product = {
                id: data.product_id,
                name: data.product_name,
                image: data.product_image,
                price: Number(data.product_price)
            };
        }
        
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
            product: this.product || null,
            isRead: this.isRead,
            createdAt: this.createdAt
        };
    }
}

export default ChatMessage;