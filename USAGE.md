# KRED Project Usage Guide

## 🚀 Quick Start

### Option 1: Full Implementation Setup (Recommended)
```bash
# Make scripts executable
chmod +x setup-full.sh start-full.sh stop-full.sh

# Run complete setup with all integrations
./setup-full.sh

# Configure your .env files with real values
# Then start all services
./start-full.sh
```

### Option 2: Legacy Setup (Basic)
```bash
# Make scripts executable
chmod +x setup.sh start.sh

# Run basic setup
./setup.sh

# Start all services
./start.sh
```

### Option 2: Manual Setup

#### Step 1: Install Dependencies
```bash
# Root dependencies
npm install

# Contracts
cd packages/contracts
npm install
npx hardhat compile
cd ../..

# Backend
cd apps/backend
npm install
npm run build
cd ../..

# Scripts
cd scripts
npm install
cd ..
```

#### Step 2: Configure Environment
Create `.env` files in:
- `packages/contracts/.env`
- `apps/backend/.env`
- `ai-agent/.env`

Use the `.env.example` files as templates.

#### Step 3: Start Services
```bash
# Terminal 1: MongoDB
mongod --dbpath ./data/mongodb

# Terminal 2: Backend
cd apps/backend
npm run dev

# Terminal 3: AI Agent (optional)
cd ai-agent
python3 agent.py
```

## 📱 SMS Payment Flow

### 1. User Registration
**SMS:** Any message (e.g., "Hi")
**Response:** Welcome message with wallet address

### 2. Payment Initiation
**SMS:** `PAY <merchant_number> <amount>`
**Example:** `PAY +9876543210 10`
**Response:** OTP for verification

### 3. OTP Verification
**SMS:** The 6-digit OTP
**Response:** Request for PIN

### 4. PIN Confirmation
**SMS:** 4-digit PIN
**Response:** Payment confirmation and SBT mint notification

## 🧪 Testing

### Run Integration Tests
```bash
cd scripts
npm run integration
```

### Run Demo Flow
```bash
cd scripts
npm run demo
```

### Test Vincent AI Abilities
```bash
# Test payment recommendations
curl http://localhost:3000/vincent/payment-recommendations/0x1234567890123456789012345678901234567890

# Test loan eligibility
curl http://localhost:3000/vincent/loan-eligibility/0x1234567890123456789012345678901234567890
```

### Test Contracts
```bash
cd packages/contracts
npx hardhat test
```

### Manual Testing with curl

#### Register User
```bash
curl -X POST http://localhost:3000/sms \
  -H "Content-Type: application/json" \
  -d '{
    "from": "+1234567890",
    "body": "Hello"
  }'
```

#### Initiate Payment
```bash
curl -X POST http://localhost:3000/sms \
  -H "Content-Type: application/json" \
  -d '{
    "from": "+1234567890",
    "body": "PAY +9876543210 10"
  }'
```

#### Verify OTP
```bash
curl -X POST http://localhost:3000/sms \
  -H "Content-Type: application/json" \
  -d '{
    "from": "+1234567890",
    "body": "123456"
  }'
```

#### Confirm with PIN
```bash
curl -X POST http://localhost:3000/sms \
  -H "Content-Type: application/json" \
  -d '{
    "from": "+1234567890",
    "body": "1234"
  }'
```

## 🔧 Development

### Backend Development
```bash
cd apps/backend
npm run dev  # Development with auto-reload
```

### Contract Development
```bash
cd packages/contracts

# Compile
npx hardhat compile

# Test
npx hardhat test

# Deploy to local
npx hardhat node
npx hardhat run scripts/deploy.ts --network localhost

# Deploy to Sepolia
npx hardhat run scripts/deploy.ts --network sepolia
```

### AI Agent Development
```bash
cd ai-agent
python3 agent.py  # Monitor for SBT mints
```

## 📊 Monitoring

### Check Backend Health
```bash
curl http://localhost:3000/health
```

### View MongoDB Data
```bash
mongosh
use kred
db.users.find()
```

### View Logs
```bash
# Backend logs
tail -f apps/backend/logs/app.log

# MongoDB logs
tail -f data/mongodb.log
```

## 🛠️ Troubleshooting

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
ps aux | grep mongod

# Start MongoDB manually
mongod --dbpath ./data/mongodb
```

### Port Already in Use
```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>
```

### Dependencies Issues
```bash
# Clear and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Contract Compilation Issues
```bash
cd packages/contracts
npx hardhat clean
npx hardhat compile
```

## 📝 Configuration

### Environment Variables

#### Backend (.env)
- `PORT` - Server port (default: 3000)
- `MONGODB_URI` - MongoDB connection string
- `SEPOLIA_RPC_URL` - Ethereum RPC endpoint
- `DEPLOYER_PRIVATE_KEY` - Private key for transactions
- `SBT_CONTRACT_ADDRESS` - Deployed SBT contract
- `OTP_HELPER_CONTRACT_ADDRESS` - Deployed OTP helper
- `PYUSD_TOKEN_ADDRESS` - PYUSD token address

#### AI Agent (.env)
- `SEPOLIA_RPC_URL` - Ethereum RPC endpoint
- `SBT_CONTRACT_ADDRESS` - SBT contract to monitor
- `BACKEND_URL` - Backend API URL
- `TEST_USER_ADDRESS` - Test user for demo

## 🚢 Production Deployment

### Using Docker
```bash
docker-compose up -d
```

### Using PM2
```bash
npm install -g pm2

# Start backend
cd apps/backend
pm2 start npm --name "kred-backend" -- start

# Start AI agent
cd ai-agent
pm2 start agent.py --name "kred-agent" --interpreter python3
```

### Nginx Configuration
```nginx
server {
    listen 80;
    server_name api.kred.example.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 📞 Support

For issues or questions:
1. Check the [README](./README.md)
2. Review this usage guide
3. Check the logs in respective directories
4. Open an issue on GitHub
