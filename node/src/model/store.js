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
            storeId: this.storeId,
            userId: this.userId,
            name: this.storeName,
            description: this.storeDescription,
            logo: this.storeLogoPath,
            sellerName: this.sellerName,
            hasChat: this.hasChat
        };
    }
}

export default Store;