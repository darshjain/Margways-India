# Margways India - Road Contractor Tracking System
# Makefile for easy application management

# Variables
PROJECT_NAME = margways-india
BACKEND_PORT = 5001
FRONTEND_PORT = 3000
MONGODB_PORT = 27017
MONGODB_DB = margways-india

# Colors for output
RED = \033[0;31m
GREEN = \033[0;32m
YELLOW = \033[1;33m
BLUE = \033[0;34m
PURPLE = \033[0;35m
CYAN = \033[0;36m
NC = \033[0m # No Color

# Default target
.DEFAULT_GOAL := help

##@ General

.PHONY: help
help: ## Display this help message
	@echo "$(CYAN)Margways India - Road Contractor Tracking System$(NC)"
	@echo "$(CYAN)================================================$(NC)"
	@echo ""
	@awk 'BEGIN {FS = ":.*##"; printf "\nUsage:\n  make $(BLUE)<target>$(NC)\n"} /^[a-zA-Z_0-9-]+:.*?##/ { printf "  $(BLUE)%-15s$(NC) %s\n", $$1, $$2 } /^##@/ { printf "\n$(CYAN)%s$(NC)\n", substr($$0, 5) } ' $(MAKEFILE_LIST)

##@ Setup & Installation

.PHONY: install
install: ## Install all dependencies (root, client, server)
	@echo "$(GREEN)Installing dependencies...$(NC)"
	@npm install
	@cd client && npm install
	@cd server && npm install
	@echo "$(GREEN)✅ All dependencies installed successfully!$(NC)"

.PHONY: install-root
install-root: ## Install root dependencies only
	@echo "$(GREEN)Installing root dependencies...$(NC)"
	@npm install

.PHONY: install-client
install-client: ## Install client dependencies only
	@echo "$(GREEN)Installing client dependencies...$(NC)"
	@cd client && npm install

.PHONY: install-server
install-server: ## Install server dependencies only
	@echo "$(GREEN)Installing server dependencies...$(NC)"
	@cd server && npm install

.PHONY: setup
setup: install setup-env ## Complete setup (install + environment)
	@echo "$(GREEN)✅ Setup complete! Run 'make start' to begin.$(NC)"

.PHONY: setup-env
setup-env: ## Setup environment configuration
	@echo "$(GREEN)Setting up environment configuration...$(NC)"
	@if [ ! -f server/.env ]; then \
		cp server/env.example server/.env; \
		echo "$(YELLOW)⚠️  Please update server/.env with your configuration$(NC)"; \
	else \
		echo "$(GREEN)✅ Environment file already exists$(NC)"; \
	fi

##@ Development

.PHONY: start
start: ## Start the application (both frontend and backend)
	@echo "$(GREEN)Starting Margways India application...$(NC)"
	@echo "$(CYAN)Backend: http://localhost:$(BACKEND_PORT)$(NC)"
	@echo "$(CYAN)Frontend: http://localhost:$(FRONTEND_PORT)$(NC)"
	@echo "$(YELLOW)Press Ctrl+C to stop$(NC)"
	@PORT=$(BACKEND_PORT) npm run dev

.PHONY: start-backend
start-backend: ## Start backend server only
	@echo "$(GREEN)Starting backend server...$(NC)"
	@cd server && PORT=$(BACKEND_PORT) npm run dev

.PHONY: start-frontend
start-frontend: ## Start frontend development server only
	@echo "$(GREEN)Starting frontend development server...$(NC)"
	@cd client && npm run dev

.PHONY: dev
dev: start ## Alias for start

##@ Database

.PHONY: db-start
db-start: ## Start MongoDB database
	@echo "$(GREEN)Starting MongoDB...$(NC)"
	@if command -v brew >/dev/null 2>&1; then \
		brew services start mongodb-community@8.0 2>/dev/null || \
		mongod --dbpath /usr/local/var/mongodb --logpath /usr/local/var/log/mongodb/mongo.log --fork; \
	else \
		mongod --dbpath /usr/local/var/mongodb --logpath /usr/local/var/log/mongodb/mongo.log --fork; \
	fi
	@echo "$(GREEN)✅ MongoDB started$(NC)"

.PHONY: db-stop
db-stop: ## Stop MongoDB database
	@echo "$(GREEN)Stopping MongoDB...$(NC)"
	@if command -v brew >/dev/null 2>&1; then \
		brew services stop mongodb-community@8.0 2>/dev/null || \
		pkill mongod; \
	else \
		pkill mongod; \
	fi
	@echo "$(GREEN)✅ MongoDB stopped$(NC)"

.PHONY: db-status
db-status: ## Check MongoDB status
	@echo "$(GREEN)Checking MongoDB status...$(NC)"
	@if pgrep mongod > /dev/null; then \
		echo "$(GREEN)✅ MongoDB is running$(NC)"; \
		mongo --eval "db.runCommand('ping')" $(MONGODB_DB) 2>/dev/null && echo "$(GREEN)✅ Database connection successful$(NC)" || echo "$(YELLOW)⚠️  Database connection failed$(NC)"; \
	else \
		echo "$(RED)❌ MongoDB is not running$(NC)"; \
	fi

.PHONY: db-reset
db-reset: ## Reset database (WARNING: This will delete all data!)
	@echo "$(RED)⚠️  WARNING: This will delete all data in the database!$(NC)"
	@read -p "Are you sure? (y/N): " confirm && [ "$$confirm" = "y" ] || exit 1
	@echo "$(GREEN)Resetting database...$(NC)"
	@mongo $(MONGODB_DB) --eval "db.dropDatabase()"
	@echo "$(GREEN)✅ Database reset complete$(NC)"

##@ Building & Production

.PHONY: build
build: ## Build the application for production
	@echo "$(GREEN)Building application for production...$(NC)"
	@cd client && npm run build
	@cd server && npm run build
	@echo "$(GREEN)✅ Build complete!$(NC)"

.PHONY: build-client
build-client: ## Build client for production
	@echo "$(GREEN)Building client...$(NC)"
	@cd client && npm run build

.PHONY: build-server
build-server: ## Build server for production
	@echo "$(GREEN)Building server...$(NC)"
	@cd server && npm run build

.PHONY: start-prod
start-prod: build ## Start production server
	@echo "$(GREEN)Starting production server...$(NC)"
	@cd server && NODE_ENV=production npm start

##@ Testing

.PHONY: test
test: ## Run all tests
	@echo "$(GREEN)Running tests...$(NC)"
	@cd client && npm test -- --coverage --watchAll=false
	@cd server && npm test

.PHONY: test-client
test-client: ## Run client tests
	@echo "$(GREEN)Running client tests...$(NC)"
	@cd client && npm test

.PHONY: test-server
test-server: ## Run server tests
	@echo "$(GREEN)Running server tests...$(NC)"
	@cd server && npm test

.PHONY: test-e2e
test-e2e: ## Run end-to-end tests
	@echo "$(GREEN)Running end-to-end tests...$(NC)"
	@echo "$(YELLOW)⚠️  E2E tests not implemented yet$(NC)"

##@ Linting & Code Quality

.PHONY: lint
lint: ## Run linting for all projects
	@echo "$(GREEN)Running linting...$(NC)"
	@cd client && npm run lint
	@cd server && npm run lint 2>/dev/null || echo "$(YELLOW)⚠️  Server linting not configured$(NC)"

.PHONY: lint-fix
lint-fix: ## Fix linting issues automatically
	@echo "$(GREEN)Fixing linting issues...$(NC)"
	@cd client && npm run lint -- --fix
	@cd server && npm run lint -- --fix 2>/dev/null || echo "$(YELLOW)⚠️  Server linting not configured$(NC)"

.PHONY: format
format: ## Format code using prettier
	@echo "$(GREEN)Formatting code...$(NC)"
	@cd client && npx prettier --write "src/**/*.{ts,tsx,js,jsx,json,css,md}"
	@cd server && npx prettier --write "src/**/*.{ts,js,json,md}" 2>/dev/null || echo "$(YELLOW)⚠️  Prettier not configured for server$(NC)"

##@ Monitoring & Logs

.PHONY: logs
logs: ## View application logs
	@echo "$(GREEN)Viewing application logs...$(NC)"
	@if [ -f server/logs/combined.log ]; then \
		tail -f server/logs/combined.log; \
	else \
		echo "$(YELLOW)⚠️  No logs found. Start the application first.$(NC)"; \
	fi

.PHONY: logs-error
logs-error: ## View error logs only
	@echo "$(GREEN)Viewing error logs...$(NC)"
	@if [ -f server/logs/error.log ]; then \
		tail -f server/logs/error.log; \
	else \
		echo "$(YELLOW)⚠️  No error logs found.$(NC)"; \
	fi

.PHONY: logs-api
logs-api: ## View API logs only
	@echo "$(GREEN)Viewing API logs...$(NC)"
	@if [ -f server/logs/api.log ]; then \
		tail -f server/logs/api.log; \
	else \
		echo "$(YELLOW)⚠️  No API logs found.$(NC)"; \
	fi

.PHONY: status
status: ## Check application status
	@echo "$(GREEN)Checking application status...$(NC)"
	@echo "$(CYAN)Backend Status:$(NC)"
	@curl -s http://localhost:$(BACKEND_PORT)/api/health 2>/dev/null | jq . 2>/dev/null || echo "$(RED)❌ Backend not responding$(NC)"
	@echo "$(CYAN)Frontend Status:$(NC)"
	@curl -s http://localhost:$(FRONTEND_PORT) >/dev/null 2>&1 && echo "$(GREEN)✅ Frontend responding$(NC)" || echo "$(RED)❌ Frontend not responding$(NC)"
	@echo "$(CYAN)Database Status:$(NC)"
	@make db-status

##@ Cleanup

.PHONY: clean
clean: ## Clean build artifacts and node_modules
	@echo "$(GREEN)Cleaning build artifacts...$(NC)"
	@rm -rf client/dist
	@rm -rf server/dist
	@rm -rf client/node_modules
	@rm -rf server/node_modules
	@rm -rf node_modules
	@echo "$(GREEN)✅ Cleanup complete$(NC)"

.PHONY: clean-logs
clean-logs: ## Clean log files
	@echo "$(GREEN)Cleaning log files...$(NC)"
	@rm -rf server/logs/*.log
	@echo "$(GREEN)✅ Logs cleaned$(NC)"

.PHONY: stop
stop: ## Stop all running processes (frontend and backend)
	@echo "$(GREEN)Stopping all Margways India services...$(NC)"
	@echo "$(YELLOW)Stopping frontend (Vite)...$(NC)"
	@pkill -f "vite.*margways\|vite.*client" 2>/dev/null || true
	@pkill -f "node.*vite" 2>/dev/null || true
	@echo "$(YELLOW)Stopping backend (tsx)...$(NC)"
	@pkill -f "tsx.*margways\|tsx.*server" 2>/dev/null || true
	@pkill -f "node.*tsx" 2>/dev/null || true
	@echo "$(YELLOW)Stopping concurrently processes...$(NC)"
	@pkill -f "concurrently.*margways" 2>/dev/null || true
	@echo "$(YELLOW)Stopping any remaining Node.js processes on ports...$(NC)"
	@lsof -ti:$(FRONTEND_PORT) | xargs kill -9 2>/dev/null || true
	@lsof -ti:$(BACKEND_PORT) | xargs kill -9 2>/dev/null || true
	@echo "$(GREEN)✅ All Margways India services stopped$(NC)"

##@ Utilities

.PHONY: ports
ports: ## Check which ports are in use
	@echo "$(GREEN)Checking port usage...$(NC)"
	@echo "$(CYAN)Port $(BACKEND_PORT) (Backend):$(NC)"
	@lsof -i :$(BACKEND_PORT) 2>/dev/null || echo "  Available"
	@echo "$(CYAN)Port $(FRONTEND_PORT) (Frontend):$(NC)"
	@lsof -i :$(FRONTEND_PORT) 2>/dev/null || echo "  Available"
	@echo "$(CYAN)Port $(MONGODB_PORT) (MongoDB):$(NC)"
	@lsof -i :$(MONGODB_PORT) 2>/dev/null || echo "  Available"

.PHONY: health
health: ## Check application health
	@echo "$(GREEN)Checking application health...$(NC)"
	@curl -s http://localhost:$(BACKEND_PORT)/api/health | jq . 2>/dev/null || echo "$(RED)❌ Backend health check failed$(NC)"

.PHONY: info
info: ## Display project information
	@echo "$(CYAN)Margways India - Road Contractor Tracking System$(NC)"
	@echo "$(CYAN)================================================$(NC)"
	@echo "$(GREEN)Project:$(NC) $(PROJECT_NAME)"
	@echo "$(GREEN)Backend Port:$(NC) $(BACKEND_PORT)"
	@echo "$(GREEN)Frontend Port:$(NC) $(FRONTEND_PORT)"
	@echo "$(GREEN)Database:$(NC) MongoDB on port $(MONGODB_PORT)"
	@echo "$(GREEN)Database Name:$(NC) $(MONGODB_DB)"
	@echo ""
	@echo "$(CYAN)Quick Start:$(NC)"
	@echo "  1. make setup    # Install dependencies and setup environment"
	@echo "  2. make start   # Start the application"
	@echo "  3. Open http://localhost:$(FRONTEND_PORT) in your browser"
	@echo ""
	@echo "$(CYAN)Useful Commands:$(NC)"
	@echo "  make status     # Check application status"
	@echo "  make logs       # View application logs"
	@echo "  make stop       # Stop all processes"
	@echo "  make clean      # Clean build artifacts"

##@ Docker (Optional)

.PHONY: docker-build
docker-build: ## Build Docker image
	@echo "$(GREEN)Building Docker image...$(NC)"
	@docker build -t $(PROJECT_NAME) .
	@echo "$(GREEN)✅ Docker image built$(NC)"

.PHONY: docker-run
docker-run: ## Run application in Docker
	@echo "$(GREEN)Running application in Docker...$(NC)"
	@docker run -p $(BACKEND_PORT):$(BACKEND_PORT) -p $(FRONTEND_PORT):$(FRONTEND_PORT) $(PROJECT_NAME)

.PHONY: docker-stop
docker-stop: ## Stop Docker containers
	@echo "$(GREEN)Stopping Docker containers...$(NC)"
	@docker stop $(PROJECT_NAME) 2>/dev/null || true
	@echo "$(GREEN)✅ Docker containers stopped$(NC)"

##@ Development Helpers

.PHONY: restart
restart: stop start ## Restart the application

.PHONY: reset
reset: stop clean install start ## Reset and restart everything

.PHONY: quick-start
quick-start: ## Quick start for development (assumes dependencies are installed)
	@echo "$(GREEN)Quick starting application...$(NC)"
	@make db-start
	@sleep 2
	@make start

.PHONY: dev-setup
dev-setup: install setup-env ## Development setup
	@echo "$(GREEN)✅ Development setup complete!$(NC)"
	@echo "$(CYAN)Next steps:$(NC)"
	@echo "  1. Update server/.env with your API keys"
	@echo "  2. Run 'make start' to begin development"
