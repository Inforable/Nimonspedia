<?php

namespace Controller;

use Base\Controller;
use Repository\StoreRepository;
use Repository\ProductRepository;
use Repository\CategoryRepository;
use Repository\OrderRepository;
use Service\AuthService;
use Service\CSRFService;
use Service\FileService;
use Service\LoggerService;
use Service\StoreService;
use Middleware\FeatureFlagMiddleware;
use Validator\StoreValidator;
use Core\Request;
use Exception;

class StoreController extends Controller
{
    private StoreRepository $storeRepo;
    private ProductRepository $productRepo;
    private CategoryRepository $categoryRepo;
    private AuthService $authService;
    private CSRFService $csrfService;
    private StoreValidator $validator;
    private OrderRepository $orderRepo;
    private FileService $fileService;
    private LoggerService $logger;
    private StoreService $storeService;
    private FeatureFlagMiddleware $featureFlagMiddleware;
    private Request $request;

    // Ctor
    public function __construct(
        StoreRepository $storeRepo,
        ProductRepository $productRepo,
        CategoryRepository $categoryRepo,
        AuthService $authService,
        CSRFService $csrfService,
        StoreValidator $validator,
        OrderRepository $orderRepo,
        FileService $fileService,
        LoggerService $logger,
        StoreService $storeService,
        FeatureFlagMiddleware $featureFlagMiddleware,
        Request $request
    ) {
        $this->storeRepo = $storeRepo;
        $this->productRepo = $productRepo;
        $this->categoryRepo = $categoryRepo;
        $this->authService = $authService;
        $this->csrfService = $csrfService;
        $this->validator = $validator;
        $this->orderRepo = $orderRepo;
        $this->fileService = $fileService;
        $this->logger = $logger;
        $this->storeService = $storeService;
        $this->featureFlagMiddleware = $featureFlagMiddleware;
        $this->request = $request;
    }

    // Menampilkan store detail page (buyer)
    public function show($id) {
        try {
            $storeId = $id;
            if (!$storeId || !is_numeric($storeId)) {
                return $this->jsonError('ID Toko tidak valid', [], 400);
            }

            // ambil data toko
            $store = $this->storeRepo->find((int)$storeId);
            if (!$store) {
                return $this->jsonNotFound('Toko tidak ditemukan');
            }

            // ambil data untuk filter
            $categories = $this->categoryRepo->all();
            $categoriesData = array_map(fn($cat) => $cat->toArray(), $categories);

            // ambil data status login dan token
            $isLoggedIn = $this->authService->isLoggedIn();
            $isBuyer = $this->authService->isBuyer();
            $_token = $this->csrfService->getToken();
            $currentUser = $this->authService->getCurrentUser();

            // render view
            return $this->view('buyer/store-detail', [
                'store'         => $store->toArray(),
                'categories'    => $categoriesData,
                'isLoggedIn'    => $isLoggedIn,
                'isBuyer'       => $isBuyer,
                '_token'        => $_token,
                'currentUser'   => $currentUser,
                'featureFlags'  => $this->featureFlagMiddleware->getFeatureFlagsForView()
            ]);
        } catch (Exception $e) {
            error_log('Error di StoreController@show: ' . $e->getMessage());
            return $this->jsonServerError('Terjadi kesalahan saat memuat halaman toko.');
        }
    }

    // api untuk mengambil produk dari toko tertentu dengan filter (buyer)
    public function getStoreProducts($id) {
        try {
            $storeId = $id;
            if (!$storeId || !is_numeric($storeId)) {
                return $this->jsonError('ID Toko tidak valid', [], 400);
            }

            $filters = [
                'search'      => $this->request->get('search', ''),
                'category_id' => $this->request->get('category_id'),
                'min_price'   => $this->request->get('min_price'),
                'max_price'   => $this->request->get('max_price'),
                'sort_by'     => $this->request->get('sort_by', 'created_at'),
                'sort_order'  => $this->request->get('sort_order', 'DESC'),
                'page'        => (int)$this->request->get('page', 1),
                'limit'       => (int)$this->request->get('limit', 12)
            ];

            $filters['store_id'] = (int)$storeId;

            $result = $this->productRepo->getProductsForDiscovery($filters);
            return $this->jsonSuccess('Produk toko berhasil dimuat', $result);
        } catch (Exception $e) {
            error_log('Error di StoreController@getStoreProducts: ' . $e->getMessage());
            return $this->jsonServerError('Terjadi kesalahan saat memuat produk.');
        }
    }

    // Menampilkan dashboard seller (seller)
    public function dashboard() {
        try {
            $sellerId = $this->authService->getCurrentUserId();
            error_log("Seller dashboard accessed by user_id: " . $sellerId);

            // ambil data toko
            $store = $this->storeRepo->findByUserId($sellerId);
            if (!$store) {
                error_log("Store not found for seller user_id: " . $sellerId);
                $this->authService->setFlashMessage('error', 'Profil toko Anda tidak ditemukan. Silakan hubungi admin.');
                $this->authService->logoutUser();
                return $this->redirect('/login');
            }

            error_log("Store found for seller user_id: " . $sellerId . ", store_id: " . $store->getId());

            // Use StoreService for dashboard statistics
            $stats = $this->storeService->getDashboardStats($sellerId);

            // render view
            return $this->view('seller/dashboard', [
                'store' => $store->toArray(),
                'stats' => $stats,
                '_token' => $this->csrfService->getToken(),
                'featureFlags' => $this->featureFlagMiddleware->getFeatureFlagsForView()
            ]);
        } catch (Exception $e) {
            $this->logger->logError('Error loading seller dashboard', ['seller_id' => $sellerId, 'error' => $e->getMessage()]);
            $this->authService->setFlashMessage('error', 'Terjadi kesalahan saat memuat dashboard toko.');
            return $this->redirect('/'); 
        }
    }

    // API untuk update informasi toko (seller)
    public function update() {
        try {
            $sellerId = $this->authService->getCurrentUserId();
            $store = $this->storeRepo->findByUserId($sellerId);

            if (!$store) {
                return $this->jsonNotFound('Toko tidak ditemukan');
            }

            // ambil data toko
            $data = [
                'store_name' => $this->request->post('store_name', ''),
                'store_description' => $this->request->post('store_description', '')
            ];
            $fileData = $this->request->files('store_logo');

            // validasi data - validator melempar ValidationException jika gagal
            $this->validator->validateUpdate($data, $fileData, $store->getId());

            // handle file upload jika ada
            if ($fileData && $fileData['error'] === UPLOAD_ERR_OK) {
                // Panggil FileService untuk upload dan hapus yang lama
                $this->fileService->deleteFile($store->getStoreLogoPath());
                $data['store_logo_path'] = $this->fileService->handleUpload($fileData, 'logos', ['image/jpeg', 'image/png', 'image/webp'], 2*1024*1024);
            }

            // Update entity attributes
            $store->setStoreName($data['store_name']);
            $store->setStoreDescription($data['store_description']);
            if (!empty($data['store_logo_path'])) {
                $store->setStoreLogoPath($data['store_logo_path']);
            }

            // update database
            $this->storeRepo->update($store);

            // Ambil data toko yang sudah diupdate untuk dikembalikan ke frontend
            $updatedStore = $this->storeRepo->findByUserId($sellerId);

            return $this->jsonSuccess('Informasi toko berhasil diperbarui.', $updatedStore->toArray());

        } catch (\Exception\ValidationException $e) {
            // Handle validation errors
            return $this->jsonValidationError($e->getMessage(), $e->getErrors());
        } catch (Exception $e) {
            $this->logger->logError('Error updating store', ['seller_id' => $sellerId ?? null, 'error' => $e->getMessage()]);
            return $this->jsonServerError('Terjadi Kesalahan: ' . $e->getMessage());
        }
    }
}