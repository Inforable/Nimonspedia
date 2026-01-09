BEGIN;

-- Seed Categories
INSERT INTO categories (category_id, name) VALUES 
(1, 'Elektronik'),
(2, 'Fashion Pria'),
(3, 'Fashion Wanita'),
(4, 'Handphone & Tablet'),
(5, 'Komputer & Laptop'),
(6, 'Makanan & Minuman'),
(7, 'Hobi & Koleksi'),
(8, 'Rumah Tangga'),
(9, 'Otomotif'),
(10, 'Kesehatan & Kecantikan')
ON CONFLICT (category_id) DO NOTHING;

SELECT setval('categories_category_id_seq', (SELECT MAX(category_id) FROM categories));

-- Seed Users
INSERT INTO users (user_id, email, password, role, name, address, balance, created_at) VALUES
(1, 'buyer@test.com', '$2y$12$yndCyIL2wsDIILeHItKxB.Rv5K7nJnhRRPkcsoJQoEXH2azfySXXK', 'BUYER', 'Buyer Test', 'Jl. Pembeli No. 1', 1000000, NOW()),
(2, 'seller1@test.com', '$2y$12$q5BEf41YGP/JL7dVJWMP9OsPmicumqVOJ2wapP0geN0RxoIRt3XYa', 'SELLER', 'Seller Satu', 'Jl. Penjual No. 1A', 0, NOW()),
(3, 'seller2@test.com', '$2y$12$q5BEf41YGP/JL7dVJWMP9OsPmicumqVOJ2wapP0geN0RxoIRt3XYa', 'SELLER', 'Seller Dua', 'Jl. Penjual No. 2B', 0, NOW()),
(4, 'seller3@test.com', '$2y$12$q5BEf41YGP/JL7dVJWMP9OsPmicumqVOJ2wapP0geN0RxoIRt3XYa', 'SELLER', 'Seller Tiga', 'Jl. Penjual No. 3C', 0, NOW()),
(5, 'seller4@test.com', '$2y$12$q5BEf41YGP/JL7dVJWMP9OsPmicumqVOJ2wapP0geN0RxoIRt3XYa', 'SELLER', 'Seller Empat', 'Jl. Penjual No. 4D', 0, NOW()),
(6, 'seller5@test.com', '$2y$12$q5BEf41YGP/JL7dVJWMP9OsPmicumqVOJ2wapP0geN0RxoIRt3XYa', 'SELLER', 'Seller Lima', 'Jl. Penjual No. 5E', 0, NOW()),
(7, 'admin@nimonspedia.com', '$2b$10$YixAJLH0rXVzZ4oOSfeun.ceFU2o.vfcibaW.5FX0jsfX3ryojQGW', 'ADMIN', 'Super Admin', 'Headquarters', 0, NOW())
ON CONFLICT (user_id) DO NOTHING;

SELECT setval('users_user_id_seq', (SELECT MAX(user_id) FROM users));

-- Seed Stores
INSERT INTO stores (store_id, user_id, store_name, store_description, store_logo_path) VALUES
(1, 2, 'Toko Satu Jaya', 'Menjual barang seller satu', 'logo1.jpg'),
(2, 3, 'Toko Dua Makmur', 'Menjual barang seller dua', 'logo2.jpg'),
(3, 5, 'Toko Tiga Roda', 'Menjual barang seller tiga', 'logo3.jpg'),
(4, 6, 'Toko Empat Sehat', 'Menjual barang seller empat', 'logo4.jpg'),
(5, 7, 'Toko Lima Sempurna', 'Menjual barang seller lima', 'logo5.jpg')
ON CONFLICT (store_id) DO NOTHING;

SELECT setval('stores_store_id_seq', (SELECT MAX(store_id) FROM stores));

-- Seed Manual Products
INSERT INTO products (product_id, store_id, product_name, description, price, stock, keywords) VALUES
(1, 1, 'MacBook Pro M2 2023', 'Laptop Apple chip M2 powerfull.', 20000000, 10, 'laptop, apple, macbook, komputer'),
(2, 2, 'ASUS ROG Zephyrus', 'Laptop gaming tipis.', 25000000, 5, 'laptop, gaming, asus, rog'),
(3, 3, 'iPhone 15 Pro Max', 'Titanium body.', 23000000, 15, 'hp, handphone, apple, iphone'),
(4, 4, 'Kemeja Flannel Merah', 'Bahan katun adem.', 150000, 50, 'baju, pria, kemeja, fashion'),
(5, 5, 'Panci Anti Lengket', 'Teflon kualitas tinggi.', 250000, 20, 'dapur, masak, panci')
ON CONFLICT (product_id) DO NOTHING;

-- Mapping Images & Products
INSERT INTO product_images (product_id, image_path, is_primary) VALUES
(1, 'macbook.jpg', TRUE),
(2, 'kemeja.jpg', TRUE),
(3, 'oli.jpg', TRUE),
(4, 'granola.jpg', TRUE),
(5, 'panci.jpg', TRUE)
ON CONFLICT DO NOTHING;

-- Mapping Products & Category
INSERT INTO category_items (category_id, product_id) VALUES
(5, 1), (1, 1),
(2, 2),
(9, 3),
(6, 4),
(8, 5)
ON CONFLICT DO NOTHING;

-- Generate Random Product
INSERT INTO products (store_id, product_name, description, price, stock, keywords, created_at)
SELECT
    (floor(random() * 5) + 1)::INT, -- Random Store ID (1-5)
    
    (ARRAY['Laptop', 'Baju', 'Sepatu', 'Tas', 'Jam', 'Kamera', 'Meja', 'Kursi', 'Lampu', 'Celana'])[floor(random()*10)+1] 
    || ' ' || 
    (ARRAY['Super', 'Mewah', 'Murah', 'Original', 'Keren', 'Terbaru', 'Viral', 'Import', 'Lokal', 'Premium'])[floor(random()*10)+1]
    || ' Series ' || i,
    
    'Deskripsi produk dummy nomor ' || i,
    (floor(random() * 1000000) + 10000)::INT, 
    (floor(random() * 100) + 1)::INT, 
    'dummy, test, loadtest, produk',
    NOW() - (random() * (INTERVAL '90 days'))
FROM generate_series(6, 10005) AS i
ON CONFLICT DO NOTHING;

INSERT INTO category_items (category_id, product_id)
SELECT 
    (floor(random() * 10) + 1)::INT,
    product_id
FROM products
WHERE product_id > 5
ON CONFLICT DO NOTHING;

SELECT setval('products_product_id_seq', (SELECT MAX(product_id) FROM products));

-- Seed Orders
INSERT INTO orders (order_id, buyer_id, store_id, total_price, shipping_address, status, received_at) VALUES
(1, 1, 1, 20000000, 'Alamat Buyer Test', 'received', NOW()),
(2, 1, 2, 150000, 'Alamat Buyer Test', 'received', NOW())
ON CONFLICT (order_id) DO NOTHING;

-- Seed Reviews
INSERT INTO reviews (order_id, product_id, buyer_id, rating, comment, seller_reply) VALUES
(1, 1, 1, 5, 'Laptopnya kencang banget!', 'Terima kasih reviewnya kak!'),
(2, 2, 1, 4, 'Bahan bagus tapi pengiriman agak lama.', NULL)
ON CONFLICT (order_id) DO NOTHING;

-- Seed Auctions
INSERT INTO auctions (product_id, starting_price, current_price, min_increment, quantity, start_time, end_time, status) VALUES
(5, 50000, 50000, 10000, 1, NOW(), NOW() + INTERVAL '1 days', 'active');

SELECT setval('reviews_review_id_seq', (SELECT MAX(review_id) FROM reviews));

COMMIT;