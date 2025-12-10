import db from '../config/database.js';
import AuctionBidsRepository from '../repository/auctionBidsRepository.js';
import AuctionsRepository from '../repository/auctionsRepository.js';
import UserRepository from '../repository/userRepository.js';
import NotificationService from './notificationService.js';

class AuctionService {

    placeBid = async (auctionId, userId, bidAmount) => {
        console.log('🔍 placeBid called with:', { auctionId, userId, bidAmount });
        console.log('📊 Parameter types:', { 
            auctionId: typeof auctionId, 
            userId: typeof userId, 
            bidAmount: typeof bidAmount 
        });

        const conn = await db.connect();
        await conn.query('BEGIN');

        try {
            const auction = await AuctionsRepository.findByIdWithLock(conn, auctionId);

            if (!auction) throw new Error('Auction not found');
            if (!auction.isBiddable()) throw new Error('Auction is not biddable');
            const nextMinBid = auction.getNextMinBid();
            if (bidAmount < nextMinBid) {
                throw new Error(`Bid amount must be at least ${nextMinBid}`);
            }

            console.log('👤 Finding user:', userId, 'type:', typeof userId);
            const user = await UserRepository.findUserById(conn, userId);
            console.log('✅ User found:', user);
            
            if (!user) {
                throw new Error('User not found');
            }
            const highestBid = await AuctionBidsRepository.findHighestBidByAuctionId(conn, auctionId);
            const tempBalance = user.balance + (highestBid && highestBid.bidderId === userId ? highestBid.bidAmount : 0);
            if (tempBalance < bidAmount) {
                throw new Error('Insufficient balance');
            }
            if (highestBid && highestBid.bidderId === userId) {
                await UserRepository.addBalance(conn, highestBid.bidderId, highestBid.bidAmount);
            }
            await UserRepository.deductBalance(conn, userId, bidAmount);


            const timeLeft = auction.getTimeLeft(); 
            let newEndTime = auction.endTime;
            
            if (timeLeft < 15000) { 
                newEndTime = new Date(Date.now() + 16000); // +16 detik untuk kompensasi network delay
            }

            await AuctionBidsRepository.createBid(conn, { 
                auction_id: auctionId, 
                bidder_id: userId, 
                bid_amount: bidAmount 
            });

            await AuctionsRepository.updateState(conn, auctionId, bidAmount, userId, newEndTime);

            if (highestBid && highestBid.bidderId !== userId) {
                console.log(`[OUTBID] Notifying user ${highestBid.bidderId} that they've been outbid on auction ${auctionId}`);
                await NotificationService.notifyOutbid(highestBid.bidderId, {
                    auction_id: auctionId,
                    product_name: auction.productName || 'Barang Lelang',
                    current_price: bidAmount
                });
            } else {
                console.log(`[OUTBID] No notification needed - same bidder or no previous bid`);
            }

            await conn.query('COMMIT');

            return { success: true, newPrice: bidAmount, newEndTime };

        } catch (error) {
            await conn.query('ROLLBACK');
            throw error;
        } finally {
            conn.release();
        }
    }

    getAuctionList = async (status, page, limit = 10, search = '') => {
        const conn = await db.connect();
        
        try {
            const offset = (page - 1) * limit;
            
            const auctions = await AuctionsRepository.findAllByStatusPaginated(conn, status, limit, offset, search);
            const total = await AuctionsRepository.countByStatus(conn, status, search);
            
            return { auctions, total };

        } catch (error) {
            throw error; 
        } finally {
            if (conn) conn.release();
        }
    }

    getAuctionDetail = async (id) => {
        const conn = await db.connect();
        
        try {
            const auction = await AuctionsRepository.findByIdWithDetails(conn, id);
            const bids = await AuctionBidsRepository.findBidsByAuctionId(conn, id);

            return { auction, bids };
        } catch (error) {
            throw error; 
        } finally {
            if (conn) conn.release();
        }
    }

    stopAuction = async (auctionId, sellerId) => {
        const conn = await db.connect();
        await conn.query('BEGIN');

        try {
            // Get auction with lock
            const auction = await AuctionsRepository.findByIdWithLock(conn, auctionId);

            if (!auction) {
                throw new Error('Auction not found');
            }

            // Verify auction belongs to seller (need to check product's store)
            const productQuery = `
                SELECT p.store_id, s.user_id 
                FROM products p
                JOIN stores s ON p.store_id = s.store_id
                WHERE p.product_id = $1
            `;
            const productResult = await conn.query(productQuery, [auction.productId]);
            
            if (productResult.rows.length === 0) {
                throw new Error('Product not found');
            }

            const { user_id: productSellerId } = productResult.rows[0];
            
            if (productSellerId !== sellerId) {
                throw new Error('You are not authorized to stop this auction');
            }

            // Verify auction is active
            if (auction.status !== 'active') {
                throw new Error('Only active auctions can be stopped');
            }

            // Get highest bid
            const highestBid = await AuctionBidsRepository.findHighestBidByAuctionId(conn, auctionId);

            if (!highestBid || !highestBid.bidderId) {
                throw new Error('Cannot stop auction without any bids');
            }

            // Close auction with winner
            await AuctionsRepository.closeAuction(conn, auctionId, highestBid.bidderId);

            // Get product's store_id for order creation
            const auctionData = {
                product_id: auction.productId,
                quantity: auction.quantity,
                current_price: highestBid.bidAmount,
                store_id: productResult.rows[0].store_id
            };

            // Create order for winner
            const OrdersRepository = (await import('../repository/ordersRepository.js')).default;
            await OrdersRepository.createOrderFromAuction({
                winner_id: highestBid.bidderId,
                auctionData: auctionData
            });

            await conn.query('COMMIT');

            return {
                success: true,
                message: 'Auction stopped successfully. Order created for the winner.',
                auction: { auctionId, status: 'ended', winnerId: highestBid.bidderId }
            };

        } catch (error) {
            await conn.query('ROLLBACK');
            throw error;
        } finally {
            conn.release();
        }
    }

    cancelAuction = async (auctionId, sellerId) => {
        const conn = await db.connect();
        await conn.query('BEGIN');

        try {
            // Get auction with lock
            const auction = await AuctionsRepository.findByIdWithLock(conn, auctionId);

            if (!auction) {
                throw new Error('Auction not found');
            }

            // Verify auction belongs to seller
            const productQuery = `
                SELECT p.store_id, s.user_id 
                FROM products p
                JOIN stores s ON p.store_id = s.store_id
                WHERE p.product_id = $1
            `;
            const productResult = await conn.query(productQuery, [auction.productId]);
            
            if (productResult.rows.length === 0) {
                throw new Error('Product not found');
            }

            const { user_id: productSellerId } = productResult.rows[0];
            
            if (productSellerId !== sellerId) {
                throw new Error('You are not authorized to cancel this auction');
            }

            // Verify auction is active or scheduled
            if (auction.status !== 'active' && auction.status !== 'scheduled') {
                throw new Error('Only active or scheduled auctions can be cancelled');
            }

            // Get all bids to refund
            const bids = await AuctionBidsRepository.findBidsByAuctionId(conn, auctionId);

            // Refund all bidders
            for (const bid of bids) {
                await UserRepository.addBalance(conn, bid.bidderId, bid.bidAmount);
            }

            // Cancel auction
            await AuctionsRepository.cancelAuction(conn, auctionId);

            await conn.query('COMMIT');

            return {
                success: true,
                message: `Auction cancelled successfully. ${bids.length} bidder(s) refunded.`,
                auction: { auctionId, status: 'cancelled', refundedBidders: bids.length }
            };

        } catch (error) {
            await conn.query('ROLLBACK');
            throw error;
        } finally {
            conn.release();
        }
    }

    createAuction = async ({ product_id, starting_price, min_increment, quantity, start_time, end_time }) => {
        const conn = await db.connect();

        try {
            // Validate required fields
            if (!product_id || !starting_price || !min_increment || !start_time || !end_time) {
                throw new Error('Missing required fields');
            }

            // Validate start time is in the future
            const startDate = new Date(start_time);
            const now = new Date();
            if (startDate <= now) {
                throw new Error('Start time must be in the future');
            }

            // Validate end time is after start time
            const endDate = new Date(end_time);
            if (endDate <= startDate) {
                throw new Error('End time must be after start time');
            }

            // Set current price same as starting price
            const current_price = starting_price;

            // Create auction
            const newAuction = await AuctionsRepository.create(conn, {
                product_id,
                starting_price,
                current_price,
                min_increment,
                quantity: quantity || 1,
                start_time,
                end_time
            });

            return newAuction;

        } catch (error) {
            throw error;
        } finally {
            conn.release();
        }
    }
}

export default new AuctionService();