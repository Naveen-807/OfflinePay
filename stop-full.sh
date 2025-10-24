#!/bin/bash

# KRED Full Implementation Stop Script
# This script stops all KRED services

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

# Function to kill processes on specific ports
kill_port() {
    local port=$1
    local service_name=$2
    
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null ; then
        print_status "Stopping $service_name on port $port..."
        lsof -ti:$port | xargs kill -9 2>/dev/null || true
        sleep 1
        
        if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null ; then
            print_warning "$service_name may still be running on port $port"
        else
            print_success "$service_name stopped"
        fi
    else
        print_status "$service_name is not running on port $port"
    fi
}

# Stop all KRED services
stop_kred_services() {
    print_status "Stopping KRED services..."
    
    # Stop Backend Server (port 3000)
    kill_port 3000 "Backend Server"
    
    # Stop MongoDB (port 27017)
    kill_port 27017 "MongoDB"
    
    # Kill any remaining Node.js processes related to KRED
    print_status "Stopping Node.js processes..."
    pkill -f "npm run dev" 2>/dev/null || true
    pkill -f "ts-node" 2>/dev/null || true
    pkill -f "nodemon" 2>/dev/null || true
    
    # Kill Python processes related to AI agent
    print_status "Stopping AI Agent processes..."
    pkill -f "python.*agent.py" 2>/dev/null || true
    
    print_success "All KRED services stopped"
}

# Stop MongoDB if running as daemon
stop_mongodb_daemon() {
    if [ -f ./data/mongodb/mongod.lock ]; then
        print_status "Stopping MongoDB daemon..."
        mongod --shutdown --dbpath ./data/mongodb 2>/dev/null || true
        print_success "MongoDB daemon stopped"
    fi
}

# Clean up temporary files
cleanup_temp_files() {
    print_status "Cleaning up temporary files..."
    
    # Remove PID files
    rm -f *.pid 2>/dev/null || true
    
    # Remove log files (optional)
    # rm -f data/mongodb.log 2>/dev/null || true
    
    print_success "Cleanup completed"
}

# Main function
main() {
    echo "🛑 Stopping KRED Full Implementation"
    echo "===================================="
    
    stop_kred_services
    stop_mongodb_daemon
    cleanup_temp_files
    
    echo ""
    print_success "🎉 All KRED services have been stopped"
    echo ""
    echo "To start the services again:"
    echo "  ./start-full.sh"
    echo ""
}

# Run main function
main "$@"
