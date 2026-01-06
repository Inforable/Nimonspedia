-- Mulai Transaksi
BEGIN;

-- ====================================================================
-- 1. SEEDING USERS
-- Password Buyer: 'Buyer123!'     -> $2b$10$... (bcrypt)
-- Password Seller: 'Seller123!'   -> $2b$10$... (bcrypt)
-- Password Admin: 'Admin123!'     -> $2b$10$... (bcrypt)
-- ====================================================================
INSERT INTO "users" ("user_id", "email", "password", "role", "name", "address", "balance", "created_at") VALUES
(1, 'buyer@test.com', '$2y$10$3w8X.ZK1iGwriJwYztho/OUGidySQl/vc3CrZCYp3KgRoOeYn.Mv6', 'BUYER', 'Buyer Test', 'Jl. Pembeli No. 1', 1000000, NOW()),
(2, 'seller1@test.com', '$2y$10$xVSx5GwuEyVB2id1RPkxvuE7glUC9pI/JTZZt/KHq7RUscQhnhszq', 'SELLER', 'Seller Satu', 'Jl. Penjual No. 1A', 500000, NOW()),
(3, 'seller2@test.com', '$2y$10$xVSx5GwuEyVB2id1RPkxvuE7glUC9pI/JTZZt/KHq7RUscQhnhszq', 'SELLER', 'Seller Dua', 'Jl. Penjual No. 2B', 750000, NOW()),
(4, 'admin@nimonspedia.com', '$2b$10$YixAJLH0rXVzZ4oOSfeun.ceFU2o.vfcibaW.5FX0jsfX3ryojQGW', 'ADMIN', 'Super Admin', 'Headquarters', 0, NOW()),
(5, 'buyer2@test.com', '$2y$10$3w8X.ZK1iGwriJwYztho/OUGidySQl/vc3CrZCYp3KgRoOeYn.Mv6', 'BUYER', 'Buyer Test', 'Jl. Pembeli No. 1', 1000000, NOW()),
(6, 'seller3@test.com', '$2y$10$xVSx5GwuEyVB2id1RPkxvuE7glUC9pI/JTZZt/KHq7RUscQhnhszq', 'SELLER', 'Seller Satu', 'Jl. Penjual No. 1A', 500000, NOW()),
(7, 'seller4@test.com', '$2y$10$xVSx5GwuEyVB2id1RPkxvuE7glUC9pI/JTZZt/KHq7RUscQhnhszq', 'SELLER', 'Seller Dua', 'Jl. Penjual No. 2B', 750000, NOW()),
(8, 'buyer3@test.com', '$2y$10$3w8X.ZK1iGwriJwYztho/OUGidySQl/vc3CrZCYp3KgRoOeYn.Mv6', 'BUYER', 'Buyer Test', 'Jl. Pembeli No. 1', 1000000, NOW()),
(9, 'seller5@test.com', '$2y$10$xVSx5GwuEyVB2id1RPkxvuE7glUC9pI/JTZZt/KHq7RUscQhnhszq', 'SELLER', 'Seller Satu', 'Jl. Penjual No. 1A', 500000, NOW()),
(10, 'seller6@test.com', '$2y$10$xVSx5GwuEyVB2id1RPkxvuE7glUC9pI/JTZZt/KHq7RUscQhnhszq', 'SELLER', 'Seller Dua', 'Jl. Penjual No. 2B', 750000, NOW()),
(11, 'buyer4@test.com', '$2y$10$3w8X.ZK1iGwriJwYztho/OUGidySQl/vc3CrZCYp3KgRoOeYn.Mv6', 'BUYER', 'Buyer Test', 'Jl. Pembeli No. 1', 1000000, NOW()),
(12, 'seller7@test.com', '$2y$10$xVSx5GwuEyVB2id1RPkxvuE7glUC9pI/JTZZt/KHq7RUscQhnhszq', 'SELLER', 'Seller Satu', 'Jl. Penjual No. 1A', 500000, NOW()),
(13, 'seller8@test.com', '$2y$10$xVSx5GwuEyVB2id1RPkxvuE7glUC9pI/JTZZt/KHq7RUscQhnhszq', 'SELLER', 'Seller Dua', 'Jl. Penjual No. 2B', 750000, NOW()),
(14, 'buyer5@test.com', '$2y$10$3w8X.ZK1iGwriJwYztho/OUGidySQl/vc3CrZCYp3KgRoOeYn.Mv6', 'BUYER', 'Buyer Test', 'Jl. Pembeli No. 1', 1000000, NOW()),
(15, 'seller9@test.com', '$2y$10$xVSx5GwuEyVB2id1RPkxvuE7glUC9pI/JTZZt/KHq7RUscQhnhszq', 'SELLER', 'Seller Satu', 'Jl. Penjual No. 1A', 500000, NOW()),
(16, 'seller10@test.com', '$2y$10$xVSx5GwuEyVB2id1RPkxvuE7glUC9pI/JTZZt/KHq7RUscQhnhszq', 'SELLER', 'Seller Dua', 'Jl. Penjual No. 2B', 750000, NOW());
SELECT setval(pg_get_serial_sequence('users', 'user_id'), COALESCE(MAX(user_id) + 1, 1), false) FROM users;


-- ====================================================================
-- 2. SEEDING STORES
-- (user_id 2 = Toko 1, user_id 3 = Toko 2)
-- ====================================================================
INSERT INTO "stores" ("store_id", "user_id", "store_name", "store_description", "store_logo_path", "balance") VALUES
(1, 2, 'Toko Kerajinan Asli', 'Menjual kerajinan tangan asli dari pengrajin lokal. Kualitas terjamin.', NULL, 0),
(2, 3, 'Galeri Unik Nusantara', 'Pusat aksesoris dan dekorasi rumah unik dari seluruh nusantara.', NULL, 0);

-- Atur ulang sequence store_id
SELECT setval(pg_get_serial_sequence('stores', 'store_id'), COALESCE(MAX(store_id) + 1, 1), false) FROM stores;


-- ====================================================================
-- 3. SEEDING PRODUCTS
-- ====================================================================
INSERT INTO "products" ("product_id", "product_name", "description", "price", "stock", "store_id", "main_image_path") VALUES
(1, 'Tas Rotan Bulat', 'Tas rotan bulat selempang, cocok untuk fashion.', 150000, 50, 1, NULL),
(2, 'Topi Pantai Jerami', 'Topi jerami lebar untuk melindungi dari matahari.', 75000, 30, 1, NULL),
(3, 'Patung Kayu Elang', 'Pahatan kayu jati asli berbentuk elang gagah.', 450000, 10, 1, NULL),
(4, 'Gantungan Kunci Batik', 'Gantungan kunci kayu dengan motif batik tulis.', 15000, 100, 1, NULL),
(5, 'Taplak Meja Tenun', 'Taplak meja motif tenun ikat Sumba.', 220000, 20, 1, NULL),
(6, 'Dompet Kulit Pria', 'Dompet kulit sapi asli, jahitan tangan.', 180000, 40, 1, NULL),
(7, 'Lampu Meja Batok Kelapa', 'Lampu hias unik dari batok kelapa ukir.', 95000, 15, 1, NULL),
(8, 'Wayang Golek Mini', 'Wayang golek mini (Arjuna) untuk dekorasi.', 55000, 0, 1, NULL),
(9, 'Set Sendok Kayu', 'Set sendok dan garpu kayu jati.', 35000, 80, 1, NULL),
(10, 'Kalung Etnik Dayak', 'Kalung manik-manik khas suku Dayak.', 120000, 25, 1, NULL),
(11, 'Keranjang Anyaman Bambu', 'Keranjang serbaguna dari anyaman bambu.', 60000, 5, 1, NULL),
(12, 'Batik Tulis Cirebon', 'Kain batik tulis motif Mega Mendung.', 750000, 8, 1, NULL),
(13, 'Miniatur Rumah Gadang', 'Miniatur detail rumah adat Padang.', 300000, 12, 1, NULL),
(14, 'Cangkir Keramik Set', 'Set 2 cangkir keramik handmade.', 110000, 0, 1, NULL),
(15, 'Gelang Akar Bahar', 'Gelang kesehatan pria dari akar bahar.', 85000, 30, 1, NULL),
(16, 'Lonceng Angin Bambu', 'Lonceng angin bambu suara menenangkan.', 50000, 60, 2, NULL),
(17, 'Selendang Songket Palembang', 'Selendang mewah bahan songket.', 400000, 15, 2, NULL),
(18, 'Asbak Ukir Batu', 'Asbak rokok ukiran batu alam.', 65000, 40, 2, NULL),
(19, 'Sepatu Lukis Kanvas', 'Sepatu kanvas putih dilukis manual.', 250000, 20, 2, NULL),
(20, 'Keris Mini Hiasan', 'Keris mini (replika) untuk pajangan.', 175000, 10, 2, NULL),
(21, 'Tas Laptop Ecoprint', 'Tas laptop kain dengan motif ecoprint daun.', 320000, 18, 2, NULL),
(22, 'Noken Papua Asli', 'Tas Noken asli rajutan tangan.', 200000, 5, 2, NULL),
(23, 'Topeng Kayu Bali', 'Topeng kayu hiasan dinding khas Bali.', 130000, 30, 2, NULL),
(24, 'Piring Lidi Hias', 'Piring lidi untuk dekorasi dinding.', 45000, 50, 2, NULL),
(25, 'Tempat Tisu Anyaman Pandan', 'Kotak tisu bahan anyaman daun pandan.', 70000, 0, 2, NULL),
(26, 'Bros Kebaya Perak', 'Bros perak 925 untuk kebaya.', 350000, 22, 2, NULL),
(27, 'Lilin Aromaterapi Cengkeh', 'Lilin aromaterapi bahan alami cengkeh.', 80000, 40, 2, NULL),
(28, 'Sabuk Kulit Ukir', 'Ikat pinggang kulit dengan ukiran naga.', 210000, 15, 2, NULL),
(29, 'Pembatas Buku Kulit', 'Pembatas buku bahan kulit asli.', 25000, 100, 2, NULL),
(30, 'Blangkon Jogja', 'Blangkon motif batik Jogja.', 90000, 30, 2, NULL);
SELECT setval(pg_get_serial_sequence('products', 'product_id'), COALESCE(MAX(product_id) + 1, 1), false) FROM products;


-- ====================================================================
-- 4. SEEDING CATEGORY_ITEMS
-- ====================================================================
INSERT INTO "category_items" ("product_id", "category_id") VALUES
(1, 6), (1, 15), (1, 3), (2, 2), (2, 4), (2, 10), (3, 8), (3, 17),
(4, 1), (4, 3), (4, 17), (5, 8), (5, 13), (6, 4), (6, 6), (7, 8), (7, 1),
(8, 8), (8, 17), (9, 13), (9, 7), (10, 3), (10, 5), (10, 10), (11, 8), (11, 13),
(12, 2), (12, 4), (12, 10), (13, 8), (13, 17), (14, 8), (14, 13), (15, 3), (15, 5), (15, 17),
(16, 8), (16, 17), (16, 18), (17, 2), (17, 10), (17, 15), (18, 8), (18, 13),
(19, 2), (19, 5), (19, 14), (20, 8), (20, 17), (21, 2), (21, 3), (21, 6),
(22, 3), (22, 6), (22, 15), (23, 8), (23, 17), (24, 8), (24, 13), (25, 8), (25, 13),
(26, 3), (26, 5), (26, 10), (27, 8), (27, 13), (28, 4), (28, 6), (29, 19), (29, 17), (30, 4), (30, 10);


-- ====================================================================
-- 5. SEEDING AUCTIONS
-- Skenario: 
-- 1. Lelang Aktif (Barang: Patung Kayu - ID 3)
-- 2. Lelang Selesai (Barang: Batik Tulis - ID 12)
-- 3. Lelang Akan Datang (Barang: Keris Mini - ID 20)
-- ====================================================================
INSERT INTO "auctions" ("auction_id", "product_id", "starting_price", "current_price", "min_increment", "quantity", "start_time", "end_time", "status", "winner_id") VALUES
-- Lelang Aktif (Berakhir besok)
(1, 3, 400000, 450000, 20000, 1, NOW() - INTERVAL '1 day', NOW() + INTERVAL '1 day', 'active', NULL),
-- Lelang Selesai (Pemenang: Buyer ID 1)
(2, 12, 700000, 850000, 50000, 1, NOW() - INTERVAL '5 days', NOW() - INTERVAL '1 day', 'ended', 1),
-- Lelang Akan Datang (Mulai besok)
(3, 20, 150000, 150000, 10000, 1, NOW() + INTERVAL '1 day', NOW() + INTERVAL '3 days', 'scheduled', NULL);

-- Reset Sequence
SELECT setval(pg_get_serial_sequence('auctions', 'auction_id'), COALESCE(MAX(auction_id) + 1, 1), false) FROM auctions;

-- Seeding Bids untuk Lelang Aktif & Selesai
INSERT INTO "auction_bids" ("auction_id", "bidder_id", "bid_amount", "bid_time") VALUES
-- Bids untuk Lelang ID 1 (Aktif)
(1, 1, 420000, NOW() - INTERVAL '20 hours'),
(1, 1, 450000, NOW() - INTERVAL '1 hour'),

-- Bids untuk Lelang ID 2 (Selesai - Batik)
(2, 1, 750000, NOW() - INTERVAL '4 days'),
(2, 1, 850000, NOW() - INTERVAL '2 days');


-- ====================================================================
-- 6. SEEDING CHAT
-- Skenario: Buyer chat ke Toko 1 (User 2)
-- ====================================================================
INSERT INTO "chat_rooms" ("room_id", "store_id", "buyer_id", "last_message_at") VALUES
(1, 1, 1, NOW());

INSERT INTO "chat_messages" ("room_id", "sender_id", "message_type", "content", "is_read", "created_at") VALUES
(1, 1, 'text', 'Halo min, apakah patung kayunya ready?', TRUE, NOW() - INTERVAL '1 hour'),
(1, 2, 'text', 'Halo kak! Ready siap kirim, silakan diorder.', FALSE, NOW() - INTERVAL '50 minutes');

SELECT setval(pg_get_serial_sequence('chat_rooms', 'room_id'), COALESCE(MAX(room_id) + 1, 1), false) FROM chat_rooms;


-- ====================================================================
-- 7. SEEDING FEATURE FLAGS
-- Default: Semua fitur menyala
-- ====================================================================
INSERT INTO "user_feature_access" ("feature_name", "is_enabled", "user_id") VALUES
('auction_enabled', TRUE, NULL),
('chat_enabled', TRUE, NULL),
('checkout_enabled', TRUE, NULL);


-- ====================================================================
-- 8. MASS DATA GENERATOR (10,000 Products)
-- ====================================================================
DO $$
BEGIN
    -- hanya jalankan jika masih kurang dari 10000
    IF (SELECT COUNT(*) FROM products) < 10000 THEN
        WITH params AS (
            SELECT array_agg(store_id ORDER BY store_id) AS store_ids
            FROM stores
        ), counts AS (
            SELECT store_ids, cardinality(store_ids) AS store_count FROM params
        ), needed AS (
            SELECT (10000 - (SELECT COUNT(*) FROM products))::int AS to_add
        )
        INSERT INTO products (product_name, description, price, stock, store_id, main_image_path, created_at, updated_at)
        SELECT
            -- Generate Nama Produk Acak
            (counts.adjectives[((gs-1) % array_length(counts.adjectives,1)) + 1] || ' ' ||
             counts.materials[((gs-1) % array_length(counts.materials,1)) + 1] || ' ' ||
             counts.types[((gs-1) % array_length(counts.types,1)) + 1]) AS product_name,
            -- Generate Deskripsi
            ('Original ' || counts.materials[((gs-1) % array_length(counts.materials,1)) + 1] || ' ' || counts.types[((gs-1) % array_length(counts.types,1)) + 1] || ' crafted by Indonesian artisans.') AS description,
            -- Generate Harga & Stok Acak
            (50000 + ((gs * 37) % 450000))::integer AS price,
            (1 + ((gs * 13) % 200))::integer AS stock,
            counts.store_ids[((gs-1) % counts.store_count) + 1]::int AS store_id,
            NULL AS main_image_path,
            NOW() AS created_at,
            NOW() AS updated_at
        FROM (
            SELECT store_ids, store_count,
                   ARRAY['Vintage','Handmade','Classic','Modern','Artisanal','Premium','Eco','Traditional','Elegant','Minimalist']::text[] AS adjectives,
                   ARRAY['Rotan','Batik','Kayu','Kulit','Kain','Keramik','Kanvas','Bambu','Perak','Anyaman']::text[] AS materials,
                   ARRAY['Bag','Hat','Statue','Keychain','Table Cloth','Wallet','Lamp','Wayang','Cutlery Set','Necklace','Basket','Batik Cloth','Miniature','Mug Set','Bracelet','Wind Chime','Shawl','Ashtray','Shoes','Keris','Laptop Bag','Noken','Mask','Plate','Tissue Box','Bros','Candle','Belt','Bookmark','Blangkon']::text[] AS types
            FROM counts
        ) AS counts, needed, generate_series(1, (SELECT to_add FROM needed)) AS gs;

        PERFORM setval(pg_get_serial_sequence('products','product_id'), (SELECT COALESCE(MAX(product_id),1) FROM products));
    END IF;
END
$$;

COMMIT;