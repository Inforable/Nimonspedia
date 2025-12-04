import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import AdminRepository from '../repository/adminRepository.js';

class AdminService {
    static async login(email, password) {
        const admin = await AdminRepository.findByEmail(email);

        if (!admin) {
            throw new Error('Admin tidak ditemukan');
        }

        // Verifikasi password
        const isMatch = await bcrypt.compare(password, admin.password);

        if (!isMatch) {
            throw new Error('Password salah');
        }

        // Generate JWT Token
        const token = jwt.sign(
            {
                id: admin.user_id,
                role: admin.role,
                email: admin.email
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        return {
            token,
            user: {
                id: admin.user_id,
                name: admin.name,
                email: admin.email,
                role: admin.role
            }
        };
    }
}

export default AdminService;