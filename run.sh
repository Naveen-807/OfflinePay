#!/bin/bash

# KRED Quick Run Script - Start everything with one command

echo "
╔════════════════════════════════════════════╗
║         KRED - Quick Start 🚀              ║
╚════════════════════════════════════════════╝
"

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if port is in use
port_in_use() {
    lsof -i:$1 >/dev/null 2>&1
}

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo "🔍 Checking prerequisites..."

# Check Node.js
if ! command_exists node; then
    echo -e "${RED}❌ Node.js not found. Please install Node.js first.${NC}"
    exit 1
fi

# Check npm
if ! command_exists npm; then
    echo -e "${RED}❌ npm not found. Please install npm first.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Prerequisites OK${NC}\n"

# Install dependencies if needed
if [ ! -d "apps/backend/node_modules" ]; then
    echo "📦 Installing backend dependencies (first time setup)..."
    cd apps/backend && npm install --silent && cd ../..
    echo -e "${GREEN}✅ Dependencies installed${NC}\n"
fi

# Check if MongoDB is needed
echo "🗄️  Setting up database..."
if command_exists mongod; then
    # Try to start MongoDB locally
    if ! pgrep -x mongod > /dev/null; then
        mkdir -p data/mongodb
        mongod --dbpath ./data/mongodb --fork --logpath ./data/mongodb.log 2>/dev/null
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✅ MongoDB started locally${NC}"
        else
            echo -e "${YELLOW}⚠️  Using in-memory database (demo mode)${NC}"
        fi
    else
        echo -e "${GREEN}✅ MongoDB already running${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  MongoDB not installed - using in-memory database (demo mode)${NC}"
fi
echo ""

# Check if port 3000 is available
if port_in_use 3000; then
    echo -e "${YELLOW}⚠️  Port 3000 is already in use${NC}"
    echo "Do you want to stop the existing service? (y/n)"
    read -r response
    if [[ "$response" == "y" ]]; then
        lsof -ti:3000 | xargs kill -9 2>/dev/null
        echo -e "${GREEN}✅ Port 3000 cleared${NC}"
    else
        echo -e "${RED}❌ Cannot start backend. Port 3000 is in use.${NC}"
        exit 1
    fi
fi

# Create demo .env if doesn't exist
if [ ! -f "apps/backend/.env" ]; then
    echo "📝 Creating demo configuration..."
    cat > apps/backend/.env << EOF
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/kred
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/demo
DEPLOYER_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
SBT_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
OTP_HELPER_CONTRACT_ADDRESS=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
PYUSD_TOKEN_ADDRESS=0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
EOF
    echo -e "${GREEN}✅ Configuration created${NC}\n"
fi

# Start backend
echo "🚀 Starting KRED Backend..."
cd apps/backend
npm run dev > ../../backend.log 2>&1 &
BACKEND_PID=$!
cd ../..

# Wait for backend to start
echo -n "Waiting for backend to start"
for i in {1..10}; do
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        echo -e "\n${GREEN}✅ Backend is running!${NC}"
        break
    fi
    echo -n "."
    sleep 1
done
echo ""

# Display info
echo ""
echo "════════════════════════════════════════════"
echo -e "${GREEN}🎉 KRED System is Running!${NC}"
echo "════════════════════════════════════════════"
echo ""
echo "📱 API Endpoint: http://localhost:3000"
echo "📊 Health Check: http://localhost:3000/health"
echo "📝 Logs: tail -f backend.log"
echo ""
echo "🧪 Test the SMS flow:"
echo "   1. Open a new terminal"
echo "   2. Run: cd scripts && npm install && npm run demo"
echo ""
echo "📖 Or test manually with curl:"
echo '   curl -X POST http://localhost:3000/sms \'
echo '     -H "Content-Type: application/json" \'
echo '     -d '"'"'{"from": "+1234567890", "body": "Hi"}'"'"
echo ""
echo "🛑 To stop: Press Ctrl+C"
echo ""

# Trap Ctrl+C
trap cleanup INT

cleanup() {
    echo ""
    echo "🛑 Shutting down..."
    kill $BACKEND_PID 2>/dev/null
    pkill mongod 2>/dev/null
    echo "✅ Stopped all services"
    exit 0
}

# Keep script running
wait $BACKEND_PID
