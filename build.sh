#!/bin/bash
# Production build script for Vietcombank web app

set -e

echo "=========================================="
echo "Vietcombank Web App - Production Build"
echo "=========================================="

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Backend setup
echo -e "${YELLOW}Setting up backend...${NC}"
cd backend

# Install dependencies
if [ ! -d "node_modules" ]; then
    echo "Installing backend dependencies..."
    npm ci --production
fi

# Create .env if not exists
if [ ! -f ".env" ]; then
    echo "Creating .env from .env.example..."
    cp .env.example .env
    echo -e "${YELLOW}WARNING: Please update .env with production values before deploying!${NC}"
fi

cd ..

echo -e "${GREEN}Build complete!${NC}"
echo ""
echo "To run in production:"
echo "  1. Update backend/.env with production values"
echo "  2. Run: docker-compose up -d"
echo ""
echo "Or to run backend directly:"
echo "  cd backend && node src/index.js"