import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import AdminRepository from '../repository/adminRepository.js';

class AdminService {
    async login(email, password) {
        // Cari user berdasarkan email
        const admin = await AdminRepository.findByEmail(email);

        // Pastikan user ada dan role-nya 'ADMIN'
        if (!admin || admin.role !== 'ADMIN') {
            throw new Error('Email atau password salah'); 
        }

        // Verifikasi password
        const isMatch = await bcrypt.compare(password, admin.password);

        if (!isMatch) {
            throw new Error('Email atau password salah');
        }

        // Generate JWT Token
        const token = jwt.sign(
            {
                id: admin.user_id,
                role: admin.role,
                email: admin.email
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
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

export default new AdminService();