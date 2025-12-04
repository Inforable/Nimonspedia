import AdminService from "../service/adminService.js";

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validasi input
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
        if (error.message === 'Admin tidak ditemukan') {
            return res.status(404).json({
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