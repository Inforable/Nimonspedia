<?php

namespace Service;

use Repository\CartItemRepository;
use Repository\ProductRepository;
use Entity\CartItem;
use Exception;
use Exception\InsufficientStockException;
use Exception\NotFoundException;

class CartService
{
    protected CartItemRepository $cartItemRepo;
    protected ProductRepository $productRepo;

    // Ctor
    public function __construct(
        CartItemRepository $cartItemRepo,
        ProductRepository $productRepo
    ) {
        $this->cartItemRepo = $cartItemRepo;
        $this->productRepo = $productRepo;
    }

    // Get cart summary grouped by store
    public function getCartSummary(int $buyerId): array {
        return $this->cartItemRepo->getCartSummary($buyerId);
    }

    // Add item to cart (or update quantity jika sudah ada)
    public function addToCart(int $buyerId, int $productId, int $quantity): bool {
        // Validate product exists dan stock
        $product = $this->productRepo->find($productId);
        if (!$product) {
            throw new NotFoundException('Produk tidak ditemukan.');
        }
        if (!$product->hasEnoughStock($quantity)) {
            throw new InsufficientStockException($productId, $quantity, $product->getStock());
        }

        // Check apakah item sudah ada di cart
        $existingItem = $this->cartItemRepo->findByBuyerIdAndProductId($buyerId, $productId);
        
        if ($existingItem) {
            // Update quantity
            $newQuantity = $existingItem->getQuantity() + $quantity;
            return $this->cartItemRepo->updateQuantity($buyerId, $productId, $newQuantity);
        } else {
            // Insert baru - create CartItem entity
            $cartItem = new CartItem([
                'buyer_id' => $buyerId,
                'product_id' => $productId,
                'quantity' => $quantity
            ]);
            return $this->cartItemRepo->create($cartItem) !== null;
        }
    }

    // Menambahkan item ke keranjang dengan validasi stok dan return info lengkap
    public function addToCartWithValidation(int $buyerId, int $productId, int $quantity) {
        // Validasi produk dan stok        
        $product = $this->productRepo->find($productId);
        if (!$product) {
            throw new Exception('Produk tidak ditemukan.');
        }
        
        // Cek apakah item sudah ada di keranjang
        $existingItem = $this->cartItemRepo->findByBuyerIdAndProductId($buyerId, $productId);
        $totalQuantityNeeded = $quantity;
        
        if ($existingItem) {
            $totalQuantityNeeded = $existingItem->getQuantity() + $quantity;
        }
        
        // Validasi stok total yang dibutuhkan
        if ($product->getStock() < $totalQuantityNeeded) {
            throw new \Exception("Stok tidak mencukupi. Tersedia: {$product->getStock()}, dibutuhkan: {$totalQuantityNeeded}");
        }
        
        // Tambahkan/update item
        if ($existingItem) {
            $existingItem->setQuantity($totalQuantityNeeded);
            $this->cartItemRepo->update($existingItem);
        } else {
            $cartItem = new CartItem([
                'buyer_id' => $buyerId,
                'product_id' => $productId,
                'quantity' => $quantity
            ]);
            $this->cartItemRepo->create($cartItem);
        }
        
        // Return total items count
        $newTotalItems = $this->getCartItemCount($buyerId);
        
        return [
            'success' => true,
            'total_items' => $newTotalItems,
            'added_quantity' => $quantity,
            'product_name' => $product->getProductName()
        ];
    }

    // Mengupdate kuantitas item di keranjang (UNSAFE - tidak ada pengecekan kepemilikan)
    public function updateItemQuantity(int $cartItemId, int $newQuantity) {
        if ($newQuantity <= 0) {
            return $this->cartItemRepo->delete($cartItemId);
        }
        $cartItem = $this->cartItemRepo->find($cartItemId);
        if ($cartItem) {
            $cartItem->setQuantity($newQuantity);
            return $this->cartItemRepo->update($cartItem);
        }
        return false;
    }

    // Menghapus item dari keranjang (UNSAFE - tidak ada pengecekan kepemilikan)
    public function removeItem(int $cartItemId) {
        return $this->cartItemRepo->delete($cartItemId);
    }

    // Mengupdate kuantitas item dengan pengecekan kepemilikan dan return subtotal
    public function updateItemQuantityForBuyer(int $buyerId, int $cartItemId, int $newQuantity) {
        // Cek apakah cart item ini milik buyer
        $cartItem = $this->cartItemRepo->find($cartItemId);
        if (!$cartItem) {
            throw new \Exception('Cart item tidak ditemukan.');
        }
        
        if ($cartItem->getBuyerId() != $buyerId) {
            throw new \Exception('Anda tidak memiliki akses untuk mengubah item ini.');
        }

        // Ambil informasi produk untuk hitung subtotal
        $product = $this->productRepo->find($cartItem->getProductId());
        $itemSubtotal = $product ? ($product->getPrice() * $newQuantity) : 0;

        // Update quantity
        if ($newQuantity <= 0) {
            $this->cartItemRepo->delete($cartItemId);
            return [
                'success' => true,
                'deleted' => true,
                'cart_item_id' => $cartItemId,
                'item_subtotal' => 0
            ];
        }
        
        $cartItem->setQuantity($newQuantity);
        $updateResult = $this->cartItemRepo->update($cartItem);
        
        return [
            'success' => true,
            'deleted' => false,
            'cart_item_id' => $cartItemId,
            'item_subtotal' => $itemSubtotal,
            'new_quantity' => $newQuantity
        ];
    }

    // Clear all items in cart
    public function clearCart(int $buyerId): bool {
        return $this->cartItemRepo->clearCart($buyerId);
    }

    // Get total item count (sum of all quantities)
    public function getCartItemCount(int $buyerId): int {
        return $this->cartItemRepo->countCartItems($buyerId);
    }

    // Get all cart items for buyer
    public function getCartItems(int $buyerId): array {
        return $this->cartItemRepo->getCartItems($buyerId);
    }
}