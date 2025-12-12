import db from '../config/database.js';
import AuctionBidRepository from '../repository/auctionBidRepository.js';
import AuctionRepository from '../repository/auctionRepository.js';
import UserRepository from '../repository/userRepository.js';
import ProductRepository from '../repository/productRepository.js';
import NotificationService from './notificationService.js';

class AuctionService {
    placeBid = async (auctionId, userId, bidAmount) => {
        // Debugging
        console.log('placeBid called with:', { auctionId, userId, bidAmount });
        console.log('Parameter types:', { 
            auctionId: typeof auctionId, 
            userId: typeof userId, 
            bidAmount: typeof bidAmount 
        });

        const conn = await db.connect();
        await conn.query('BEGIN');

        try {
            // Get Auction with lock
            const auction = await AuctionRepository.findByIdWithLock(conn, auctionId);

            if (!auction) throw new Error('Auction not found');

            if (!auction.isBiddable()) throw new Error('Auction is not biddable');
            
            const nextMinBid = auction.getNextMinBid();
            if (bidAmount < nextMinBid) {
                throw new Error(`Bid amount must be at least ${nextMinBid}`);
            }

            console.log('Finding user:', userId, 'type:', typeof userId); // Debugging

            // Validate user and balance
            const user = await UserRepository.findUserById(conn, userId);

            console.log('User found:', user); // Debugging
            
            if (!user) {
                throw new Error('User not found');
            }

            // Cek highest bid saat ini
            const highestBid = await AuctionBidRepository.findHighestBidByAuctionId(conn, auctionId);

            // Hitung saldo user saat ini (perhitungkan jika user menimpa bid lamanya sendiri)
            // Jika user menimpa bid sendiri, uang lama dianggap kembali dulu
            const currentLockedAmount = (highestBid && highestBid.bidderId === userId) ? highestBid.bidAmount : 0;
            const availableBalance = user.balance + currentLockedAmount;

            if (availableBalance < bidAmount) {
                throw new Error('Insufficient balance');
            }

            // Logic refund

            // Skenario A: User menimpa bid dia sendiri
            if (highestBid && highestBid.bidderId === userId) {
                // Kembalikan dulu uang lamanya ke saldo
                await UserRepository.addBalance(conn, userId, highestBid.bidAmount);
            }
            // Skenario B: User menyalip orang lain
            else if (highestBid && highestBid.bidderId !== userId) {
                // Kembalikan uang korban yang tersalip
                await UserRepository.addBalance(conn, highestBid.bidderId, highestBid.bidAmount);
            }

            // Potong saldo user untuk bid baru
            await UserRepository.deductBalance(conn, userId, bidAmount);

            // Anti-sniping logic
            const timeLeft = auction.getTimeLeft(); 
            let newEndTime = auction.endTime;
            
            if (timeLeft < 15000) { 
                newEndTime = new Date(Date.now() + 16000); // +16 detik untuk kompensasi network delay
            }

            // Create bid record & update auction
            await AuctionBidRepository.createBid(conn, { 
                auction_id: auctionId, 
                bidder_id: userId, 
                bid_amount: bidAmount 
            });

            await AuctionRepository.updateState(conn, auctionId, bidAmount, userId, newEndTime);

            // Notify outbid user
            if (highestBid && highestBid.bidderId !== userId) {
                // Ambil info produk buat pesan notifikasi
                const product = await ProductRepository.findById(auction.productId);
                const productName = product ? product.productName : 'Barang Lelang';

                // Fire & Forget
                NotificationService.notifyOutbid(highestBid.bidderId, {
                    auction_id: auctionId,
                    product_name: productName,
                    current_price: bidAmount
                }).catch(err => console.error("Notif Error:", err));
            }

            await conn.query('COMMIT');

            return { 
                success: true, 
                newPrice: bidAmount, 
                newEndTime 
            };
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
            const auctions = await AuctionRepository.findAllByStatusPaginated(conn, status, limit, offset, search);
            const total = await AuctionRepository.countByStatus(conn, status, search);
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
            const auction = await AuctionRepository.findByIdWithDetails(conn, id);
            const bids = await AuctionBidRepository.findBidsByAuctionId(conn, id);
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
            const auction = await AuctionRepository.findByIdWithLock(conn, auctionId);

            if (!auction) {
                throw new Error('Auction not found');
            }

            const product = await ProductRepository.findById(auction.productId);
            
            if (!product) throw new Error('Product not found');
            if (product.sellerId !== sellerId) {
                throw new Error('You are not authorized to stop this auction');
            }

            if (auction.status !== 'active') {
                throw new Error('Only active auctions can be stopped');
            }

            const highestBid = await AuctionBidRepository.findHighestBidByAuctionId(conn, auctionId);

            if (!highestBid || !highestBid.bidderId) {
                throw new Error('Cannot stop auction without any bids');
            }

            // Close auction with winner
            await AuctionRepository.closeAuction(conn, auctionId, highestBid.bidderId);

            // Get product's store_id for order creation
            const auctionData = {
                product_id: auction.productId,
                quantity: auction.quantity,
                current_price: highestBid.bidAmount,
                store_id: product.storeId
            };

            // Create order for winner
            const OrdersRepository = (await import('../repository/orderRepository.js')).default;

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
            const auction = await AuctionRepository.findByIdWithLock(conn, auctionId);
            if (!auction) throw new Error('Auction not found');

            // Cek kepemilikan
            const product = await ProductRepository.findById(auction.productId);
            if (!product) throw new Error('Product not found');
            if (product.sellerId !== sellerId) {
                throw new Error('You are not authorized to cancel this auction');
            }

            if (auction.status !== 'active' && auction.status !== 'scheduled') {
                throw new Error('Only active or scheduled auctions can be cancelled');
            }
            
            const highestBid = await AuctionBidRepository.findHighestBidByAuctionId(conn, auctionId);
            let refundedCount = 0;

            if (highestBid && highestBid.bidderId) {
                // Refund saldo ke highest bidder
                await UserRepository.addBalance(conn, highestBid.bidderId, highestBid.bidAmount);
                refundedCount = 1;
            }

            // Cancel auction state
            await AuctionRepository.cancelAuction(conn, auctionId);

            await conn.query('COMMIT');

            return {
                success: true,
                message: `Auction cancelled. Refunded to highest bidder.`,
                auction: { auctionId, status: 'cancelled', refundedBidders: refundedCount }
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
            if (!product_id || !starting_price || !min_increment || !start_time || !end_time) {
                throw new Error('Missing required fields');
            }

            const startDate = new Date(start_time);
            const now = new Date();
            if (startDate <= now) {
                throw new Error('Start time must be in the future');
            }

            const endDate = new Date(end_time);
            if (endDate <= startDate) {
                throw new Error('End time must be after start time');
            }

            // Validasi product dan ambil store_id
            const product = await ProductRepository.findById(product_id);
            if (!product) {
                throw new Error('Product not found');
            }

            // Cek apakah ada auction yang overlap dari store yang sama
            const overlappingAuctions = await AuctionRepository.findOverlappingAuctions(
                conn,
                product.storeId,
                start_time,
                end_time
            );

            if (overlappingAuctions.length > 0) {
                const overlappingAuction = overlappingAuctions[0];
                throw new Error(
                    `Cannot create auction. Your store already has an ${overlappingAuction.status} auction (${overlappingAuction.product_name}) scheduled from ${new Date(overlappingAuction.start_time).toLocaleString()} to ${new Date(overlappingAuction.end_time).toLocaleString()}. Please choose a different time slot.`
                );
            }

            const newAuction = await AuctionRepository.create(conn, {
                product_id,
                starting_price,
                current_price: starting_price,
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