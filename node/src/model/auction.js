class Auction {
    constructor(data) {
        this.auctionId = data.auction_id;
        this.productId = data.product_id;
        this.startingPrice = Number(data.starting_price);
        this.currentPrice = Number(data.current_price);
        this.minIncrement = Number(data.min_increment);
        this.quantity = data.quantity;
        
        this.startTime = new Date(data.start_time);
        this.endTime = data.end_time ? new Date(data.end_time) : null;
        
        this.status = data.status; // 'scheduled', 'active', 'ended', 'cancelled'
        this.winnerId = data.winner_id;
    }

    isBiddable() {
        const now = new Date();
        return (
            this.status === 'active' && 
            this.endTime && 
            now < this.endTime
        );
    }

    getNextMinBid() {
        return this.currentPrice + this.minIncrement;
    }

    getTimeLeft() {
        if (!this.endTime) return 0;
        const now = new Date();
        return Math.max(0, this.endTime - now);
    }

    toJSON() {
        return {
            auctionId: this.auctionId,
            productId: this.productId,
            startingPrice: this.startingPrice,
            currentPrice: this.currentPrice,
            minIncrement: this.minIncrement,
            quantity: this.quantity,
            startTime: this.startTime,
            endTime: this.endTime,
            status: this.status,
            winnerId: this.winnerId,
            nextBid: this.getNextMinBid(),
            timeLeft: this.getTimeLeft() 
        };
    }
}

export default Auction;