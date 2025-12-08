import express from 'express';
import { login } from '../controller/adminController.js';
import { getUsers } from '../controller/userController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';
import { getFlags, updateFlag } from '../controller/featureFlagController.js';
import { sanitize } from '../util/sanitizer.js';

const router = express.Router();

// Route untuk login admin
router.post('/login', login);

// Route untuk verifikasi admin
router.get('/users', verifyAdmin, getUsers);

// Route untuk mendapatkan fitur flags
router.get('/flags', verifyAdmin, getFlags);

// Route untuk memperbarui fitur flags
router.post('/flags', verifyAdmin, updateFlag);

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