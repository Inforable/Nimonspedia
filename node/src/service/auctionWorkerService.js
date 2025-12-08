import db from '../config/database.js';
import AuctionsRepository from '../repository/auctionsRepository.js';
import OrdersRepository from '../repository/ordersRepository.js'; 
// import NotificationService from './notificationService.js'; TODO

class AuctionWorkerService {
    
    constructor() {
        this.isRunning = false;
        this.CHECK_INTERVAL = 5000;
    }

    start() {
        console.log(" Auction Worker started...");
        
        setInterval(async () => {
            if (this.isRunning) return; // Cegah tabrakan jika proses sebelumnya belum kelar
            
            this.isRunning = true;
            try {
                await this.processExpiredAuctions();
            } catch (error) {
                console.error(" Worker Error:", error);
            } finally {
                this.isRunning = false;
            }
        }, this.CHECK_INTERVAL);
    }

    async processExpiredAuctions() {
        const conn = await db.connect();
        
        try {
            const expiredAuctions = await AuctionsRepository.findExpiredActive(conn);

            if (expiredAuctions.length === 0) return; 

            console.log(`Found ${expiredAuctions.length} expired auctions. Processing...`);

            for (const auction of expiredAuctions) {
                await this.finalizeAuction(auction.auction_id);
            }

        } finally {
            if (conn) conn.release(); 
        }
    }


    async finalizeAuction(auctionId) {
        const conn = await db.connect();
        await conn.query('BEGIN'); 

        try {
            const auction = await AuctionsRepository.findByIdWithLock(conn, auctionId);

            // Double check
            if (!auction || auction.status !== 'active') {
                await conn.rollback();
                return;
            }

            console.log(`Closing Auction #${auctionId}...`);

            await AuctionsRepository.closeAuction(conn, auctionId, auction.winnerId);

            if (auction.winnerId) {
                await OrdersRepository.createFromAuction(conn, {
                    userId: auction.winnerId,
                    productId: auction.productId,
                    quantity: auction.quantity,
                    finalPrice: auction.currentPrice
                });
                console.log(` Order created for Auction #${auctionId}`);
                
                // Trigger Notifikasi TODO
                // NotificationService.send(auction.winnerId, "You won!");
            } else {
                console.log(`Auction #${auctionId} closed without winner.`);
            }

            await conn.query('COMMIT');

        } catch (error) {
            console.error(`Failed to finalize auction #${auctionId}`, error);
            await conn.query('ROLLBACK'); 
        } finally {
            if (conn) conn.release();
        }
    }

    //TODO : notification handling 
    //Outbid Notification
    //Ending Soon Notification
    async outbidNotifications() {
        // Implementation pending
    }

    async endingSoonNotifications() {
        // Implementation pending
    }
}

export default new AuctionWorkerService();