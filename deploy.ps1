# Tether Application Deployment Preparation Script for Windows/PowerShell
# This script prepares your .env file and validates configuration for EC2 deployment

Write-Host "🚀 Preparing Tether Application for EC2 Deployment..." -ForegroundColor Green

# Check if .env file exists
if (-not (Test-Path ".env")) {
    Write-Host "❌ .env file not found!" -ForegroundColor Red
    Write-Host "Please create a .env file with your configuration first." -ForegroundColor Yellow
    Write-Host "You can copy from .env.template if you have one." -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Found .env file" -ForegroundColor Green

# Read and validate .env file
$envContent = Get-Content .env
$envVars = @{}

foreach ($line in $envContent) {
    if ($line -match '^([^#][^=]+)=(.+)$') {
        $envVars[$matches[1]] = $matches[2]
    }
}

# Validate required variables
$requiredVars = @("DOMAIN_NAME", "EMAIL_FOR_SSL", "POSTGRES_PASSWORD", "JWT_SECRET")
$missingVars = @()

foreach ($var in $requiredVars) {
    if (-not $envVars.ContainsKey($var) -or [string]::IsNullOrWhiteSpace($envVars[$var])) {
        $missingVars += $var
    }
}

if ($missingVars.Count -gt 0) {
    Write-Host "❌ Missing required environment variables:" -ForegroundColor Red
    foreach ($var in $missingVars) {
        Write-Host "   - $var" -ForegroundColor Red
    }
    exit 1
}

Write-Host "✅ All required environment variables found" -ForegroundColor Green

# Show configuration summary
Write-Host ""
Write-Host "📋 Configuration Summary:" -ForegroundColor Cyan
Write-Host "   Domain: $($envVars['DOMAIN_NAME'])" -ForegroundColor White
Write-Host "   Email: $($envVars['EMAIL_FOR_SSL'])" -ForegroundColor White
Write-Host "   Database: $($envVars['POSTGRES_DB'])" -ForegroundColor White
Write-Host "   JWT Secret Length: $($envVars['JWT_SECRET'].Length) characters" -ForegroundColor White

Write-Host ""
Write-Host "📋 Next Steps for EC2 Deployment:" -ForegroundColor Cyan
Write-Host "1. Make sure your DNS points $($envVars['DOMAIN_NAME']) to your EC2 IP" -ForegroundColor White
Write-Host "2. Upload this entire project to your EC2 instance:" -ForegroundColor White
Write-Host "   scp -i your-key.pem -r . ubuntu@your-ec2-ip:~/tether-app/" -ForegroundColor Gray
Write-Host "3. Connect to your EC2 instance via SSH:" -ForegroundColor White
Write-Host "   ssh -i your-key.pem ubuntu@your-ec2-ip" -ForegroundColor Gray
Write-Host "4. Navigate to the app directory and run deployment:" -ForegroundColor White
Write-Host "   cd tether-app && chmod +x deploy.sh && ./deploy.sh" -ForegroundColor Gray
Write-Host ""
Write-Host "🔧 Required EC2 Security Group Ports:" -ForegroundColor Cyan
Write-Host "- Port 22 (SSH)" -ForegroundColor White
Write-Host "- Port 80 (HTTP - for Let's Encrypt)" -ForegroundColor White
Write-Host "- Port 443 (HTTPS)" -ForegroundColor White
Write-Host "- Port 3000 (React Frontend)" -ForegroundColor White
Write-Host "- Port 7136 (.NET API)" -ForegroundColor White
Write-Host "- Port 8090 (WebRTC Server)" -ForegroundColor White
Write-Host ""
Write-Host "✅ Configuration validated for domain: $($envVars['DOMAIN_NAME'])" -ForegroundColor Green
