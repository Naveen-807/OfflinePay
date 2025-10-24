# KRED Environment Setup Guide

## 🔧 Required Environment Variables

This guide provides the exact environment variables needed for the KRED full implementation with **NO MOCK DATA**.

### 1. Contract Deployment (`packages/contracts/.env`)

```bash
# Sepolia Testnet Configuration
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key

# Pyth Network Addresses (Sepolia)
PYTH_ENTROPY_ADDRESS=0x... # Get from Pyth docs
PYTH_PROVIDER_ADDRESS=0x... # Get from Pyth docs
PYTH_PRICE_FEED_ADDRESS=0x... # Get from Pyth docs
PYUSD_USD_FEED_ID=... # Get from Pyth docs

# Contract addresses (populated after deployment)
SBT_CONTRACT_ADDRESS=
OTP_HELPER_CONTRACT_ADDRESS=
MOCK_PYUSD_CONTRACT_ADDRESS=
```

### 2. Backend Configuration (`apps/backend/.env`)

```bash
# Server Configuration
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/kred

# Blockchain Configuration
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
DEPLOYER_PRIVATE_KEY=your_deployer_private_key_here

# Lit Protocol Configuration (REQUIRED)
LIT_NETWORK=datil-test
LIT_CAPACITY_CREDIT_TOKEN_ID=your_capacity_credit_token_id

# Smart Contract Addresses (populated after deployment)
SBT_CONTRACT_ADDRESS=
OTP_HELPER_CONTRACT_ADDRESS=
MOCK_PYUSD_CONTRACT_ADDRESS=

# Pyth Network Configuration (REQUIRED)
PYTH_ENTROPY_ADDRESS=
PYTH_PROVIDER_ADDRESS=
PYTH_PRICE_FEED_ADDRESS=
PYUSD_USD_FEED_ID=

# Vincent AI Configuration (REQUIRED)
VINCENT_API_KEY=your_vincent_api_key
VINCENT_ABILITY_ID=your_ability_id
```

### 3. AI Agent Configuration (`ai-agent/.env`)

```bash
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
```

## 🚀 How to Get Required Values

### 1. Sepolia RPC URL
- **Infura**: https://infura.io/ → Create project → Get Sepolia URL
- **Alchemy**: https://alchemy.com/ → Create app → Get Sepolia URL
- **Ankr**: https://ankr.com/ → Get Sepolia URL

### 2. Private Key
- Use MetaMask or any wallet
- Export private key (keep secure!)
- Fund with Sepolia ETH from faucets

### 3. Sepolia ETH
- **Sepolia Faucet**: https://sepoliafaucet.com/
- **Alchemy Faucet**: https://sepoliafaucet.com/
- **Chainlink Faucet**: https://faucets.chain.link/sepolia

### 4. Etherscan API Key
- Go to https://etherscan.io/apis
- Create account and get API key

### 5. Pyth Network Addresses
- **Entropy Contract**: https://docs.pyth.network/entropy/contract-addresses
- **Price Feeds**: https://docs.pyth.network/price-feeds/contract-addresses/evm
- **PYUSD/USD Feed ID**: Check Pyth supported feeds

### 6. Lit Protocol Configuration
- **Network**: Use `datil-test` for testing
- **Capacity Credits**: Get from Lit Protocol dashboard
- **Token ID**: Required for PKP operations

### 7. Vincent AI Configuration
- **API Key**: Get from Vincent AI platform
- **Ability ID**: Create abilities in Vincent dashboard

## 📋 Setup Checklist

- [ ] Get Sepolia RPC URL
- [ ] Get private key with Sepolia ETH
- [ ] Get Etherscan API key
- [ ] Get Pyth Network addresses
- [ ] Get Lit Protocol capacity credits
- [ ] Get Vincent AI credentials
- [ ] Update all .env files
- [ ] Deploy contracts
- [ ] Start system

## ⚠️ Important Notes

1. **NO MOCK DATA**: All services now require real configuration
2. **Lit Protocol**: PKP creation will fail without proper setup
3. **Pyth Network**: OTP and price feeds require real addresses
4. **Vincent AI**: Abilities require valid API keys
5. **Contracts**: Must be deployed before system works

## 🔧 Quick Setup Commands

```bash
# 1. Update environment files with real values
# 2. Deploy contracts
cd packages/contracts
npx hardhat run scripts/deploy.ts --network sepolia

# 3. Update backend .env with deployed addresses
# 4. Start system
./start-full.sh
```

## 🧪 Testing

```bash
# Run integration tests
cd scripts
npm run integration

# Run demo
npm run demo
```

**Remember**: This system now uses **REAL** Lit Protocol PKPs, **REAL** Pyth Entropy, and **REAL** Pyth Price Feeds. No mock data is used anywhere!
