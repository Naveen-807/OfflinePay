# KRED - Decentralized SMS Payment System

KRED enables unbanked users to make crypto payments via SMS and receive on-chain credit scores through Soul Bound Tokens (SBTs).

## 🏗 Architecture

- **Smart Contracts**: ProofOfCommerceSBT, KredOtpHelper, MockPYUSD (Solidity)
- **Backend**: Node.js/Express with MongoDB
- **Wallet**: Lit Protocol PKPs with session signatures
- **SMS Handler**: React Native app
- **AI Agent**: Python monitoring service
- **Vincent AI**: Payment optimization and loan offer abilities
- **Blockchain**: Sepolia testnet
- **Oracle**: Pyth Network (Entropy + Price Feeds)

## 📋 Prerequisites

- Node.js v18+
- MongoDB
- Python 3.8+
- npm/yarn
- MetaMask wallet with Sepolia ETH

## 🚀 Quick Start

### Option 1: Full Implementation Setup (Recommended)

```bash
# Clone the repository
git clone https://github.com/yourusername/kred.git
cd kred

# Run the complete setup script
./setup-full.sh

# Configure your environment files with real values
# Then start all services
./start-full.sh
```

### Option 2: Manual Setup

#### 1. Clone and Install

```bash
git clone https://github.com/yourusername/kred.git
cd kred
npm install
```

#### 2. Environment Setup

The setup script will create `.env` files for you. Configure them with:

**packages/contracts/.env**
```
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key
PYTH_ENTROPY_ADDRESS=0x... # Get from Pyth docs
PYTH_PROVIDER_ADDRESS=0x... # Get from Pyth docs
PYTH_PRICE_FEED_ADDRESS=0x... # Get from Pyth docs
PYUSD_USD_FEED_ID=... # Get from Pyth docs
```

**apps/backend/.env**
```
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/kred
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
DEPLOYER_PRIVATE_KEY=0x...
LIT_NETWORK=datil-test
LIT_CAPACITY_CREDIT_TOKEN_ID=your_token_id
SBT_CONTRACT_ADDRESS=0x...
OTP_HELPER_CONTRACT_ADDRESS=0x...
MOCK_PYUSD_CONTRACT_ADDRESS=0x...
PYTH_ENTROPY_ADDRESS=0x...
PYTH_PROVIDER_ADDRESS=0x...
PYTH_PRICE_FEED_ADDRESS=0x...
PYUSD_USD_FEED_ID=...
```

**ai-agent/.env**
```
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
SBT_CONTRACT_ADDRESS=0x...
BACKEND_URL=http://localhost:3000
TEST_USER_ADDRESS=0x...
VINCENT_API_KEY=your_vincent_api_key
```

#### 3. Deploy Smart Contracts

```bash
cd packages/contracts
npx hardhat compile
npx hardhat run scripts/deploy.ts --network sepolia
```

#### 4. Start All Services

```bash
# Start everything at once
./start-full.sh

# Or start individually:
# MongoDB
mongod --dbpath ./data/mongodb

# Backend
cd apps/backend && npm run dev

# AI Agent
cd ai-agent && python3 agent.py

# Vincent Abilities
cd vincent-abilities && npm run dev
```

#### 5. Run Demo

```bash
cd scripts
npm install
npm run demo
```

## 📱 SMS Flow

1. **Registration**: User sends any message → Receives wallet address
2. **Payment**: User sends `PAY <merchant_number> <amount>`
3. **OTP**: System generates OTP via Pyth Entropy
4. **Verification**: User enters OTP
5. **PIN**: User enters 4-digit PIN
6. **Completion**: Payment executed, SBT minted

## 🔧 API Endpoints

### Core SMS Endpoints
- `POST /sms` - Process incoming SMS
- `GET /sms/user/:address` - Get user by wallet address
- `POST /sms/send` - Send SMS to user
- `GET /health` - Health check

### Vincent AI Endpoints
- `GET /vincent/payment-recommendations/:address` - Get payment optimization recommendations
- `GET /vincent/loan-eligibility/:address` - Check loan eligibility
- `GET /sms/user/:address/transactions` - Get user transaction history
- `GET /sms/user/:address/recent-payments` - Get recent payments

## 🧠 Vincent AI Abilities

### Payment Monitor Ability
- Monitors user wallet balances
- Analyzes payment patterns
- Suggests optimal payment timing
- Provides market-based recommendations

### Loan Offer Ability
- Monitors SBT mints automatically
- Calculates creditworthiness scores
- Generates personalized loan offers
- Sends automated SMS notifications

## 🧪 Testing

```bash
# Smart Contracts
cd packages/contracts
npx hardhat test

# Backend
cd apps/backend
npm test

# Full System Demo
cd scripts
npm run demo
```

## 📂 Project Structure

```
kred/
├── packages/
│   └── contracts/          # Smart contracts
├── apps/
│   ├── backend/           # Express server
│   └── sms-handler-app/   # React Native app
├── ai-agent/              # Python monitoring agent
├── scripts/               # Demo and utility scripts
└── README.md
```

## 🔑 Key Features

- ✅ **Lit Protocol PKPs** - Real programmable key pairs with session signatures
- ✅ **Pyth Entropy** - On-chain OTP generation using verifiable randomness
- ✅ **Pyth Price Feeds** - Real-time PYUSD/USD price conversion
- ✅ **PYUSD Payments** - Actual token transfers on Sepolia testnet
- ✅ **Soul Bound Tokens** - Non-transferable credit score NFTs
- ✅ **Vincent AI Abilities** - Payment optimization and loan offers
- ✅ **SMS State Machine** - Complete payment flow via SMS
- ✅ **Credit Scoring** - Automated creditworthiness calculation
- ✅ **Loan Automation** - AI-powered microloan offers

## 🚧 Development Status

- [x] Smart contracts implemented and deployed
- [x] Backend services with full API
- [x] SMS state machine
- [x] Payment processing with real PKP signing
- [x] SBT minting on successful payments
- [x] AI agent monitoring
- [x] Lit Protocol PKP integration
- [x] Pyth Entropy OTP generation
- [x] Pyth Price Feeds integration
- [x] Vincent AI abilities
- [x] Credit scoring system
- [x] Automated loan offers
- [ ] Production deployment
- [ ] Real SMS integration (Twilio)
- [ ] Mainnet deployment

## 📝 License

MIT

## 🤝 Contributing

Pull requests are welcome. For major changes, please open an issue first.

## 📞 Contact

For questions or support, please open an issue on GitHub.

