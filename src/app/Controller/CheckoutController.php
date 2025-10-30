<?php

namespace Controller;

use Base\Controller;
use Model\Order;
use Model\OrderItem;
use Model\Product;
use Model\User;
use Model\CartItem;
use Service\AuthService;
use Service\CSRFService;
use Service\LoggerService;
use PDO;
use Exception;

class CheckoutController extends Controller
{
    private $orderModel;
    private $orderItemModel;
    private $productModel;
    private $userModel;
    private $cartItemModel;
    private $authService;
    private $csrfService;
    private $logger;
    private $db;

    public function __construct(
        Order $orderModel,
        OrderItem $orderItemModel,
        Product $productModel,
        User $userModel,
        CartItem $cartItemModel,
        AuthService $authService,
        CSRFService $csrfService,
        LoggerService $logger
    ) {
        $this->orderModel = $orderModel;
        $this->orderItemModel = $orderItemModel;
        $this->productModel = $productModel;
        $this->userModel = $userModel;
        $this->cartItemModel = $cartItemModel;
        $this->authService = $authService;
        $this->csrfService = $csrfService;
        $this->logger = $logger;
        
        $this->db = $this->orderModel->getConnection();
    }

    public function index() {
        // For testing: hardcoded buyer_id = 1
        $buyerId = 1;
        $user = $this->userModel->find($buyerId);

        try {
            // Get cart items grouped by store
            $cartSummary = $this->cartItemModel->getCartSummary($buyerId);
            
            if (empty($cartSummary['stores'])) {
                header('Location: /cart');
                exit;
            }

            $this->view('Checkout/page', [
                'stores' => $cartSummary['stores'],
                'storeCount' => $cartSummary['store_count'],
                'totalItems' => $cartSummary['total_items'],
                'totalPrice' => $cartSummary['total_price'],
                'user' => $user,
                '_token' => $this->csrfService->getToken()
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Failed to load checkout page', [
                'buyer_id' => $buyerId,
                'error' => $e->getMessage()
            ]);
            http_response_code(500);
            echo "Error: " . $e->getMessage();
        }
    }

    public function process() {
        header('Content-Type: application/json');
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            return;
        }

        $buyerId = 1; // For testing: hardcoded buyer_id = 1
        $deliveryAddress = $_POST['delivery_address'] ?? null;

        if (!$deliveryAddress || trim($deliveryAddress) === '') {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Delivery address required']);
            return;
        }

        try {
            $this->db->beginTransaction();

            $cartSummary = $this->cartItemModel->getCartSummary($buyerId);
            
            if (empty($cartSummary['stores'])) {
                throw new Exception('Cart is empty');
            }

            $buyer = $this->userModel->find($buyerId);
            
            if (!$buyer) {
                throw new Exception('Buyer not found');
            }

            $totalPrice = $cartSummary['total_price'];
            
            if ($buyer['balance'] < $totalPrice) {
                throw new Exception('Insufficient balance. Your balance: Rp ' . number_format($buyer['balance'], 0, ',', '.') . ', Total: Rp ' . number_format($totalPrice, 0, ',', '.'));
            }
            foreach ($cartSummary['stores'] as $store) {
                foreach ($store['items'] as $item) {
                    $product = $this->productModel->find($item['product_id']);
                    
                    if (!$product) {
                        throw new Exception("Product '{$item['product_name']}' not found");
                    }

                    // Check if product is soft deleted
                    if ($product['deleted_at'] !== null) {
                        throw new Exception("Product '{$item['product_name']}' is no longer available");
                    }
                    
                    // Check stock
                    if ($product['stock'] < $item['quantity']) {
                        throw new Exception("Insufficient stock for '{$item['product_name']}'. Available: {$product['stock']}, Requested: {$item['quantity']}");
                    }
                }
            }

            $createdOrders = [];
            
            foreach ($cartSummary['stores'] as $store) {
                $storeId = $store['store_id'];
                $storeSubtotal = $store['subtotal'];
                
                // Create order with items
                $orderId = $this->orderModel->createOrderWithItems(
                    $buyerId,
                    $storeId,
                    $store['items'],
                    $storeSubtotal,
                    $deliveryAddress
                );
                
                $createdOrders[] = $orderId;
                
                // Deduct stock for each product
                foreach ($store['items'] as $item) {
                    $product = $this->productModel->find($item['product_id']);
                    $newStock = $product['stock'] - $item['quantity'];
                    
                    $this->productModel->update($item['product_id'], [
                        'stock' => $newStock,
                        'updated_at' => date('Y-m-d H:i:s')
                    ]);
                }
            }

            $newBuyerBalance = $buyer['balance'] - $totalPrice;
            $this->userModel->update($buyerId, [
                'balance' => $newBuyerBalance,
                'updated_at' => date('Y-m-d H:i:s')
            ]);

            $cartItems = $this->cartItemModel->getByBuyerId($buyerId);
            foreach ($cartItems as $cartItem) {
                $this->cartItemModel->delete($cartItem['cart_item_id']);
            }

            $this->db->commit();

            $this->logger->logInfo('Checkout successful', [
                'buyer_id' => $buyerId,
                'orders_created' => $createdOrders,
                'total_price' => $totalPrice,
                'new_balance' => $newBuyerBalance
            ]);

            echo json_encode([
                'success' => true,
                'message' => 'Checkout successful! ' . count($createdOrders) . ' order(s) created.',
                'orders' => $createdOrders,
                'new_balance' => $newBuyerBalance
            ]);

        } catch (Exception $e) {
            $this->db->rollBack();
            
            $this->logger->logError('Checkout failed', [
                'buyer_id' => $buyerId,
                'error' => $e->getMessage()
            ]);

            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => $e->getMessage()
            ]);
        }
    }   
}