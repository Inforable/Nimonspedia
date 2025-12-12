<?php

namespace Service;

use Repository\OrderRepository;
use Repository\OrderItemRepository;
use Repository\UserRepository;
use Repository\ProductRepository;
use Service\CartService;
use Service\NotificationService;
use Entity\Order;
use Exception\InsufficientBalanceException;
use Exception\InsufficientStockException;
use Exception\NotFoundException;
use Exception\ForbiddenException;
use Exception\DatabaseException;
use Entity\OrderItem;
use Exception;

class OrderService
{
    private OrderRepository $orderRepo;
    private OrderItemRepository $orderItemRepo;
    private UserRepository $userRepo;
    private ProductRepository $productRepo;
    private CartService $cartService;
    private NotificationService $notificationService;

    // Ctor
    public function __construct(OrderRepository $orderRepo, OrderItemRepository $orderItemRepo, UserRepository $userRepo, ProductRepository $productRepo, CartService $cartService, NotificationService $notificationService) {
        $this->orderRepo = $orderRepo;
        $this->orderItemRepo = $orderItemRepo;
        $this->userRepo = $userRepo;
        $this->productRepo = $productRepo;
        $this->cartService = $cartService;
        $this->notificationService = $notificationService;
    }

    // Complete order placement process
    public function placeOrder(int $buyerId, string $shippingAddress, int $confirmedTotalPrice): array {
        $buyer = $this->userRepo->find($buyerId);
        $cartSummary = $this->cartService->getCartSummary($buyerId);
        $grandTotal = $cartSummary['grand_total'];

        // Validate checkout data
        if ($grandTotal === 0) {
            throw new Exception('Keranjang kosong.');
        }
        if ($confirmedTotalPrice != $grandTotal) {
            throw new \Exception('Total harga tidak cocok. Silakan ulangi checkout.');
        }
        if (!$buyer->hasEnoughBalance($grandTotal)) {
            throw new InsufficientBalanceException($grandTotal, $buyer->getBalance());
        }
        if (!$shippingAddress) {
            throw new \Exception('Alamat pengiriman wajib diisi.');
        }

        // Process transaction atomically
        $this->userRepo->beginTransaction();
        
        try {
            // Deduct buyer balance
            $this->userRepo->deductBalance($buyerId, $grandTotal);

            // Create orders and reduce stock
            $this->processCheckoutTransaction($buyerId, $cartSummary, $shippingAddress);

            // Clear cart
            $this->cartService->clearCart($buyerId);
            
            // Commit transaction
            $this->userRepo->commit();
            
            // Get updated buyer data
            $updatedBuyer = $this->userRepo->find($buyerId);
            
            return [
                'total_price' => $grandTotal,
                'new_balance' => $updatedBuyer->getBalance()
            ];
            
        } catch (Exception $e) {
            $this->userRepo->rollback();
            throw $e;
        }
    }

    // Process checkout transaction: create orders, order items, reduce stock
    public function processCheckoutTransaction(int $buyerId, array $cartSummary, string $shippingAddress) {
        foreach ($cartSummary['stores'] as $store) {
            // Create Order entity
            $orderEntity = new Order([
                'buyer_id' => $buyerId,
                'store_id' => $store['store_id'],
                'total_price' => $store['subtotal'],
                'shipping_address' => $shippingAddress,
                'status' => Order::STATUS_WAITING_APPROVAL
            ]);

            // Save order
            $newOrder = $this->orderRepo->create($orderEntity);
            if (!$newOrder) {
                throw new Exception('Gagal membuat order untuk toko ID: ' . $store['store_id']);
            }
            $orderId = $newOrder->getId();

            // Create order items dan reduce stock
            foreach ($store['items'] as $item) {
                // Create OrderItem entity
                $orderItemEntity = new OrderItem([
                    'order_id' => $orderId,
                    'product_id' => $item['product_id'],
                    'quantity' => $item['quantity'],
                    'price_at_order' => $item['price'],
                    'subtotal' => $item['subtotal']
                ]);
                
                $this->orderItemRepo->create($orderItemEntity);
                
                // Reduce product stock atomically
                $success = $this->productRepo->updateStock($item['product_id'], $item['quantity']);
                if (!$success) {
                    $product = $this->productRepo->find($item['product_id']);
                    throw new InsufficientStockException(
                        $item['product_id'], 
                        $item['quantity'], 
                        $product ? $product->getStock() : 0
                    );
                }
            }
        }
        return true;
    }

    // Process order rejection (refund buyer, restore stock)
    public function rejectOrder(int $orderId, int $storeId, string $rejectReason) {
        $order = $this->orderRepo->find($orderId);

        // Validasi kepemilikan dan status order
        if (!$order || !$order->isWaitingApproval() || $order->getStoreId() !== $storeId) {
            throw new Exception("Order tidak valid untuk ditolak.");
        }
        
        $this->userRepo->beginTransaction();
        try {
            // Refund ke buyer
            $this->userRepo->addBalance($order->getBuyerId(), $order->getTotalPrice());

            // Kembalikan stock produk
            $items = $this->orderItemRepo->findByOrderId($orderId);
            foreach ($items as $item) {
                // Return stock
                $product = $this->productRepo->find($item->getProductId());
                if ($product) {
                    $product->stock = $product->getStock() + $item->getQuantity();
                    $this->productRepo->update($product);
                }
            }
            
            // Update status order
            $order->reject();
            $this->orderRepo->updateStatus($orderId, Order::STATUS_REJECTED);

            $this->userRepo->commit();
            
            // Send notification to buyer
            $this->notificationService->notifyOrderStatus(
                $order->getBuyerId(), 
                $orderId, 
                'rejected',
                ['reject_reason' => $rejectReason]
            );
            
            return true;
        } catch (Exception $e) {
            $this->userRepo->rollback();
            throw new Exception("Gagal memproses penolakan order: " . $e->getMessage());
        }
    }

    // Mengubah status order menjadi on_delivery oleh seller
    public function completeOrder(int $orderId, int $buyerId) {
        $order = $this->orderRepo->find($orderId);

        // Validasi order exists
        if (!$order) {
            throw new NotFoundException("Order tidak ditemukan.");
        }

        // Validasi kepemilikan
        if ($order->getBuyerId() !== $buyerId) {
            throw new ForbiddenException("Anda tidak memiliki akses ke order ini.");
        }

        // Validasi status order
        if ($order->getStatus() !== Order::STATUS_ON_DELIVERY) {
            throw new Exception("Order hanya bisa dikonfirmasi jika sudah dalam pengiriman.");
        }

        $this->userRepo->beginTransaction();
        try {
            // ambil data seller by store_id from order
            $seller = $this->userRepo->findByStoreId($order->getStoreId());
            if (!$seller) throw new NotFoundException("Seller tidak ditemukan untuk order ini.");

            // transfer dana ke seller
            $this->userRepo->addBalance($seller->getId(), $order->getTotalPrice());

            // Refresh seller data
            $seller = $this->userRepo->find($seller->getId());

            // update status order
            $order->setStatus(Order::STATUS_RECEIVED);
            $order->setReceivedAt(date('Y-m-d H:i:s'));
            $this->orderRepo->update($order);
            
            $this->userRepo->commit();
            
            // Send notification to buyer
            $this->notificationService->notifyOrderStatus(
                $order->getBuyerId(), 
                $orderId, 
                'received'
            );
            
            return true;
        } catch (Exception $e) {
            $this->userRepo->rollback();
            throw new Exception("Gagal menyelesaikan order: " . $e->getMessage());
        }

        return true;
    }

    // Memproses persetujuan order oleh seller
    public function approveOrder(int $orderId, int $storeId, string $deliveryTime) {
        $order = $this->orderRepo->find($orderId);

        if (!$order || $order->getStoreId() != $storeId) {
            throw new Exception('Pesanan tidak ditemukan atau Anda tidak memiliki akses.');
        }
        if ($order->getStatus() !== Order::STATUS_WAITING_APPROVAL) {
            throw new Exception('Pesanan ini tidak bisa disetujui.');
        }

        // Convert date string (YYYY-MM-DD) to datetime timestamp
        $deliveryTimestamp = date('Y-m-d H:i:s', strtotime($deliveryTime . ' 23:59:59'));

        $order->setStatus(Order::STATUS_APPROVED);
        $order->setConfirmedAt(date('Y-m-d H:i:s'));
        $order->setDeliveryTime($deliveryTimestamp);
        
        $result = $this->orderRepo->update($order);
        
        // Send notification to buyer
        if ($result) {
            $this->notificationService->notifyOrderStatus(
                $order->getBuyerId(), 
                $orderId, 
                'approved',
                ['delivery_time' => date('d M Y', strtotime($deliveryTime))]
            );
        }
        
        return $result;
    }

    // Mengubah status order menjadi on_delivery oleh seller
    public function setOrderOnDelivery(int $orderId, int $storeId) {
        $order = $this->orderRepo->find($orderId);

        if (!$order) {
            throw new NotFoundException('Pesanan tidak ditemukan.');
        }
        if ($order->getStoreId() !== $storeId) {
            throw new ForbiddenException('Anda tidak memiliki akses ke pesanan ini.');
        }
        if ($order->getStoreId() !== $storeId) {
            throw new ForbiddenException('Anda tidak memiliki akses ke pesanan ini.');
        }
        if ($order->getStatus() !== Order::STATUS_APPROVED) {
            throw new Exception('Pesanan hanya bisa dikirim jika statusnya sudah disetujui.');
        }

        $order->setStatus(Order::STATUS_ON_DELIVERY);
        $result = $this->orderRepo->update($order);
        
        // Send notification to buyer
        if ($result) {
            $deliveryDate = $order->getDeliveryTime();
            $this->notificationService->notifyOrderStatus(
                $order->getBuyerId(), 
                $orderId, 
                'on_delivery',
                ['delivery_time' => $deliveryDate ? date('d M Y', strtotime($deliveryDate)) : '-']
            );
        }
        
        return $result;
    }
}