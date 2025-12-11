import AdminService from "../service/adminService.js";
import { sanitizeData } from "../util/sanitizer.js";

export const login = async (req, res) => {
    try {
        // Santitize Input
        const { email, password } = sanitizeData(req.body);

        // Validasi Input Kosong
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email dan password harus diisi'
            });
        }

        const result = await AdminService.login(email, password);

        // Response Sukses
        return res.status(200).json({
            success: true,
            message: 'Login berhasil',
            data: result
        });

    } catch (error) {
        if (error.message === 'Email atau password salah') {
            return res.status(401).json({ // 401 Unauthorized
                success: false,
                message: error.message
            });
        }

        console.error('Login Admin Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        });
    }
};