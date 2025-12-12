import db from '../config/database.js';
import AuctionRepository from '../repository/auctionRepository.js';
import ProductRepository from '../repository/productRepository.js';
import OrderRepository from '../repository/orderRepository.js';
import NotificationService from './notificationService.js';

class AuctionWorkerService {
    constructor() {
        this.isRunning = false;
        this.CHECK_INTERVAL = 5000;
        this.io = null;
    }

    setIO(io) {
        this.io = io;
        console.log("Socket.IO injected into Auction Worker");
    }

    start() {
        console.log("Auction Worker started...");
        
        setInterval(async () => {
            if (this.isRunning) return; // Cegah tabrakan jika proses sebelumnya belum kelar
            
            this.isRunning = true;
            try {
                await this.activateScheduledAuctions();
                await this.processExpiredAuctions();
            } catch (error) {
                console.error("❌ Worker Error:", error);
            } finally {
                this.isRunning = false;
            }
        }, this.CHECK_INTERVAL);
    }

    async activateScheduledAuctions() {
        const conn = await db.connect();
        
        try {
            // Find scheduled auctions yang start_time sudah lewat
            const query = `
                UPDATE auctions 
                SET status = 'active'
                WHERE status = 'scheduled' 
                AND start_time <= NOW()
                RETURNING auction_id
            `;
            
            const result = await conn.query(query);
            
            if (result.rows.length > 0) {
                console.log(`✅ Activated ${result.rows.length} scheduled auction(s)`);
                
                // Emit socket event for each activated auction
                if (this.io) {
                    result.rows.forEach(row => {
                        this.io.emit('auction_activated', { auction_id: row.auction_id });
                        this.io.to(`auction_${row.auction_id}`).emit('auction_activated', { auction_id: row.auction_id });
                    });
                }
            }
        } catch (error) {
            console.error('Error activating scheduled auctions:', error);
        } finally {
            if (conn) conn.release();
        }
    }

    async processExpiredAuctions() {
        const conn = await db.connect();
        
        try {
            const expiredAuctions = await AuctionRepository.findExpiredActive(conn);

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
            const auction = await AuctionRepository.findByIdWithLock(conn, auctionId);

            // Double check
            if (!auction || auction.status !== 'active') {
                await conn.query('ROLLBACK');
                return;
            }

            console.log(`🔚 Closing Auction #${auctionId}...`);

            // Close auction with winner
            await AuctionRepository.closeAuction(conn, auctionId, auction.winnerId);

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
                
                console.log(`Emitted auction_ended event for auction #${auctionId}`);
            }

            if (auction.winnerId) {
                // Get product's store_id for order creation
                const product = await ProductRepository.findById(auction.productId);
                
                if (!product) {
                    throw new Error(`Product not found for auction ${auctionId}`);
                }

                const auctionData = {
                    product_id: auction.productId,
                    quantity: auction.quantity,
                    current_price: auction.currentPrice,
                    store_id: product.storeId
                };

                // Create order for winner
                await OrderRepository.createOrderFromAuction({
                    winner_id: auction.winnerId,
                    auctionData: auctionData
                });
 
                console.log(`Order created for Auction #${auctionId}, Winner: ${auction.winnerId}`); // Debugging

                // Send notification to winner
                NotificationService.notifyAuctionWin(auction.winnerId, {
                    auction_id: auctionId,
                    product_name: product.productName, 
                    current_price: auction.currentPrice
                }).catch(err => console.error("Notif Error:", err));    
                console.log(`Notification sent to User #${auction.winnerId}`); // Debugging
            } else {
                console.log(`Auction #${auctionId} closed without winner.`); // Debugging
            }
            await conn.query('COMMIT');
        } catch (error) {
            console.error(`Failed to finalize auction #${auctionId}:`, error);
            await conn.query('ROLLBACK'); 
        } finally {
            if (conn) conn.release();
        }
    }
}

export default new AuctionWorkerService();