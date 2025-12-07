const webpush = require('web-push');

/**
 * Generate VAPID keys for Web Push notifications
 * Run this script once to generate keys, then add them to .env file
 */

console.log('\n🔑 Generating VAPID keys for Web Push notifications...\n');

const vapidKeys = webpush.generateVAPIDKeys();

console.log('✅ VAPID keys generated successfully!\n');
console.log('📋 Add these to your .env file:\n');
console.log('─────────────────────────────────────────────────────────');
console.log(`VAPID_PUBLIC_KEY=${vapidKeys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${vapidKeys.privateKey}`);
console.log(`VAPID_SUBJECT=mailto:your-email@example.com`);
console.log('─────────────────────────────────────────────────────────\n');
console.log('⚠️  IMPORTANT: Keep your private key secure and never commit it to git!\n');
console.log('💡 You can also use a URL as the subject (e.g., https://example.com)\n');
