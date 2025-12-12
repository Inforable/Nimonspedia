<?php

namespace Service;

use Repository\ProductRepository;
use Repository\CategoryRepository;
use Repository\StoreRepository;
use Repository\OrderRepository;
use Service\FileService;
use Service\AdvancedSearchService;
use Exception\NotFoundException;
use Exception\ForbiddenException;
use Validator\ProductValidator;
use Exception\ValidationException;
use Exception;

class ProductService
{
    private ProductRepository $productRepo;
    private CategoryRepository $categoryRepo;
    private StoreRepository $storeRepo;
    private OrderRepository $orderRepo;
    private FileService $fileService;
    private AdvancedSearchService $searchService;
    private ProductValidator $validator;

    public function __construct(ProductRepository $productRepo, CategoryRepository $categoryRepo, StoreRepository $storeRepo, OrderRepository $orderRepo, FileService $fileService, AdvancedSearchService $searchService, ProductValidator $validator) {
        $this->productRepo = $productRepo;
        $this->categoryRepo = $categoryRepo;
        $this->storeRepo = $storeRepo;
        $this->orderRepo = $orderRepo;
        $this->fileService = $fileService;
        $this->searchService = $searchService;
        $this->validator = $validator;
    }

    // Create product with validation and file handling
    public function createProduct(int $sellerId, array $data, ?array $fileData): array {
        // Get seller's store
        $store = $this->storeRepo->findByUserId($sellerId);
        if (!$store) {
            throw new NotFoundException('Store not found for this seller');
        }

        // Validate input
        $this->validator->validate($data, $fileData, false);

        // Handle image upload
        $imagePath = null;
        if ($fileData && $fileData['error'] === UPLOAD_ERR_OK) {
            $imagePath = $this->fileService->handleUpload(
                $fileData, 
                'products', 
                ['image/jpeg', 'image/png', 'image/webp'], 
                2*1024*1024
            );
        }

        // Start transaction
        $this->productRepo->beginTransaction();
        
        try {
            // Create product entity
            $product = new Product();
            $product->setStoreId($store->getId());
            $product->setProductName($data['product_name']);
            $product->setDescription($data['description']);
            $product->setPrice((int)$data['price']);
            $product->setStock((int)$data['stock']);
            $product->setMainImagePath($imagePath);
            
            $product = $this->productRepo->create($product);
            
            // Add categories
            if (!empty($data['category_ids']) && is_array($data['category_ids'])) {
                foreach ($data['category_ids'] as $categoryId) {
                    $this->productRepo->execute(
                        'INSERT INTO product_categories (product_id, category_id) VALUES (?, ?)',
                        [$product->getId(), (int)$categoryId]
                    );
                }
            }

            $this->productRepo->commit();

            // Index for search
            $this->searchService->indexProduct(
                $product->getId(),
                $data['product_name'],
                $data['description']
            );

            return $product->toArray();
            
        } catch (Exception $e) {
            $this->productRepo->rollback();
            
            // Cleanup uploaded file if transaction failed
            if ($imagePath) {
                $this->fileService->deleteFile($imagePath);
            }
            
            throw $e;
        }
    }

    // Update product with validation and file handling
    public function updateProduct(int $sellerId, int $productId, array $data, ?array $fileData): array {
        // Get seller's store
        $store = $this->storeRepo->findByUserId($sellerId);
        if (!$store) {
            throw new NotFoundException('Store not found for this seller');
        }

        // Get product and verify ownership
        $product = $this->productRepo->find($productId);
        if (!$product) {
            throw new NotFoundException('Product not found');
        }
        if ($product->store_id != $store->getId()) {
            throw new ForbiddenException('Access denied to this product');
        }

        // Validate input
        $this->validator->validate($data, $fileData, true);

        $updateData = [
            'product_name' => $data['product_name'],
            'description' => $data['description'],
            'price' => (int)$data['price'],
            'stock' => (int)$data['stock'],
        ];

        // Handle new image upload
        $oldImagePath = $product->main_image_path;
        if ($fileData && $fileData['error'] === UPLOAD_ERR_OK) {
            $updateData['main_image_path'] = $this->fileService->handleUpload(
                $fileData,
                'products',
                ['image/jpeg', 'image/png', 'image/webp'],
                2*1024*1024
            );
        }

        // Start transaction
        $this->productRepo->beginTransaction();
        
        try {
            // Update product entity
            $product->setProductName($updateData['product_name']);
            $product->setDescription($updateData['description']);
            $product->setPrice($updateData['price']);
            $product->setStock($updateData['stock']);
            if (!empty($updateData['main_image_path'])) {
                $product->setMainImagePath($updateData['main_image_path']);
            }
            
            $this->productRepo->update($product);
            
            // Update categories
            $this->productRepo->execute(
                'DELETE FROM product_categories WHERE product_id = ?',
                [$productId]
            );
            
            if (!empty($data['category_ids']) && is_array($data['category_ids'])) {
                foreach ($data['category_ids'] as $categoryId) {
                    $this->productRepo->execute(
                        'INSERT INTO product_categories (product_id, category_id) VALUES (?, ?)',
                        [$productId, (int)$categoryId]
                    );
                }
            }
            
            $this->productRepo->commit();

            // Delete old image if new one uploaded
            if (isset($updateData['main_image_path']) && $oldImagePath) {
                $this->fileService->deleteFile($oldImagePath);
            }

            // Re-index for search
            $updatedProduct = $this->productRepo->find($productId);
            $this->searchService->indexProduct(
                $productId,
                $updatedProduct->product_name,
                $updatedProduct->description
            );

            return $updatedProduct->toArray();
            
        } catch (Exception $e) {
            $this->productRepo->rollback();
            
            // Cleanup new uploaded file if transaction failed
            if (isset($updateData['main_image_path'])) {
                $this->fileService->deleteFile($updateData['main_image_path']);
            }
            
            throw $e;
        }
    }

    // Delete product with check
    public function deleteProduct(int $sellerId, int $productId): bool {
        // Get seller's store
        $store = $this->storeRepo->findByUserId($sellerId);
        if (!$store) {
            throw new NotFoundException('Store not found for this seller');
        }

        // Get product and verify ownership
        $product = $this->productRepo->find($productId);
        if (!$product) {
            throw new NotFoundException('Product not found');
        }
        if ($product->store_id != $store->getId()) {
            throw new ForbiddenException('Access denied to this product');
        }

        // Check if product is in pending orders
        $result = $this->orderRepo->fetchOne(
            "SELECT COUNT(*) as count FROM order_items oi
             JOIN orders o ON oi.order_id = o.order_id
             WHERE oi.product_id = ? 
             AND o.status IN ('waiting_approval', 'approved', 'on_delivery')",
            [$productId]
        );

        if ($result && (int)$result['count'] > 0) {
            throw new Exception('Cannot delete product with pending orders');
        }

        // Soft delete by updating entity
        $product->setDeletedAt(date('Y-m-d H:i:s'));
        return $this->productRepo->update($product);
    }

    // Get product with categories loaded
    public function getProductWithCategories(int $productId): ?array {
        $product = $this->productRepo->find($productId);
        if (!$product) {
            return null;
        }

        $productData = $product->toArray();
        
        // Load categories
        $categories = $this->productRepo->query(
            "SELECT c.* FROM categories c
             JOIN product_categories pc ON c.category_id = pc.category_id
             WHERE pc.product_id = ?",
            [$productId]
        );
        
        $productData['categories'] = $categories;
        
        return $productData;
    }
}
