import express from 'express';
import { login } from '../controller/adminController.js';
import { getUsers } from '../controller/userController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Route untuk login admin
router.post('/login', login);

// Route untuk verifikasi admin
router.get('/users', verifyAdmin, getUsers);

export default router;