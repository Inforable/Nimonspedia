<?php

namespace Controller;

use Base\Controller;
use Repository\UserRepository;
use Service\AuthService;
use Service\LoggerService;
use Service\CSRFService;
use Core\Request;
use Exception;

class BalanceController extends Controller
{
    private UserRepository $userRepo;
    private AuthService $authService;
    private LoggerService $logger;
    private CSRFService $csrfService;
    private Request $request;

    // Ctor
    public function __construct(
        UserRepository $userRepo,
        AuthService $authService,
        LoggerService $logger,
        CSRFService $csrfService,
        Request $request
    ) {
        $this->userRepo = $userRepo;
        $this->authService = $authService;
        $this->logger = $logger;
        $this->csrfService = $csrfService;
        $this->request = $request;
    }

    // API untuk top up balance
    public function topUp() {
        $buyerId = $this->authService->getCurrentUserId();

        try {
            $amount = (int)($this->request->post('amount', 0));

            // Validasi jumlah minimum
            if ($amount < 10000) {
                return $this->jsonError('Minimal top-up adalah Rp 10.000.', [], 400);
            }

            // Validasi jumlah maksimum
            if ($amount > 100000000) {
                return $this->jsonError('Maksimal top-up adalah Rp 100.000.000.', [], 400);
            }

            // Add balance
            $this->userRepo->addBalance($buyerId, $amount);
            
            // Get updated user
            $userEntity = $this->userRepo->find($buyerId);
            $newBalance = $userEntity->balance;
            $this->authService->updateUserSession(['balance' => $newBalance]);

            $this->logger->logInfo('TopUp success', ['buyer_id' => $buyerId, 'amount' => $amount, 'new_balance' => $newBalance]);

            return $this->jsonSuccess('Top-up berhasil!', [
                'new_balance' => $newBalance
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Top-up failed', ['buyer_id' => $buyerId, 'error' => $e->getMessage()]);
            return $this->jsonServerError('Terjadi kesalahan saat top-up: ' . $e->getMessage());
        }
    }

    // API untuk mendapatkan balance saat ini
    public function getCurrentBalance() {
        $buyerId = $this->authService->getCurrentUserId();

        try {
            $userEntity = $this->userRepo->find($buyerId);
            
            if (!$userEntity) {
                return $this->jsonNotFound('User tidak ditemukan.');
            }
            
            return $this->jsonSuccess('Balance retrieved successfully', [
                'balance' => $userEntity->balance
            ]);

        } catch (Exception $e) {
            $this->logger->logError('Get balance failed', ['buyer_id' => $buyerId, 'error' => $e->getMessage()]);
            return $this->jsonServerError('Terjadi kesalahan saat mengambil balance: ' . $e->getMessage());
        }
    }
}