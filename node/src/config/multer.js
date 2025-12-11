import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const currentFileUrl = import.meta.url;
const currentDir = path.dirname(fileURLToPath(currentFileUrl));

// Menentukan root path proyek (misal 3 level ke atas dari routes/chatRoutes)
const projectRoot = path.join(currentDir, '..', '..', '..');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Path absolut ke /uploads/chat di root proyek
        const uploadDir = path.join(projectRoot, 'uploads', 'chat'); 

        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'chat-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const chatUploadMiddleware = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: function (req, file, cb) {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(null, false, new Error('Only image files are allowed!')); 
        }
    }
});

export default chatUploadMiddleware;