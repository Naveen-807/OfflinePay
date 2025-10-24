#!/bin/bash

# KRED Full Implementation Setup Script
# This script sets up the complete KRED system with all integrations

set -e

echo "🚀 KRED Full Implementation Setup"
echo "=================================="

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

# Check if required tools are installed
check_requirements() {
    print_status "Checking requirements..."
    
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js v18+ first."
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm first."
        exit 1
    fi
    
    if ! command -v python3 &> /dev/null; then
        print_error "Python 3 is not installed. Please install Python 3.8+ first."
        exit 1
    fi
    
    if ! command -v mongod &> /dev/null; then
        print_warning "MongoDB is not installed. Please install MongoDB or use Docker."
    fi
    
    print_success "Requirements check completed"
}

# Install root dependencies
install_root_dependencies() {
    print_status "Installing root dependencies..."
    npm install
    print_success "Root dependencies installed"
}

# Install contract dependencies
install_contract_dependencies() {
    print_status "Installing contract dependencies..."
    cd packages/contracts
    npm install
    cd ../..
    print_success "Contract dependencies installed"
}

# Install backend dependencies
install_backend_dependencies() {
    print_status "Installing backend dependencies..."
    cd apps/backend
    npm install
    cd ../..
    print_success "Backend dependencies installed"
}

# Install Vincent abilities dependencies
install_vincent_dependencies() {
    print_status "Installing Vincent abilities dependencies..."
    cd vincent-abilities
    npm install
    cd ..
    print_success "Vincent abilities dependencies installed"
}

# Install AI agent dependencies
install_ai_dependencies() {
    print_status "Installing AI agent dependencies..."
    cd ai-agent
    pip3 install -r requirements.txt
    cd ..
    print_success "AI agent dependencies installed"
}

# Create environment files
create_env_files() {
    print_status "Creating environment files..."
    
    # Create .env files from examples
    if [ ! -f packages/contracts/.env ]; then
        print_warning "Creating packages/contracts/.env from template"
        cat > packages/contracts/.env << EOF
# Sepolia Testnet Configuration
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key

# Pyth Network Addresses (Sepolia)
# Get these from: https://docs.pyth.network/entropy/contract-addresses
PYTH_ENTROPY_ADDRESS=0x...
PYTH_PROVIDER_ADDRESS=0x...

# Pyth Price Feed addresses (Sepolia)
# Get these from: https://docs.pyth.network/price-feeds/contract-addresses/evm
PYTH_PRICE_FEED_ADDRESS=0x...
PYUSD_USD_FEED_ID=...

# Contract addresses (will be populated after deployment)
SBT_CONTRACT_ADDRESS=
OTP_HELPER_CONTRACT_ADDRESS=
MOCK_PYUSD_CONTRACT_ADDRESS=
EOF
    fi
    
    if [ ! -f apps/backend/.env ]; then
        print_warning "Creating apps/backend/.env from template"
        cat > apps/backend/.env << EOF
# Server Configuration
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/kred

# Blockchain Configuration
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
DEPLOYER_PRIVATE_KEY=your_deployer_private_key_here

# Lit Protocol Configuration
LIT_NETWORK=datil-test
LIT_CAPACITY_CREDIT_TOKEN_ID=your_capacity_credit_token_id

# Smart Contract Addresses (populated after deployment)
SBT_CONTRACT_ADDRESS=
OTP_HELPER_CONTRACT_ADDRESS=
MOCK_PYUSD_CONTRACT_ADDRESS=

# Pyth Network Configuration
PYTH_ENTROPY_ADDRESS=
PYTH_PROVIDER_ADDRESS=
PYTH_PRICE_FEED_ADDRESS=
PYUSD_USD_FEED_ID=

# SMS Configuration (for production)
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=

# Vincent AI Configuration
VINCENT_API_KEY=your_vincent_api_key
VINCENT_ABILITY_ID=your_ability_id
EOF
    fi
    
    if [ ! -f ai-agent/.env ]; then
        print_warning "Creating ai-agent/.env from template"
        cat > ai-agent/.env << EOF
# Blockchain Configuration
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
SBT_CONTRACT_ADDRESS=
BACKEND_URL=http://localhost:3000
TEST_USER_ADDRESS=

# Vincent AI Configuration
VINCENT_API_KEY=your_vincent_api_key
VINCENT_ABILITY_ID=your_ability_id

# AI Agent Configuration
MONITORING_INTERVAL=10000
LOAN_OFFER_ENABLED=true
EOF
    fi
    
    print_success "Environment files created"
}

# Compile contracts
compile_contracts() {
    print_status "Compiling smart contracts..."
    cd packages/contracts
    npx hardhat compile
    cd ../..
    print_success "Contracts compiled"
}

# Create data directories
create_directories() {
    print_status "Creating data directories..."
    mkdir -p data/mongodb
    print_success "Data directories created"
}

# Main setup function
main() {
    echo "Starting KRED Full Implementation Setup..."
    echo ""
    
    check_requirements
    install_root_dependencies
    install_contract_dependencies
    install_backend_dependencies
    install_vincent_dependencies
    install_ai_dependencies
    create_env_files
    create_directories
    compile_contracts
    
    echo ""
    print_success "🎉 KRED Full Implementation Setup Complete!"
    echo ""
    echo "Next steps:"
    echo "1. Configure your .env files with real values:"
    echo "   - Get Sepolia ETH from faucets"
    echo "   - Set up Infura/Alchemy RPC URLs"
    echo "   - Configure Pyth Network addresses"
    echo "   - Set up Lit Protocol capacity credits"
    echo ""
    echo "2. Deploy contracts:"
    echo "   cd packages/contracts"
    echo "   npx hardhat run scripts/deploy.ts --network sepolia"
    echo ""
    echo "3. Start the system:"
    echo "   ./start-full.sh"
    echo ""
    echo "4. Run the demo:"
    echo "   cd scripts && npm run demo"
    echo ""
    print_warning "Remember to update all .env files with your actual values!"
}

# Run main function
main "$@"
