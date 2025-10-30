<?php

namespace Controller;

use Base\Controller;
use Model\CartItem;
use Model\Product;
use Service\CSRFService;
use Service\LoggerService;
use Exception;

class CartItemController extends Controller
{
    private $cartItemModel;
    private $productModel;
    private $csrfService;
    private $logger;

    public function __construct(
        CartItem $cartItemModel,
        Product $productModel,
        CSRFService $csrfService,
        LoggerService $logger
    ) {
        $this->cartItemModel = $cartItemModel;
        $this->productModel = $productModel;
        $this->csrfService = $csrfService;
        $this->logger = $logger;
    }

    // Display Cart Page
    public function index()
    {
        // For testing: hardcoded buyer_id = 1
        $buyerId = 1;

        try {
            $cartSummary = $this->cartItemModel->getCartSummary($buyerId);
            
            $this->view('CartManagement/cartPage', [
                'cartItems' => $cartSummary['stores'] ?? [],
                'storeCount' => $cartSummary['store_count'] ?? 0,
                'totalItems' => $cartSummary['total_items'] ?? 0,
                'totalPrice' => $cartSummary['total_price'] ?? 0,
                '_token' => $this->csrfService->getToken()
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Failed to load cart page', [
                'buyer_id' => $buyerId,
                'error' => $e->getMessage()
            ]);
            http_response_code(500);
            echo "Error loading cart: " . $e->getMessage();
        }
    }


    public function addToCart()
    {
        header('Content-Type: application/json');
        
        try {
            // Validate CSRF token
            if (!$this->csrfService->validateToken($_POST['_token'] ?? '')) {
                throw new Exception('Invalid CSRF token');
            }

            $buyerId = 1; // Hardcoded for testing
            $productId = $_POST['product_id'] ?? null;
            $quantity = $_POST['quantity'] ?? 1;

            if (!$productId || !is_numeric($productId)) {
                throw new Exception('Invalid product ID');
            }

            if (!is_numeric($quantity) || $quantity < 1) {
                throw new Exception('Invalid quantity');
            }

            // Check if product exists and not soft deleted
            $product = $this->productModel->find($productId);
            if (!$product || $product['deleted_at']) {
                throw new Exception('Product not found');
            }

            // Check stock availability
            if ($product['stock'] < $quantity) {
                throw new Exception('Insufficient stock available');
            }

            // Check if item already in cart
            $existingItem = $this->cartItemModel->findByBuyerAndProduct($buyerId, $productId);
            
            if ($existingItem) {
                $newQuantity = $existingItem['quantity'] + $quantity;
                
                if ($newQuantity > $product['stock']) {
                    throw new Exception('Total quantity exceeds available stock');
                }

                $this->cartItemModel->update($existingItem['cart_item_id'], [
                    'quantity' => $newQuantity
                ]);
            } else {
                // Create new cart item
                $this->cartItemModel->create([
                    'buyer_id' => $buyerId,
                    'product_id' => $productId,
                    'quantity' => $quantity
                ]);
            }

            $cartSummary = $this->cartItemModel->getCartSummary($buyerId);

            echo json_encode([
                'success' => true,
                'message' => 'Product added to cart',
                'cartSummary' => $cartSummary
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Add to cart failed', [
                'error' => $e->getMessage(),
                'post_data' => $_POST
            ]);

            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => $e->getMessage()
            ]);
        }
    }

    public function updateQuantity($id)
    {
        header('Content-Type: application/json');
        
        try {
            // Validate CSRF token
            if (!$this->csrfService->validateToken($_POST['_token'] ?? '')) {
                throw new Exception('Invalid CSRF token');
            }

            $buyerId = 1; // Hardcoded for testing
            $quantity = $_POST['quantity'] ?? null;

            if (!is_numeric($quantity) || $quantity < 1) {
                throw new Exception('Invalid quantity');
            }

            // Get cart item
            $cartItem = $this->cartItemModel->find($id);
            if (!$cartItem || $cartItem['buyer_id'] != $buyerId) {
                throw new Exception('Cart item not found');
            }

            // Check product stock
            $product = $this->productModel->find($cartItem['product_id']);
            if (!$product || $product['deleted_at']) {
                throw new Exception('Product not available');
            }

            if ($quantity > $product['stock']) {
                throw new Exception('Quantity exceeds available stock');
            }

            // Update quantity
            $this->cartItemModel->update($id, ['quantity' => $quantity]);

            $cartSummary = $this->cartItemModel->getCartSummary($buyerId);
            $itemSubtotal = $product['price'] * $quantity;

            echo json_encode([
                'success' => true,
                'message' => 'Quantity updated',
                'cart_item_id' => $id,
                'item_subtotal' => $itemSubtotal,
                'cartSummary' => $cartSummary,
                'data' => [
                    'total_price' => $cartSummary['total_price']
                ]
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Update quantity failed', [
                'cart_item_id' => $id,
                'error' => $e->getMessage()
            ]);

            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => $e->getMessage()
            ]);
        }
    }


    public function addQuantity($id)
    {
        header('Content-Type: application/json');
        
        try {
            // Validate CSRF token
            if (!$this->csrfService->validateToken($_POST['_token'] ?? '')) {
                throw new Exception('Invalid CSRF token');
            }

            $buyerId = 1; // Hardcoded for testing

            // Get cart item
            $cartItem = $this->cartItemModel->find($id);
            if (!$cartItem || $cartItem['buyer_id'] != $buyerId) {
                throw new Exception('Cart item not found');
            }

            $newQuantity = $cartItem['quantity'] + 1;

            // Check product stock
            $product = $this->productModel->find($cartItem['product_id']);
            if (!$product || $product['deleted_at']) {
                throw new Exception('Product not available');
            }

            if ($newQuantity > $product['stock']) {
                throw new Exception('Cannot exceed available stock');
            }

            // Update quantity
            $this->cartItemModel->update($id, ['quantity' => $newQuantity]);

            $cartSummary = $this->cartItemModel->getCartSummary($buyerId);
            $itemSubtotal = $product['price'] * $newQuantity;

            echo json_encode([
                'success' => true,
                'message' => 'Quantity increased',
                'cart_item_id' => $id,
                'new_quantity' => $newQuantity,
                'item_subtotal' => $itemSubtotal,
                'cartSummary' => $cartSummary
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Add quantity failed', [
                'cart_item_id' => $id,
                'error' => $e->getMessage()
            ]);

            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => $e->getMessage()
            ]);
        }
    }


    public function reduceQuantity($id)
    {
        header('Content-Type: application/json');
        
        try {
            // Validate CSRF token
            if (!$this->csrfService->validateToken($_POST['_token'] ?? '')) {
                throw new Exception('Invalid CSRF token');
            }

            $buyerId = 1; // Hardcoded for testing

            // Get cart item
            $cartItem = $this->cartItemModel->find($id);
            if (!$cartItem || $cartItem['buyer_id'] != $buyerId) {
                throw new Exception('Cart item not found');
            }

            $newQuantity = $cartItem['quantity'] - 1;

            if ($newQuantity < 1) {
                throw new Exception('Quantity cannot be less than 1');
            }

            // Update quantity
            $this->cartItemModel->update($id, ['quantity' => $newQuantity]);

            $product = $this->productModel->find($cartItem['product_id']);
            $cartSummary = $this->cartItemModel->getCartSummary($buyerId);
            $itemSubtotal = $product['price'] * $newQuantity;

            echo json_encode([
                'success' => true,
                'message' => 'Quantity decreased',
                'cart_item_id' => $id,
                'new_quantity' => $newQuantity,
                'item_subtotal' => $itemSubtotal,
                'cartSummary' => $cartSummary
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Reduce quantity failed', [
                'cart_item_id' => $id,
                'error' => $e->getMessage()
            ]);

            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => $e->getMessage()
            ]);
        }
    }

    public function removeFromCart($id)
    {
        header('Content-Type: application/json');
        
        try {
            $buyerId = 1; // Hardcoded for testing

            // Get cart item
            $cartItem = $this->cartItemModel->find($id);
            if (!$cartItem || $cartItem['buyer_id'] != $buyerId) {
                throw new Exception('Cart item not found');
            }

            // Delete cart item
            $this->cartItemModel->delete($id);

            $cartSummary = $this->cartItemModel->getCartSummary($buyerId);

            echo json_encode([
                'success' => true,
                'message' => 'Item removed from cart',
                'cartSummary' => $cartSummary
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Remove from cart failed', [
                'cart_item_id' => $id,
                'error' => $e->getMessage()
            ]);

            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => $e->getMessage()
            ]);
        }
    }

    public function cartItemCount()
    {
        header('Content-Type: application/json');
        
        try {
            $buyerId = 1; // Hardcoded for testing
            
            $cartSummary = $this->cartItemModel->getCartSummary($buyerId);

            echo json_encode([
                'success' => true,
                'total_items' => $cartSummary['total_items'] ?? 0,
                'total_price' => $cartSummary['total_price'] ?? 0
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Get cart count failed', [
                'error' => $e->getMessage()
            ]);

            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => $e->getMessage(),
                'total_items' => 0
            ]);
        }
    }
}