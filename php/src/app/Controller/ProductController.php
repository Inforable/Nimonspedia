<?php

namespace Controller;

use Base\Controller;
use Model\Product;
<<<<<<< HEAD:php/src/app/Controller/ProductController.php
use Model\Category;
use Model\Store;
=======
use Model\OrderItem;
use Model\Category;
use Service\AuthService;
use Service\CSRFService;
use Service\LoggerService;
>>>>>>> origin/Cart-Checkout-Order:src/app/Controller/ProductController.php
use Exception;

class ProductController extends Controller
{
    private $productModel;
    private $categoryModel;
<<<<<<< HEAD:php/src/app/Controller/ProductController.php
    private $storeModel;
    private $uploadDir;

    // constructor dengan dependency injection
    public function __construct(Product $productModel, Category $categoryModel, Store $storeModel) {
        $this->productModel = $productModel;
        $this->categoryModel = $categoryModel;
        $this->storeModel = $storeModel;
        $this->uploadDir = dirname(dirname(dirname(__DIR__))) . '/public/uploads/products/';
        
        // buat direktori jika belum ada dengan suppress warning
        if (!is_dir($this->uploadDir)) {
            @mkdir($this->uploadDir, 0755, true);
        }
    }

    // halaman product management seller
    public function index() {
        // ambil user id dari session
        $userId = $_SESSION['user_id'] ?? null;
        
        if (!$userId) {
            return $this->redirect('/login');
        }
        
        // ambil data toko seller
        $store = $this->storeModel->findByUserId($userId);
        
        if (!$store) {
            return $this->error('toko tidak ditemukan', 404);
        }
        
        // ambil semua kategori untuk filter
        $categories = $this->categoryModel->all();
        
        return $this->view('seller/products', [
            'store' => $store,
            'categories' => $categories
        ]);
    }
    
    // api untuk mendapatkan produk seller dengan filter
    public function getSellerProducts() {
        try {
            // ambil user id dari session
            $userId = $_SESSION['user_id'] ?? null;
            
            if (!$userId) {
                return $this->error('unauthorized', 401);
            }
            
            // ambil store_id seller
            $store = $this->storeModel->findByUserId($userId);
            
            if (!$store) {
                return $this->error('toko tidak ditemukan', 404);
            }
            
            // ambil filter dari query string
            $filters = [
                'search' => $_GET['search'] ?? '',
                'category_id' => $_GET['category_id'] ?? '',
                'sort_by' => $_GET['sort_by'] ?? 'created_at',
                'sort_order' => $_GET['sort_order'] ?? 'DESC',
                'page' => (int)($_GET['page'] ?? 1),
                'limit' => (int)($_GET['limit'] ?? 10)
            ];
            
            $result = $this->productModel->getProductsForSeller($store['store_id'], $filters);
            
            return $this->success('produk berhasil diambil', $result);
            
        } catch (Exception $e) {
            return $this->error('terjadi kesalahan: ' . $e->getMessage(), 500);
        }
    }

    // halaman add product
    public function create() {
        // ambil user id dari session
        $userId = $_SESSION['user_id'] ?? null;
        
        if (!$userId) {
            return $this->redirect('/login');
        }
        
        // ambil data toko seller
        $store = $this->storeModel->findByUserId($userId);
        
        if (!$store) {
            return $this->error('toko tidak ditemukan', 404);
        }
        
        // ambil semua kategori
        $categories = $this->categoryModel->all();
        
        return $this->view('seller/add-product', [
            'store' => $store,
            'categories' => $categories
        ]);
    }

    // api untuk menyimpan produk baru (FIXED)
    public function store() {
        try {
            // ambil user id dari session
            $userId = $_SESSION['user_id'] ?? null;
            
            if (!$userId) {
                return $this->error('unauthorized', 401);
            }
            
            // ambil store_id seller
            $store = $this->storeModel->findByUserId($userId);
            
            if (!$store) {
                return $this->error('toko tidak ditemukan', 404);
            }

            // ambil data input dari POST
            $productName = trim($_POST['product_name'] ?? '');
            $description = $_POST['description'] ?? '';
            $price = (int)($_POST['price'] ?? 0);
            $stock = (int)($_POST['stock'] ?? 0);
            
            // handle category_ids dengan benar
            $categoryIds = [];
            if (isset($_POST['category_ids']) && is_array($_POST['category_ids'])) {
                $categoryIds = $_POST['category_ids'];
            }

            // validasi input
            if (empty($productName)) {
                return $this->error('nama produk wajib diisi', 400);
            }

            if (strlen($productName) > 200) {
                return $this->error('nama produk maksimal 200 karakter', 400);
            }

            if (empty($description)) {
                return $this->error('deskripsi produk wajib diisi', 400);
            }

            if ($price < 1000) {
                return $this->error('harga minimal rp 1.000', 400);
            }

            if ($stock < 0) {
                return $this->error('stok tidak valid', 400);
            }

            if (empty($categoryIds)) {
                return $this->error('pilih minimal satu kategori', 400);
            }

            // handle upload image jika ada
            $imagePath = null;
            if (isset($_FILES['main_image']) && $_FILES['main_image']['error'] === UPLOAD_ERR_OK) {
                $imagePath = $this->handleImageUpload($_FILES['main_image']);
                
                if (!$imagePath) {
                    return $this->error('gagal mengupload gambar', 500);
                }
            }

            // buat produk baru
            $productData = [
                'store_id' => $store['store_id'],
                'product_name' => $productName,
                'description' => $description,
                'price' => $price,
                'stock' => $stock,
                'main_image_path' => $imagePath
            ];

            // mulai transaksi
            $this->productModel->beginTransaction();

            try {
                // insert produk
                $newProduct = $this->productModel->create($productData);

                if (!$newProduct || !isset($newProduct['product_id'])) {
                    throw new Exception('gagal membuat produk');
                }

                // tambahkan kategori
                foreach ($categoryIds as $categoryId) {
                    $categoryId = (int)$categoryId;
                    $this->productModel->addCategory($newProduct['product_id'], $categoryId);
                }

                // commit transaksi
                $this->productModel->commit();

                return $this->success('produk berhasil ditambahkan', $newProduct);

            } catch (Exception $e) {
                // rollback jika ada error
                $this->productModel->rollback();
                
                // hapus file image jika sudah diupload
                if ($imagePath && file_exists($this->uploadDir . $imagePath)) {
                    unlink($this->uploadDir . $imagePath);
                }
                
                throw $e;
            }

        } catch (Exception $e) {
            error_log('error di productcontroller::store - ' . $e->getMessage());
            return $this->error('terjadi kesalahan: ' . $e->getMessage(), 500);
        }
    }

    // halaman edit product
    public function edit() {
        // ambil user id dari session
        $userId = $_SESSION['user_id'] ?? null;
        
        if (!$userId) {
            return $this->redirect('/login');
        }
        
        // ambil product id dari query string
        $productId = $_GET['id'] ?? null;
        
        if (!$productId) {
            return $this->error('product id tidak ditemukan', 400);
        }
        
        // ambil data produk
        $product = $this->productModel->find($productId);
        
        if (!$product) {
            return $this->error('produk tidak ditemukan', 404);
        }
        
        // ambil data toko seller
        $store = $this->storeModel->findByUserId($userId);
        
        if (!$store) {
            return $this->error('toko tidak ditemukan', 404);
        }
        
        // pastikan produk milik seller ini
        if ($product['store_id'] != $store['store_id']) {
            return $this->error('anda tidak memiliki akses ke produk ini', 403);
        }
        
        // ambil semua kategori
        $categories = $this->categoryModel->all();
        
        // ambil kategori produk ini
        $productCategories = $this->productModel->getProductCategories($productId);
        
        return $this->view('seller/edit-product', [
            'product' => $product,
            'store' => $store,
            'categories' => $categories,
            'productCategories' => $productCategories
        ]);
    }

    // api untuk update produk
    public function update() {
        try {
            // ambil user id dari session
            $userId = $_SESSION['user_id'] ?? null;
            
            if (!$userId) {
                return $this->error('unauthorized', 401);
            }
            
            // ambil product id dari post
            $productId = $_POST['product_id'] ?? null;
            
            if (!$productId) {
                return $this->error('product id tidak ditemukan', 400);
            }
            
            // ambil data produk
            $product = $this->productModel->find($productId);
            
            if (!$product) {
                return $this->error('produk tidak ditemukan', 404);
            }
            
            // ambil store_id seller
            $store = $this->storeModel->findByUserId($userId);
            
            if (!$store) {
                return $this->error('toko tidak ditemukan', 404);
            }
            
            // pastikan produk milik seller ini
            if ($product['store_id'] != $store['store_id']) {
                return $this->error('anda tidak memiliki akses ke produk ini', 403);
            }

            // ambil data input
            $productName = trim($_POST['product_name'] ?? '');
            $description = $_POST['description'] ?? '';
            $price = (int)($_POST['price'] ?? 0);
            $stock = (int)($_POST['stock'] ?? 0);
            $categoryIds = $_POST['category_ids'] ?? [];

            // validasi
            if (empty($productName)) {
                return $this->error('nama produk wajib diisi', 400);
            }

            if ($price < 1000) {
                return $this->error('harga minimal rp 1.000', 400);
            }

            if ($stock < 0) {
                return $this->error('stok tidak valid', 400);
            }

            // handle upload image jika ada
            $imagePath = $product['main_image_path'];
            if (isset($_FILES['main_image']) && $_FILES['main_image']['error'] === UPLOAD_ERR_OK) {
                $newImagePath = $this->handleImageUpload($_FILES['main_image']);
                
                if ($newImagePath) {
                    // hapus image lama jika ada
                    if ($imagePath && file_exists($this->uploadDir . $imagePath)) {
                        unlink($this->uploadDir . $imagePath);
                    }
                    $imagePath = $newImagePath;
                }
            }

            // update produk
            $productData = [
                'product_name' => $productName,
                'description' => $description,
                'price' => $price,
                'stock' => $stock,
                'main_image_path' => $imagePath
            ];

            $updatedProduct = $this->productModel->update($productId, $productData);

            if (!$updatedProduct) {
                return $this->error('gagal memperbarui produk', 500);
            }

            // update kategori - hapus semua lalu insert ulang
            $this->productModel->removeAllCategories($productId);
            
            if (!empty($categoryIds) && is_array($categoryIds)) {
                foreach ($categoryIds as $categoryId) {
                    $this->productModel->addCategory($productId, $categoryId);
                }
            }

            return $this->success('produk berhasil diperbarui', $updatedProduct);

        } catch (Exception $e) {
            error_log('error di productcontroller::update - ' . $e->getMessage());
            return $this->error('terjadi kesalahan: ' . $e->getMessage(), 500);
        }
    }

    // api untuk delete produk
    public function delete() {
        try {
            // ambil user id dari session
            $userId = $_SESSION['user_id'] ?? null;
            
            if (!$userId) {
                return $this->error('unauthorized', 401);
            }
            
            // ambil product id dari body
            $requestBody = file_get_contents('php://input');
            $data = json_decode($requestBody, true);
            $productId = $data['product_id'] ?? null;
            
            if (!$productId) {
                return $this->error('product id tidak ditemukan', 400);
            }
            
            // ambil data produk
            $product = $this->productModel->find($productId);
            
            if (!$product) {
                return $this->error('produk tidak ditemukan', 404);
            }
            
            // ambil store_id seller
            $store = $this->storeModel->findByUserId($userId);
            
            if (!$store) {
                return $this->error('toko tidak ditemukan', 404);
            }
            
            // pastikan produk milik seller ini
            if ($product['store_id'] != $store['store_id']) {
                return $this->error('anda tidak memiliki akses ke produk ini', 403);
            }

            // hapus produk (cascade akan menghapus category_items)
            $deleted = $this->productModel->delete($productId);

            if (!$deleted) {
                return $this->error('gagal menghapus produk', 500);
            }

            // hapus image file jika ada
            if ($product['main_image_path'] && file_exists($this->uploadDir . $product['main_image_path'])) {
                unlink($this->uploadDir . $product['main_image_path']);
            }

            return $this->success('produk berhasil dihapus');

        } catch (Exception $e) {
            error_log('error di productcontroller::delete - ' . $e->getMessage());
            return $this->error('terjadi kesalahan: ' . $e->getMessage(), 500);
        }
    }

    // helper function untuk upload image
    private function handleImageUpload($file) {
        try {
            // validasi file
            $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
            $maxSize = 2 * 1024 * 1024; // 2mb

            if (!in_array($file['type'], $allowedTypes)) {
                throw new Exception('format gambar tidak valid');
            }

            if ($file['size'] > $maxSize) {
                throw new Exception('ukuran gambar terlalu besar');
            }

            // generate unique filename
            $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
            $filename = 'product_' . time() . '_' . uniqid() . '.' . $extension;
            $filepath = $this->uploadDir . $filename;

            // pindahkan file
            if (move_uploaded_file($file['tmp_name'], $filepath)) {
                return $filename;
            }

            throw new Exception('gagal memindahkan file');

        } catch (Exception $e) {
            error_log('error upload image: ' . $e->getMessage());
            return null;
        }
    }
=======
    private $authService;
    private $csrfService;
    private $logger;

    public function __construct(
        Product $productModel,
        Category $categoryModel,
        AuthService $authService,
        CSRFService $csrfService,
        LoggerService $logger
    ) {
        $this->productModel = $productModel;
        $this->categoryModel = $categoryModel;
        $this->authService = $authService;
        $this->csrfService = $csrfService;
        $this->logger = $logger;
    }

    // View all products for seller
    public function index() {
        // TODO: Replace with actual authentication
        $user = ['user_id' => 2, 'name' => 'Seller Test', 'role' => 'SELLER'];
        // $user = $this->authService->getCurrentUser();
        
        try {
            // Get products by store (assuming store_id = 1 for testing)
            $products = $this->productModel->getProductsWithCategory(1);
            
            // Get all categories for filter
            $categories = $this->categoryModel->all();
            
            $this->view('ProductManagement/productPage', [
                'products' => $products,
                'categories' => $categories,
                'user' => $user,
                '_token' => $this->csrfService->getToken()
            ]);
        } catch (Exception $e) {
            $this->logger->error("Failed to load products: " . $e->getMessage());
            $this->view('error/500');
        }
    }

    // Show add form
    public function addForm() {
        // TODO: Replace with actual authentication
        $user = ['user_id' => 2, 'name' => 'Seller Test', 'role' => 'SELLER', 'store_id' => 1];
        
        try {
            // Get all categories
            $categories = $this->categoryModel->all();
            
            $this->view('ProductManagement/addPage', [
                'categories' => $categories,
                'user' => $user,
                '_token' => $this->csrfService->getToken()
            ]);
        } catch (Exception $e) {
            $this->logger->logError("Failed to load add form: " . $e->getMessage());
            $this->view('error/500');
        }
    }

    // Add new product
    public function add() {
        // Turn off error display for JSON response
        ini_set('display_errors', '0');
        error_reporting(E_ALL);
        
        // Clear any output buffer
        while (ob_get_level()) {
            ob_end_clean();
        }
        
        // Start output buffering to catch any stray output
        ob_start();
        
        header('Content-Type: application/json');
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            ob_end_flush();
            return;
        }
        
        try {
            // Verify CSRF token
            $headers = getallheaders();
            $token = $headers['X-CSRF-Token'] ?? $_POST['_token'] ?? '';
            
            if (!$this->csrfService->validateToken($token)) {
                http_response_code(403);
                echo json_encode(['success' => false, 'message' => 'Invalid CSRF token']);
                ob_end_flush();
                return;
            }
            
            // Validate required fields
            if (empty($_POST['product_name']) || empty($_POST['price']) || 
                empty($_POST['stock']) || empty($_POST['category_id'])) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Semua field wajib harus diisi']);
                ob_end_flush();
                return;
            }
            
            // Validate image upload
            if (!isset($_FILES['main_image']) || $_FILES['main_image']['error'] !== UPLOAD_ERR_OK) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Foto produk harus diupload']);
                ob_end_flush();
                return;
            }
            
            // Handle image upload
            $uploadResult = $this->handleImageUpload($_FILES['main_image']);
            
            if (!$uploadResult['success']) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => $uploadResult['message']]);
                ob_end_flush();
                return;
            }
            
            // TODO: Get actual store_id from authenticated user
            $storeId = 1;
            
            // Prepare product data
            $productData = [
                'store_id' => $storeId,
                'product_name' => $_POST['product_name'],
                'description' => $_POST['description'] ?? null,
                'price' => $_POST['price'],
                'stock' => $_POST['stock'],
                'main_image_path' => $uploadResult['path']
            ];
            
            // Create product
            $result = $this->productModel->create($productData);
            
            if ($result) {
                // Add to category_items table
                $productId = $result['product_id'];
                $categoryId = $_POST['category_id'];
                
                // Insert into category_items
                try {
                    $this->productModel->addToCategory($productId, $categoryId);
                } catch (Exception $categoryException) {
                    // Rollback: delete the created product if category_items insert fails
                    $this->productModel->delete($productId);
                    
                    // Delete uploaded image
                    if (isset($uploadResult['path'])) {
                        $imagePath = __DIR__ . '/../../public/' . $uploadResult['path'];
                        if (file_exists($imagePath)) {
                            unlink($imagePath);
                        }
                    }
                    
                    throw new Exception("Gagal menambahkan kategori produk: " . $categoryException->getMessage());
                }
                
                $this->logger->logInfo("Product created successfully: {$productId}");
                echo json_encode([
                    'success' => true,
                    'message' => 'Produk berhasil ditambahkan'
                ]);
                ob_end_flush();
            } else {
                // Delete uploaded image if product creation failed
                if (isset($uploadResult['path'])) {
                    $imagePath = __DIR__ . '/../../public/' . $uploadResult['path'];
                    if (file_exists($imagePath)) {
                        unlink($imagePath);
                    }
                }
                
                http_response_code(500);
                echo json_encode(['success' => false, 'message' => 'Gagal menambahkan produk']);
                ob_end_flush();
            }
            
        } catch (Exception $e) {
            // Delete uploaded image if exists
            if (isset($uploadResult) && isset($uploadResult['path'])) {
                $imagePath = __DIR__ . '/../../public/' . $uploadResult['path'];
                if (file_exists($imagePath)) {
                    @unlink($imagePath);
                }
            }
            
            $this->logger->logError("Failed to add product: " . $e->getMessage());
            http_response_code(500);
            echo json_encode([
                'success' => false, 
                'message' => 'Terjadi kesalahan: ' . $e->getMessage()
            ]);
            ob_end_flush();
        }
    }

    // Show edit form
    public function edit($productId) {
        // TODO: Replace with actual authentication
        $user = ['user_id' => 2, 'name' => 'Seller Test', 'role' => 'SELLER', 'store_id' => 1];
        
        try {
            // Get product details
            $product = $this->productModel->find($productId);
            
            if (!$product) {
                $this->view('error/404');
                return;
            }
            
            // TODO: Verify user owns this product's store
            // if ($product['store_id'] !== $user['store_id']) {
            //     $this->view('error/403');
            //     return;
            // }
            
            // Get all categories
            $categories = $this->categoryModel->all();
            
            $this->view('ProductManagement/updatePage', [
                'product' => $product,
                'categories' => $categories,
                'user' => $user,
                '_token' => $this->csrfService->getToken()
            ]);
        } catch (Exception $e) {
            $this->logger->logError("Failed to load edit form: " . $e->getMessage());
            $this->view('error/500');
        }
    }

    // Update product
    public function update($productId) {
        // Turn off error display for JSON response
        ini_set('display_errors', '0');
        error_reporting(E_ALL);
        
        // Clear any output buffer
        while (ob_get_level()) {
            ob_end_clean();
        }
        
        // Start output buffering to catch any stray output
        ob_start();
        
        header('Content-Type: application/json');
        
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            ob_end_flush();
            return;
        }
        
        try {
            // Verify CSRF token
            $headers = getallheaders();
            $token = $headers['X-CSRF-Token'] ?? $_POST['_token'] ?? '';
            
            if (!$this->csrfService->validateToken($token)) {
                http_response_code(403);
                echo json_encode(['success' => false, 'message' => 'Invalid CSRF token']);
                ob_end_flush();
                return;
            }
            
            // Get existing product
            $existingProduct = $this->productModel->find($productId);
            
            if (!$existingProduct) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Produk tidak ditemukan']);
                ob_end_flush();
                return;
            }
            
            // TODO: Verify user owns this product's store
            
            // Prepare update data
            $updateData = [
                'product_name' => $_POST['product_name'] ?? $existingProduct['product_name'],
                'description' => $_POST['description'] ?? $existingProduct['description'],
                'price' => $_POST['price'] ?? $existingProduct['price'],
                'stock' => $_POST['stock'] ?? $existingProduct['stock']
            ];
            
            // Handle image upload if provided
            if (isset($_FILES['main_image']) && $_FILES['main_image']['error'] === UPLOAD_ERR_OK) {
                $uploadResult = $this->handleImageUpload($_FILES['main_image']);
                
                if ($uploadResult['success']) {
                    $updateData['main_image_path'] = $uploadResult['path'];
                    
                    // Delete old image if exists and different
                    if ($existingProduct['main_image_path'] && $existingProduct['main_image_path'] !== $uploadResult['path']) {
                        $oldImagePath = __DIR__ . '/../../public/' . $existingProduct['main_image_path'];
                        if (file_exists($oldImagePath)) {
                            unlink($oldImagePath);
                        }
                    }
                } else {
                    http_response_code(400);
                    echo json_encode(['success' => false, 'message' => $uploadResult['message']]);
                    ob_end_flush();
                    return;
                }
            }
            
            // Update product
            $result = $this->productModel->update($productId, $updateData);
            
            if ($result) {
                $this->logger->logInfo("Product {$productId} updated successfully");
                echo json_encode([
                    'success' => true,
                    'message' => 'Produk berhasil diupdate'
                ]);
                ob_end_flush();
            } else {
                http_response_code(500);
                echo json_encode(['success' => false, 'message' => 'Gagal mengupdate produk']);
                ob_end_flush();
            }
            
        } catch (Exception $e) {
            $this->logger->logError("Failed to update product {$productId}: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Terjadi kesalahan: ' . $e->getMessage()]);
            ob_end_flush();
        }
    }
    
    // Handle image upload
    private function handleImageUpload($file) {
        try {
            $maxSize = 2 * 1024 * 1024; // 2MB
            $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
            $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];
            
            // Validate file size
            if ($file['size'] > $maxSize) {
                return ['success' => false, 'message' => 'Ukuran file maksimal 2MB'];
            }
            
            // Get file extension
            $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
            
            // Validate file extension
            if (!in_array($extension, $allowedExtensions)) {
                return ['success' => false, 'message' => 'Format file harus JPG, PNG, atau GIF'];
            }
            
            // Validate MIME type (optional, as backup)
            if (function_exists('finfo_open')) {
                $finfo = finfo_open(FILEINFO_MIME_TYPE);
                $mimeType = finfo_file($finfo, $file['tmp_name']);
                finfo_close($finfo);
                
                if (!in_array($mimeType, $allowedTypes)) {
                    return ['success' => false, 'message' => 'Tipe file tidak valid'];
                }
            }
            
            // Generate unique filename
            $filename = 'product_' . time() . '_' . uniqid() . '.' . $extension;
            $uploadDir = __DIR__ . '/../../public/asset/images/products/';
            
            // Create directory if not exists
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0755, true);
            }
            
            $uploadPath = $uploadDir . $filename;
            
            // Move uploaded file
            if (move_uploaded_file($file['tmp_name'], $uploadPath)) {
                return [
                    'success' => true,
                    'path' => 'asset/images/products/' . $filename
                ];
            } else {
                return ['success' => false, 'message' => 'Gagal mengupload file'];
            }
        } catch (Exception $e) {
            return ['success' => false, 'message' => 'Error upload: ' . $e->getMessage()];
        }
    }

    // Delete product (soft delete)
    public function delete($productId) {
        // Clear any output buffer
        if (ob_get_level()) {
            ob_clean();
        }
        
        header('Content-Type: application/json');
        
        try {
            // Verify CSRF token
            $headers = getallheaders();
            $token = $headers['X-CSRF-Token'] ?? $_POST['_token'] ?? '';
            
            if (!$this->csrfService->validateToken($token)) {
                http_response_code(403);
                echo json_encode([
                    'success' => false,
                    'message' => 'Invalid CSRF token'
                ]);
                return;
            }

            // TODO: Verify user owns this product's store
            // $user = $this->authService->getCurrentUser();
            $orderItemModel = new OrderItem();
            if ($orderItemModel->checkProductInOrders($productId)) {
                http_response_code(403);
                echo json_encode([
                    'success' => false,
                    'message' => 'Produk sedang dalam pesanan dan tidak dapat dihapus'
                ]);
                return;
            }
            // Soft delete the product
            $result = $this->productModel->softDelete($productId);
            
            if ($result) {
                $this->logger->info("Product {$productId} deleted successfully");
                echo json_encode([
                    'success' => true,
                    'message' => 'Produk berhasil dihapus'
                ]);
            } else {
                http_response_code(500);
                echo json_encode([
                    'success' => false,
                    'message' => 'Gagal menghapus produk'
                ]);
            }
        } catch (Exception $e) {
            $this->logger->error("Failed to delete product {$productId}: " . $e->getMessage());
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Terjadi kesalahan: ' . $e->getMessage()
            ]);
        }
    }

>>>>>>> origin/Cart-Checkout-Order:src/app/Controller/ProductController.php
}