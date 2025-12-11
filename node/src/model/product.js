class Product {
    constructor(data) {
        this.productId = data.product_id;
        this.storeId = data.store_id;
        this.productName = data.product_name;
        this.description = data.description;
        this.price = Number(data.price);
        this.stock = Number(data.stock);
        this.mainImagePath = data.main_image_path;
        this.storeName = data.store_name || null;
        this.sellerId = data.seller_id || null;
    }

    toJSON() {
        return {
            id: this.productId,
            productId: this.productId,
            storeId: this.storeId,
            productName: this.productName,
            description: this.description,
            price: this.price,
            stock: this.stock,
            image: this.mainImagePath,
            storeName: this.storeName,
            sellerId: this.sellerId
        };
    }
}

export default Product;