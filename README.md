# KRED - Decentralized SMS Payment System

KRED enables unbanked users to make crypto payments via SMS and receive on-chain credit scores through Soul Bound Tokens (SBTs).

## 🏗 Architecture

- **Smart Contracts**: ProofOfCommerceSBT, KredOtpHelper (Solidity)
- **Backend**: Node.js/Express with MongoDB
- **Wallet**: Lit Protocol PKPs (or demo wallets)
- **SMS Handler**: React Native app
- **AI Agent**: Python monitoring service
- **Blockchain**: Sepolia testnet

## 📋 Prerequisites

- Node.js v18+
- MongoDB
- Python 3.8+
- npm/yarn
- MetaMask wallet with Sepolia ETH

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone https://github.com/yourusername/kred.git
cd kred
npm install
```

### 2. Environment Setup

Create `.env` files in:

**packages/contracts/.env**
```
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key
PYTH_ENTROPY_ADDRESS=0x...
PYTH_PROVIDER_ADDRESS=0x...
```

**apps/backend/.env**
```
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/kred
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
DEPLOYER_PRIVATE_KEY=0x...
SBT_CONTRACT_ADDRESS=0x...
OTP_HELPER_CONTRACT_ADDRESS=0x...
PYUSD_TOKEN_ADDRESS=0x...
```

**ai-agent/.env**
```
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
SBT_CONTRACT_ADDRESS=0x...
BACKEND_URL=http://localhost:3000
TEST_USER_ADDRESS=0x...
```

### 3. Start MongoDB

```bash
# Using Docker
docker-compose up -d mongodb

# Or locally
mongod --dbpath ./data
```

### 4. Deploy Smart Contracts (Optional)

```bash
cd packages/contracts
npx hardhat compile
npx hardhat run scripts/deploy.ts --network sepolia
```

### 5. Start Backend Server

```bash
cd apps/backend
npm run dev
```

### 6. Start AI Agent

```bash
cd ai-agent
pip install -r requirements.txt
python agent.py
```

### 7. Run Demo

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

- `POST /sms` - Process incoming SMS
- `GET /sms/user/:address` - Get user by wallet address
- `POST /sms/send` - Send SMS to user
- `GET /health` - Health check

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

- ✅ PKP-based wallets (or demo wallets)
- ✅ On-chain OTP generation
- ✅ PYUSD payments
- ✅ Soul Bound Token credit scores
- ✅ AI-powered loan offers
- ✅ SMS state machine

## 🚧 Development Status

- [x] Smart contracts implemented
- [x] Backend services
- [x] SMS state machine
- [x] Payment processing
- [x] SBT minting
- [x] AI agent monitoring
- [ ] Production deployment
- [ ] Real SMS integration (Twilio)
- [ ] Lit Protocol integration

## 📝 License

MIT

## 🤝 Contributing

Pull requests are welcome. For major changes, please open an issue first.

## 📞 Contact

For questions or support, please open an issue on GitHub.

