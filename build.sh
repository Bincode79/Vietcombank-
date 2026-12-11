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
echo "  1. Create the repo-root .env for Docker Compose (if missing): cp .env.example .env"
echo "  2. Set a real JWT_SECRET (32+ chars, not a sample value) and CORS_ORIGIN in ./.env"
echo "  3. Run: docker compose up -d --build"
echo ""
echo "Or to run backend directly:"
echo "  cd backend && node src/index.js"