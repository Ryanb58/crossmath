#!/bin/bash

# CrossMath Kubernetes Deployment Script
# This script deploys CrossMath to a Kubernetes cluster

set -e

# Configuration
NAMESPACE=${NAMESPACE:-default}
IMAGE_TAG=${IMAGE_TAG:-latest}
REPLICAS=${REPLICAS:-3}

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}=== CrossMath Kubernetes Deployment ===${NC}"
echo ""

# Check if kubectl is installed
if ! command -v kubectl &> /dev/null; then
    echo -e "${RED}✗${NC} kubectl is not installed"
    exit 1
fi

# Check cluster connection
echo "Checking Kubernetes cluster connection..."
if kubectl cluster-info &> /dev/null; then
    echo -e "${GREEN}✓${NC} Connected to cluster"
    CONTEXT=$(kubectl config current-context)
    echo "  Context: $CONTEXT"
else
    echo -e "${RED}✗${NC} Cannot connect to cluster"
    exit 1
fi

# Create namespace if it doesn't exist
echo ""
echo "Checking namespace..."
if kubectl get namespace $NAMESPACE &> /dev/null; then
    echo -e "${GREEN}✓${NC} Namespace '$NAMESPACE' exists"
else
    echo "Creating namespace '$NAMESPACE'..."
    kubectl create namespace $NAMESPACE
    echo -e "${GREEN}✓${NC} Namespace created"
fi

# Apply ConfigMaps
echo ""
echo "Applying ConfigMaps..."
kubectl apply -f k8s/configmap.yaml -n $NAMESPACE
echo -e "${GREEN}✓${NC} ConfigMaps applied"

# Apply Deployment
echo ""
echo "Applying Deployment..."
kubectl apply -f k8s/deployment.yaml -n $NAMESPACE
echo -e "${GREEN}✓${NC} Deployment applied"

# Wait for deployment to be ready
echo ""
echo "Waiting for deployment to be ready..."
kubectl rollout status deployment/crossmath -n $NAMESPACE --timeout=300s
echo -e "${GREEN}✓${NC} Deployment ready"

# Apply Service
echo ""
echo "Applying Service..."
kubectl apply -f k8s/service.yaml -n $NAMESPACE
echo -e "${GREEN}✓${NC} Service applied"

# Apply HPA
echo ""
echo "Applying HorizontalPodAutoscaler..."
kubectl apply -f k8s/hpa.yaml -n $NAMESPACE
echo -e "${GREEN}✓${NC} HPA applied"

# Apply Ingress (optional)
if [ -f "k8s/ingress.yaml" ]; then
    echo ""
    read -p "Apply Ingress? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        kubectl apply -f k8s/ingress.yaml -n $NAMESPACE
        echo -e "${GREEN}✓${NC} Ingress applied"
    fi
fi

# Show deployment status
echo ""
echo -e "${BLUE}=== Deployment Status ===${NC}"
echo ""
echo "Pods:"
kubectl get pods -l app=crossmath -n $NAMESPACE
echo ""
echo "Service:"
kubectl get svc crossmath -n $NAMESPACE
echo ""
echo "HPA:"
kubectl get hpa crossmath -n $NAMESPACE

# Show access information
echo ""
echo -e "${BLUE}=== Access Information ===${NC}"
echo ""

# Get service type
SERVICE_TYPE=$(kubectl get svc crossmath -n $NAMESPACE -o jsonpath='{.spec.type}')

if [ "$SERVICE_TYPE" = "NodePort" ]; then
    NODE_PORT=$(kubectl get svc crossmath-nodeport -n $NAMESPACE -o jsonpath='{.spec.ports[0].nodePort}')
    NODE_IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="ExternalIP")].address}')
    if [ -z "$NODE_IP" ]; then
        NODE_IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
    fi
    echo "Access via NodePort: http://$NODE_IP:$NODE_PORT"
elif [ "$SERVICE_TYPE" = "LoadBalancer" ]; then
    EXTERNAL_IP=$(kubectl get svc crossmath -n $NAMESPACE -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
    if [ -n "$EXTERNAL_IP" ]; then
        echo "Access via LoadBalancer: http://$EXTERNAL_IP"
    else
        echo "LoadBalancer IP pending..."
    fi
fi

# Check if Ingress is configured
INGRESS_HOST=$(kubectl get ingress crossmath -n $NAMESPACE -o jsonpath='{.spec.rules[0].host}' 2>/dev/null || echo "")
if [ -n "$INGRESS_HOST" ]; then
    echo "Access via Ingress: http://$INGRESS_HOST"
fi

echo ""
echo -e "${GREEN}=== Deployment Complete! ===${NC}"
echo ""
echo "Useful commands:"
echo "  View logs:    kubectl logs -l app=crossmath -n $NAMESPACE --tail=100 -f"
echo "  Scale:        kubectl scale deployment crossmath --replicas=5 -n $NAMESPACE"
echo "  Restart:      kubectl rollout restart deployment/crossmath -n $NAMESPACE"
echo "  Delete:       kubectl delete -f k8s/ -n $NAMESPACE"
