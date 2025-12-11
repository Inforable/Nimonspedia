class AuctionBid {
    constructor(data) {
        this.bidId = data.bid_id;
        this.auctionId = data.auction_id;
        this.bidderId = data.bidder_id;
        this.bidderName = data.bidder_name || null;
        this.bidAmount = Number(data.bid_amount);
        this.bidTime = new Date(data.bid_time);
    }

    toJSON() {
        return {
            bidId: this.bidId,
            auctionId: this.auctionId,
            bidderId: this.bidderId,
            bidderName: this.bidderName,
            bidAmount: this.bidAmount,
            bidTime: this.bidTime
        }
    }
}

export default AuctionBid;
