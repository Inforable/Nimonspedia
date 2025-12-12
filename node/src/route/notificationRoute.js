import express from 'express';
import NotificationController from '../controller/notificationController.js'; 
import verifyUser from '../middleware/authMiddleware.js';

const router = express.Router();

// 1. GET /api/notifications/public-key
router.get('/public-key', NotificationController.getPublicKey);

// 2. POST /api/notifications/subscribe
router.post('/subscribe', verifyUser, NotificationController.subscribe);

// 3. DELETE /api/notifications/unsubscribe (Menggunakan DELETE sesuai RESTful)
router.delete('/unsubscribe', verifyUser, NotificationController.unsubscribe);

// 4. GET /api/notifications/subscriptions
router.get('/subscriptions', verifyUser, NotificationController.getSubscriptions);

// 5. POST /api/notifications/test
router.post('/test', verifyUser, NotificationController.sendTestNotification);

// 6. GET /api/notifications/preferences
router.get('/preferences', verifyUser, NotificationController.getPreferences);

// 7. PUT /api/notifications/preferences
router.put('/preferences', verifyUser, NotificationController.updatePreferences);

// 8. POST /api/notifications/preferences (alias for PUT)
router.post('/preferences', verifyUser, NotificationController.updatePreferences);

// 9. POST /api/notifications/send (Internal API untuk PHP service)
router.post('/send', NotificationController.sendNotification);

export default router;