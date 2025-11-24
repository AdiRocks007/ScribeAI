# Docker Setup Script for Scribe AI (PowerShell)
# This script helps set up the PostgreSQL database using Docker

Write-Host "🐳 Scribe AI - Docker Setup Script" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# Check if Docker is running
try {
    docker info | Out-Null
    Write-Host "✅ Docker is running" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker is not running. Please start Docker Desktop and try again." -ForegroundColor Red
    exit 1
}

Write-Host ""

# Check if docker-compose is available
$dockerComposeCmd = $null
if (Get-Command docker-compose -ErrorAction SilentlyContinue) {
    $dockerComposeCmd = "docker-compose"
} elseif (docker compose version 2>$null) {
    $dockerComposeCmd = "docker compose"
} else {
    Write-Host "❌ docker-compose is not available. Please install Docker Compose." -ForegroundColor Red
    exit 1
}

Write-Host "✅ Docker Compose is available" -ForegroundColor Green
Write-Host ""

# Start PostgreSQL container
Write-Host "📦 Starting PostgreSQL container..." -ForegroundColor Yellow
& $dockerComposeCmd.Split(' ') up -d postgres

Write-Host ""
Write-Host "⏳ Waiting for PostgreSQL to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Wait for PostgreSQL to be healthy
$maxRetries = 30
$retryCount = 0
$isReady = $false

while ($retryCount -lt $maxRetries) {
    try {
        docker exec scribe-ai-postgres pg_isready -U scribeai -d scribe_ai 2>$null | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ PostgreSQL is ready!" -ForegroundColor Green
            $isReady = $true
            break
        }
    } catch {
        # Continue waiting
    }
    
    $retryCount++
    Write-Host "   Waiting... ($retryCount/$maxRetries)" -ForegroundColor Gray
    Start-Sleep -Seconds 2
}

if (-not $isReady) {
    Write-Host "❌ PostgreSQL failed to start within expected time" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "📊 Database Connection Info:" -ForegroundColor Cyan
Write-Host "   Host: localhost"
Write-Host "   Port: 5432"
Write-Host "   Database: scribe_ai"
Write-Host "   Username: scribeai"
Write-Host "   Password: scribeai_password"
Write-Host ""
Write-Host "🔗 Connection String:" -ForegroundColor Cyan
Write-Host "   postgresql://scribeai:scribeai_password@localhost:5432/scribe_ai?schema=public"
Write-Host ""
Write-Host "✅ Setup complete! You can now:" -ForegroundColor Green
Write-Host "   1. Update your .env.local file with the DATABASE_URL above"
Write-Host "   2. Run: npm run db:generate"
Write-Host "   3. Run: npm run db:migrate"
Write-Host ""
Write-Host "💡 To view the database in pgAdmin, visit: http://localhost:5050" -ForegroundColor Yellow
Write-Host "   Email: admin@scribeai.com"
Write-Host "   Password: admin"
Write-Host ""

