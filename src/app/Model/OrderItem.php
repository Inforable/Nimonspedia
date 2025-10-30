<?php
namespace Model;

use Base\Model;
use PDO;

class OrderItem extends Model
{
    protected $table = 'order_items';
    protected $primaryKey = 'order_item_id';

    protected $fillable = [
        'order_id',
        'product_id',
        'quantity',
        'price_at_order',
        'subtotal'
    ];


    public function getByOrderId($orderId) {
        $sql = "SELECT oi.*, p.product_name, p.main_image_path 
                FROM {$this->table} oi
                JOIN products p ON oi.product_id = p.product_id
                WHERE oi.order_id = :orderId";
        
        $stmt = $this->db->prepare($sql);
        $stmt->bindValue(':orderId', $orderId, PDO::PARAM_INT);
        $stmt->execute();
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function checkProductInOrders($productId) {
        $activeOrderItem = $this->where(['product_id' => $productId]);
        return !empty($activeOrderItem);
    }
}