import express from 'express';
import { login } from '../controller/adminController.js';

const router = express.Router();

// Route untuk login admin
router.post('/login', login);

export default router;