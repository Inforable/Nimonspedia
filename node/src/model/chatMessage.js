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
        const json = {
            message_id: this.messageId,
            room_id: this.roomId,
            sender_id: this.senderId,
            sender_name: this.senderName,
            content: this.content,
            message_type: this.messageType,
            product_id: this.productId,
            is_read: this.isRead,
            created_at: this.createdAt
        };

        // Add flat product properties for frontend compatibility
        if (this.product) {
            json.product_name = this.product.name;
            json.product_image = this.product.image;
            json.product_price = this.product.price;
        }

        return json;
    }
}

export default ChatMessage;