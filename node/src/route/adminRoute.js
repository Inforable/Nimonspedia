import express from 'express';
import AdminController from '../controller/adminController.js'; 
import UserController from '../controller/userController.js';
import FeatureFlagController from '../controller/featureFlagController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';
import { sanitize } from '../util/sanitizer.js';

const router = express.Router();

// Route untuk login admin
router.post('/login', AdminController.login);

// Route untuk verifikasi admin
router.get('/users', verifyAdmin, UserController.getUsers);

// Route untuk mendapatkan fitur flags current user
router.get('/flags/me', verifyAdmin, FeatureFlagController.getMyFlags);

// Route untuk mendapatkan fitur flags
router.get('/flags', verifyAdmin, FeatureFlagController.getFlags);

// Route untuk memperbarui fitur flags
router.post('/flags', verifyAdmin, FeatureFlagController.updateFlag);

router.post('/test-xss', (req, res) => {
    const inputKotor = req.body.text;
    const inputBersih = sanitize(inputKotor);

    console.log("Input Asli:", inputKotor);
    console.log("Hasil Sanitasi:", inputBersih);

    res.json({
        success: true,
        original: inputKotor,
        clean: inputBersih,
        message: inputKotor === inputBersih ? "Aman (Tidak ada script)" : "Berhasil disanitasi!"
    });
});

export default router;