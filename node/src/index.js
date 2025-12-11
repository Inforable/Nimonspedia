import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// ES6 module workaround for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import routes
import adminRoute from './route/adminRoutes.js';
import auctionRoute from './route/auctionRoutes.js';
import notificationRoute from './route/notificationRoute.js';
import auctionWorkerService from './service/auctionWorkerService.js';
import auctionSocketHandler from './socket/auctionSocketHandler.js';

// Import chat modules (using dynamic import for CommonJS modules)
let chatRoutes, chatHandlers, socketAuthMiddleware;

// Import chat modules (using dynamic import for CommonJS modules)
let pushRoutes;

// Load CommonJS modules dynamically
async function loadChatModules() {
  const chatRoutesModule = await import(path.join(__dirname, 'routes', 'chatRoutes.js'));
  const chatHandlersModule = await import(path.join(__dirname, 'socket', 'chatHandlers.js'));
  const socketAuthModule = await import(path.join(__dirname, 'middleware', 'socketAuth.js'));
  const pushRoutesModule = await import(path.join(__dirname, 'routes', 'pushRoutes.js'));

  chatRoutes = chatRoutesModule.default;
  chatHandlers = chatHandlersModule;
  socketAuthMiddleware = socketAuthModule.default;
  pushRoutes = pushRoutesModule.default;
}

// Load environment variables from .env file in project root
dotenv.config({ path: path.join(__dirname, '../.env') });

const app = express();
const httpServer = createServer(app);

// Setup Socket.io with authentication
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling']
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
app.use(express.urlencoded({ extended: true }));

// Serve static files (for uploaded images)
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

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

// Admin routes
app.use('/admin', adminRoute);

// Initialize chat functionality
async function initializeChatFeature() {
  try {
    await loadChatModules();

    // Chat API routes
    app.use('/chat', chatRoutes);
    console.log('✓ Chat REST API routes loaded');

    // Push notification API routes
    app.use('/push', pushRoutes);
    console.log('✓ Push notification API routes loaded');

    // Setup Socket.io authentication middleware
    io.use(socketAuthMiddleware);
    console.log('✓ Socket.io authentication middleware loaded');

    // Setup WebSocket event handlers
    io.on('connection', (socket) => {
      console.log('User connected to WebSocket:', socket.id, '-', socket.user?.email);

      // Setup chat event handlers
      chatHandlers.setupChatHandlers(io, socket);

      socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
      });
    });
app.use('/auctions', auctionRoute);
app.use('/notifications', notificationRoute);

// Initialize Socket.IO with auction handler
auctionSocketHandler(io);

// Inject Socket.IO to auction worker service and start
auctionWorkerService.setIO(io);
auctionWorkerService.start();

    console.log('✓ Chat WebSocket handlers loaded');
    console.log('✓ Chat feature fully initialized');

  } catch (error) {
    console.error('Error initializing chat feature:', error);
    console.error('Chat feature will not be available');
  }
}

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, async () => {
  console.log(`Node.js Service berjalan di port ${PORT}`);
  console.log('Initializing chat feature...');
  await initializeChatFeature();
  console.log(`Socket.IO ready for connections`);
});