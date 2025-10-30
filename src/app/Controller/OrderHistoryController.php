<?php

namespace Controller;

use Base\Controller;
use Model\Order;
use Model\OrderItem;
use Model\Product;
use Model\User;
use Service\AuthService;
use Service\CSRFService;
use Service\LoggerService;
use PDO;
use Exception;


class OrderHistoryController extends Controller
{
    private $orderModel;
    private $orderItemModel;
    private $productModel;
    private $userModel;
    private $authService;
    private $csrfService;
    private $logger;
    private $db;

    public function __construct(
        Order $orderModel,
        OrderItem $orderItemModel,
        Product $productModel,
        User $userModel,
        AuthService $authService,
        CSRFService $csrfService,
        LoggerService $logger
    ) {
        $this->orderModel = $orderModel;
        $this->orderItemModel = $orderItemModel;
        $this->productModel = $productModel;
        $this->userModel = $userModel;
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
            // Get filter from query string
            $statusFilter = $_GET['status'] ?? null;
            
            // Get orders with optional status filter
            $orders = $this->orderModel->getByBuyerIdWithDetails($buyerId, $statusFilter);
            
            // Get status counts for filter tabs
            $statusCounts = [
                'all' => 0,
                'waiting_approval' => 0,
                'approved' => 0,
                'on_delivery' => 0,
                'received' => 0,
                'rejected' => 0
            ];
            
            // Get all orders to count by status
            $allOrders = $this->orderModel->getByBuyerIdWithDetails($buyerId);
            $statusCounts['all'] = count($allOrders);
            
            foreach ($allOrders as $order) {
                if (isset($statusCounts[$order['status']])) {
                    $statusCounts[$order['status']]++;
                }
            }
            
            $this->view('OrderHistory/page', [
                'orders' => $orders,
                'statusCounts' => $statusCounts,
                'user' => $user,
                '_token' => $this->csrfService->getToken()
            ]);
            
        } catch (Exception $e) {
            $this->logger->logError("Failed to load order history", [
                'buyer_id' => $buyerId,
                'error' => $e->getMessage()
            ]);
            http_response_code(500);
            echo "Error loading order history";
        }
    }

    public function confirm($orderId) {
        header('Content-Type: application/json');
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            return;
        }

        // Validate CSRF
        $headers = getallheaders();
        $token = $headers['X-CSRF-TOKEN'] ?? $headers['X-Csrf-Token'] ?? '';
        
        if (!$this->csrfService->validateToken($token)) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Invalid CSRF token']);
            return;
        }

        $buyerId = 1; // For testing: hardcoded buyer_id = 1

        try {
            $this->db->beginTransaction();

            // Get order
            $order = $this->orderModel->find($orderId);
            
            if (!$order) {
                throw new Exception('Order not found');
            }

            // Verify order belongs to buyer
            if ($order['buyer_id'] != $buyerId) {
                throw new Exception('Unauthorized');
            }

            // Verify status is on_delivery
            if ($order['status'] !== 'on_delivery') {
                throw new Exception('Order is not in delivery status');
            }

            // Check if delivery time passed
            if ($order['delivery_time']) {
                $deliveryTime = strtotime($order['delivery_time']);
                if (time() <= $deliveryTime) {
                    throw new Exception('Delivery time has not passed yet');
                }
            }

            // Update status to received
            $this->orderModel->update($orderId, [
                'status' => 'received',
                'received_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s')
            ]);

            $this->db->commit();

            $this->logger->logInfo('Order confirmed as received', [
                'order_id' => $orderId,
                'buyer_id' => $buyerId
            ]);

            echo json_encode([
                'success' => true,
                'message' => 'Order berhasil dikonfirmasi sebagai diterima'
            ]);

        } catch (Exception $e) {
            $this->db->rollBack();
            
            $this->logger->logError('Failed to confirm order', [
                'order_id' => $orderId,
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