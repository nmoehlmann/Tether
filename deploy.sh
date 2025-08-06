#!/bin/bash
set -e

echo "🚀 Deploying Tether Application to EC2..."
echo "=========================================="

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "❌ .env file not found in the current directory!"
    echo "Please create a .env file with your configuration."
    echo "Make sure it includes DOMAIN_NAME, EMAIL_FOR_SSL, etc."
    exit 1
fi

# Load environment variables from .env file
echo "📋 Loading environment variables from .env..."
export $(grep -v '^#' .env | xargs)

# Clean domain name of any carriage returns (Windows line endings)
DOMAIN_NAME=$(echo "$DOMAIN_NAME" | tr -d '\r')
EMAIL_FOR_SSL=$(echo "$EMAIL_FOR_SSL" | tr -d '\r')

# Validate required variables
required_vars=("DOMAIN_NAME" "EMAIL_FOR_SSL" "POSTGRES_PASSWORD" "JWT_KEY")
for var in "${required_vars[@]}"; do
    if [ -z "${!var}" ]; then
        echo "❌ Required environment variable $var is not set in .env file!"
        exit 1
    fi
done

echo "✅ Environment variables loaded successfully"
echo "🌐 Deploying for domain: $DOMAIN_NAME"

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Docker and Docker Compose
echo "🐳 Installing Docker..."
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
fi

# Install Docker Compose
echo "🐙 Installing Docker Compose..."
if ! command -v docker-compose &> /dev/null; then
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
fi

# Install Certbot for SSL certificates
echo "🔒 Installing Certbot for SSL..."
sudo apt install snapd -y
sudo snap install core; sudo snap refresh core
sudo snap install --classic certbot
sudo ln -sf /snap/bin/certbot /usr/bin/certbot

# Setup SSL certificates (Let's Encrypt)
echo "📜 Setting up SSL certificates..."
echo "Checking for domain: '$DOMAIN_NAME'"

# Check if certificate already exists
if [ -d "/etc/letsencrypt/live/$DOMAIN_NAME" ]; then
    echo "SSL certificate already exists for $DOMAIN_NAME"
else
    echo "Obtaining SSL certificate for $DOMAIN_NAME..."
    sudo certbot certonly --standalone -d "$DOMAIN_NAME" --email "$EMAIL_FOR_SSL" --agree-tos --non-interactive
fi

# Create ssl-certs directory and copy certificates
echo "📂 Setting up SSL certificate directory..."
sudo mkdir -p ssl-certs

# Check if certificate files exist before copying
if [ -f "/etc/letsencrypt/live/$DOMAIN_NAME/fullchain.pem" ] && [ -f "/etc/letsencrypt/live/$DOMAIN_NAME/privkey.pem" ]; then
    sudo cp "/etc/letsencrypt/live/$DOMAIN_NAME/fullchain.pem" ssl-certs/cert.pem
    sudo cp "/etc/letsencrypt/live/$DOMAIN_NAME/privkey.pem" ssl-certs/key.pem
    sudo chmod 644 ssl-certs/cert.pem
    sudo chmod 600 ssl-certs/key.pem
    sudo chown $USER:$USER ssl-certs/*.pem
    echo "✅ SSL certificates copied successfully"
else
    echo "❌ SSL certificate files not found for domain: $DOMAIN_NAME"
    echo "Available certificates:"
    sudo ls -la /etc/letsencrypt/live/ || echo "No certificates found"
    exit 1
fi

# Build and start services (using .env automatically)
echo "🏗️ Building and starting services..."
docker-compose down --remove-orphans || true
docker-compose build --no-cache
docker-compose up -d

# Wait for services to start
echo "⏳ Waiting for services to start..."
sleep 30

# Check service status
echo "🩺 Checking service health..."
docker-compose ps

# Setup automatic certificate renewal
echo "♻️ Setting up automatic SSL certificate renewal..."
sudo crontab -l 2>/dev/null | grep -v certbot | sudo crontab -
(sudo crontab -l 2>/dev/null; echo "0 12 * * * /usr/bin/certbot renew --quiet && cd $(pwd) && docker-compose restart") | sudo crontab -

# Setup firewall rules
echo "🔥 Configuring firewall..."
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 3000/tcp
sudo ufw allow 7136/tcp
sudo ufw allow 8090/tcp
sudo ufw --force enable

echo ""
echo "✅ Deployment complete!"
echo ""
echo "🌐 Your Tether application is now available at:"
echo "   - Frontend: https://$DOMAIN_NAME:3000"
echo "   - API: https://$DOMAIN_NAME:7136"
echo "   - WebRTC: https://$DOMAIN_NAME:8090"
echo ""
echo "📊 To monitor your application:"
echo "   - View logs: docker-compose logs -f"
echo "   - Check status: docker-compose ps"
echo "   - Restart services: docker-compose restart"
echo ""
echo "⚠️ Important: Make sure your DNS points $DOMAIN_NAME to this server's IP address"
