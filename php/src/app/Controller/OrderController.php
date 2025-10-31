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
use Model\OrderStatus;
use PDO;
use Exception;


class OrderController extends Controller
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
        
        // Get database connection from model
        $this->db = $this->orderModel->getConnection();
    }


    public function show() {
        $user = $this->authService->getCurrentUser();
        $orderId = $_GET['id'] ?? null;

        if (!$orderId) {
            $this->redirect('/orders');
            return;
        }

        try {
            $order = $this->orderModel->getOrderWithDetails($orderId);
            
            if (!$order || $order['buyer_id'] != $user['user_id']) {
                echo "Order not found";
                return;
            }

            $orderItems = $this->orderItemModel->getByOrderId($orderId);

            $this->view('order/detail', [
                'order' => $order,
                'orderItems' => $orderItems,
                'user' => $user,
                '_token' => $this->csrfService->getToken()
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Failed to load order detail', [
                'order_id' => $orderId,
                'error' => $e->getMessage()
            ]);
            echo "Error: " . $e->getMessage();
        }
    }

    public function confirmReceipt() {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->error('Method not allowed', 405);
            return;
        }

        $user = $this->authService->getCurrentUser();
        $orderId = $_POST['order_id'] ?? null;

        try {
            $order = $this->orderModel->find($orderId);
            
            if (!$order || $order['buyer_id'] != $user['user_id']) {
                throw new Exception('Pesanan tidak ditemukan');
            }

            if ($order['status'] !== OrderStatus::ON_DELIVERY) {
                throw new Exception('Pesanan belum dapat dikonfirmasi');
            }

            $success = $this->orderModel->updateStatus($orderId, OrderStatus::RECEIVED);

            if ($success) {
                echo "Order confirmed successfully";
            } else {
                throw new Exception('Gagal mengkonfirmasi penerimaan');
            }

            $this->redirect('/orders');

        } catch (Exception $e) {
            $this->logger->logError('Failed to confirm receipt', [
                'order_id' => $orderId,
                'error' => $e->getMessage()
            ]);
            echo "Error: " . $e->getMessage();
        }
    }


    public function sellerOrders() {
        // TODO: Replace with actual authentication
        $user = ['user_id' => 2, 'name' => 'Seller Test', 'role' => 'SELLER', 'store_id' => 1];
        
        $status = $_GET['status'] ?? '';
        $search = $_GET['search'] ?? '';
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $perPage = 5;
        $offset = ($page - 1) * $perPage;
        
        try {
            $storeId = 1; // TODO: Get from seller's store
            
            // Get orders with pagination
            $orders = $this->orderModel->getByStoreIdWithBuyerInfo(
                $storeId,
                $status ?: null,
                $search ?: null,
                $perPage,
                $offset
            );
            
            // Get order items for each order
            foreach ($orders as &$order) {
                $order['items'] = $this->orderItemModel->getByOrderId($order['order_id']);
            }
            
            // Get total count for pagination
            $totalOrders = $this->orderModel->countByStoreId($storeId, $status ?: null, $search ?: null);
            $totalPages = ceil($totalOrders / $perPage);
            
            // Get counts by status for tabs
            $statusCounts = [
                'waiting_approval' => $this->orderModel->countByStoreId($storeId, 'waiting_approval'),
                'approved' => $this->orderModel->countByStoreId($storeId, 'approved'),
                'on_delivery' => $this->orderModel->countByStoreId($storeId, 'on_delivery'),
                'received' => $this->orderModel->countByStoreId($storeId, 'received'),
                'rejected' => $this->orderModel->countByStoreId($storeId, 'rejected'),
            ];
            
            $this->view('OrderManagement/sellerOrders', [
                'orders' => $orders,
                'user' => $user,
                'currentStatus' => $status,
                'search' => $search,
                'page' => $page,
                'totalPages' => $totalPages,
                'totalOrders' => $totalOrders,
                'statusCounts' => $statusCounts,
                '_token' => $this->csrfService->getToken()
            ]);
            
        } catch (Exception $e) {
            $this->logger->logError('Failed to load seller orders: ' . $e->getMessage());
            echo "Error: " . $e->getMessage();
        }
    }

    public function getOrderDetail() {
        header('Content-Type: application/json');
        
        $orderId = $_GET['id'] ?? null;
        
        if (!$orderId) {
            echo json_encode(['success' => false, 'message' => 'Order ID required']);
            return;
        }
        
        try {
            $storeId = 1; // TODO: Get from seller's store
            
            $order = $this->orderModel->getOrderDetailForSeller($orderId, $storeId);
            
            if (!$order) {
                echo json_encode(['success' => false, 'message' => 'Order not found']);
                return;
            }
            
            $order['items'] = $this->orderItemModel->getByOrderId($orderId);
            
            echo json_encode(['success' => true, 'order' => $order]);
            
        } catch (Exception $e) {
            $this->logger->logError('Failed to get order detail: ' . $e->getMessage());
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }
    public function approveOrder() {
        header('Content-Type: application/json');
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            return;
        }
        
        $orderId = $_POST['order_id'] ?? null;
        
        if (!$orderId) {
            echo json_encode(['success' => false, 'message' => 'Order ID required']);
            return;
        }
        
        try {
            $success = $this->orderModel->approveOrder($orderId);
            
            if ($success) {
                $this->logger->logInfo("Order {$orderId} approved");
                echo json_encode(['success' => true, 'message' => 'Order berhasil di-approve']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Gagal approve order']);
            }
            
        } catch (Exception $e) {
            $this->logger->logError('Failed to approve order: ' . $e->getMessage());
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function rejectOrder() {
        header('Content-Type: application/json');
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            return;
        }
        
        $data = json_decode(file_get_contents('php://input'), true);
        $orderId = $data['order_id'] ?? null;
        $reason = $data['reason'] ?? null;
        
        if (!$orderId || !$reason) {
            echo json_encode(['success' => false, 'message' => 'Order ID dan alasan penolakan required']);
            return;
        }
        
        try {
            $this->db->beginTransaction();
            
            // Get order info
            $order = $this->orderModel->find($orderId);
            if (!$order) {
                throw new Exception('Order tidak ditemukan');
            }
            
            // Reject order
            $success = $this->orderModel->rejectOrder($orderId, $reason);
            
            if (!$success) {
                throw new Exception('Gagal reject order');
            }
            
            // Refund buyer balance
            $buyer = $this->userModel->find($order['buyer_id']);
            $newBalance = $buyer['balance'] + $order['total_price'];
            $this->userModel->update($order['buyer_id'], ['balance' => $newBalance]);
            
            $this->db->commit();
            
            $this->logger->logInfo("Order {$orderId} rejected and refunded");
            echo json_encode(['success' => true, 'message' => 'Order berhasil ditolak dan balance buyer dikembalikan']);
            
        } catch (Exception $e) {
            $this->db->rollBack();
            $this->logger->logError('Failed to reject order: ' . $e->getMessage());
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function setDelivery() {
        header('Content-Type: application/json');
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            return;
        }
        
        $data = json_decode(file_get_contents('php://input'), true);
        $orderId = $data['order_id'] ?? null;
        $deliveryDays = $data['delivery_days'] ?? null;
        
        if (!$orderId || !$deliveryDays) {
            echo json_encode(['success' => false, 'message' => 'Order ID dan delivery days required']);
            return;
        }
        
        try {
            $success = $this->orderModel->setDeliveryTime($orderId, $deliveryDays);
            
            if ($success) {
                $this->logger->logInfo("Order {$orderId} set to delivery");
                echo json_encode(['success' => true, 'message' => 'Order berhasil dikirim']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Gagal set delivery time']);
            }
            
        } catch (Exception $e) {
            $this->logger->logError('Failed to set delivery: ' . $e->getMessage());
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }
}