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
            bid_id: this.bidId,  // Backward compatibility
            auctionId: this.auctionId,
            auction_id: this.auctionId,  // Backward compatibility
            bidderId: this.bidderId,
            bidder_id: this.bidderId,  // Backward compatibility
            bidderName: this.bidderName,
            bidder_name: this.bidderName,  // Backward compatibility
            bidAmount: this.bidAmount,
            bid_amount: this.bidAmount,  // Backward compatibility
            bidTime: this.bidTime,
            bid_time: this.bidTime  // Backward compatibility
        }
    }
}

export default AuctionBid;
