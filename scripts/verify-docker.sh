#!/bin/bash

# CrossMath Docker Verification Script
# This script verifies the Docker setup and configuration

set -e

echo "=== CrossMath Docker Verification ==="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Docker is installed
echo "Checking Docker installation..."
if command -v docker &> /dev/null; then
    echo -e "${GREEN}✓${NC} Docker is installed"
    docker --version
else
    echo -e "${RED}✗${NC} Docker is not installed"
    exit 1
fi

# Check if Docker daemon is running
echo ""
echo "Checking Docker daemon..."
if docker info &> /dev/null; then
    echo -e "${GREEN}✓${NC} Docker daemon is running"
else
    echo -e "${RED}✗${NC} Docker daemon is not running"
    exit 1
fi

# Check if docker-compose is available
echo ""
echo "Checking Docker Compose..."
if docker compose version &> /dev/null; then
    echo -e "${GREEN}✓${NC} Docker Compose is available"
    docker compose version
else
    echo -e "${YELLOW}!${NC} Docker Compose not found (optional)"
fi

# Verify Dockerfile exists
echo ""
echo "Checking Dockerfile..."
if [ -f "Dockerfile" ]; then
    echo -e "${GREEN}✓${NC} Dockerfile exists"
else
    echo -e "${RED}✗${NC} Dockerfile not found"
    exit 1
fi

# Verify nginx configuration files
echo ""
echo "Checking nginx configuration..."
if [ -f "nginx.conf" ] && [ -f "default.conf" ]; then
    echo -e "${GREEN}✓${NC} Nginx configuration files exist"
else
    echo -e "${RED}✗${NC} Nginx configuration files missing"
    exit 1
fi

# Verify .dockerignore
echo ""
echo "Checking .dockerignore..."
if [ -f ".dockerignore" ]; then
    echo -e "${GREEN}✓${NC} .dockerignore exists"
else
    echo -e "${YELLOW}!${NC} .dockerignore not found (recommended)"
fi

# Build the image
echo ""
echo "Building Docker image..."
if docker build -t crossmath:verify . > /tmp/docker-build.log 2>&1; then
    echo -e "${GREEN}✓${NC} Docker image built successfully"

    # Get image size
    IMAGE_SIZE=$(docker images crossmath:verify --format "{{.Size}}")
    echo "  Image size: $IMAGE_SIZE"
else
    echo -e "${RED}✗${NC} Docker build failed"
    echo "Build log:"
    tail -20 /tmp/docker-build.log
    exit 1
fi

# Run container for testing
echo ""
echo "Starting test container..."
CONTAINER_ID=$(docker run -d -p 8081:8080 crossmath:verify)
echo "  Container ID: ${CONTAINER_ID:0:12}"

# Wait for container to be ready
echo "  Waiting for container to be ready..."
sleep 5

# Test health endpoint
echo ""
echo "Testing health endpoint..."
if curl -f http://localhost:8081/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} Health check passed"
else
    echo -e "${RED}✗${NC} Health check failed"
    docker logs $CONTAINER_ID
    docker stop $CONTAINER_ID > /dev/null
    docker rm $CONTAINER_ID > /dev/null
    exit 1
fi

# Test main page
echo ""
echo "Testing main page..."
if curl -f http://localhost:8081/ > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} Main page accessible"
else
    echo -e "${RED}✗${NC} Main page not accessible"
fi

# Check container logs
echo ""
echo "Checking container logs..."
LOG_COUNT=$(docker logs $CONTAINER_ID 2>&1 | wc -l)
echo "  Log lines: $LOG_COUNT"

# Security check
echo ""
echo "Running security checks..."

# Check if running as non-root
USER_CHECK=$(docker inspect $CONTAINER_ID --format='{{.Config.User}}')
if [ "$USER_CHECK" != "root" ] && [ -n "$USER_CHECK" ]; then
    echo -e "${GREEN}✓${NC} Container runs as non-root user ($USER_CHECK)"
else
    echo -e "${YELLOW}!${NC} Container may be running as root"
fi

# Check read-only filesystem
READONLY_CHECK=$(docker inspect $CONTAINER_ID --format='{{.HostConfig.ReadonlyRootfs}}')
if [ "$READONLY_CHECK" = "false" ]; then
    echo -e "${YELLOW}!${NC} Root filesystem is not read-only (recommended for production)"
fi

# Cleanup
echo ""
echo "Cleaning up..."
docker stop $CONTAINER_ID > /dev/null
docker rm $CONTAINER_ID > /dev/null
docker rmi crossmath:verify > /dev/null

echo ""
echo -e "${GREEN}=== All checks passed! ===${NC}"
echo ""
echo "Next steps:"
echo "  1. Build: make build"
echo "  2. Run: make run"
echo "  3. Access: http://localhost:8080"
echo "  4. Logs: make logs"
echo "  5. Stop: make stop"
