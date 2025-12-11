import express from 'express';
import FeatureFlagController from '../controller/featureFlagController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Route untuk mendapatkan feature flags user yang sedang login
router.get('/me', verifyAdmin, FeatureFlagController.getMyFlags);

export default router;
