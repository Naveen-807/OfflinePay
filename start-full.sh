#!/bin/bash

# KRED Full Implementation Start Script
# This script starts all KRED services with full integrations

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if a port is in use
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null ; then
        return 0
    else
        return 1
    fi
}

# Function to wait for a service to be ready
wait_for_service() {
    local port=$1
    local service_name=$2
    local max_attempts=30
    local attempt=0
    
    print_status "Waiting for $service_name to be ready on port $port..."
    
    while [ $attempt -lt $max_attempts ]; do
        if check_port $port; then
            print_success "$service_name is ready!"
            return 0
        fi
        
        attempt=$((attempt + 1))
        sleep 2
    done
    
    print_error "$service_name failed to start on port $port"
    return 1
}

# Start MongoDB
start_mongodb() {
    print_status "Starting MongoDB..."
    
    if command -v mongod &> /dev/null; then
        if ! check_port 27017; then
            mkdir -p data/mongodb
            mongod --dbpath ./data/mongodb --fork --logpath ./data/mongodb.log
            wait_for_service 27017 "MongoDB"
        else
            print_warning "MongoDB is already running on port 27017"
        fi
    else
        print_warning "MongoDB not found. Please start MongoDB manually or use Docker:"
        print_warning "docker run -d -p 27017:27017 --name mongodb mongo:latest"
    fi
}

# Start Backend Server
start_backend() {
    print_status "Starting Backend Server..."
    
    if check_port 3000; then
        print_warning "Port 3000 is already in use. Stopping existing process..."
        lsof -ti:3000 | xargs kill -9 2>/dev/null || true
        sleep 2
    fi
    
    cd apps/backend
    npm run dev &
    BACKEND_PID=$!
    cd ../..
    
    wait_for_service 3000 "Backend Server"
}

# Start AI Agent
start_ai_agent() {
    print_status "Starting AI Agent..."
    
    cd ai-agent
    python3 agent.py &
    AI_AGENT_PID=$!
    cd ..
    
    print_success "AI Agent started (PID: $AI_AGENT_PID)"
}

# Start Vincent Abilities
start_vincent_abilities() {
    print_status "Starting Vincent Abilities..."
    
    cd vincent-abilities
    npm run dev &
    VINCENT_PID=$!
    cd ..
    
    print_success "Vincent Abilities started (PID: $VINCENT_PID)"
}

# Check environment files
check_env_files() {
    print_status "Checking environment files..."
    
    local missing_files=()
    
    if [ ! -f packages/contracts/.env ]; then
        missing_files+=("packages/contracts/.env")
    fi
    
    if [ ! -f apps/backend/.env ]; then
        missing_files+=("apps/backend/.env")
    fi
    
    if [ ! -f ai-agent/.env ]; then
        missing_files+=("ai-agent/.env")
    fi
    
    if [ ${#missing_files[@]} -gt 0 ]; then
        print_error "Missing environment files:"
        for file in "${missing_files[@]}"; do
            print_error "  - $file"
        done
        print_error "Please run ./setup-full.sh first to create environment files"
        exit 1
    fi
    
    print_success "Environment files found"
}

# Display service status
show_status() {
    echo ""
    print_success "🎉 KRED Full Implementation Started!"
    echo ""
    echo "Services running:"
    echo "  📊 MongoDB: localhost:27017"
    echo "  🚀 Backend API: http://localhost:3000"
    echo "  🤖 AI Agent: Monitoring SBT mints"
    echo "  🧠 Vincent Abilities: Payment optimization & loan offers"
    echo ""
    echo "API Endpoints:"
    echo "  POST /sms - Process SMS messages"
    echo "  GET /health - Health check"
    echo "  GET /vincent/payment-recommendations/:address - Vincent recommendations"
    echo "  GET /vincent/loan-eligibility/:address - Loan eligibility"
    echo ""
    echo "To test the system:"
    echo "  cd scripts && npm run demo"
    echo ""
    echo "To stop all services:"
    echo "  ./stop-full.sh"
    echo ""
}

# Cleanup function
cleanup() {
    print_status "Stopping KRED services..."
    
    if [ ! -z "$BACKEND_PID" ]; then
        kill $BACKEND_PID 2>/dev/null || true
    fi
    
    if [ ! -z "$AI_AGENT_PID" ]; then
        kill $AI_AGENT_PID 2>/dev/null || true
    fi
    
    if [ ! -z "$VINCENT_PID" ]; then
        kill $VINCENT_PID 2>/dev/null || true
    fi
    
    print_success "All services stopped"
}

# Set up signal handlers
trap cleanup EXIT INT TERM

# Main function
main() {
    echo "🚀 Starting KRED Full Implementation"
    echo "===================================="
    
    check_env_files
    start_mongodb
    start_backend
    start_ai_agent
    start_vincent_abilities
    show_status
    
    # Keep the script running
    print_status "Press Ctrl+C to stop all services"
    wait
}

# Run main function
main "$@"
