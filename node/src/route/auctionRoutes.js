import express from 'express';
import AuctionController from '../controller/auctionController.js';
import verifyUser, { verifySeller } from '../middleware/authMiddleware.js';
import { checkFeature } from '../middleware/featureFlagMiddleware.js';

const router = express.Router();

// List Lelang (Guest boleh lihat)
router.get('/', AuctionController.index);

// Detail Lelang (Guest boleh lihat)
router.get('/:id', AuctionController.show);


// Get Product Detail for Auction 
router.get('/products/:id', verifyUser, verifySeller, AuctionController.getProduct);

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