import AuctionService from '../service/auctionService.js';
import ProductRepository from '../repository/productRepository.js'; 
import { sanitizeData } from '../util/sanitizer.js';

class AuctionController {
    /**
     * GET /api/products/:id
     * Mengambil detail produk untuk create auction page
     */
    static async getProduct(req, res) {
        try {
            const { id } = sanitizeData(req.params);
            const product = await ProductRepository.findById(id);

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: 'Produk tidak ditemukan'
                });
            }

            res.status(200).json({
                success: true,
                data: product
            });
        } catch (error) {
            console.error('Error in getProduct:', error);
            res.status(500).json({
                success: false,
                message: 'Gagal mengambil detail produk'
            });
        }
    }

    /**
     * GET /api/auctions
     * Mengambil daftar lelang dengan filter status dan pagination.
     */
    static async index(req, res) {
        try {
            const query = sanitizeData(req.query);

            // Ambil Parameter Query
            const page = parseInt(query.page) || 1;
            const limit = parseInt(query.limit) || 10;
            const status = query.status || 'active'; // Default: active
            const search = query.search || ''; // Search query for product name or store

            const result = await AuctionService.getAuctionList(status, page, limit, search);

            // Kirim Response
            res.status(200).json({
                success: true,
                data: result.auctions,
                meta: {
                    page,
                    limit,
                    status,
                    total: result.total,
                    totalPages: Math.ceil(result.total / limit)
                }
            });
        } catch (error) {
            console.error("Error in getAuctions:", error);
            res.status(500).json({
                success: false,
                message: "Gagal mengambil daftar lelang."
            });
        }
    }

    /**
     * GET /api/auctions/:id
     * Mengambil detail satu lelang beserta history bid-nya.
     */
    static async show(req, res) {
        try {
            const { id } = sanitizeData(req.params);

            const auctionDetail = await AuctionService.getAuctionDetail(id);

            // Validasi Not Found
            if (!auctionDetail || !auctionDetail.auction) {
                return res.status(404).json({
                    success: false,
                    message: "Lelang tidak ditemukan."
                });
            }

            // Kirim Response
            res.status(200).json({
                success: true,
                data: auctionDetail
            });
        } catch (error) {
            console.error(`Error in getAuctionDetail (${req.params.id}):`, error);
            res.status(500).json({
                success: false,
                message: error.message || "Terjadi kesalahan server."
            });
        }
    }

    /**
     * POST /api/auctions
     * Membuat lelang baru (Biasanya oleh Seller).
     */
    static async store(req, res) {
        try {
            const body = sanitizeData(req.body);

            // Validasi Input Dasar
            const { 
                product_id, 
                starting_price, 
                min_increment, 
                quantity, 
                start_time, 
                end_time 
            } = req.body;

            if (!product_id || !starting_price || !min_increment || !start_time || !end_time) {
                return res.status(400).json({
                    success: false,
                    message: "Data lelang tidak lengkap (product_id, price, time wajib diisi)."
                });
            }

            // Panggil Service untuk Create
            const newAuction = await AuctionService.createAuction({
                product_id,
                starting_price,
                min_increment,
                quantity,
                start_time,
                end_time
            });

            // Response Created (201)
            res.status(201).json({
                success: true,
                message: "Lelang berhasil dibuat.",
                data: newAuction
            });
        } catch (error) {
            console.error("Error creating auction:", error);
            res.status(400).json({
                success: false,
                message: error.message || "Gagal membuat lelang."
            });
        }
    }

    /**
     * POST /api/auctions/:id/stop
     * Menghentikan lelang secara manual oleh seller.
     */
    static async stopAuction(req, res) {
        try {
            const { id } = sanitizeData(req.params);

            const sellerId = req.user.id;

            if (!sellerId) {
                return res.status(401).json({ 
                    success: false, 
                    message: "Unauthorized" 
                });
            }

            const result = await AuctionService.stopAuction(id, sellerId);

            res.status(200).json({
                success: true,
                message: result.message,
                data: result.auction
            });

        } catch (error) {
            if (error.message === 'You are not authorized to stop this auction') {
                return res.status(403).json({ success: false, message: error.message });
            }

            console.error(`Error stopping auction (${req.params.id}):`, error);
            res.status(400).json({
                success: false,
                message: error.message || "Gagal menghentikan lelang."
            });
        }
    }

    /**
     * POST /api/auctions/:id/cancel
     * Membatalkan lelang secara manual oleh seller.
     */
    static async cancelAuction(req, res) {
        try {
            const { id } = sanitizeData(req.params);

            const sellerId = req.user.id;

            if (!sellerId) {
                return res.status(400).json({
                    success: false,
                    message: "Seller ID is required."
                });
            }

            const result = await AuctionService.cancelAuction(id, sellerId);

            res.status(200).json({
                success: true,
                message: result.message,
                data: result.auction
            });

        } catch (error) {
            if (error.message === 'You are not authorized to cancel this auction') {
                return res.status(403).json({ success: false, message: error.message });
            }

            console.error(`Error cancelling auction (${req.params.id}):`, error);
            res.status(400).json({
                success: false,
                message: error.message || "Gagal membatalkan lelang."
            });
        }
    }
}

export default AuctionController;