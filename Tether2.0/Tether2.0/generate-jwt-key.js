// JWT Key Generator for Tether App
// Run this in a Node.js environment or browser console to generate a secure JWT key

function generateSecureJwtKey(length = 64) {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
    let result = '';
    
    for (let i = 0; i < length; i++) {
        result += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    
    return result;
}

// Generate a new secure key
const newJwtKey = generateSecureJwtKey(64);
console.log('Generated JWT Key (64 characters):');
console.log(newJwtKey);

// Alternative: Generate using crypto (Node.js only)
if (typeof require !== 'undefined') {
    const crypto = require('crypto');
    const cryptoKey = crypto.randomBytes(32).toString('base64');
    console.log('\nCrypto-generated JWT Key (Base64):');
    console.log(cryptoKey);
}

// For PowerShell users, here's a PowerShell equivalent:
console.log('\nPowerShell equivalent:');
console.log('Add-Type -AssemblyName System.Security');
console.log('[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes(32) | ForEach-Object { [Convert]::ToBase64String($_) }');

export { generateSecureJwtKey };