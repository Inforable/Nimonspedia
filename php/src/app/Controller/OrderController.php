<?php

namespace Controller;

use Base\Controller;
use Repository\OrderRepository;
use Service\AuthService;
use Service\OrderService;
use Service\CSRFService;
use Service\LoggerService;
use Middleware\FeatureFlagMiddleware;
use Core\Request;
use Exception;

class OrderController extends Controller
{
    private OrderRepository $orderRepo;
    private AuthService $authService;
    private OrderService $orderService;
    private CSRFService $csrfService;
    private LoggerService $logger;
    private FeatureFlagMiddleware $featureFlagMiddleware;
    private Request $request;

    // Ctor
    public function __construct(
        OrderRepository $orderRepo,
        AuthService $authService,
        OrderService $orderService,
        CSRFService $csrfService,
        LoggerService $logger,
        FeatureFlagMiddleware $featureFlagMiddleware,
        Request $request
    ) {
        $this->orderRepo = $orderRepo;
        $this->authService = $authService;
        $this->orderService = $orderService;
        $this->csrfService = $csrfService;
        $this->logger = $logger;
        $this->featureFlagMiddleware = $featureFlagMiddleware;
        $this->request = $request;
    }

    // Menampilkan order history (buyer)
    public function orderHistory() {
        $buyerId = $this->authService->getCurrentUserId();

        $status = $this->request->get('status', 'all');
        $sortOrder = $this->request->get('sort', 'desc');

        $filters = [
            'status' => ($status === 'all') ? null : $status,
            'page'  => (int)($this->request->get('page', 1)),
            'limit' => 10,
            'sort_by' => 'created_at',
            'sort_order' => strtoupper($sortOrder)
        ];

        try {
            $orderData = $this->orderRepo->findByBuyerId($buyerId, $filters);
            // TODO: Add status counts method to repository
            $statusCounts = [];
            $currentUser = $this->authService->getCurrentUser();
            
            if ($this->request->isAjax()) {
                return $this->jsonSuccess('Orders retrieved successfully', [
                    'orders' => $orderData['orders'],
                    'pagination' => $orderData['pagination']
                ]);
            }
            
            return $this->view('buyer/order-history', [
                'orders' => $orderData['orders'],
                'pagination' => $orderData['pagination'],
                'statusCounts' => $statusCounts,
                'currentStatus' => $filters['status'],
                'currentUser' => $currentUser,
                '_token' => $this->csrfService->getToken(),
                'featureFlags' => $this->featureFlagMiddleware->getFeatureFlagsForView()
            ]); 
        } catch (Exception $e) {
            $this->logger->logError('Failed to load buyer orders', ['buyer_id' => $buyerId, 'error' => $e->getMessage()]);
            
            if ($this->request->isAjax()) {
                return $this->jsonServerError('Gagal memuat riwayat pesanan.');
            }
            
            $this->authService->setFlashMessage('error', 'Gagal memuat riwayat pesanan.');
            return $this->redirect('/');
        } 
    }

    // Menampilkan detail order (buyer)
    public function showOrderDetail($params) {
        $buyerId = $this->authService->getCurrentUserId();
        $orderId = (int)($params['id'] ?? 0);

        try {
            // Get order by ID first, then validate buyer ownership
            $orderEntity = $this->orderRepo->find($orderId);

            if (!$orderEntity || $orderEntity->getBuyerId() != $buyerId) {
                return $this->jsonNotFound('Pesanan tidak ditemukan.');
            }

            // Get full order details with items
            $order = $this->orderRepo->getOrderDetailForBuyer($orderId, $buyerId);

            if (!$order) {
                return $this->jsonNotFound('Pesanan tidak ditemukan.');
            }

            $canConfirm = ($order['status'] === Order::STATUS_ON_DELIVERY && 
                           strtotime($order['delivery_time']) < time());

            return $this->view('order/detail', [
                'order' => $order,
                'canConfirm' => $canConfirm,
                '_token' => $this->csrfService->getToken()
            ]);
        } catch (Exception $e) {
            $this->logger->logError('Failed to load order detail', ['order_id' => $orderId, 'error' => $e->getMessage()]);
            $this->authService->setFlashMessage('error', 'Gagal memuat detail pesanan.');
            return $this->redirect('/orders');
        }
    }

    // Konfirmasi penerimaan barang (buyer)
    public function confirmReception($id = null) {
        $buyerId = $this->authService->getCurrentUserId();
        $orderId = (int)$id;

        try {
            $this->orderService->completeOrder($orderId, $buyerId);

            // Check if request is AJAX
            if ($this->request->isAjax()) {
                return $this->jsonSuccess('Pesanan telah diselesaikan. Terima kasih!');
            }

            $this->authService->setFlashMessage('success', 'Pesanan telah diselesaikan. Terima kasih!');
            return $this->redirect('/orders/' . $orderId);
        } catch (Exception $e) {
            $this->logger->logError('Failed to confirm order reception', [
                'order_id' => $orderId, 
                'buyer_id' => $buyerId, 
                'error' => $e->getMessage()
            ]);

            // Check if request is AJAX
            if ($this->request->isAjax()) {
                return $this->jsonError('Gagal konfirmasi pesanan: ' . $e->getMessage(), [], 400);
            }

            $this->authService->setFlashMessage('error', 'Gagal konfirmasi pesanan: ' . $e->getMessage());
            return $this->redirect('/orders/' . $orderId);
        }
    }
}