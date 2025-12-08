import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';

import adminRoute from './route/adminRoute.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);

// Setup Socket.io
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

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

// Route Test
app.get('/', (req, res) => {
  res.send('Halo! Ini Root Node.js Service.');
});

// Route Test yang akan dipanggil via Nginx (/api/node)
app.get('/api/node', (req, res) => {
  res.json({ 
    status: 'success', 
    message: 'Koneksi ke Node.js Backend Berhasil!',
    timestamp: new Date()
  });
});

app.use('/admin', adminRoute);

// Setup WebSocket sederhana
io.on('connection', (socket) => {
  console.log('Seorang user terhubung ke WebSocket:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('User disconnect:', socket.id);
  });
});

const PORT = 3000;
httpServer.listen(PORT, () => {
  console.log(`Node.js Service berjalan di port ${PORT}`);
});