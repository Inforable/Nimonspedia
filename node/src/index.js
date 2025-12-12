import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import adminRoute from './route/adminRoute.js';
import auctionRoute from './route/auctionRoute.js';
import chatRoute from './route/chatRoute.js';
import notificationRoute from './route/notificationRoute.js';
import flagRoute from './route/flagRoute.js';
import authRoute from './route/authRoute.js';
import auctionWorkerService from './service/auctionWorkerService.js';
import auctionSocketHandler from './socket/auctionSocketHandler.js';
import socketAuthMiddleware from './middleware/socketAuthMiddleware.js';
import { setupChatHandlers } from './socket/chatSocketHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

// Setup server
const app = express();
const httpServer = createServer(app);

// Setup CORS
app.use(cors({
    origin: [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8080",
        "http://127.0.0.1:8080" 
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true
}));
app.options(/.*/, cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (untuk gambar yang di-upload)
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

// Setup Socket.IO
const io = new Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
        credentials: true
    },
    transports: ['websocket', 'polling']
});

// Pasang middleware autentikasi Socket.io
io.use(socketAuthMiddleware);
console.log('✓ Socket.io authentication middleware loaded');

// Route Test
app.get('/', (req, res) => res.send('Halo! Ini Root Node.js Service.'));

// Route Test yang akan dipanggil via Nginx (/api/node)
app.get('/api/node', (req, res) => {
    res.json({ status: 'success', message: 'Koneksi ke Node.js Backend Berhasil!', timestamp: new Date() });
});

app.use('/admin', adminRoute);
app.use('/auctions', auctionRoute);
app.use('/notifications', notificationRoute);
app.use('/push', notificationRoute); // Alias for backward compatibility
app.use('/chat', chatRoute);
app.use('/flags', flagRoute);
app.use('/auth', authRoute);

// Initialize Socket.IO Handlers

// Setup Auction Handler
auctionSocketHandler(io);

// Setup Chat Handler
io.on('connection', (socket) => {
    console.log('User connected to WebSocket:', socket.id, '-', socket.user?.email || 'Guest');

    // Setup chat event handlers (Menggunakan instance io dan socket)
    setupChatHandlers(io, socket);

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

console.log('All WebSocket handlers loaded');


// Start Background Services

// Inject Socket.IO ke Auction Worker Service dan mulai
auctionWorkerService.setIO(io);
auctionWorkerService.start();
console.log('Auction Worker Service started');


// Start Server
const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, () => {
    console.log(`Node.js Service berjalan di port ${PORT}`);
    console.log(`Socket.IO ready for connections`);
});