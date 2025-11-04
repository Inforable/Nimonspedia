<?php

$token = $_token ?? '';
$errorMessage = $errorMessage ?? null;
$successMessage = $successMessage ?? null;
$errors = $errors ?? [];
$oldInput = $oldInput ?? [];
$emailInput = $oldInput['email'] ?? '';
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Login</title>
    <link rel="stylesheet" href="/css/auth/login.css">
</head>
<body>
    <div class="login-container">
        <!-- Left Panel -->
        <div class="left-panel">
            <h1>Nimonspedia</h1>
            <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vivamus sit amet dolor tellus. Quisque mattis.</p>
            <div class="decor circle">
                <span></span><span></span><span></span>
            </div>
        </div>

        <!-- Right Panel -->
        <div class="right-panel">
            <h2>Selamat Datang!</h2>
            <p>Belum punya akun? <a href="/register">Buat akun sekarang!</a></p>

            <!-- Flash Messages -->
            <?php if (!empty($errorMessage)): ?>
                <div class="alert alert-danger" id="flashMessage">
                    <?php echo htmlspecialchars($errorMessage); ?>
                </div>
            <?php endif; ?>
            
            <?php if (!empty($successMessage)): ?>
                <div class="alert alert-success" id="flashMessage">
                    <?php echo htmlspecialchars($successMessage); ?>
                </div>
            <?php endif; ?>
            
            <!-- Login Form -->
            <form id="loginForm" action="/login" method="POST">
                <input type="hidden" name="_token" value="<?php echo htmlspecialchars($token); ?>">

                <div class="input-group">
                    <svg class="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                        <polyline points="22,6 12,13 2,6"></polyline>
                    </svg>
                    <input type="email" name="email" placeholder="Masukkan Email" required
                           value="<?php echo htmlspecialchars($emailInput); ?>">
                    <?php if (isset($errors['email'])): ?>
                        <span class="error-message"><?php echo htmlspecialchars($errors['email']); ?></span>
                    <?php endif; ?>
                </div>
                
                <div class="input-group password-group">
                    <svg class="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                        <circle cx="12" cy="16" r="1"></circle>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                    <input type="password" name="password" id="password" placeholder="Masukkan Password" required>
                    <button type="button" class="password-toggle" id="passwordToggleIcon" onclick="togglePassword()">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                    </button>
                    <?php if (isset($errors['password'])): ?>
                        <span class="error-message"><?php echo htmlspecialchars($errors['password']); ?></span>
                    <?php endif; ?>
                </div>

                <button type="submit" class="login-btn" id="submitBtn">
                    Login
                </button>
            </form>
        </div>
    </div>

    <script src="/js/auth/login.js"></script> 
</body>
</html>