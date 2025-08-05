# Tether Application - Production Deployment Guide

This guide covers deploying the Tether application to AWS EC2 with Docker containers.

## Architecture Overview

- **Frontend**: React application served via Nginx (Port 3000)
- **Backend API**: .NET 9 Web API (Port 7136)
- **WebRTC Server**: Node.js WebSocket server for voice chat (Port 8090)
- **Database**: PostgreSQL 17 (Port 5432)

## Prerequisites

### AWS EC2 Instance
- **Minimum**: t3.medium (2 vCPU, 4 GB RAM)
- **Recommended**: t3.large (2 vCPU, 8 GB RAM)
- **Storage**: 20 GB EBS volume
- **OS**: Ubuntu 22.04 LTS

### Domain & DNS
- A registered domain name (e.g., `your-domain.com`)
- DNS A record pointing to your EC2 instance's public IP

### Security Group Configuration
Configure the following inbound rules:

| Type | Protocol | Port Range | Source |
|------|----------|------------|---------|
| SSH | TCP | 22 | Your IP |
| HTTP | TCP | 80 | 0.0.0.0/0 |
| HTTPS | TCP | 443 | 0.0.0.0/0 |
| Custom TCP | TCP | 3000 | 0.0.0.0/0 |
| Custom TCP | TCP | 7136 | 0.0.0.0/0 |
| Custom TCP | TCP | 8090 | 0.0.0.0/0 |

## Quick Deployment (Windows)

1. **Prepare Configuration**:
   ```powershell
   .\deploy.ps1 -Domain "your-domain.com" -Email "your-email@example.com"
   ```

2. **Upload to EC2**:
   ```bash
   scp -r . ubuntu@your-ec2-ip:~/tether-app/
   ```

3. **Deploy on EC2**:
   ```bash
   ssh ubuntu@your-ec2-ip
   cd tether-app
   chmod +x deploy.sh
   ./deploy.sh
   ```

## Manual Deployment Steps

### 1. Update Configuration Files

Update `TetherClient/tether_client/.env.production`:
```env
REACT_APP_API_BASE_URL=https://your-domain.com:7136
REACT_APP_WEBRTC_SERVER_URL=https://your-domain.com:8090
NODE_ENV=production
GENERATE_SOURCEMAP=false
```

Update `Tether2.0/Tether2.0/appsettings.Production.json`:
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=postgres;Database=tether_prod;Username=tether_user;Password=SECURE_PASSWORD"
  },
  "Jwt": {
    "Key": "SECURE_JWT_SECRET_64_CHARACTERS_LONG",
    "Issuer": "https://your-domain.com:7136",
    "Audience": "https://your-domain.com:3000"
  }
}
```

### 2. Install Dependencies on EC2

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Install Certbot
sudo apt install snapd -y
sudo snap install --classic certbot
```

### 3. Setup SSL Certificates

```bash
# Obtain SSL certificate
sudo certbot certonly --standalone -d your-domain.com

# Copy certificates for containers
sudo mkdir -p ssl-certs
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ssl-certs/cert.pem
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem ssl-certs/key.pem
sudo chmod 644 ssl-certs/cert.pem
sudo chmod 600 ssl-certs/key.pem
```

### 4. Deploy with Docker Compose

```bash
# Build and start services
docker-compose build --no-cache
docker-compose up -d

# View logs
docker-compose logs -f
```

### 5. Setup Automatic SSL Renewal

```bash
# Add cron job for certificate renewal
sudo crontab -e
# Add this line:
0 12 * * * /usr/bin/certbot renew --quiet && docker-compose restart
```

## Service URLs

After deployment, your application will be available at:

- **Frontend**: https://your-domain.com:3000
- **API**: https://your-domain.com:7136
- **WebRTC**: https://your-domain.com:8090
- **Database**: Internal only (postgres:5432)

## Monitoring & Maintenance

### Check Service Status
```bash
docker-compose ps
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f tether-api
docker-compose logs -f tether-client
docker-compose logs -f webrtc-server
docker-compose logs -f postgres
```

### Restart Services
```bash
# All services
docker-compose restart

# Specific service
docker-compose restart tether-api
```

### Update Application
```bash
# Pull latest changes
git pull origin main

# Rebuild and restart
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Database Backup
```bash
# Create backup
docker-compose exec postgres pg_dump -U tether_user tether_prod > backup.sql

# Restore backup
docker-compose exec -i postgres psql -U tether_user tether_prod < backup.sql
```

## Troubleshooting

### SSL Certificate Issues
```bash
# Check certificate expiry
sudo certbot certificates

# Force renewal
sudo certbot renew --force-renewal
```

### Database Connection Issues
```bash
# Check database logs
docker-compose logs postgres

# Connect to database directly
docker-compose exec postgres psql -U tether_user -d tether_prod
```

### WebRTC Connection Issues
```bash
# Check WebRTC server logs
docker-compose logs webrtc-server

# Test WebSocket connection
wscat -c wss://your-domain.com:8090
```

### Performance Monitoring
```bash
# Check resource usage
docker stats

# Check disk space
df -h

# Check memory usage
free -h
```

## Security Considerations

1. **Firewall**: Configure UFW or security groups properly
2. **SSL**: Always use HTTPS in production
3. **Database**: Use strong passwords and restrict access
4. **JWT**: Use secure, long random keys
5. **Updates**: Keep system and Docker images updated

## Cost Optimization

1. **Instance Type**: Start with t3.medium, scale as needed
2. **Storage**: Use GP3 volumes for better performance/cost
3. **Monitoring**: Set up CloudWatch alerts for resource usage
4. **Auto-scaling**: Consider auto-scaling groups for high availability

## Support

For issues or questions:
1. Check application logs: `docker-compose logs -f`
2. Verify all services are running: `docker-compose ps`
3. Test connectivity to each service endpoint
4. Review security group and firewall settings
