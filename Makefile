# KRED Project Makefile

.PHONY: help setup install build start stop test clean deploy

help: ## Show this help message
	@echo "KRED Project Commands:"
	@echo ""
	@awk 'BEGIN {FS = ":.*##"; printf "\033[36m%-20s\033[0m %s\n", "Command", "Description"} /^[a-zA-Z_-]+:.*?##/ { printf "\033[36m%-20s\033[0m %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

setup: ## Complete project setup
	@echo "Setting up KRED project..."
	@./setup.sh

install: ## Install all dependencies
	@echo "Installing dependencies..."
	@npm install
	@cd packages/contracts && npm install
	@cd apps/backend && npm install
	@cd scripts && npm install

build: ## Build all packages
	@echo "Building packages..."
	@cd packages/contracts && npx hardhat compile
	@cd apps/backend && npm run build

start-mongodb: ## Start MongoDB
	@echo "Starting MongoDB..."
	@mkdir -p data/mongodb
	@mongod --dbpath ./data/mongodb --fork --logpath ./data/mongodb.log || docker-compose up -d mongodb

start-backend: ## Start backend server
	@echo "Starting backend..."
	@cd apps/backend && npm run dev

start-agent: ## Start AI agent
	@echo "Starting AI agent..."
	@cd ai-agent && python3 agent.py

start: ## Start all services
	@./start.sh

stop: ## Stop all services
	@echo "Stopping services..."
	@pkill -f "npm run dev" || true
	@pkill -f "python.*agent.py" || true
	@pkill mongod || true

test-contracts: ## Run contract tests
	@echo "Testing smart contracts..."
	@cd packages/contracts && npx hardhat test

test-backend: ## Run backend tests
	@echo "Testing backend..."
	@cd apps/backend && npm test

test: test-contracts test-backend ## Run all tests

demo: ## Run demo script
	@echo "Running demo..."
	@cd scripts && npm run demo

deploy-contracts: ## Deploy contracts to Sepolia
	@echo "Deploying contracts..."
	@cd packages/contracts && npx hardhat run scripts/deploy.ts --network sepolia

clean: ## Clean build artifacts
	@echo "Cleaning..."
	@rm -rf packages/contracts/artifacts packages/contracts/cache
	@rm -rf apps/backend/dist
	@rm -rf ai-agent/__pycache__ ai-agent/venv
	@rm -rf node_modules packages/*/node_modules apps/*/node_modules
