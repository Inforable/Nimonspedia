import express from 'express';
import { login } from '../controller/adminController.js';
import { getUsers } from '../controller/userController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';
import { getFlags, updateFlag } from '../controller/featureFlagController.js';

const router = express.Router();

// Route untuk login admin
router.post('/login', login);

// Route untuk verifikasi admin
router.get('/users', verifyAdmin, getUsers);

// Route untuk mendapatkan fitur flags
router.get('/flags', verifyAdmin, getFlags);

// Route untuk memperbarui fitur flags
router.post('/flags', verifyAdmin, updateFlag);

export default router;