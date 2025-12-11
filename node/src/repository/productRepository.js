import pool from '../config/database.js';
import Product from '../model/product.js';

class ProductsRepository {
    static async findById(productId) {
        const query = `
            SELECT 
                p.product_id,
                p.product_name,
                p.description,
                p.price,
                p.stock,
                p.main_image_path,
                s.store_id,
                s.store_name,
                s.user_id as seller_id
            FROM products p
            LEFT JOIN stores s ON p.store_id = s.store_id
            WHERE p.product_id = $1
        `;
        
        const result = await pool.query(query, [productId]);
        return result.rows[0] ? new Product(result.rows[0]) : null;
    }

    static async updateStock(client, productId, newStock) {
        const query = `
            UPDATE products 
            SET stock = $1, updated_at = NOW()
            WHERE product_id = $2
            RETURNING *
        `;
        
        const result = await client.query(query, [newStock, productId]);
        return result.rows[0] ? new Product(result.rows[0]) : null;
    }
}

export default ProductsRepository;