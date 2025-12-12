import AdminService from "../service/adminService.js";
import { sanitizeData } from "../util/sanitizer.js";

class AdminController {
    async login(req, res) {
        try {
            const { email, password } = sanitizeData(req.body);

            console.log('Admin Login Attempt');
            console.log('Email:', email);
            console.log('Password received:', password ? 'Yes' : 'No');
            console.log('Password length:', password ? password.length : 0);

            if (!email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Email dan password harus diisi'
                });
            }

            const result = await AdminService.login(email, password);

            return res.status(200).json({
                success: true,
                message: 'Login berhasil',
                data: result
            });

        } catch (error) {
            if (error.message === 'Email atau password salah') {
                return res.status(401).json({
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
    }
}

export default new AdminController();