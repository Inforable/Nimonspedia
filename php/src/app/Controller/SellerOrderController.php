<?php

namespace Controller;

use Base\Controller;
use Repository\OrderRepository;
use Repository\StoreRepository;
use Service\AuthService;
use Service\OrderService;
use Service\CSRFService;
use Service\LoggerService;
use Service\CSVExportService;
use Middleware\FeatureFlagMiddleware;
use Core\Request;
use Exception;

class SellerOrderController extends Controller
{
    private OrderRepository $orderRepo;
    private StoreRepository $storeRepo;
    private AuthService $authService;
    private OrderService $orderService;
    private CSRFService $csrfService;
    private LoggerService $logger;
    private CSVExportService $csvExportService;
    private FeatureFlagMiddleware $featureFlagMiddleware;
    private Request $request;

    // Ctor
    public function __construct(
        OrderRepository $orderRepo,
        StoreRepository $storeRepo,
        AuthService $authService,
        OrderService $orderService,
        CSRFService $csrfService,
        LoggerService $logger,
        CSVExportService $csvExportService,
        FeatureFlagMiddleware $featureFlagMiddleware,
        Request $request
    ) {
        $this->orderRepo = $orderRepo;
        $this->storeRepo = $storeRepo;
        $this->authService = $authService;
        $this->orderService = $orderService;
        $this->csrfService = $csrfService;
        $this->logger = $logger;
        $this->csvExportService = $csvExportService;
        $this->featureFlagMiddleware = $featureFlagMiddleware;
        $this->request = $request;
    }

    // Menampilkan halaman daftar order (seller)
    public function index() {
        try {
            $sellerId = $this->authService->getCurrentUserId();
            $store = $this->storeRepo->findByUserId($sellerId);

            if (!$store) {
                throw new Exception('Toko tidak ditemukan.');
            }

            // Ambil filter
            $filters = [
                'status' => $this->request->get('status', 'all'),
                'page' => (int)$this->request->get('page', 1),
                'limit' => 10,
                'search' => $this->request->get('search')
            ];

            // Ambil data pesanan
            $orderData = $this->orderRepo->getOrdersForSeller($store->getId(), $filters);

            // Ambil statistik untuk tab filter
            $statusCounts = $this->orderRepo->getOrderStatsByStatus($store->getId());

            // Transform stats format for view: from ['count' => x, 'total_price' => y] to just the count
            $stats = [
                'waiting_approval' => $statusCounts['waiting_approval']['count'] ?? 0,
                'approved' => $statusCounts['approved']['count'] ?? 0,
                'on_delivery' => $statusCounts['on_delivery']['count'] ?? 0,
                'received' => $statusCounts['received']['count'] ?? 0,
                'rejected' => $statusCounts['rejected']['count'] ?? 0,
            ];

            return $this->view('seller/orders', [
                'orders' => $orderData['orders'],
                'pagination' => $orderData['pagination'],
                'stats' => $stats,
                'statusCounts' => $statusCounts, // Keep full data for backward compatibility
                'currentStatus' => $filters['status'],
                'currentSearch' => $filters['search'],
                'totalOrders' => $orderData['pagination']['total_items'] ?? 0,
                'currentPage' => $orderData['pagination']['current_page'] ?? 1,
                'totalPages' => $orderData['pagination']['total_pages'] ?? 1,
                '_token' => $this->csrfService->getToken(),
                'featureFlags' => $this->featureFlagMiddleware->getFeatureFlagsForView()
            ]);
        } catch (Exception $e) {
            $this->logger->logError('Gagal memuat halaman daftar pesanan', ['error' => $e->getMessage()]);
            $this->authService->setFlashMessage('error', 'Gagal memuat halaman.');
            return $this->redirect('/seller/dashboard');
        }
    }

    // api untuk mendapatkan detail order(seller)
    public function getOrderDetail($id = null) {
        try {
            $sellerId = $this->authService->getCurrentUserId();
            $store = $this->storeRepo->findByUserId($sellerId);
            $orderId = (int)$id;

            $order = $this->orderRepo->getOrderDetailWithItems($orderId, $store->getId());

            if (!$order) {
                return $this->jsonNotFound('Pesanan tidak ditemukan atau Anda tidak memiliki akses.');
            }
            
            return $this->jsonSuccess('Detail pesanan diambil', $order);

        } catch (Exception $e) {
            return $this->jsonServerError('Gagal mengambil detail: ' . $e->getMessage());
        }
    }

    // api untuk approve order(seller)
    public function approve($id = null) {
        try {
            $sellerId = $this->authService->getCurrentUserId();
            $store = $this->storeRepo->findByUserId($sellerId);
            $orderId = (int)$id;

            $deliveryTime = $this->request->post('delivery_time');
            if (empty($deliveryTime)) {
                return $this->jsonError('Estimasi waktu pengiriman wajib diisi.', [], 400);
            }
            $deliveryDate = \DateTime::createFromFormat('Y-m-d', $deliveryTime);
            if (!$deliveryDate || $deliveryDate->format('Y-m-d') !== $deliveryTime) {
                return $this->jsonError('Format tanggal pengiriman tidak valid.', [], 400);
            }
            $today = new \DateTime();
            $today->setTime(0, 0, 0);
            if ($deliveryDate <= $today) {
                return $this->jsonError('Tanggal pengiriman harus di masa depan.', [], 400);
            }

            $this->orderService->approveOrder($orderId, $store->getId(), $deliveryTime);

            return $this->jsonSuccess('Pesanan berhasil disetujui.');

        } catch (Exception $e) {
            $this->logger->logError('Approve order gagal', ['order_id' => $orderId ?? 0, 'error' => $e->getMessage()]);
            return $this->jsonError($e->getMessage(), [], 400);
        }
    }

    // api untuk menolak order(seller)
    public function reject($id = null) {
        try {
            $sellerId = $this->authService->getCurrentUserId();
            $store = $this->storeRepo->findByUserId($sellerId);
            $orderId = (int)$id;
            
            // Get request data from JSON body or POST
            $data = $this->request->getData();
            $reason = $data['reject_reason'] ?? $this->request->post('reject_reason', '');

            if (empty(trim($reason))) {
                return $this->jsonError('Alasan penolakan wajib diisi.', [], 400);
            }
            
            $this->orderService->rejectOrder($orderId, $store->getId(), $reason);
            
            return $this->jsonSuccess('Pesanan berhasil ditolak. Saldo buyer telah dikembalikan.');

        } catch (Exception $e) {
            $this->logger->logError('Reject order gagal', ['order_id' => $orderId ?? 0, 'error' => $e->getMessage()]);
            return $this->jsonError($e->getMessage(), [], 400);
        } catch (Throwable $e) {
            $this->logger->logError('Unexpected error rejecting order', ['error' => $e->getMessage()]);
            return $this->jsonServerError('Terjadi kesalahan saat memproses respons');
        }
    }

    // api untuk menandai order sebagai dikirim(seller)
    public function setDelivery($id = null)
    {
        $orderId = (int)$id;
        try {
            $sellerId = $this->authService->getCurrentUserId();
            $store = $this->storeRepo->findByUserId($sellerId);

            $this->orderService->setOrderOnDelivery($orderId, $store->getId());

            return $this->jsonSuccess('Status pesanan diubah menjadi "Dalam Pengiriman".');

        } catch (Exception $e) {
            $this->logger->logError('Set delivery gagal', ['order_id' => $orderId, 'error' => $e->getMessage()]);
            return $this->jsonError($e->getMessage(), [], 400);
        }
    }

    // Export orders to CSV
    public function export() {
        try {
            $sellerId = $this->authService->getCurrentUserId();
            $store = $this->storeRepo->findByUserId($sellerId);

            if (!$store) {
                $this->authService->setFlashMessage('error', 'Toko tidak ditemukan.');
                return $this->redirect('/seller/dashboard');
            }

            // Get filters from query params
            $filters = [
                'status' => $this->request->get('status', 'all'),
                'search' => $this->request->get('search'),
                'page' => 1,
                'limit' => 10000  // Get all orders (large limit for export)
            ];

            // Get all orders for this store (without pagination for export)
            $orderData = $this->orderRepo->getOrdersForSeller($store->getId(), $filters);
            $orders = $orderData['orders'] ?? [];

            // Generate CSV
            $csvContent = $this->csvExportService->exportOrders($orders);

            // Generate filename with timestamp
            $storeName = preg_replace('/[^a-zA-Z0-9_-]/', '_', $store->getStoreName());
            $statusLabel = $filters['status'] === 'all' ? 'semua' : $filters['status'];
            $filename = 'orders_' . $storeName . '_' . $statusLabel . '_' . date('Y-m-d_His') . '.csv';

            // Send CSV download
            $this->csvExportService->downloadCSV($csvContent, $filename);

        } catch (Exception $e) {
            $this->logger->logError('Gagal export orders', ['error' => $e->getMessage()]);
            $this->authService->setFlashMessage('error', 'Gagal export orders.');
            return $this->redirect('/seller/orders');
        }
    }
}