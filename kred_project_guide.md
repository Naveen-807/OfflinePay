# KRED Project Implementation Guide

## Project Overview
KRED is a decentralized SMS-based payment system that enables unbanked users to make crypto payments and receive on-chain credit scores through Soul Bound Tokens (SBTs).

---

## Architecture Overview

### Tech Stack
- **Smart Contracts:** Solidity, Hardhat, Sepolia Testnet
- **Backend:** Node.js, Express, MongoDB
- **Wallet Infrastructure:** Lit Protocol PKPs
- **Randomness:** Pyth Entropy
- **Payment Token:** PYUSD (or test ERC-20)
- **SMS Handler:** React Native Expo
- **AI Agent:** Python with web3.py
- **Oracle:** Pyth Price Feeds

### Key Components
1. **Smart Contracts** (`packages/contracts/`)
   - `ProofOfCommerceSBT.sol` - Non-transferable credit score NFT
   - `KredOtpHelper.sol` - On-chain OTP generation using Pyth Entropy

2. **Backend Services** (`apps/backend/`)
   - PKP Service - Wallet creation and management
   - Entropy Service - OTP generation
   - Payment Service - Transaction execution and SBT minting
   - SMS Controller - State machine for user interactions

3. **SMS Handler App** (`apps/sms-handler-app/`)
   - React Native app for SMS processing

4. **AI Agent** (`ai-agent/`)
   - Monitors SBT mints and triggers loan offers

---

## Phase 1: On-Chain Foundation

### Task 1.1: Write Smart Contracts

#### ProofOfCommerceSBT.sol
```solidity
// packages/contracts/contracts/ProofOfCommerceSBT.sol

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ProofOfCommerceSBT is ERC721, Ownable {
    uint256 private _nextTokenId;

    constructor() ERC721("Kred Proof of Commerce", "KPOC") Ownable(msg.sender) {}

    function safeMint(address to) public onlyOwner {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
    }

    // Make token non-transferable
    function _update(address to, uint256 tokenId, address auth)
        internal
        override
        returns (address)
    {
        address from = _ownerOf(tokenId);
        require(from == address(0) || to == address(0), "SBT: Token is non-transferable");
        return super._update(to, tokenId, auth);
    }
}
```

**Testing Checklist:**
- [ ] Can mint only by owner
- [ ] Transfer fails for non-zero addresses
- [ ] Token metadata is correct

#### KredOtpHelper.sol
```solidity
// packages/contracts/contracts/KredOtpHelper.sol

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@pythnetwork/entropy-sdk-solidity/IEntropy.sol";
import "@pythnetwork/entropy-sdk-solidity/IEntropyConsumer.sol";

contract KredOtpHelper is IEntropyConsumer {
    IEntropy public entropy;
    address public entropyProvider;
    
    mapping(uint64 => address) public sequenceToUser;
    mapping(address => uint256) public userOtp;
    
    event OtpRequested(address indexed user, uint64 sequenceNumber);
    event OtpGenerated(address indexed user, uint256 otp);

    constructor(address _entropy, address _provider) {
        entropy = IEntropy(_entropy);
        entropyProvider = _provider;
    }

    function requestOtp(bytes32 userRandomNumber) external payable returns (uint64) {
        uint128 requestFee = entropy.getFee(entropyProvider);
        require(msg.value >= requestFee, "Insufficient fee");
        
        uint64 sequenceNumber = entropy.requestWithCallback{value: requestFee}(
            entropyProvider,
            userRandomNumber
        );
        
        sequenceToUser[sequenceNumber] = msg.sender;
        emit OtpRequested(msg.sender, sequenceNumber);
        
        return sequenceNumber;
    }

    function entropyCallback(
        uint64 sequenceNumber,
        address,
        bytes32 randomNumber
    ) internal override {
        address user = sequenceToUser[sequenceNumber];
        require(user != address(0), "Invalid sequence");
        
        uint256 otp = (uint256(randomNumber) % 900000) + 100000; // 6-digit OTP
        userOtp[user] = otp;
        
        emit OtpGenerated(user, otp);
    }

    function getEntropy() internal view override returns (address) {
        return address(entropy);
    }
}
```

**Testing Checklist:**
- [ ] Request OTP with sufficient fee
- [ ] Entropy callback correctly stores OTP
- [ ] Generated OTP is 6 digits

### Task 1.2: Deploy & Verify Contracts

#### Hardhat Configuration
```typescript
// packages/contracts/hardhat.config.ts

import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "@nomicfoundation/hardhat-verify";
import dotenv from "dotenv";

dotenv.config();

const config: HardhatUserConfig = {
  solidity: "0.8.20",
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY,
  },
};

export default config;
```

#### Deployment Script
```typescript
// packages/contracts/scripts/deploy.ts

import { ethers } from "hardhat";

async function main() {
  console.log("Deploying contracts to Sepolia...");

  // Deploy ProofOfCommerceSBT
  const SBT = await ethers.getContractFactory("ProofOfCommerceSBT");
  const sbt = await SBT.deploy();
  await sbt.waitForDeployment();
  const sbtAddress = await sbt.getAddress();
  console.log("ProofOfCommerceSBT deployed to:", sbtAddress);

  // Deploy KredOtpHelper
  const ENTROPY_ADDRESS = process.env.PYTH_ENTROPY_ADDRESS!;
  const PROVIDER_ADDRESS = process.env.PYTH_PROVIDER_ADDRESS!;
  
  const OtpHelper = await ethers.getContractFactory("KredOtpHelper");
  const otpHelper = await OtpHelper.deploy(ENTROPY_ADDRESS, PROVIDER_ADDRESS);
  await otpHelper.waitForDeployment();
  const otpHelperAddress = await otpHelper.getAddress();
  console.log("KredOtpHelper deployed to:", otpHelperAddress);

  console.log("\n📝 Add these to your .env file:");
  console.log(`SBT_CONTRACT_ADDRESS=${sbtAddress}`);
  console.log(`OTP_HELPER_CONTRACT_ADDRESS=${otpHelperAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

**Deployment Checklist:**
- [ ] Set up `.env` with `SEPOLIA_RPC_URL`, `PRIVATE_KEY`, `ETHERSCAN_API_KEY`
- [ ] Run: `cd packages/contracts && npx hardhat run scripts/deploy.ts --network sepolia`
- [ ] Verify contracts on Etherscan
- [ ] Save contract addresses to `apps/backend/.env`

---

## Phase 2: Core Backend Engine

### Task 2.1: Setup Server & Models

#### Environment Configuration
```bash
# apps/backend/.env.example

NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/kred

# Lit Protocol
LIT_NETWORK=datil-test
LIT_CAPACITY_CREDIT_TOKEN_ID=your_token_id

# Smart Contracts
SBT_CONTRACT_ADDRESS=0x...
OTP_HELPER_CONTRACT_ADDRESS=0x...
PYUSD_TOKEN_ADDRESS=0x...

# Blockchain
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
DEPLOYER_PRIVATE_KEY=0x...

# Pyth
PYTH_PRICE_FEED_ADDRESS=0x...
```

#### User Model
```typescript
// apps/backend/src/db/models/User.ts

import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  phoneNumber: { type: String, required: true, unique: true },
  pkpPublicKey: { type: String, required: true },
  pkpEthAddress: { type: String, required: true },
  tokenId: { type: String },
  
  state: {
    type: String,
    enum: ['idle', 'awaiting_otp', 'awaiting_pin'],
    default: 'idle'
  },
  
  pendingPayment: {
    merchantNumber: String,
    amountUSD: Number,
    otp: String,
    pin: String
  },
  
  transactionHistory: [{
    type: { type: String, enum: ['payment', 'mint'] },
    txHash: String,
    timestamp: Date
  }]
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
```

#### Server Setup
```typescript
// apps/backend/src/index.ts

import express from 'express';
import mongoose from 'mongoose';
import { smsRouter } from './controllers/sms.controller';

const app = express();
app.use(express.json());

// Routes
app.use('/sms', smsRouter);

// Database connection
mongoose.connect(process.env.MONGODB_URI!)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
```

**Setup Checklist:**
- [ ] Initialize MongoDB
- [ ] Create `.env` from `.env.example`
- [ ] Test database connection
- [ ] Create basic health check endpoint

### Task 2.2: Implement PKP Wallet Creation

```typescript
// apps/backend/src/services/pkp.service.ts

import { LitNodeClient } from '@lit-protocol/lit-node-client';
import { LitContracts } from '@lit-protocol/contracts-sdk';
import { ethers } from 'ethers';

export class PkpService {
  private litNodeClient: LitNodeClient;
  private litContracts: LitContracts;

  async initialize() {
    this.litNodeClient = new LitNodeClient({
      litNetwork: process.env.LIT_NETWORK as any,
      debug: false,
    });
    await this.litNodeClient.connect();

    const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY!, provider);
    
    this.litContracts = new LitContracts({ signer: wallet });
    await this.litContracts.connect();
  }

  async createPkpForUser(phoneNumber: string) {
    console.log(`🔑 Creating PKP for ${phoneNumber}...`);
    
    const mintInfo = await this.litContracts.pkpNftContract.write.mint();
    const pkpTokenId = mintInfo.pkp.tokenId;
    const pkpPublicKey = mintInfo.pkp.publicKey;
    const pkpEthAddress = mintInfo.pkp.ethAddress;

    console.log(`✅ PKP Created: ${pkpEthAddress}`);
    
    return {
      tokenId: pkpTokenId,
      publicKey: pkpPublicKey,
      ethAddress: pkpEthAddress
    };
  }

  async signTransaction(pkpPublicKey: string, unsignedTx: any) {
    // Implement PKP session signing
    // This will be expanded in Task 2.4
  }
}

export const pkpService = new PkpService();
```

**Testing Checklist:**
- [ ] Run demo script to create PKP
- [ ] Verify PKP details in database
- [ ] Confirm PKP address on block explorer

### Task 2.3: Implement On-Chain OTP Generation

```typescript
// apps/backend/src/services/entropy.service.ts

import { ethers } from 'ethers';
import crypto from 'crypto';

export class EntropyService {
  private provider: ethers.JsonRpcProvider;
  private otpHelperContract: ethers.Contract;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    
    const OTP_HELPER_ABI = [
      "function requestOtp(bytes32 userRandomNumber) external payable returns (uint64)",
      "function userOtp(address) external view returns (uint256)",
      "event OtpGenerated(address indexed user, uint256 otp)"
    ];
    
    this.otpHelperContract = new ethers.Contract(
      process.env.OTP_HELPER_CONTRACT_ADDRESS!,
      OTP_HELPER_ABI,
      this.provider
    );
  }

  async generateOtp(userAddress: string, signerWallet: ethers.Wallet): Promise<string> {
    console.log(`🎲 Generating OTP for ${userAddress}...`);
    
    // Generate user random number
    const userRandomNumber = '0x' + crypto.randomBytes(32).toString('hex');
    
    // Get fee
    const fee = ethers.parseEther('0.001'); // Adjust based on actual fee
    
    // Send transaction
    const contract = this.otpHelperContract.connect(signerWallet);
    const tx = await contract.requestOtp(userRandomNumber, { value: fee });
    await tx.wait();
    
    // Wait for callback (in production, use event listening)
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Fetch OTP
    const otp = await this.otpHelperContract.userOtp(userAddress);
    const otpString = otp.toString().padStart(6, '0');
    
    console.log(`✅ OTP Generated: ${otpString}`);
    return otpString;
  }
}

export const entropyService = new EntropyService();
```

**Testing Checklist:**
- [ ] Request OTP and verify on-chain transaction
- [ ] Confirm OTP is stored in contract
- [ ] Test OTP is exactly 6 digits

### Task 2.4: Implement Payment Logic

```typescript
// apps/backend/src/services/payment.service.ts

import { ethers } from 'ethers';
import axios from 'axios';

export class PaymentService {
  private provider: ethers.JsonRpcProvider;
  private sbtContract: ethers.Contract;
  private pyusdContract: ethers.Contract;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    
    const ERC20_ABI = ["function transfer(address to, uint256 amount) returns (bool)"];
    this.pyusdContract = new ethers.Contract(
      process.env.PYUSD_TOKEN_ADDRESS!,
      ERC20_ABI,
      this.provider
    );
    
    const SBT_ABI = ["function safeMint(address to)"];
    this.sbtContract = new ethers.Contract(
      process.env.SBT_CONTRACT_ADDRESS!,
      SBT_ABI,
      this.provider
    );
  }

  async getUsdcAmount(usdAmount: number): Promise<bigint> {
    // Fetch price from Pyth (simplified)
    // In production, use Pyth Price Feed
    const decimals = 6; // PYUSD has 6 decimals
    return ethers.parseUnits(usdAmount.toString(), decimals);
  }

  async executePayment(
    fromPkpAddress: string,
    toAddress: string,
    amountUSD: number,
    pkpSigner: ethers.Wallet // This will be PKP-signed
  ) {
    console.log(`💳 Executing payment: $${amountUSD} from ${fromPkpAddress} to ${toAddress}`);
    
    // 1. Transfer PYUSD
    const tokenAmount = await this.getUsdcAmount(amountUSD);
    const pyusd = this.pyusdContract.connect(pkpSigner);
    const transferTx = await pyusd.transfer(toAddress, tokenAmount);
    await transferTx.wait();
    console.log(`✅ Transfer completed: ${transferTx.hash}`);
    
    // 2. Mint SBT
    const deployerWallet = new ethers.Wallet(
      process.env.DEPLOYER_PRIVATE_KEY!,
      this.provider
    );
    const sbt = this.sbtContract.connect(deployerWallet);
    const mintTx = await sbt.safeMint(fromPkpAddress);
    await mintTx.wait();
    console.log(`✅ SBT minted: ${mintTx.hash}`);
    
    return {
      transferTxHash: transferTx.hash,
      mintTxHash: mintTx.hash
    };
  }
}

export const paymentService = new PaymentService();
```

**Testing Checklist:**
- [ ] Test PYUSD transfer on Sepolia
- [ ] Verify SBT mint transaction
- [ ] Confirm both transactions on Etherscan

### Task 2.5: Build State Machine

```typescript
// apps/backend/src/controllers/sms.controller.ts

import { Router } from 'express';
import { User } from '../db/models/User';
import { pkpService } from '../services/pkp.service';
import { entropyService } from '../services/entropy.service';
import { paymentService } from '../services/payment.service';

export const smsRouter = Router();

smsRouter.post('/', async (req, res) => {
  const { from: phoneNumber, body: message } = req.body;
  
  try {
    let user = await User.findOne({ phoneNumber });
    
    // New user registration
    if (!user) {
      const pkp = await pkpService.createPkpForUser(phoneNumber);
      user = await User.create({
        phoneNumber,
        pkpPublicKey: pkp.publicKey,
        pkpEthAddress: pkp.ethAddress,
        tokenId: pkp.tokenId
      });
      
      return res.json({
        reply: `Welcome to KRED! Your wallet ${pkp.ethAddress.slice(0, 8)}... is ready. Send "PAY <merchant_number> <amount>" to make a payment.`
      });
    }
    
    // State machine
    switch (user.state) {
      case 'idle':
        return handleIdleState(user, message, res);
      case 'awaiting_otp':
        return handleOtpState(user, message, res);
      case 'awaiting_pin':
        return handlePinState(user, message, res);
      default:
        return res.json({ reply: 'Invalid state. Please start over.' });
    }
  } catch (error) {
    console.error('SMS Error:', error);
    res.status(500).json({ reply: 'Sorry, something went wrong.' });
  }
});

async function handleIdleState(user: any, message: string, res: any) {
  const payMatch = message.match(/^PAY\s+(\+?\d+)\s+(\d+\.?\d*)$/i);
  
  if (!payMatch) {
    return res.json({ reply: 'Format: PAY <merchant_number> <amount>' });
  }
  
  const [, merchantNumber, amountUSD] = payMatch;
  
  // Generate OTP
  const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY!);
  const otp = await entropyService.generateOtp(user.pkpEthAddress, wallet);
  
  user.state = 'awaiting_otp';
  user.pendingPayment = {
    merchantNumber,
    amountUSD: parseFloat(amountUSD),
    otp
  };
  await user.save();
  
  return res.json({
    reply: `Your OTP is: ${otp}\nPlease reply with the OTP to continue.`
  });
}

async function handleOtpState(user: any, message: string, res: any) {
  if (message.trim() !== user.pendingPayment.otp) {
    return res.json({ reply: 'Incorrect OTP. Transaction cancelled.' });
  }
  
  user.state = 'awaiting_pin';
  await user.save();
  
  return res.json({
    reply: 'OTP verified! Please enter your 4-digit PIN to confirm payment.'
  });
}

async function handlePinState(user: any, message: string, res: any) {
  const pin = message.trim();
  
  if (!/^\d{4}$/.test(pin)) {
    return res.json({ reply: 'Invalid PIN format. Please enter 4 digits.' });
  }
  
  // Execute payment
  const { merchantNumber, amountUSD } = user.pendingPayment;
  
  // In production, use PKP signing
  const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY!);
  
  const result = await paymentService.executePayment(
    user.pkpEthAddress,
    merchantNumber,
    amountUSD,
    wallet
  );
  
  user.state = 'idle';
  user.pendingPayment = undefined;
  user.transactionHistory.push({
    type: 'payment',
    txHash: result.transferTxHash,
    timestamp: new Date()
  });
  await user.save();
  
  return res.json({
    reply: `✅ Payment of $${amountUSD} sent to ${merchantNumber}!\nTx: ${result.transferTxHash.slice(0, 10)}...\nYou've earned a credit badge!`
  });
}
```

**Testing Checklist:**
- [ ] Test full payment flow via terminal demo
- [ ] Verify state transitions
- [ ] Confirm error handling

---

## Phase 3: Interface & Intelligence

### Task 3.1: SMS Handler App

```javascript
// apps/sms-handler-app/App.js

import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import SmsAndroid from 'react-native-get-sms-android';
import axios from 'axios';

const BACKEND_URL = 'http://YOUR_SERVER_IP:3000';

export default function App() {
  useEffect(() => {
    // Listen for incoming SMS
    const filter = {
      box: 'inbox',
      indexFrom: 0,
      maxCount: 1,
    };

    const interval = setInterval(() => {
      SmsAndroid.list(
        JSON.stringify(filter),
        (fail) => console.log('Failed to read SMS:', fail),
        async (count, smsList) => {
          const sms = JSON.parse(smsList)[0];
          
          if (sms && !sms.read) {
            await handleIncomingSms(sms.address, sms.body);
            
            // Mark as read
            SmsAndroid.delete(sms._id);
          }
        }
      );
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  async function handleIncomingSms(from, body) {
    try {
      const response = await axios.post(`${BACKEND_URL}/sms`, {
        from,
        body,
      });

      const { reply } = response.data;
      
      // Send reply SMS
      SmsAndroid.autoSend(
        from,
        reply,
        (fail) => console.log('Failed to send:', fail),
        (success) => console.log('SMS sent:', success)
      );
    } catch (error) {
      console.error('Error processing SMS:', error);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>KRED SMS Handler</Text>
      <Text style={styles.subtitle}>Running in background...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
});
```

**Setup Checklist:**
- [ ] Install dependencies: `npm install react-native-get-sms-android axios`
- [ ] Request SMS permissions in `AndroidManifest.xml`
- [ ] Configure backend URL
- [ ] Test SMS receiving and sending

### Task 3.2: AI Agent

```python
# ai-agent/agent.py

import os
import time
from web3 import Web3
import requests
from dotenv import load_dotenv

load_dotenv()

# Setup
w3 = Web3(Web3.HTTPProvider(os.getenv('SEPOLIA_RPC_URL')))
sbt_address = Web3.to_checksum_address(os.getenv('SBT_CONTRACT_ADDRESS'))

SBT_ABI = [
    {
        "inputs": [{"name": "owner", "type": "address"}],
        "name": "balanceOf",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function"
    }
]

sbt_contract = w3.eth.contract(address=sbt_address, abi=SBT_ABI)

# Track balances
tracked_users = {}

def check_new_mints():
    """Monitor SBT contract for new mints"""
    print("🤖 AI Agent monitoring for new credit badges...")
    
    while True:
        try:
            # In production, query your database for users
            # For demo, we'll check a specific address
            user_address = os.getenv('TEST_USER_ADDRESS')
            
            if user_address:
                user_address = Web3.to_checksum_address(user_address)
                current_balance = sbt_contract.functions.balanceOf(user_address).call()
                
                previous_balance = tracked_users.get(user_address, 0)
                
                if current_balance > previous_balance:
                    print(f"✅ New SBT detected for {user_address}!")
                    send_loan_offer(user_address)
                    tracked_users[user_address] = current_balance
            
            time.sleep(10)  # Check every 10 seconds
            
        except Exception as e:
            print(f"❌ Error: {e}")
            time.sleep(10)

def send_loan_offer(user_address):
    """Send loan offer SMS via backend"""
    try:
        # Query backend for user phone number
        backend_url = os.getenv('BACKEND_URL')
        response = requests.get(f"{backend_url}/user/{user_address}")
        phone_number = response.json()['phoneNumber']
        
        # Send SMS
        message = "🎉 Congratulations! You've earned a credit badge. You're now eligible for a microloan of up to $50 at 5% interest. Reply LOAN to apply."
        
        requests.post(f"{backend_url}/sms/send", json={
            'to': phone_number,
            'body': message
        })
        
        print(f"📱 Loan offer sent to {phone_number}")
        
    except Exception as e:
        print(f"❌ Failed to send offer: {e}")

if __name__ == '__main__':
    check_new_mints()
```

**Setup Checklist:**
- [ ] Install dependencies: `pip install web3 python-dotenv requests`
- [ ] Configure `.env` with contract addresses
- [ ] Add `/user/:address` endpoint to backend
- [ ] Test monitoring and SMS triggering

### Task 3.3: Full System Demo

#### Demo Script
```typescript
// scripts/demo.ts

import { pkpService } from '../apps/backend/src/services/pkp.service';
import { entropyService } from '../apps/backend/src/services/entropy.service';
import { paymentService } from '../apps/backend/src/services/payment.service';

async function runDemo() {
  console.log('🎬 Starting KRED Demo\n');
  
  // Act 1: User Registration
  console.log('=== ACT 1: User Registration ===');
  await pkpService.initialize();
  const pkp = await pkpService.createPkpForUser('+1234567890');
  console.log(`✅ User registered with wallet: ${pkp.ethAddress}\n`);
  
  // Act 2: Payment Initiation
  console.log('=== ACT 2: Payment Flow ===');
  const otp = await entropyService.generateOtp(pkp.ethAddress, wallet);
  console.log(`✅ OTP Generated: ${otp}\n`);
  
  // Act 3: Payment Execution
  console.log('=== ACT 3: Payment Execution ===');
  const result = await paymentService.executePayment(
    pkp.ethAddress,
    '0xMerchantAddress',
    10,
    wallet
  );
  console.log(`✅ Payment completed!`);
  console.log(`   Transfer: ${result.transferTxHash}`);
  console.log(`   SBT Mint: ${result.mintTxHash}\n`);
  
  console.log('🎉 Demo Complete!');
}

runDemo();
```

**Demo Checklist:**
- [ ] Record video showing:
  - [ ] Initial SMS to register
  - [ ] Payment command via SMS
  - [ ] OTP verification
  - [ ] PIN entry
  - [ ] Confirmation message
  - [ ] Etherscan showing both transactions
  - [ ] AI agent detecting mint and sending loan offer
- [ ] Upload to YouTube/Loom
- [ ] Add link to README

---

## Testing Protocols

### Smart Contract Tests
```bash
cd packages/contracts
npx hardhat test
```

### Backend Tests
```bash
cd apps/backend
npm run test
npm run demo  # Terminal demo
```

### AI Agent Tests
```bash
cd ai-agent
pytest test_agent.py
```

---

## Deployment Checklist

### Pre-Deployment
- [ ] All tests passing
- [ ] Environment variables configured
- [ ] Contracts deployed and verified on Sepolia
- [ ] MongoDB instance running
- [ ] SMS handler app tested on physical device

### Deployment
- [ ] Deploy backend to cloud (Railway/Render/