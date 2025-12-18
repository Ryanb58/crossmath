# CrossMath Deployment Guide

## Overview

CrossMath can be deployed in multiple ways:
1. **Docker** - Containerized deployment (recommended)
2. **Kubernetes** - Orchestrated deployment for production
3. **Static Hosting** - Traditional web server deployment
4. **Serverless** - Edge deployment (Cloudflare, Vercel, Netlify)

## Prerequisites

- **Docker**: 20.10+ (for containerized deployment)
- **Kubernetes**: 1.24+ (for orchestrated deployment)
- **Node.js**: 20+ and pnpm (for local development)

## Quick Start (Docker)

### 1. Build and Run

```bash
# Using Make
make build
make run

# Or using Docker directly
docker build -t crossmath:latest .
docker run -d -p 8080:8080 --name crossmath crossmath:latest
```

### 2. Access Application

Open your browser: http://localhost:8080

### 3. Verify Health

```bash
curl http://localhost:8080/health
```

## Docker Deployment

### Production Deployment

```bash
# Build production image
docker build -t crossmath:v2.0.0 .

# Run with production settings
docker run -d \
  --name crossmath \
  -p 8080:8080 \
  --restart unless-stopped \
  --read-only \
  --security-opt=no-new-privileges:true \
  crossmath:v2.0.0
```

### Development Deployment

```bash
# Start development environment
docker-compose -f docker-compose.dev.yml up

# Access at http://localhost:5173
```

### Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## Kubernetes Deployment

### Prerequisites

1. Kubernetes cluster (local or cloud)
2. kubectl configured
3. Container registry access

### Deploy to Kubernetes

```bash
# Quick deploy
./scripts/deploy-k8s.sh

# Or manually
kubectl apply -f k8s/
```

### Verify Deployment

```bash
# Check pods
kubectl get pods -l app=crossmath

# Check service
kubectl get svc crossmath

# View logs
kubectl logs -l app=crossmath -f
```

### Access Application

#### Via NodePort
```bash
# Get node IP and port
kubectl get svc crossmath-nodeport

# Access: http://<NODE_IP>:30080
```

#### Via Ingress
```bash
# Update k8s/ingress.yaml with your domain
# Apply ingress
kubectl apply -f k8s/ingress.yaml

# Access: https://your-domain.com
```

### Scaling

```bash
# Manual scaling
kubectl scale deployment crossmath --replicas=5

# Auto-scaling (HPA)
kubectl get hpa crossmath
```

## Static Hosting Deployment

### Build for Static Hosting

```bash
# Build optimized bundle
pnpm run build

# Output in ./dist directory
```

### Deploy to Nginx

```nginx
server {
    listen 80;
    server_name crossmath.example.com;
    root /var/www/crossmath/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### Deploy to Apache

```apache
<VirtualHost *:80>
    ServerName crossmath.example.com
    DocumentRoot /var/www/crossmath/dist

    <Directory /var/www/crossmath/dist>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted

        # SPA routing
        RewriteEngine On
        RewriteBase /
        RewriteRule ^index\.html$ - [L]
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteRule . /index.html [L]
    </Directory>
</VirtualHost>
```

## Serverless Deployment

### Cloudflare Pages

1. Connect GitHub repository
2. Build command: `pnpm run build`
3. Build output: `dist`
4. Deploy automatically on push

### Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Netlify

```bash
# Install Netlify CLI
npm i -g netlify-cli

# Deploy
netlify deploy --prod --dir=dist
```

## Environment Configuration

### Production Environment

```env
NODE_ENV=production
```

### Development Environment

```env
NODE_ENV=development
VITE_HOST=0.0.0.0
```

## Security Considerations

### Docker Security

- ✅ Non-root user (UID 1001)
- ✅ Read-only root filesystem
- ✅ No new privileges
- ✅ Minimal base image (Alpine)
- ✅ Security headers configured
- ✅ Regular vulnerability scanning

### Kubernetes Security

- ✅ Pod security standards
- ✅ Network policies (optional)
- ✅ Resource limits
- ✅ Health checks
- ✅ Rolling updates
- ✅ Auto-scaling

### General Security

1. **HTTPS**: Always use HTTPS in production
2. **Headers**: Security headers configured in nginx
3. **CSP**: Content Security Policy enabled
4. **Updates**: Regular dependency updates
5. **Scanning**: Regular security scanning

## Monitoring

### Docker Monitoring

```bash
# Container stats
docker stats crossmath

# Logs
docker logs -f crossmath

# Health check
docker inspect --format='{{.State.Health.Status}}' crossmath
```

### Kubernetes Monitoring

```bash
# Pod metrics
kubectl top pods -l app=crossmath

# Deployment status
kubectl get deployment crossmath

# HPA status
kubectl get hpa crossmath

# Events
kubectl get events --sort-by='.lastTimestamp'
```

### Application Metrics

- Health endpoint: `/health`
- Logs: stdout/stderr
- Metrics: Prometheus-compatible (optional)

## Troubleshooting

### Docker Issues

**Container won't start:**
```bash
docker logs crossmath
docker inspect crossmath
```

**Port already in use:**
```bash
lsof -i :8080
# Change port: docker run -p 8081:8080 ...
```

**Build fails:**
```bash
docker build --no-cache -t crossmath:latest .
```

### Kubernetes Issues

**Pods not ready:**
```bash
kubectl describe pod -l app=crossmath
kubectl logs -l app=crossmath
```

**Image pull errors:**
```bash
kubectl describe pod <pod-name>
# Check imagePullSecrets configuration
```

**Service not accessible:**
```bash
kubectl get svc crossmath
kubectl get endpoints crossmath
```

## Performance Optimization

### Build Optimization

- Multi-stage builds
- Layer caching
- Minimal base images
- Dependency optimization

### Runtime Optimization

- Gzip compression
- Asset caching
- HTTP/2 support
- Connection pooling

### Kubernetes Optimization

- Resource requests/limits
- HPA configuration
- Pod anti-affinity
- Node affinity

## Backup and Recovery

### Application State

CrossMath is stateless - all data stored client-side:
- LocalStorage (game progress)
- Service Worker cache (offline)

### Configuration Backup

```bash
# Backup Kubernetes configs
kubectl get all -l app=crossmath -o yaml > backup.yaml

# Restore
kubectl apply -f backup.yaml
```

## CI/CD Pipeline

### GitHub Actions

Automated workflows:
1. **Build**: On every push
2. **Test**: Automated testing
3. **Security**: Weekly scans
4. **Deploy**: On tags (v*.*.*)

See `.github/workflows/` for details.

### Manual Deployment

```bash
# Tag release
git tag v2.0.0
git push origin v2.0.0

# Build and push
docker build -t registry.example.com/crossmath:v2.0.0 .
docker push registry.example.com/crossmath:v2.0.0

# Deploy to k8s
kubectl set image deployment/crossmath crossmath=registry.example.com/crossmath:v2.0.0
```

## Rollback

### Docker Rollback

```bash
# Run previous version
docker run -d -p 8080:8080 crossmath:v1.0.0
```

### Kubernetes Rollback

```bash
# View rollout history
kubectl rollout history deployment/crossmath

# Rollback to previous version
kubectl rollout undo deployment/crossmath

# Rollback to specific revision
kubectl rollout undo deployment/crossmath --to-revision=2
```

## Cost Optimization

### Resource Sizing

- **Minimum**: 64Mi RAM, 0.1 CPU
- **Recommended**: 128Mi RAM, 0.2 CPU
- **High Load**: 256Mi RAM, 0.5 CPU

### Replica Configuration

- **Development**: 1-2 replicas
- **Production**: 3+ replicas
- **High Availability**: 5+ across zones

### Auto-scaling

HPA configured for 2-10 replicas based on CPU/memory usage.

## Support and Maintenance

### Regular Maintenance

1. **Weekly**: Check security scans
2. **Monthly**: Update dependencies
3. **Quarterly**: Review metrics and scaling

### Getting Help

1. Check logs: `make logs` or `kubectl logs`
2. Review documentation
3. Check GitHub issues
4. Contact support team

## Additional Resources

- [Docker Documentation](DOCKER.md)
- [Kubernetes Best Practices](https://kubernetes.io/docs/concepts/configuration/overview/)
- [Nginx Configuration](https://nginx.org/en/docs/)
- [Security Guidelines](https://owasp.org/www-project-docker-top-10/)

---

**Version**: 2.0.0
**Last Updated**: 2025-12-18
