import express from 'express';
import AuctionController from '../controller/auctionController.js';

const router = express.Router();

// Route List: GET /api/auctions?status=active&page=1
router.get('/', AuctionController.index);

// Route Create: POST /api/auctions (Opsional, jika seller create via React)
router.post('/', AuctionController.store);

// Route Detail: GET /api/auctions/123
router.get('/:id', AuctionController.show);

// Route Stop Auction: POST /api/auctions/:id/stop
router.post('/:id/stop', AuctionController.stopAuction);

// Route Cancel Auction: POST /api/auctions/:id/cancel
router.post('/:id/cancel', AuctionController.cancelAuction);

export default router;