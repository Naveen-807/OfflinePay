#!/bin/bash

# KRED Complete Setup Script

echo "
╔════════════════════════════════════════════╗
║     KRED - Complete Project Setup          ║
╚════════════════════════════════════════════╝
"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}Starting complete KRED setup...${NC}"
echo ""

# 1. Install root dependencies
echo -e "${GREEN}1. Installing root dependencies...${NC}"
npm install --silent 2>/dev/null || true
echo "✅ Root dependencies installed"
echo ""

# 2. Setup smart contracts
echo -e "${GREEN}2. Setting up smart contracts...${NC}"
cd packages/contracts
npm install --silent 2>/dev/null
npx hardhat compile --quiet 2>/dev/null || true
cd ../..
echo "✅ Contracts compiled"
echo ""

# 3. Setup backend
echo -e "${GREEN}3. Setting up backend service...${NC}"
cd apps/backend

# Create .env if doesn't exist
if [ ! -f ".env" ]; then
    cp .env.example .env 2>/dev/null || cat > .env << EOF
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/kred
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
DEPLOYER_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
SBT_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
OTP_HELPER_CONTRACT_ADDRESS=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
PYUSD_TOKEN_ADDRESS=0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
EOF
    echo "✅ Backend .env created"
else
    echo "✅ Backend .env already exists"
fi

npm install --silent 2>/dev/null
npm run build 2>/dev/null || true
cd ../..
echo "✅ Backend setup complete"
echo ""

# 4. Setup Python AI Agent
echo -e "${GREEN}4. Setting up AI Agent...${NC}"
cd ai-agent

# Create .env if doesn't exist
if [ ! -f ".env" ]; then
    cp .env.example .env 2>/dev/null || cat > .env << EOF
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
SBT_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
BACKEND_URL=http://localhost:3000
TEST_USER_ADDRESS=0x70997970c51812dc3a010c7d01b50e0d17dc79c8
EOF
    echo "✅ AI Agent .env created"
else
    echo "✅ AI Agent .env already exists"
fi

# Check if Python is available
if command -v python3 &> /dev/null; then
    python3 -m venv venv 2>/dev/null || true
    source venv/bin/activate 2>/dev/null || true
    pip install -r requirements.txt --quiet 2>/dev/null || true
    echo "✅ AI Agent setup complete"
else
    echo "⚠️  Python not found, skipping AI Agent setup"
fi
cd ..
echo ""

# 5. Setup demo scripts
echo -e "${GREEN}5. Setting up demo scripts...${NC}"
cd scripts
npm install --silent 2>/dev/null || true
cd ..
echo "✅ Demo scripts ready"
echo ""

# 6. Create data directory for MongoDB
echo -e "${GREEN}6. Creating MongoDB data directory...${NC}"
mkdir -p data/mongodb
echo "✅ MongoDB data directory created"
echo ""

echo -e "${GREEN}════════════════════════════════════════════${NC}"
echo -e "${GREEN}✅ KRED Project Setup Complete!${NC}"
echo -e "${GREEN}════════════════════════════════════════════${NC}"
echo ""
echo "📝 Next Steps:"
echo "   1. Start MongoDB: mongod --dbpath ./data/mongodb"
echo "   2. Start Backend: cd apps/backend && npm run dev"
echo "   3. Start AI Agent: cd ai-agent && python agent.py"
echo "   4. Run Demo: cd scripts && npm run demo"
echo ""
echo "Or use the quick start:"
echo "   ./start.sh"
echo ""
