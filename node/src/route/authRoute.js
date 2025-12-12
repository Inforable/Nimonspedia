import express from 'express';
import verifyUser from '../middleware/authMiddleware.js';

const router = express.Router();

// Endpoint untuk validate session
router.get('/validate-session', verifyUser, (req, res) => {
    try {
        if (req.user) {
            return res.json({
                success: true,
                user: {
                    user_id: req.user.id || req.user.user_id,
                    id: req.user.id || req.user.user_id,
                    email: req.user.email,
                    name: req.user.name,
                    role: req.user.role,
                    balance: req.user.balance
                }
            });
        } else {
            return res.status(401).json({
                success: false,
                message: 'No active session'
            });
        }
    } catch (error) {
        console.error('[Auth Route] Validate session error:', error);
        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

export default router;
