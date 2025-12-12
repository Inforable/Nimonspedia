<?php

namespace Controller;

use Base\Controller;
use Repository\ProductRepository;
use Repository\CategoryRepository;
use Repository\StoreRepository;
use Repository\AuctionRepository;
use Service\AuthService;
use Service\CSRFService;
use Service\FileService;
use Service\LoggerService;
use Service\AdvancedSearchService;
use Service\CSVExportService;
use Service\ProductService;
use Repository\OrderRepository;
use Middleware\FeatureFlagMiddleware;
use Validator\ProductValidator;
use DTO\Request\CreateProductDTO;
use DTO\Request\UpdateProductDTO;
use Core\Request;
use Exception\ValidationException;
use Exception;

class ProductController extends Controller
{
    private ProductRepository $productRepo;
    private CategoryRepository $categoryRepo;
    private StoreRepository $storeRepo;
    private AuctionRepository $auctionRepo;
    private OrderRepository $orderRepo;
    private AuthService $authService;
    private CSRFService $csrfService;
    private LoggerService $logger;
    private FileService $fileService;
    private ProductValidator $productValidator;
    private AdvancedSearchService $searchService;
    private CSVExportService $csvExportService;
    private ProductService $productService;
    private FeatureFlagMiddleware $featureFlagMiddleware;
    private Request $request;

    // Ctor
    public function __construct(
        ProductRepository $productRepo,
        CategoryRepository $categoryRepo,
        StoreRepository $storeRepo,
        AuctionRepository $auctionRepo,
        OrderRepository $orderRepo,
        AuthService $authService,
        CSRFService $csrfService,
        LoggerService $logger,
        FileService $fileService,
        ProductValidator $productValidator,
        AdvancedSearchService $searchService,
        CSVExportService $csvExportService,
        ProductService $productService,
        FeatureFlagMiddleware $featureFlagMiddleware,
        Request $request
    ) {
        $this->productRepo = $productRepo;
        $this->categoryRepo = $categoryRepo;
        $this->storeRepo = $storeRepo;
        $this->auctionRepo = $auctionRepo;
        $this->orderRepo = $orderRepo;
        $this->authService = $authService;
        $this->csrfService = $csrfService;
        $this->logger = $logger;
        $this->fileService = $fileService;
        $this->productValidator = $productValidator;
        $this->searchService = $searchService;
        $this->csvExportService = $csvExportService;
        $this->productService = $productService;
        $this->featureFlagMiddleware = $featureFlagMiddleware;
        $this->request = $request;
    }

    // Menampilkan halaman product management (seller)
    public function index() {
        try {
            $categories = $this->categoryRepo->all();
            
            // Convert entities ke array untuk view
            $categoriesData = array_map(fn($cat) => $cat->toArray(), $categories);

            return $this->view('seller/products', [
                'categories' => $categoriesData,
                '_token' => $this->csrfService->getToken(),
                'featureFlags' => $this->featureFlagMiddleware->getFeatureFlagsForView()
            ]);
        } catch (Exception $e) {
            $this->logger->logError('Gagal memuat halaman Kelola Produk', ['error' => $e->getMessage()]);
            $this->authService->setFlashMessage('error', 'Gagal memuat halaman.');
            return $this->redirect('/seller/dashboard');
        }
    }
    
    // API untuk mengambil daftar produk (seller)
    public function getProducts() {
        try {
            $sellerId = $this->authService->getCurrentUserId();
            $store = $this->storeRepo->findByUserId($sellerId);

            // Check if store exists
            if (!$store) {
                $this->logger->logError('Toko tidak ditemukan untuk seller', ['user_id' => $sellerId]);
                return $this->jsonNotFound('Toko tidak ditemukan. Silakan buat toko terlebih dahulu.');
            }

            $filters = [
                'search' => $this->request->get('search', ''),
                'category_id' => $this->request->get('category_id', null),
                'sort_by' => $this->request->get('sort_by', 'created_at'),
                'sort_order' => $this->request->get('sort_order', 'DESC'),
                'page' => (int)($this->request->get('page', 1)),
                'limit' => (int)($this->request->get('limit', 10))
            ];

            $result = $this->productRepo->getProductsForSeller($store->getId(), $filters, $this->auctionRepo);

            return $this->jsonSuccess('Produk berhasil dimuat', $result);
        } catch (Exception $e) {
            $this->logger->logError('Gagal mengambil API produk seller', ['error' => $e->getMessage()]);
            return $this->jsonServerError('Gagal memuat data produk.');
        }
    }

    // api untuk menambah produk(seller)
    public function create() {
        try {
            $categories = $this->categoryRepo->all();
            $categoriesData = array_map(fn($cat) => $cat->toArray(), $categories);
            return $this->view('seller/add-product', [
                'categories' => $categoriesData,
                '_token' => $this->csrfService->getToken(),
                'featureFlags' => $this->featureFlagMiddleware->getFeatureFlagsForView()
            ]);
        } catch (Exception $e) {
            $this->logger->logError('Gagal memuat form tambah produk', ['error' => $e->getMessage()]);
            $this->authService->setFlashMessage('error', 'Gagal memuat halaman.');
            return $this->redirect('/seller/products');
        }
    }

    // api untuk menghapus produk(seller)
    public function delete($params) {
        try {
            $sellerId = $this->authService->getCurrentUserId();

            // Handle both string and array params
            if (is_array($params)) {
                $productId = (int)($params['id'] ?? 0);
            } else {
                $productId = (int)$params;
            }

            $this->productService->deleteProduct($sellerId, $productId);

            return $this->jsonSuccess('Produk berhasil diarsipkan.');
        } catch (Exception $e) {
            $this->logger->logError('Gagal menghapus produk', ['error' => $e->getMessage()]);
            return $this->jsonServerError($e->getMessage());
        } catch (Throwable $e) {
            $this->logger->logError('Unexpected error deleting product', ['error' => $e->getMessage()]);
            return $this->jsonServerError('Terjadi kesalahan server');
        }
    }

    // api untuk mengupdate produk(seller)
    public function update($params) {
        try {
            $sellerId = $this->authService->getCurrentUserId();

            // Handle both string and array params
            if (is_array($params)) {
                $productId = (int)($params['id'] ?? 0);
            } else {
                $productId = (int)$params;
            }

            $data = $this->request->post();
            $fileData = $this->request->files('main_image');

            $this->productService->updateProduct($sellerId, $productId, $data, $fileData);

            return $this->jsonSuccess('Produk berhasil diperbarui.');

        } catch (ValidationException $e) {
            return $this->jsonValidationError($e->getMessage(), $e->getErrors());
        } catch (Exception $e) {
            $this->logger->logError('Gagal update produk', ['product_id' => $productId ?? 0, 'error' => $e->getMessage()]);
            return $this->jsonServerError($e->getMessage());
        }
    }

    // api untuk menyimpan produk baru(seller)
    public function store() {
        try {
            $sellerId = $this->authService->getCurrentUserId();
            $data = $this->request->post();
            $fileData = $this->request->files('main_image');

            $newProduct = $this->productService->createProduct($sellerId, $data, $fileData);

            return $this->jsonSuccess('Produk berhasil ditambahkan', $newProduct->toArray());
        } catch (ValidationException $ve) {
            return $this->jsonValidationError('Validasi gagal', $ve->getErrors());
        } catch (Exception $e) {
            $this->logger->logError('Gagal menyimpan produk baru', ['error' => $e->getMessage()]);
            return $this->jsonServerError($e->getMessage());
        }
    }

    // menampilkan form edit produk(seller)
    public function edit($params) {
        try {
            $sellerId = $this->authService->getCurrentUserId();
            $store = $this->storeRepo->findByUserId($sellerId);

            // Handle both string and array params
            if (is_array($params)) {
                $productId = (int)($params['id'] ?? 0);
            } else {
                $productId = (int)$params;
            }

            if (!$productId) {
                $this->authService->setFlashMessage('error', 'ID produk tidak valid.');
                return $this->redirect('/seller/products');
            }

            $product = $this->productRepo->find($productId);

            // Otorisasi: Pastikan produk milik seller ini
            if (!$product) {
                $this->authService->setFlashMessage('error', 'Produk tidak ditemukan.');
                return $this->redirect('/seller/products');
            }

            if ($product->getStoreId() != $store->getId()) {
                $this->authService->setFlashMessage('error', 'Anda tidak memiliki akses ke produk ini.');
                return $this->redirect('/seller/products');
            }

            $categories = $this->categoryRepo->all();
            $categoriesData = array_map(fn($cat) => $cat->toArray(), $categories);
            $productCategories = $this->productRepo->getProductCategories($productId);

            return $this->view('seller/edit-product', [
                'product' => $product->toArray(),
                'categories' => $categoriesData,
                'productCategories' => $productCategories,
                '_token' => $this->csrfService->getToken(),
                'featureFlags' => $this->featureFlagMiddleware->getFeatureFlagsForView()
            ]);
        } catch (Exception $e) {
            $this->logger->logError('Gagal memuat form edit produk', ['error' => $e->getMessage()]);
            $this->authService->setFlashMessage('error', 'Gagal memuat halaman.');
            return $this->redirect('/seller/products');
        }
    }

    // Export products to CSV
    public function export() {
        try {
            // Middleware already checked auth & seller role, just get user ID
            $sellerId = $this->authService->getCurrentUserId();

            // Get seller's store
            $store = $this->storeRepo->findByUserId($sellerId);

            if (!$store) {
                $this->authService->setFlashMessage('error', 'Toko tidak ditemukan.');
                return $this->redirect('/seller/dashboard');
            }

            // Get all products for this store (without pagination for export)
            $filters = [
                'page' => 1,
                'limit' => 10000,  // Get all products (large limit)
                'search' => $this->request->get('search', ''),
                'category_id' => $this->request->get('category_id')
            ];
            $result = $this->productRepo->getProductsForSeller($store->getId(), $filters, $this->auctionRepo);
            $products = $result['products'] ?? [];

            // Add category name to each product
            foreach ($products as &$product) {
                // Get first category name if exists
                if (!empty($product['categories'])) {
                    $product['category_name'] = $product['categories'][0]['name'] ?? 'N/A';
                } else {
                    $product['category_name'] = 'N/A';
                }
            }
            unset($product); // Break reference

            // Generate CSV
            $csvContent = $this->csvExportService->exportProducts($products);

            // Generate filename with timestamp (sanitize store name for filename)
            $storeName = preg_replace('/[^a-zA-Z0-9_-]/', '_', $store->getStoreName());
            $filename = 'products_' . $storeName . '_' . date('Y-m-d_His') . '.csv';

            // Send CSV download
            $this->csvExportService->downloadCSV($csvContent, $filename);

        } catch (Exception $e) {
            $this->logger->logError('Gagal export produk', ['error' => $e->getMessage()]);
            $this->authService->setFlashMessage('error', 'Gagal export produk.');
            return $this->redirect('/seller/products');
        }
    }
}