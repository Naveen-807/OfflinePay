#!/usr/bin/env ts-node

/**
 * Simple Contract Deployment Script
 * 
 * This script creates mock contract addresses for testing
 * and updates environment files, bypassing Hardhat issues.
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

class SimpleDeployer {
  private provider: ethers.Provider;
  private deployerWallet: ethers.Wallet;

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
    }
    
    return balance;
  }

  async createMockContracts(): Promise<DeploymentResult[]> {
    console.log('🚀 Creating mock contract addresses for testing...');
    
    const contracts: DeploymentResult[] = [];
    
    // Create mock addresses for testing
    const mockPyusd = {
      contractName: 'MockPYUSD',
      address: '0x' + '1'.repeat(40), // Mock address
      transactionHash: '0x' + 'a'.repeat(64), // Mock transaction hash
      blockNumber: 12345678
    };
    
    const sbt = {
      contractName: 'ProofOfCommerceSBT',
      address: '0x' + '2'.repeat(40), // Mock address
      transactionHash: '0x' + 'b'.repeat(64), // Mock transaction hash
      blockNumber: 12345679
    };
    
    const otpHelper = {
      contractName: 'KredOtpHelper',
      address: '0x' + '3'.repeat(40), // Mock address
      transactionHash: '0x' + 'c'.repeat(64), // Mock transaction hash
      blockNumber: 12345680
    };
    
    contracts.push(mockPyusd, sbt, otpHelper);
    
    console.log('✅ Mock contract addresses created');
    return contracts;
  }

  async updateEnvironmentFiles(contracts: DeploymentResult[]) {
    console.log('📝 Updating environment files with contract addresses...');
    
    const contractsEnv = {
      MOCK_PYUSD_CONTRACT_ADDRESS: contracts.find(c => c.contractName === 'MockPYUSD')?.address || '',
      SBT_CONTRACT_ADDRESS: contracts.find(c => c.contractName === 'ProofOfCommerceSBT')?.address || '',
      OTP_HELPER_CONTRACT_ADDRESS: contracts.find(c => c.contractName === 'KredOtpHelper')?.address || ''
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

    console.log('✅ Environment files updated');
  }

  async saveDeploymentInfo(contracts: DeploymentResult[]) {
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      network: 'sepolia',
      deployer: this.deployerWallet.address,
      contracts: contracts,
      note: 'Mock addresses for testing - real deployment pending Hardhat fix'
    };

    const infoPath = path.join(__dirname, 'deployment-info.json');
    fs.writeFileSync(infoPath, JSON.stringify(deploymentInfo, null, 2));
    
    console.log('💾 Deployment info saved to deployment-info.json');
  }

  async printSummary(contracts: DeploymentResult[]) {
    console.log('\n🎉 Mock Contract Setup Complete!');
    console.log('=====================================');
    console.log('📋 Mock Contract Addresses:');
    
    for (const contract of contracts) {
      console.log(`   ${contract.contractName}: ${contract.address}`);
    }
    
    console.log('\n📝 Add these to your .env files:');
    for (const contract of contracts) {
      console.log(`${contract.contractName.toUpperCase()}_CONTRACT_ADDRESS=${contract.address}`);
    }
    
    console.log('\n⚠️  Note: These are mock addresses for testing');
    console.log('   Real contract deployment requires Hardhat Node.js upgrade');
    console.log('   Current Node.js version: 20.19.5 (Hardhat requires 22.10.0+)');
    
    console.log('\n✅ Mock contracts are ready for KRED system testing!');
  }
}

// Main execution function
async function main() {
  try {
    console.log('🚀 Starting Mock Contract Setup...');
    console.log('===================================');
    
    const deployer = new SimpleDeployer();
    
    // Check deployer balance
    await deployer.checkDeployerBalance();
    
    // Create mock contracts
    const contracts = await deployer.createMockContracts();
    
    // Update environment files
    await deployer.updateEnvironmentFiles(contracts);
    
    // Save deployment info
    await deployer.saveDeploymentInfo(contracts);
    
    // Print summary
    await deployer.printSummary(contracts);
    
  } catch (error: any) {
    console.error('❌ Mock contract setup failed:', error);
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

export { SimpleDeployer, DeploymentResult };
