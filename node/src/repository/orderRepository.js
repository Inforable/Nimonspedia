import pool from '../config/database.js';
import UserRepository from './userRepository.js';
import Order from '../model/order.js';

class OrderRepository {
    static async createOrderFromAuction({ winner_id, auctionData }) {
        const client = await pool.connect();
        
        try {
            await client.query('BEGIN');

            const buyer_id = winner_id;
            const store_id = auctionData.store_id;
            const total_price = auctionData.current_price;
            const user = await UserRepository.findUserById(client, winner_id);
            if (!user) throw new Error("Winner user not found");
            const shipping_address = user.address || 'Address not set';

            const items = [{
                product_id: auctionData.product_id,
                quantity: auctionData.quantity,
                price_at_order: auctionData.current_price
            }];

            // Insert order with approved status and confirmed timestamp
            const orderQuery = `
                INSERT INTO orders (buyer_id, store_id, total_price, shipping_address, status, confirmed_at) 
                VALUES ($1, $2, $3, $4, 'approved', NOW()) 
                RETURNING *
            `;
            const orderResult = await client.query(orderQuery, [buyer_id, store_id, total_price, shipping_address]);
            const order = orderResult.rows[0];

            // Insert order items
            for (const item of items) {
                const subtotal = item.quantity * item.price_at_order;
                const itemQuery = `
                    INSERT INTO order_items (order_id, product_id, quantity, price_at_order, subtotal) 
                    VALUES ($1, $2, $3, $4, $5)
                `;
                await client.query(itemQuery, [order.order_id, item.product_id, item.quantity, item.price_at_order, subtotal]);
            }

            await client.query('COMMIT');
            return new Order({ ...order, items: items });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    static async findOrderById(orderId) {
        const query = `
            SELECT o.*, 
                   json_agg(json_build_object(
                       'order_item_id', oi.order_item_id,
                       'product_id', oi.product_id,
                       'quantity', oi.quantity,
                       'price_at_order', oi.price_at_order,
                       'subtotal', oi.subtotal,
                       'product_name', p.product_name
                   )) as items
            FROM orders o
            LEFT JOIN order_items oi ON o.order_id = oi.order_id
            LEFT JOIN products p ON oi.product_id = p.product_id
            WHERE o.order_id = $1
            GROUP BY o.order_id
        `;
        const result = await pool.query(query, [orderId]);
        return result.rows[0] ? new Order(result.rows[0]) : null;
    }

    static async findOrdersByBuyerId(buyerId) {
        const query = `
            SELECT o.*, s.store_name,
                   json_agg(json_build_object(
                       'order_item_id', oi.order_item_id,
                       'product_id', oi.product_id,
                       'quantity', oi.quantity,
                       'price_at_order', oi.price_at_order,
                       'subtotal', oi.subtotal,
                       'product_name', p.product_name
                   )) as items
            FROM orders o
            LEFT JOIN stores s ON o.store_id = s.store_id
            LEFT JOIN order_items oi ON o.order_id = oi.order_id
            LEFT JOIN products p ON oi.product_id = p.product_id
            WHERE o.buyer_id = $1
            GROUP BY o.order_id, s.store_name
            ORDER BY o.created_at DESC
        `;
        const result = await pool.query(query, [buyerId]);
        return result.rows.map(row => new Order(row));
    }

    static async findOrdersByStoreId(storeId) {
        const query = `
            SELECT o.*, u.name as buyer_name,
                   json_agg(json_build_object(
                       'order_item_id', oi.order_item_id,
                       'product_id', oi.product_id,
                       'quantity', oi.quantity,
                       'price_at_order', oi.price_at_order,
                       'subtotal', oi.subtotal,
                       'product_name', p.product_name
                   )) as items
            FROM orders o
            LEFT JOIN users u ON o.buyer_id = u.user_id
            LEFT JOIN order_items oi ON o.order_id = oi.order_id
            LEFT JOIN products p ON oi.product_id = p.product_id
            WHERE o.store_id = $1
            GROUP BY o.order_id, u.name
            ORDER BY o.created_at DESC
        `;
        const result = await pool.query(query, [storeId]);
        return result.rows.map(row => new Order(row));
    }

    static async updateOrderStatus(orderId, { status, reject_reason, confirmed_at, delivery_time, received_at }) {
        const updates = [];
        const values = [];
        let paramIndex = 1;

        if (status) {
            updates.push(`status = $${paramIndex++}`);
            values.push(status);
        }

        if (reject_reason !== undefined) {
            updates.push(`reject_reason = $${paramIndex++}`);
            values.push(reject_reason);
        }

        if (confirmed_at) {
            updates.push(`confirmed_at = $${paramIndex++}`);
            values.push(confirmed_at);
        }

        if (delivery_time) {
            updates.push(`delivery_time = $${paramIndex++}`);
            values.push(delivery_time);
        }

        if (received_at) {
            updates.push(`received_at = $${paramIndex++}`);
            values.push(received_at);
        }

        if (updates.length === 0) {
            throw new Error('No fields to update');
        }

        values.push(orderId);
        const query = `UPDATE orders SET ${updates.join(', ')} WHERE order_id = $${paramIndex} RETURNING *`;
        const result = await pool.query(query, values);
        return new Order(result.rows[0]);
    }
}

export default OrderRepository;