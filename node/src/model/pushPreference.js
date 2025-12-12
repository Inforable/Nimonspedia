class PushPreference {
    constructor(data) {
        this.userId = data.user_id;
        // Default true jika tidak ada data
        this.chatEnabled = data.chat_enabled !== undefined ? data.chat_enabled : true;
        this.auctionEnabled = data.auction_enabled !== undefined ? data.auction_enabled : true;
        this.orderEnabled = data.order_enabled !== undefined ? data.order_enabled : true;
        this.updatedAt = new Date(data.updated_at);
    }

    toJSON() {
        return {
            userId: this.userId,
            chatEnabled: this.chatEnabled,
            auctionEnabled: this.auctionEnabled,
            orderEnabled: this.orderEnabled,
            updatedAt: this.updatedAt
        };
    }
}

export default PushPreference;