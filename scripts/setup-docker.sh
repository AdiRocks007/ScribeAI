#!/bin/bash

# Docker Setup Script for Scribe AI
# This script helps set up the PostgreSQL database using Docker

set -e

echo "🐳 Scribe AI - Docker Setup Script"
echo "===================================="
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop and try again."
    exit 1
fi

echo "✅ Docker is running"
echo ""

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "❌ docker-compose is not available. Please install Docker Compose."
    exit 1
fi

echo "✅ Docker Compose is available"
echo ""

# Start PostgreSQL container
echo "📦 Starting PostgreSQL container..."
if command -v docker-compose &> /dev/null; then
    docker-compose up -d postgres
else
    docker compose up -d postgres
fi

echo ""
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 5

# Wait for PostgreSQL to be healthy
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if docker exec scribe-ai-postgres pg_isready -U scribeai -d scribe_ai > /dev/null 2>&1; then
        echo "✅ PostgreSQL is ready!"
        break
    fi
    
    RETRY_COUNT=$((RETRY_COUNT + 1))
    echo "   Waiting... ($RETRY_COUNT/$MAX_RETRIES)"
    sleep 2
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    echo "❌ PostgreSQL failed to start within expected time"
    exit 1
fi

echo ""
echo "📊 Database Connection Info:"
echo "   Host: localhost"
echo "   Port: 5432"
echo "   Database: scribe_ai"
echo "   Username: scribeai"
echo "   Password: scribeai_password"
echo ""
echo "🔗 Connection String:"
echo "   postgresql://scribeai:scribeai_password@localhost:5432/scribe_ai?schema=public"
echo ""
echo "✅ Setup complete! You can now:"
echo "   1. Update your .env.local file with the DATABASE_URL above"
echo "   2. Run: npm run db:generate"
echo "   3. Run: npm run db:migrate"
echo ""
echo "💡 To view the database in pgAdmin, visit: http://localhost:5050"
echo "   Email: admin@scribeai.com"
echo "   Password: admin"
echo ""

