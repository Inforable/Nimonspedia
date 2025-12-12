import express from 'express';
import FeatureFlagController from '../controller/featureFlagController.js';
import verifyUser, { verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Route untuk mendapatkan feature flags user yang sedang login (accessible by all logged-in users)
router.get('/me', verifyUser, FeatureFlagController.getMyFlags);

export default router;
