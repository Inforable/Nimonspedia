import express from 'express';
import AuctionController from '../controller/auctionController.js';
import verifyUser, { verifySeller } from '../middleware/authMiddleware.js';
import { checkFeature } from '../middleware/featureFlagMiddleware.js';

const router = express.Router();

// Feature check endpoint (PUBLIC - no auth required for now)
router.get('/feature-check', async (req, res) => {
    try {
        // Default: enable auction for all
        res.json({
            success: true,
            data: {
                enabled: true,
                reason: null
            }
        });
    } catch (error) {
        console.error('Error checking auction feature:', error);
        res.status(500).json({
            success: false,
            message: 'Gagal memeriksa status fitur lelang'
        });
    }
});

// List Lelang (Guest boleh lihat)
router.get('/', AuctionController.index);

// Get Product Detail for Auction (MUST be before /:id to avoid conflict)
router.get('/products/:id', verifyUser, verifySeller, AuctionController.getProduct);

// Detail Lelang (Guest boleh lihat) - MUST be AFTER specific routes
router.get('/:id', AuctionController.show);

// Create Auction (Hanya Seller)
router.post('/', 
    verifyUser,       // Cek Login
    verifySeller,     // Cek Role Seller
    checkFeature('auction_enabled'), // Cek Feature Flag
    AuctionController.store
);

// Stop Auction (Hanya Seller)
router.post('/:id/stop', 
    verifyUser, 
    verifySeller, 
    AuctionController.stopAuction
);

// Cancel Auction (Hanya Seller)
router.post('/:id/cancel', 
    verifyUser, 
    verifySeller, 
    AuctionController.cancelAuction
);

export default router;