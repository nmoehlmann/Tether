const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Generate trusted SSL certificates for local development
 * This creates certificates that are more likely to be trusted by browsers
 */

const certDir = path.join(__dirname, 'certs');
const certPath = path.join(certDir, 'cert.pem');
const keyPath = path.join(certDir, 'key.pem');

console.log('Generating trusted SSL certificates for WebRTC server...');

// Create certs directory if it doesn't exist
if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir, { recursive: true });
}

try {
  // Generate a private key
  console.log('Generating private key...');
  execSync(`openssl genrsa -out "${keyPath}" 2048`, { stdio: 'inherit' });

  // Generate a certificate signing request
  console.log('Generating certificate signing request...');
  const csrPath = path.join(certDir, 'cert.csr');
  
  // Create a config file for the certificate
  const configContent = `
[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
req_extensions = v3_req

[dn]
C=US
ST=Local
L=Local
O=Tether Development
OU=WebRTC Server
CN=localhost

[v3_req]
basicConstraints = CA:FALSE
keyUsage = nonRepudiation, digitalSignature, keyEncipherment
subjectAltName = @alt_names

[alt_names]
DNS.1 = localhost
DNS.2 = *.localhost
IP.1 = 127.0.0.1
IP.2 = 192.168.1.24
  `;
  
  const configPath = path.join(certDir, 'cert.conf');
  fs.writeFileSync(configPath, configContent.trim());
  
  execSync(`openssl req -new -key "${keyPath}" -out "${csrPath}" -config "${configPath}"`, { stdio: 'inherit' });

  // Generate the certificate
  console.log('Generating certificate...');
  execSync(`openssl x509 -req -in "${csrPath}" -signkey "${keyPath}" -out "${certPath}" -days 365 -extensions v3_req -extfile "${configPath}"`, { stdio: 'inherit' });

  // Clean up temporary files
  fs.unlinkSync(csrPath);
  fs.unlinkSync(configPath);

  console.log('SSL certificates generated successfully!');
  // console.log(`Certificate: ${certPath}`);
  // console.log(`Private Key: ${keyPath}`);
  // console.log('');
  // console.log('To trust this certificate in Windows:');
  // console.log('   1. Double-click the cert.pem file');
  // console.log('   2. Click "Install Certificate"');
  // console.log('   3. Select "Local Machine" and "Place all certificates in the following store"');
  // console.log('   4. Browse and select "Trusted Root Certification Authorities"');
  // console.log('   5. Click "Next" and "Finish"');
  // console.log('');
  // console.log('For Firefox specifically:');
  // console.log('   Navigate to https://localhost:8090 and accept the certificate');
} catch (error) {
  console.error('Error generating certificates:', error.message);
  // console.log('');
  // console.log('Alternative solution:');
  // console.log('   1. Open Firefox and navigate to https://localhost:8090');
  // console.log('   2. Click "Advanced" then "Accept the Risk and Continue"');
  // console.log('   3. This will trust the existing certificate');
}
