# Multi-stage Dockerfile for CrossMath Application
# Stage 1: Build the application
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Install pnpm globally
RUN npm install -g pnpm@latest

# Copy package files for dependency installation
COPY package.json pnpm-lock.yaml ./

# Install dependencies with frozen lockfile for reproducible builds
RUN pnpm install --frozen-lockfile

# Copy source code and configuration files
COPY . .

# Build the application
RUN pnpm run build

# Stage 2: Production image with nginx
FROM nginx:1.25-alpine

# Install security updates
RUN apk update && \
    apk upgrade && \
    apk add --no-cache \
    ca-certificates \
    tzdata && \
    rm -rf /var/cache/apk/*

# Create non-root user for nginx
RUN addgroup -g 1001 -S crossmath && \
    adduser -S -D -H -u 1001 -h /var/cache/nginx -s /sbin/nologin -G crossmath -g crossmath crossmath

# Copy built application from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf
COPY default.conf /etc/nginx/conf.d/default.conf

# Set proper permissions
RUN chown -R crossmath:crossmath /usr/share/nginx/html && \
    chown -R crossmath:crossmath /var/cache/nginx && \
    chown -R crossmath:crossmath /var/log/nginx && \
    chown -R crossmath:crossmath /etc/nginx/conf.d && \
    touch /var/run/nginx.pid && \
    chown -R crossmath:crossmath /var/run/nginx.pid

# Create required directories with proper permissions
RUN mkdir -p /var/cache/nginx/client_temp \
    /var/cache/nginx/proxy_temp \
    /var/cache/nginx/fastcgi_temp \
    /var/cache/nginx/uwsgi_temp \
    /var/cache/nginx/scgi_temp && \
    chown -R crossmath:crossmath /var/cache/nginx

# Switch to non-root user
USER crossmath

# Expose port 8080 (non-privileged port)
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:8080/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
