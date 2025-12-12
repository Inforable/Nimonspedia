class User {
    constructor(data) {
        this.userId = data.user_id;
        this.email = data.email;
        this.password = data.password;
        this.role = data.role; // 'BUYER', 'SELLER', 'ADMIN'
        this.name = data.name;
        this.balance = Number(data.balance);
        this.registeredAt = new Date(data.created_at);
        
        // Feature Flags
        // Defaultnya true semua kalau belum di-set
        this.features = data.features || {
            chatEnabled: true,
            auctionEnabled: true,
            checkoutEnabled: true
        };
    }

    toJSON() {
        return {
            id: this.userId,
            user_id: this.userId, // Add user_id for backward compatibility
            email: this.email,
            role: this.role,
            name: this.name,
            balance: this.balance,
            created_at: this.registeredAt, // Add created_at for backward compatibility
            registeredAt: this.registeredAt,
            features: this.features
        };
    }
}

export default User;