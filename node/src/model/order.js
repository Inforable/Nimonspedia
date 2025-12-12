class Order {
    constructor(data) {
        this.orderId = data.order_id;
        this.buyerId = data.buyer_id;
        this.storeId = data.store_id;
        this.totalPrice = Number(data.total_price);
        this.shippingAddress = data.shipping_address;
        this.status = data.status;
        this.rejectReason = data.reject_reason;
        this.confirmedAt = data.confirmed_at ? new Date(data.confirmed_at) : null;
        this.deliveryTime = data.delivery_time ? new Date(data.delivery_time) : null;
        this.receivedAt = data.received_at ? new Date(data.received_at) : null;
        this.createdAt = new Date(data.created_at);
        this.items = data.items || [];
        this.storeName = data.store_name;
        this.buyerName = data.buyer_name;
    }

    toJSON() {
        return {
            orderId: this.orderId,
            buyerId: this.buyerId,
            storeId: this.storeId,
            totalPrice: this.totalPrice,
            shippingAddress: this.shippingAddress,
            status: this.status,
            rejectReason: this.rejectReason,
            confirmedAt: this.confirmedAt,
            deliveryTime: this.deliveryTime,
            receivedAt: this.receivedAt,
            createdAt: this.createdAt,
            items: this.items,
            storeName: this.storeName,
            buyerName: this.buyerName
        };
    }
}

export default Order;
