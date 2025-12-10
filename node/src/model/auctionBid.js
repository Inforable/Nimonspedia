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
            bid_id: this.bidId,
            auction_id: this.auctionId,
            bidder_id: this.bidderId,
            bidder_name: this.bidderName,
            bid_amount: this.bidAmount,
            bid_time: this.bidTime
        };
    }
}

export default AuctionBid;
