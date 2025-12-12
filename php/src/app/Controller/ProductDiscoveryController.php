<?php

namespace Controller;

use Base\Controller;
use Repository\ProductRepository;
use Repository\CategoryRepository;
use Repository\AuctionRepository;
use Service\AuthService;
use Service\CSRFService;
use Service\CacheService;
use Middleware\FeatureFlagMiddleware;
use Core\Request;
use Exception;

class ProductDiscoveryController extends Controller
{
    private ProductRepository $productRepo;
    private CategoryRepository $categoryRepo;
    private AuctionRepository $auctionRepo;
    private AuthService $authService;
    private CSRFService $csrfService;
    private FeatureFlagMiddleware $featureFlagMiddleware;
    private Request $request;
    private ?CacheService $cache;

    // Ctor
    public function __construct(
        ProductRepository $productRepo,
        CategoryRepository $categoryRepo,
        AuctionRepository $auctionRepo,
        AuthService $authService,
        CSRFService $csrfService,
        FeatureFlagMiddleware $featureFlagMiddleware,
        Request $request,
        CacheService $cache = null
    ) {
        $this->productRepo = $productRepo;
        $this->categoryRepo = $categoryRepo;
        $this->auctionRepo = $auctionRepo;
        $this->authService = $authService;
        $this->csrfService = $csrfService;
        $this->featureFlagMiddleware = $featureFlagMiddleware;
        $this->request = $request;
        $this->cache = $cache;
    }

    // Home / Product Discovery Page
    public function index() {
        try {
            // Ambil semua kategori untuk filter
            $categories = $this->categoryRepo->all();
            $categoriesData = array_map(fn($cat) => $cat->toArray(), $categories);
            
            // Cek status login
            $isLoggedIn = $this->authService->isLoggedIn();
            $isBuyer = $this->authService->isBuyer();
            $currentUser = $this->authService->getCurrentUser();

            // Render view
            return $this->view('buyer/home', [
                'categories' => $categoriesData,
                'isLoggedIn' => $isLoggedIn,
                'isBuyer'    => $isBuyer,
                'currentUser'=> $currentUser,
                '_token'     => $this->csrfService->getToken(),
                'featureFlags' => $this->featureFlagMiddleware->getFeatureFlagsForView()
            ]);
            
        } catch (Exception $e) {
            error_log('Error di ProductDiscoveryController@index: ' . $e->getMessage());
            return $this->jsonServerError('Terjadi Kesalahan: ' . $e->getMessage());
        }
    }

    // Mendapatkan daftar produk dengan filter
    public function getProducts() {
        try {
            $filters = [
                'search'        => $this->request->get('search'),
                'category_id'   => $this->request->get('category_id'),
                'min_price'     => $this->request->get('min_price'),
                'max_price'     => $this->request->get('max_price'),
                'sort_by'       => $this->request->get('sort_by', 'newest'),
                'sort_order'    => $this->request->get('sort_order', 'desc'),
                'page'          => (int)($this->request->get('page', 1)),
                'limit'         => (int)($this->request->get('limit', 10))
            ];

            $result = $this->productRepo->getProductsForDiscovery($filters);

            return $this->jsonSuccess('Daftar produk berhasil dimuat', $result);
        } catch (Exception $e) {
            error_log('Error di ProductDiscoveryController@getProducts: ' . $e->getMessage());
            return $this->jsonServerError('Terjadi Kesalahan saat memuat produk: ' . $e->getMessage());
        }
    }

    // Halaman detail produk
    public function showProduct($id) {
        try {
            // ambil product_id (now receives as direct parameter)
            $productId = $id;

            if (!$productId || !is_numeric($productId)) {
                return $this->jsonError('ID produk tidak valid', [], 400);
            }

            // ambil detail produk
            $product = $this->productRepo->getProductWithStore($productId);

            if (!$product) {
                return $this->jsonNotFound('Produk tidak ditemukan');
            }

            // cek status login
            $isLoggedIn = $this->authService->isLoggedIn();
            $isBuyer = $this->authService->isBuyer();
            $csrfToken = $this->csrfService->getToken();
            $currentUser = $this->authService->getCurrentUser();
            
            // Get feature flags via middleware
            $featureFlags = $this->featureFlagMiddleware->getFeatureFlagsForView();
            $checkoutEnabled = $featureFlags['checkout_enabled'] ?? true;
            
            // Check if product has active auction
            $activeAuction = $this->auctionRepo->getActiveAuctionByProductId($productId);
            
            // Debug CSRF token
            error_log('=== ProductDiscoveryController@showProduct DEBUG ===');
            error_log('CSRF Token generated: ' . substr($csrfToken, 0, 20) . '...');
            error_log('Session ID: ' . session_id());
            error_log('Is logged in: ' . ($isLoggedIn ? 'yes' : 'no'));
            error_log('Is buyer: ' . ($isBuyer ? 'yes' : 'no'));

            // render view
            return $this->view('buyer/product-detail', [
                'product' => $product,
                'isLoggedIn' => $isLoggedIn,
                'isBuyer' => $isBuyer,
                '_token' => $csrfToken,
                'csrfToken' => $csrfToken,
                'currentUser' => $currentUser,
                'activeAuction' => $activeAuction,
                'featureFlags' => $featureFlags,
                'checkoutEnabled' => $checkoutEnabled
            ]);
        } catch (Exception $e) {
            error_log('Error di ProductDiscoveryController@showProduct: ' . $e->getMessage());
            return $this->jsonServerError('Terjadi Kesalahan saat memuat detail produk: ' . $e->getMessage());
        }
    }

    // API untuk search suggestions - BONUS
    public function getSearchSuggestions() {
        try {
            $keyword = $this->request->get('q', '');
            
            if (strlen($keyword) < 2) {
                return $this->jsonSuccess('Search Suggestions', ['suggestions' => []]);
            }
            
            // ambil suggestions dari repository
            $suggestions = $this->productRepo->getProductSuggestions($keyword, 10);
            
            return $this->jsonSuccess('Search Suggestions', ['suggestions' => $suggestions]);
            
        } catch (Exception $e) {
            return $this->jsonServerError('Terjadi Kesalahan: ' . $e->getMessage());
        }
    }
}