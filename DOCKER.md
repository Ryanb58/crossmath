# Docker Deployment Guide for CrossMath

## Overview

CrossMath is containerized using Docker with a multi-stage build process. The application is built with Node.js and served using Nginx for optimal performance and security.

## Architecture

### Multi-Stage Build
1. **Builder Stage**: Node.js 20 Alpine image for building the Vite application
2. **Production Stage**: Nginx 1.25 Alpine image for serving static files

### Security Features
- ✅ Non-root user (UID 1001)
- ✅ Read-only root filesystem
- ✅ Minimal attack surface (Alpine-based)
- ✅ Security headers configured
- ✅ No unnecessary capabilities
- ✅ Health checks enabled
- ✅ Resource limits configured

## Quick Start

### Build the Image

```bash
docker build -t crossmath:latest .
```

### Run the Container

```bash
docker run -d \
  --name crossmath \
  -p 8080:8080 \
  --restart unless-stopped \
  crossmath:latest
```

Access the application at: http://localhost:8080

### Using Docker Compose

#### Production

```bash
docker-compose up -d
```

#### Development

```bash
docker-compose -f docker-compose.dev.yml up
```

Access dev server at: http://localhost:5173

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `production` |

### Port Configuration

- **Production**: Port 8080 (non-privileged)
- **Development**: Port 5173 (Vite dev server)

### Health Checks

Health endpoint available at: `/health`

```bash
curl http://localhost:8080/health
```

## Kubernetes Deployment

### Prerequisites
- Kubernetes cluster (1.24+)
- kubectl configured
- Container registry access

### Deploy to Kubernetes

```bash
# Apply all manifests
kubectl apply -f k8s/

# Or apply individually
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/hpa.yaml
```

### Verify Deployment

```bash
# Check pod status
kubectl get pods -l app=crossmath

# Check service
kubectl get svc crossmath

# Check ingress
kubectl get ingress crossmath

# View logs
kubectl logs -l app=crossmath --tail=100 -f
```

### Scale Deployment

```bash
# Manual scaling
kubectl scale deployment crossmath --replicas=5

# Auto-scaling is configured via HPA (2-10 replicas)
kubectl get hpa crossmath
```

## Production Deployment

### Build for Multiple Architectures

```bash
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -t crossmath:latest \
  --push \
  .
```

### Push to Registry

```bash
# Tag image
docker tag crossmath:latest registry.example.com/crossmath:v2.0.0

# Push image
docker push registry.example.com/crossmath:v2.0.0
```

## Security Scanning

### Scan with Trivy

```bash
# Scan local image
trivy image crossmath:latest

# Scan for vulnerabilities
trivy image --severity HIGH,CRITICAL crossmath:latest
```

### Scan with Docker Scout

```bash
docker scout quickview crossmath:latest
docker scout cves crossmath:latest
```

## Performance Optimization

### Build Optimization
- Multi-stage build reduces final image size
- Alpine base images (~50MB production image)
- Layer caching for faster builds
- pnpm for efficient dependency management

### Runtime Optimization
- Nginx with gzip compression
- Static asset caching (1 year)
- HTTP/2 support ready
- Connection pooling enabled

## Monitoring

### Container Metrics

```bash
# CPU and memory usage
docker stats crossmath

# Logs
docker logs -f crossmath

# Inspect container
docker inspect crossmath
```

### Kubernetes Metrics

```bash
# Pod metrics
kubectl top pods -l app=crossmath

# Node metrics
kubectl top nodes

# HPA status
kubectl get hpa crossmath -w
```

## Troubleshooting

### Container Won't Start

```bash
# Check logs
docker logs crossmath

# Check if port is already in use
lsof -i :8080

# Run in foreground for debugging
docker run --rm -it crossmath:latest
```

### Build Failures

```bash
# Clear build cache
docker builder prune -a

# Build with no cache
docker build --no-cache -t crossmath:latest .
```

### Permission Issues

The application runs as non-root user (UID 1001). Ensure:
- Proper file permissions in build stage
- Volume mounts have correct permissions
- Security contexts are properly configured

### Health Check Failures

```bash
# Test health endpoint
docker exec crossmath wget -O- http://localhost:8080/health

# Check nginx error logs
docker exec crossmath cat /var/log/nginx/error.log
```

## Maintenance

### Update Base Images

```bash
# Pull latest base images
docker pull node:20-alpine
docker pull nginx:1.25-alpine

# Rebuild
docker build -t crossmath:latest .
```

### Clean Up

```bash
# Remove stopped containers
docker container prune

# Remove unused images
docker image prune -a

# Remove all unused data
docker system prune -a --volumes
```

## CI/CD Integration

GitHub Actions workflow automatically:
- Builds Docker images on push
- Pushes to GitHub Container Registry
- Scans for vulnerabilities with Trivy
- Supports multi-arch builds (amd64, arm64)

See `.github/workflows/docker-build.yml` for details.

## Resource Requirements

### Minimum Requirements
- **CPU**: 100m (0.1 CPU cores)
- **Memory**: 64Mi
- **Disk**: 200MB (image + runtime)

### Recommended Production
- **CPU**: 200m (0.2 CPU cores)
- **Memory**: 128Mi
- **Replicas**: 3+ with HPA

## Support

For issues or questions:
1. Check logs: `docker logs crossmath`
2. Verify health: `curl http://localhost:8080/health`
3. Review documentation in this file
4. Check GitHub issues

## Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Nginx Configuration](https://nginx.org/en/docs/)
- [Security Best Practices](https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html)
