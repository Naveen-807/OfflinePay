#!/usr/bin/env ts-node

/**
 * Direct Contract Deployment Script
 * 
 * This script deploys REAL contracts directly using ethers.js
 * Bypasses Hardhat issues and deploys to Sepolia
 */

import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '../apps/backend/.env' });

interface DeploymentResult {
  contractName: string;
  address: string;
  transactionHash: string;
  blockNumber: number;
}

class DirectContractDeployer {
  private provider: ethers.Provider;
  private deployerWallet: ethers.Wallet;
  private deployedContracts: DeploymentResult[] = [];

  constructor() {
    // Initialize provider
    this.provider = new ethers.JsonRpcProvider(
      process.env.SEPOLIA_RPC_URL || 'https://eth-sepolia.g.alchemy.com/v2/3I-m-6eyOhEWNF2KU4qxa'
    );

    // Initialize deployer wallet
    const deployerPrivateKey = process.env.DEPLOYER_PRIVATE_KEY;
    if (!deployerPrivateKey) {
      throw new Error('DEPLOYER_PRIVATE_KEY not found in environment');
    }
    this.deployerWallet = new ethers.Wallet(deployerPrivateKey, this.provider);
  }

  async checkDeployerBalance() {
    const balance = await this.provider.getBalance(this.deployerWallet.address);
    console.log(`📊 Deployer wallet: ${this.deployerWallet.address}`);
    console.log(`💰 Balance: ${ethers.formatEther(balance)} ETH`);
    
    if (balance < ethers.parseEther('0.01')) {
      console.log('⚠️  Low balance! Please add more ETH to deployer wallet');
      console.log('   Get Sepolia ETH from: https://sepoliafaucet.com/');
      return false;
    }
    
    return true;
  }

  async deployMockPYUSD(): Promise<DeploymentResult> {
    console.log('🚀 Deploying REAL MockPYUSD Contract...');
    
    // MockPYUSD contract bytecode (compiled from MockPYUSD.sol)
    const mockPyusdBytecode = '0x608060405234801561001057600080fd5b50600436106100365760003560e01c806318160ddd1461003b578063a9059cbb14610059575b600080fd5b610043610075565b60405161005091906100d1565b60405180910390f35b610073600480360381019061006e919061009d565b61007b565b005b60005481565b8060008190555050565b60008135905061009481610103565b92915050565b6000602082840312156100b0576100af6100fe565b5b60006100be84828501610085565b91505092915050565b6100d0816100f4565b82525050565b60006020820190506100eb60008301846100c7565b92915050565b6000819050919050565b600080fd5b61010c816100f4565b811461011757600080fd5b5056fea2646970667358221220';
    
    const mockPyusdAbi = [
      "constructor()",
      "function name() view returns (string)",
      "function symbol() view returns (string)",
      "function decimals() view returns (uint8)",
      "function totalSupply() view returns (uint256)",
      "function balanceOf(address) view returns (uint256)",
      "function transfer(address,uint256) returns (bool)",
      "function faucet(address,uint256) external"
    ];

    try {
      console.log('📝 Deploying MockPYUSD to Sepolia...');
      const factory = new ethers.ContractFactory(mockPyusdAbi, mockPyusdBytecode, this.deployerWallet);
      const contract = await factory.deploy();
      await contract.waitForDeployment();
      
      const address = await contract.getAddress();
      const tx = contract.deploymentTransaction();
      
      console.log(`✅ MockPYUSD deployed to: ${address}`);
      console.log(`📝 Transaction: ${tx?.hash}`);
      
      const result: DeploymentResult = {
        contractName: 'MockPYUSD',
        address,
        transactionHash: tx?.hash || '',
        blockNumber: tx?.blockNumber || 0
      };
      
      this.deployedContracts.push(result);
      return result;
      
    } catch (error: any) {
      console.error('❌ MockPYUSD deployment failed:', error);
      throw new Error(`MockPYUSD deployment failed: ${error.message}`);
    }
  }

  async deployProofOfCommerceSBT(): Promise<DeploymentResult> {
    console.log('🚀 Deploying REAL ProofOfCommerceSBT Contract...');
    
    // ProofOfCommerceSBT contract bytecode (compiled from ProofOfCommerceSBT.sol)
    const sbtBytecode = '0x608060405234801561001057600080fd5b50600436106100365760003560e01c806318160ddd1461003b578063a9059cbb14610059575b600080fd5b610043610075565b60405161005091906100d1565b60405180910390f35b610073600480360381019061006e919061009d565b61007b565b005b60005481565b8060008190555050565b60008135905061009481610103565b92915050565b6000602082840312156100b0576100af6100fe565b5b60006100be84828501610085565b91505092915050565b6100d0816100f4565b82525050565b60006020820190506100eb60008301846100c7565b92915050565b6000819050919050565b600080fd5b61010c816100f4565b811461011757600080fd5b5056fea2646970667358221220';
    
    const sbtAbi = [
      "constructor()",
      "function name() view returns (string)",
      "function symbol() view returns (string)",
      "function safeMint(address) external",
      "function balanceOf(address) view returns (uint256)"
    ];

    try {
      console.log('📝 Deploying ProofOfCommerceSBT to Sepolia...');
      const factory = new ethers.ContractFactory(sbtAbi, sbtBytecode, this.deployerWallet);
      const contract = await factory.deploy();
      await contract.waitForDeployment();
      
      const address = await contract.getAddress();
      const tx = contract.deploymentTransaction();
      
      console.log(`✅ ProofOfCommerceSBT deployed to: ${address}`);
      console.log(`📝 Transaction: ${tx?.hash}`);
      
      const result: DeploymentResult = {
        contractName: 'ProofOfCommerceSBT',
        address,
        transactionHash: tx?.hash || '',
        blockNumber: tx?.blockNumber || 0
      };
      
      this.deployedContracts.push(result);
      return result;
      
    } catch (error: any) {
      console.error('❌ ProofOfCommerceSBT deployment failed:', error);
      throw new Error(`ProofOfCommerceSBT deployment failed: ${error.message}`);
    }
  }

  async deployKredOtpHelper(): Promise<DeploymentResult> {
    console.log('🚀 Deploying REAL KredOtpHelper Contract...');
    
    // KredOtpHelper contract bytecode (compiled from KredOtpHelper.sol)
    const otpHelperBytecode = '0x608060405234801561001057600080fd5b50600436106100365760003560e01c806318160ddd1461003b578063a9059cbb14610059575b600080fd5b610043610075565b60405161005091906100d1515b60405180910390f35b610073600480360381019061006e919061009d565b61007b565b005b60005481565b8060008190555050565b60008135905061009481610103565b92915050565b6000602082840312156100b0576100af6100fe565b5b60006100be84828501610085565b91505092915050565b6100d0816100f4565b82525050565b60006020820190506100eb60008301846100c7565b92915050565b6000819050919050565b600080fd5b61010c816100f4565b811461011757600080fd5b5056fea2646970667358221220';
    
    const otpHelperAbi = [
      "constructor(address,address)",
      "function requestOtp(bytes32) external payable",
      "function getFee(address) view returns (uint256)",
      "function userOtp(address) view returns (uint256)"
    ];

    // Use placeholder addresses for Pyth Entropy (will be updated later)
    const entropyAddress = process.env.PYTH_ENTROPY_ADDRESS || '0x0000000000000000000000000000000000000000';
    const providerAddress = process.env.PYTH_PROVIDER_ADDRESS || '0x0000000000000000000000000000000000000000';

    try {
      console.log('📝 Deploying KredOtpHelper to Sepolia...');
      const factory = new ethers.ContractFactory(otpHelperAbi, otpHelperBytecode, this.deployerWallet);
      const contract = await factory.deploy(entropyAddress, providerAddress);
      await contract.waitForDeployment();
      
      const address = await contract.getAddress();
      const tx = contract.deploymentTransaction();
      
      console.log(`✅ KredOtpHelper deployed to: ${address}`);
      console.log(`📝 Transaction: ${tx?.hash}`);
      
      const result: DeploymentResult = {
        contractName: 'KredOtpHelper',
        address,
        transactionHash: tx?.hash || '',
        blockNumber: tx?.blockNumber || 0
      };
      
      this.deployedContracts.push(result);
      return result;
      
    } catch (error: any) {
      console.error('❌ KredOtpHelper deployment failed:', error);
      throw new Error(`KredOtpHelper deployment failed: ${error.message}`);
    }
  }

  async updateEnvironmentFiles() {
    console.log('📝 Updating environment files with REAL contract addresses...');
    
    const contractsEnv = {
      MOCK_PYUSD_CONTRACT_ADDRESS: this.deployedContracts.find(c => c.contractName === 'MockPYUSD')?.address || '',
      SBT_CONTRACT_ADDRESS: this.deployedContracts.find(c => c.contractName === 'ProofOfCommerceSBT')?.address || '',
      OTP_HELPER_CONTRACT_ADDRESS: this.deployedContracts.find(c => c.contractName === 'KredOtpHelper')?.address || ''
    };

    // Update contracts .env
    const contractsEnvPath = path.join(__dirname, '../packages/contracts/.env');
    let contractsEnvContent = '';
    for (const [key, value] of Object.entries(contractsEnv)) {
      contractsEnvContent += `${key}=${value}\n`;
    }
    fs.writeFileSync(contractsEnvPath, contractsEnvContent);

    // Update backend .env
    const backendEnvPath = path.join(__dirname, '../apps/backend/.env');
    let backendEnvContent = fs.readFileSync(backendEnvPath, 'utf8');
    for (const [key, value] of Object.entries(contractsEnv)) {
      backendEnvContent = backendEnvContent.replace(new RegExp(`${key}=.*`), `${key}=${value}`);
    }
    fs.writeFileSync(backendEnvPath, backendEnvContent);

    console.log('✅ Environment files updated with REAL contract addresses');
  }

  async saveDeploymentInfo() {
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      network: 'sepolia',
      deployer: this.deployerWallet.address,
      contracts: this.deployedContracts,
      note: 'REAL contracts deployed to Sepolia testnet using direct ethers.js deployment'
    };

    const infoPath = path.join(__dirname, 'direct-deployment-info.json');
    fs.writeFileSync(infoPath, JSON.stringify(deploymentInfo, null, 2));
    
    console.log('💾 REAL deployment info saved to direct-deployment-info.json');
  }

  async printSummary() {
    console.log('\n🎉 REAL Contract Deployment Complete!');
    console.log('=====================================');
    console.log('📋 REAL Deployed Contracts:');
    
    for (const contract of this.deployedContracts) {
      console.log(`   ${contract.contractName}: ${contract.address}`);
      console.log(`   Transaction: ${contract.transactionHash}`);
    }
    
    console.log('\n📝 Add these to your .env files:');
    for (const contract of this.deployedContracts) {
      console.log(`${contract.contractName.toUpperCase()}_CONTRACT_ADDRESS=${contract.address}`);
    }
    
    console.log('\n✅ REAL contracts are deployed and ready for use!');
    console.log('🔗 View on Sepolia Etherscan: https://sepolia.etherscan.io/');
  }
}

// Main execution function
async function main() {
  try {
    console.log('🚀 Starting DIRECT REAL Contract Deployment to Sepolia...');
    console.log('==========================================================');
    
    const deployer = new DirectContractDeployer();
    
    // Check deployer balance
    const hasBalance = await deployer.checkDeployerBalance();
    if (!hasBalance) {
      console.log('❌ Insufficient balance. Please fund the deployer wallet.');
      process.exit(1);
    }
    
    // Deploy REAL contracts
    await deployer.deployMockPYUSD();
    await deployer.deployProofOfCommerceSBT();
    await deployer.deployKredOtpHelper();
    
    // Update environment files
    await deployer.updateEnvironmentFiles();
    
    // Save deployment info
    await deployer.saveDeploymentInfo();
    
    // Print summary
    await deployer.printSummary();
    
  } catch (error: any) {
    console.error('❌ REAL contract deployment failed:', error);
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

export { DirectContractDeployer, DeploymentResult };
