class Store {
    constructor(data) {
        this.storeId = data.store_id;
        this.userId = data.user_id; // Owner ID
        this.storeName = data.store_name;
        this.storeDescription = data.store_description;
        this.storeLogoPath = data.store_logo_path;
        this.createdAt = data.created_at;
        this.sellerName = data.seller_name || null;
        this.hasChat = data.has_chat || false; // Boolean check
    }

    toJSON() {
        return {
            store_id: this.storeId,
            user_id: this.userId,
            store_name: this.storeName,
            store_description: this.storeDescription,
            store_logo_path: this.storeLogoPath,
            seller_name: this.sellerName,
            has_chat: this.hasChat
        };
    }
}

export default Store;