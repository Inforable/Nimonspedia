import AuctionService from '../service/auctionService.js';
import axios from 'axios';

const auctionHandler = (io) => {
    // Autentikasi via PHP Session
    io.use(async (socket, next) => {
        try {
            const cookieHeader = socket.request.headers.cookie;
            
            // If no cookies, allow connection with guest user
            if (!cookieHeader) {
                socket.user = {
                    id: null,
                    email: 'guest',
                    name: 'Guest User',
                    role: 'guest',
                    balance: 0
                };
                return next();
            }

            // Validate session with PHP backend
            try {
                // Use nginx service name in Docker, fallback to localhost for local dev
                const phpUrl = process.env.PHP_URL || 'http://nginx/api/validate-session';
                const response = await axios.get(phpUrl, {
                    headers: {
                        'Cookie': cookieHeader
                    },
                    withCredentials: true,
                    timeout: 3000
                });

                if (response.data.success && response.data.user) {
                    const userData = response.data.user;
                    socket.user = {
                        id: userData.user_id,
                        email: userData.user_email,
                        name: userData.user_name,
                        role: userData.user_role.toLowerCase(), // Convert 'BUYER' to 'buyer'
                        balance: userData.user_balance || 0
                    };
                    console.log(` Authenticated user: ${socket.user.name} (ID: ${socket.user.id})`);
                    return next();
                } else {
                    // Session invalid, allow as guest
                    socket.user = {
                        id: null,
                        email: 'guest',
                        name: 'Guest User',
                        role: 'guest',
                        balance: 0
                    };
                    return next();
                }

            } catch (phpError) {
                // If PHP session validation fails, allow as guest
                console.log('PHP session validation failed, allowing as guest:', phpError.message);
                socket.user = {
                    id: null,
                    email: 'guest',
                    name: 'Guest User',
                    role: 'guest',
                    balance: 0
                };
                return next();
            }

        } catch (err) {
            console.error('Auth error:', err);
            next(new Error("Internal Server Error"));
        }
    });

    // Event Handler
    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.user.name} (${socket.id})`);

        // Join Room Lelang
        // Client: socket.emit('join_auction', auctionId);
        socket.on('join_auction', (auctionId) => {
            const roomName = `auction_${auctionId}`;
            socket.join(roomName);
            console.log(`User ${socket.user.id} joined room: ${roomName}`);
        });

        // Leave Room Lelang
        socket.on('leave_auction', (auctionId) => {
            const roomName = `auction_${auctionId}`;
            socket.leave(roomName);
        });

        // Place Bid (Event Utama)
        socket.on('place_bid', async (payload) => {
            const { auctionId, bidAmount } = payload;
            const roomName = `auction_${auctionId}`;

            console.log('Bid received:', { auctionId, bidAmount, user: socket.user });

            try {
                // Validate user is authenticated
                if (!socket.user || !socket.user.id || socket.user.role === 'guest') {
                    throw new Error('Authentication required. Please login first.');
                }

                console.log('Processing bid:', { auctionId, userId: socket.user.id, bidAmount });

                const result = await AuctionService.placeBid(
                    auctionId, 
                    socket.user.id, 
                    bidAmount
                );

                console.log('Bid successful:', result);

                // Jika sukses, BROADCAST ke SEMUA orang di room (termasuk pengirim)
                io.to(roomName).emit('bid_update', {
                    auction_id: auctionId,
                    new_price: result.newPrice,
                    winner_id: socket.user.id,
                    winner_name: socket.user.name,
                    new_end_time: result.newEndTime, // PENTING: Untuk reset timer 15 detik
                });

                // Opsional: Kirim notifikasi sukses personal ke pengirim saja
                socket.emit('bid_success', { message: 'Bid placed successfully' });

            } catch (error) {
                // Jika gagal (Saldo kurang / Telat), kirim error HANYA ke pengirim
                console.error("Bid Error:", error.message);
                socket.emit('bid_error', { 
                    message: error.message 
                });
            }
        });

        socket.on('disconnect', () => {
            console.log('User disconnected');
        });
    });
};

export default auctionHandler;