BEGIN;

-- ENUM
CREATE TYPE user_role AS ENUM ('BUYER', 'SELLER', 'ADMIN');
CREATE TYPE order_status AS ENUM ('waiting_approval', 'approved', 'rejected', 'on_delivery', 'received');
CREATE TYPE auction_status AS ENUM ('scheduled', 'active', 'ended', 'cancelled');
CREATE TYPE message_type AS ENUM ('text', 'image', 'item_preview');
CREATE TYPE feature_name_enum AS ENUM ('checkout_enabled', 'chat_enabled', 'auction_enabled');

-- Trigger untuk updated_at
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = CURRENT_TIMESTAMP;
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Users Table
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role user_role NOT NULL,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(255) NOT NULL,
    balance INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER trigger_update_timestamp_users
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE PROCEDURE update_timestamp();

-- Stores Table
CREATE TABLE stores (
    store_id SERIAL PRIMARY KEY,
    user_id INT UNIQUE NOT NULL,
    store_name VARCHAR(255) UNIQUE NOT NULL,
    store_description VARCHAR(255),
    store_logo_path VARCHAR(255),
    balance INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
CREATE TRIGGER trigger_update_timestamp_stores
BEFORE UPDATE ON stores
FOR EACH ROW
EXECUTE PROCEDURE update_timestamp();

-- Products Table
CREATE TABLE products (
    product_id SERIAL PRIMARY KEY,
    store_id INT NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    description TEXT,
    price INT NOT NULL,
    stock INT NOT NULL,
    main_image_path VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP DEFAULT NULL,
    FOREIGN KEY (store_id) REFERENCES stores(store_id) ON DELETE CASCADE
);
CREATE TRIGGER trigger_update_timestamp_products
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE PROCEDURE update_timestamp();

-- Cart_Items Table
CREATE TABLE cart_items (
    cart_item_id SERIAL PRIMARY KEY,
    buyer_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (buyer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);
CREATE TRIGGER trigger_update_timestamp_cart_items
BEFORE UPDATE ON cart_items
FOR EACH ROW
EXECUTE PROCEDURE update_timestamp();

-- Categories Table
CREATE TABLE categories (
    category_id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL
);

-- Category_Items Table
CREATE TABLE category_items (
    category_id INT NOT NULL,
    product_id INT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

-- Orders Table
CREATE TABLE orders (
    order_id SERIAL PRIMARY KEY,
    buyer_id INT NOT NULL,
    store_id INT NOT NULL,
    total_price INT NOT NULL,
    shipping_address VARCHAR(255) NOT NULL,
    status order_status DEFAULT 'waiting_approval',
    reject_reason TEXT,
    confirmed_at TIMESTAMP,
    delivery_time TIMESTAMP,
    received_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (buyer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (store_id) REFERENCES stores(store_id) ON DELETE CASCADE
);

-- Order_Items Table
CREATE TABLE order_items (
    order_item_id SERIAL PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    price_at_order INT NOT NULL,
    subtotal INT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE RESTRICT
);

-- Auctions Table
CREATE TABLE auctions (
    auction_id SERIAL PRIMARY KEY,
    product_id INT NOT NULL,
    starting_price INT NOT NULL,
    current_price INT NOT NULL,
    min_increment INT NOT NULL,
    quantity INT NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    status auction_status DEFAULT 'scheduled',
    winner_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    FOREIGN KEY (winner_id) REFERENCES users(user_id)
);

-- Auction_Bids Table
CREATE TABLE auction_bids (
    bid_id SERIAL PRIMARY KEY,
    auction_id INT NOT NULL,
    bidder_id INT NOT NULL,
    bid_amount INT NOT NULL,
    bid_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (auction_id) REFERENCES auctions(auction_id) ON DELETE CASCADE,
    FOREIGN KEY (bidder_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Chat_Room Table
CREATE TABLE chat_rooms (
    room_id SERIAL PRIMARY KEY,
    store_id INT NOT NULL,
    buyer_id INT NOT NULL,
    last_message_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (store_id) REFERENCES stores(store_id) ON DELETE CASCADE,
    FOREIGN KEY (buyer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE(store_id, buyer_id)
);

-- Chat_Messages Table
CREATE TABLE chat_messages (
    message_id SERIAL PRIMARY KEY,
    room_id INT NOT NULL,
    sender_id INT NOT NULL,
    message_type message_type DEFAULT 'text',
    content TEXT,
    product_id INT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES chat_rooms(room_id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE SET NULL
);

-- Push_Subscriptions Table
CREATE TABLE push_subscriptions (
    subscription_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL,
    endpoint TEXT NOT NULL,
    p256dh_key TEXT NOT NULL,
    auth_key TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Push_Preferences Table
CREATE TABLE push_preferences (
    user_id INT PRIMARY KEY,
    chat_enabled BOOLEAN DEFAULT TRUE,
    auction_enabled BOOLEAN DEFAULT TRUE,
    order_enabled BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- User_Features_Access Table
CREATE TABLE user_feature_access (
    access_id SERIAL PRIMARY KEY,
    user_id INT,
    feature_name feature_name_enum NOT NULL,
    is_enabled BOOLEAN DEFAULT TRUE,
    reason TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Migration: Add Sessions Table for WebSocket Authentication
CREATE TABLE IF NOT EXISTS sessions (
    session_id VARCHAR(255) PRIMARY KEY,
    user_id INT NOT NULL,
    session_data TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires TIMESTAMP NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Create index on user_id for faster lookups
CREATE INDEX idx_sessions_user_id ON sessions(user_id);

-- Create index on expires for cleanup queries
CREATE INDEX idx_sessions_expires ON sessions(expires);

-- Optional: Function to cleanup expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
    DELETE FROM sessions WHERE expires < NOW();
END;
$$ LANGUAGE plpgsql;

-- SELECT cleanup_expired_sessions();

-- 1. Add search_cache column to products for performance
ALTER TABLE products
ADD COLUMN IF NOT EXISTS search_cache TEXT,
ADD COLUMN IF NOT EXISTS search_keywords TEXT,
ADD COLUMN IF NOT EXISTS brand_extracted VARCHAR(100);

-- 2. Create text search indexes for advanced search (PostgreSQL uses GIN indexes)
CREATE INDEX IF NOT EXISTS idx_product_name_search ON products USING GIN (to_tsvector('english', product_name));
CREATE INDEX IF NOT EXISTS idx_description_search ON products USING GIN (to_tsvector('english', description));
CREATE INDEX IF NOT EXISTS idx_search_cache_search ON products USING GIN (to_tsvector('english', COALESCE(search_cache, '')));

-- 3. Create ENUM type for keyword_source
DO $$ BEGIN
    CREATE TYPE keyword_source_type AS ENUM ('name', 'description', 'category', 'auto');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 4. Create product_search_keywords table (auto-populated)
CREATE TABLE IF NOT EXISTS product_search_keywords (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL,
    keyword VARCHAR(255) NOT NULL,
    keyword_source keyword_source_type DEFAULT 'auto',
    frequency INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    UNIQUE (product_id, keyword)
);

-- 5. Create indexes for keyword search
CREATE INDEX IF NOT EXISTS idx_keyword ON product_search_keywords (keyword);
CREATE INDEX IF NOT EXISTS idx_product_keyword ON product_search_keywords (product_id, keyword);
CREATE INDEX IF NOT EXISTS idx_keyword_search ON product_search_keywords USING GIN (to_tsvector('english', keyword));

-- 6. Create trigger for updated_at (PostgreSQL doesn't have ON UPDATE CURRENT_TIMESTAMP)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_product_search_keywords_updated_at ON product_search_keywords;
CREATE TRIGGER update_product_search_keywords_updated_at
    BEFORE UPDATE ON product_search_keywords
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 7. Create search_log table for learning user patterns
CREATE TABLE IF NOT EXISTS search_log (
    log_id SERIAL PRIMARY KEY,
    search_query VARCHAR(255) NOT NULL,
    results_count INTEGER DEFAULT 0,
    user_id INTEGER NULL,
    clicked_product_id INTEGER NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Create indexes for search_log
CREATE INDEX IF NOT EXISTS idx_search_query ON search_log (search_query);
CREATE INDEX IF NOT EXISTS idx_created_at ON search_log (created_at);

-- 9. Index for category filtering (JOIN optimization)
CREATE INDEX IF NOT EXISTS idx_category_items_category_id ON category_items(category_id);
CREATE INDEX IF NOT EXISTS idx_category_items_product_id ON category_items(product_id);
CREATE INDEX IF NOT EXISTS idx_category_items_lookup ON category_items(product_id, category_id);

-- 10. Index for price range filtering
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price) WHERE deleted_at IS NULL;

-- 11. Composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_products_active ON products(deleted_at, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_price_range ON products(price, created_at DESC) WHERE deleted_at IS NULL;

-- 12. Index for store_id lookup optimization
CREATE INDEX IF NOT EXISTS idx_products_store_id_active ON products(store_id) WHERE deleted_at IS NULL;

-- 13. Index for sorting by name (case-insensitive)
CREATE INDEX IF NOT EXISTS idx_products_name_lower ON products(LOWER(product_name)) WHERE deleted_at IS NULL;

-- 14. Index for stock availability
CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock) WHERE deleted_at IS NULL AND stock > 0;

-- 15. Composite index for category + price (common filter combination)
CREATE INDEX IF NOT EXISTS idx_category_items_category_product ON category_items(category_id, product_id);

COMMIT;