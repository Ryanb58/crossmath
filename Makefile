.PHONY: help build run stop clean test push deploy dev logs shell health

# Variables
IMAGE_NAME := crossmath
IMAGE_TAG := latest
CONTAINER_NAME := crossmath-app
PORT := 8080

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

build: ## Build Docker image
	@echo "Building Docker image..."
	docker build -t $(IMAGE_NAME):$(IMAGE_TAG) .

build-dev: ## Build development Docker image
	@echo "Building development Docker image..."
	docker build -f Dockerfile.dev -t $(IMAGE_NAME):dev .

run: ## Run container
	@echo "Running container..."
	docker run -d \
		--name $(CONTAINER_NAME) \
		-p $(PORT):8080 \
		--restart unless-stopped \
		$(IMAGE_NAME):$(IMAGE_TAG)
	@echo "Container started at http://localhost:$(PORT)"

dev: ## Run development environment
	@echo "Starting development environment..."
	docker-compose -f docker-compose.dev.yml up

stop: ## Stop container
	@echo "Stopping container..."
	docker stop $(CONTAINER_NAME) || true
	docker rm $(CONTAINER_NAME) || true

clean: ## Clean up containers and images
	@echo "Cleaning up..."
	docker-compose down -v || true
	docker-compose -f docker-compose.dev.yml down -v || true
	docker stop $(CONTAINER_NAME) || true
	docker rm $(CONTAINER_NAME) || true
	docker rmi $(IMAGE_NAME):$(IMAGE_TAG) || true
	docker rmi $(IMAGE_NAME):dev || true

test: ## Run tests
	@echo "Building and testing image..."
	docker build -t $(IMAGE_NAME):test .
	docker run --rm $(IMAGE_NAME):test wget --spider -q http://localhost:8080/health

scan: ## Scan image for vulnerabilities
	@echo "Scanning image with Trivy..."
	trivy image $(IMAGE_NAME):$(IMAGE_TAG)

push: ## Push image to registry
	@echo "Pushing image to registry..."
	docker tag $(IMAGE_NAME):$(IMAGE_TAG) $(REGISTRY)/$(IMAGE_NAME):$(IMAGE_TAG)
	docker push $(REGISTRY)/$(IMAGE_NAME):$(IMAGE_TAG)

deploy-k8s: ## Deploy to Kubernetes
	@echo "Deploying to Kubernetes..."
	kubectl apply -f k8s/

undeploy-k8s: ## Remove from Kubernetes
	@echo "Removing from Kubernetes..."
	kubectl delete -f k8s/

logs: ## Show container logs
	docker logs -f $(CONTAINER_NAME)

logs-k8s: ## Show Kubernetes logs
	kubectl logs -l app=crossmath --tail=100 -f

shell: ## Open shell in container
	docker exec -it $(CONTAINER_NAME) sh

health: ## Check health endpoint
	@curl -f http://localhost:$(PORT)/health && echo "✓ Health check passed" || echo "✗ Health check failed"

stats: ## Show container stats
	docker stats $(CONTAINER_NAME)

compose-up: ## Start with docker-compose
	docker-compose up -d

compose-down: ## Stop docker-compose
	docker-compose down

compose-logs: ## Show docker-compose logs
	docker-compose logs -f

rebuild: clean build ## Clean and rebuild

up: build run ## Build and run

all: clean build run health ## Complete setup
