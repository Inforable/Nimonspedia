<?php
// app/View/auth/profile.php

// Ambil variabel dari Controller (profile() method)
$user = $user ?? [];
$_token = $_token ?? '';
$successMessage = $successMessage ?? null;
$errorMessage = $errorMessage ?? null; // Error umum
$errors_profile = $errors_profile ?? []; // Error form profile
$errors_password = $errors_password ?? []; // Error form password
$oldInput = $oldInput ?? [];
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Profile - Nimonspedia</title>
    <link rel="stylesheet" href="/css/profile.css"> <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css">
</head>
<body>
    
    <div class="profile-container">
        <h1>Profile Saya</h1>

        <?php if (!empty($successMessage)): ?>
            <div class="alert alert-success">
                <?php echo htmlspecialchars($successMessage); ?>
            </div>
        <?php endif; ?>
        
        <?php if (!empty($errorMessage)): ?>
            <div class="alert alert-danger">
                <?php echo htmlspecialchars($errorMessage); ?>
            </div>
        <?php endif; ?>

        <div class="profile-box">
            <h2>Edit Profile</h2>
            <form id="profileForm" action="/profile/update" method="POST">
                <input type="hidden" name="_token" value="<?php echo htmlspecialchars($_token); ?>">
                
                <div class="input-group">
                    <label for="email">Email (Read-only)</label>
                    <input type="email" id="email" name="email" 
                           value="<?php echo htmlspecialchars($user['email'] ?? ''); ?>" readonly>
                </div>
                
                <div class="input-group">
                    <label for="name">Nama Lengkap</label>
                    <input type="text" id="name" name="name" 
                           value="<?php echo htmlspecialchars($oldInput['name'] ?? $user['name'] ?? ''); ?>" 
                           class="<?php echo isset($errors_profile['name']) ? 'is-invalid' : ''; ?>" required>
                    <?php if (isset($errors_profile['name'])): ?>
                        <span class="error-message"><?php echo htmlspecialchars($errors_profile['name']); ?></span>
                    <?php endif; ?>
                </div>

                <div class="input-group">
                    <label for="address">Alamat</label>
                    <textarea id="address" name="address" required 
                              class="<?php echo isset($errors_profile['address']) ? 'is-invalid' : ''; ?>"
                              ><?php echo htmlspecialchars($oldInput['address'] ?? $user['address'] ?? ''); ?></textarea>
                    <?php if (isset($errors_profile['address'])): ?>
                        <span class="error-message"><?php echo htmlspecialchars($errors_profile['address']); ?></span>
                    <?php endif; ?>
                </div>

                <div class="input-group" style="margin-top: 20px;">
                    <a href="/profile/password" class="link-to-password">Ubah Password Anda</a>
                </div>
                
                <button type="submit" id="profileSubmitBtn" class="btn-submit">Simpan Perubahan</button>
            </form>
        </div>
    </div>

    <script src="/js/profile.js"></script>
</body>
</html>