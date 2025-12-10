import db from '../config/database.js';
import AuctionsRepository from '../repository/auctionsRepository.js';
import OrdersRepository from '../repository/ordersRepository.js'; 
import NotificationService from './notificationService.js';

class AuctionWorkerService {
    
    constructor() {
        this.isRunning = false;
        this.CHECK_INTERVAL = 5000;
        this.io = null;
    }

    setIO(io) {
        this.io = io;
        console.log(" Socket.IO injected into Auction Worker");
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
                await conn.query('ROLLBACK');
                return;
            }

            console.log(`🔚 Closing Auction #${auctionId}...`);

            // Close auction with winner
            await AuctionsRepository.closeAuction(conn, auctionId, auction.winnerId);

            // Emit Socket.IO event for real-time update
            if (this.io) {
                const eventData = {
                    auction_id: auctionId,
                    winner_id: auction.winnerId,
                    final_price: auction.currentPrice,
                    status: 'ended'
                };
                
                // Emit to specific auction room (for detail page viewers)
                this.io.to(`auction_${auctionId}`).emit('auction_ended', eventData);
                
                // Emit globally (for auction list viewers)
                this.io.emit('auction_ended', eventData);
                
                console.log(`📡 Emitted auction_ended event for auction #${auctionId}`);
            }

            if (auction.winnerId) {
                // Get product's store_id for order creation
                const productQuery = `
                    SELECT p.store_id 
                    FROM products p
                    WHERE p.product_id = $1
                `;
                const productResult = await conn.query(productQuery, [auction.productId]);
                
                if (productResult.rows.length === 0) {
                    throw new Error('Product not found');
                }

                const auctionData = {
                    product_id: auction.productId,
                    quantity: auction.quantity,
                    current_price: auction.currentPrice,
                    store_id: productResult.rows[0].store_id
                };

                // Create order for winner
                await OrdersRepository.createOrderFromAuction({
                    winner_id: auction.winnerId,
                    auctionData: auctionData
                });

               
                
                console.log(`Order created for Auction #${auctionId}, Winner: ${auction.winnerId}`);
                // Send notification to winner
                NotificationService.notifyAuctionWin(auction.winnerId, {
                    auction_id: auctionId,
                    product_name: auction.productName || 'Barang Lelang', 
                    current_price: auction.currentPrice
                });
                
                console.log(`Notification sent to User #${auction.winnerId}`);
            } else {
                console.log(`⚠️ Auction #${auctionId} closed without winner.`);
            }

            await conn.query('COMMIT');

        } catch (error) {
            console.error(`❌ Failed to finalize auction #${auctionId}:`, error);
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