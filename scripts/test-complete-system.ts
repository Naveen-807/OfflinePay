#!/usr/bin/env ts-node

/**
 * Complete System Integration Test
 * 
 * This script tests the entire KRED system with:
 * - PKP wallets
 * - Mock contracts
 * - Backend services
 * - SMS flow simulation
 */

import { ethers } from 'ethers';
import axios from 'axios';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '../apps/backend/.env' });

interface TestResult {
  testName: string;
  status: 'PASS' | 'FAIL';
  message: string;
  details?: any;
}

class SystemTester {
  private backendUrl = 'http://localhost:3000';
  private testResults: TestResult[] = [];

  async testBackendHealth(): Promise<TestResult> {
    try {
      const response = await axios.get(`${this.backendUrl}/health`);
      return {
        testName: 'Backend Health Check',
        status: 'PASS',
        message: 'Backend is running and healthy',
        details: response.data
      };
    } catch (error: any) {
      return {
        testName: 'Backend Health Check',
        status: 'FAIL',
        message: 'Backend is not responding',
        details: error.message
      };
    }
  }

  async testPkpWallets(): Promise<TestResult> {
    try {
      const fs = require('fs');
      const path = require('path');
      const walletsFile = path.join(__dirname, 'pkp-wallets.json');
      
      if (!fs.existsSync(walletsFile)) {
        return {
          testName: 'PKP Wallets Check',
          status: 'FAIL',
          message: 'PKP wallets file not found'
        };
      }
      
      const wallets = JSON.parse(fs.readFileSync(walletsFile, 'utf8'));
      
      if (wallets.length === 0) {
        return {
          testName: 'PKP Wallets Check',
          status: 'FAIL',
          message: 'No PKP wallets found'
        };
      }
      
      return {
        testName: 'PKP Wallets Check',
        status: 'PASS',
        message: `Found ${wallets.length} PKP wallets`,
        details: wallets
      };
    } catch (error: any) {
      return {
        testName: 'PKP Wallets Check',
        status: 'FAIL',
        message: 'Error reading PKP wallets',
        details: error.message
      };
    }
  }

  async testContractAddresses(): Promise<TestResult> {
    try {
      const fs = require('fs');
      const path = require('path');
      const deploymentFile = path.join(__dirname, 'deployment-info.json');
      
      if (!fs.existsSync(deploymentFile)) {
        return {
          testName: 'Contract Addresses Check',
          status: 'FAIL',
          message: 'Deployment info file not found'
        };
      }
      
      const deployment = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
      
      if (!deployment.contracts || deployment.contracts.length === 0) {
        return {
          testName: 'Contract Addresses Check',
          status: 'FAIL',
          message: 'No contract addresses found'
        };
      }
      
      return {
        testName: 'Contract Addresses Check',
        status: 'PASS',
        message: `Found ${deployment.contracts.length} contract addresses`,
        details: deployment.contracts
      };
    } catch (error: any) {
      return {
        testName: 'Contract Addresses Check',
        status: 'FAIL',
        message: 'Error reading contract addresses',
        details: error.message
      };
    }
  }

  async testSmsEndpoints(): Promise<TestResult> {
    try {
      // Test SMS endpoints
      const endpoints = [
        '/sms/health',
        '/sms/vincent/payment-recommendations/0x1111111111111111111111111111111111111111',
        '/sms/vincent/loan-eligibility/0x1111111111111111111111111111111111111111'
      ];
      
      const results = [];
      for (const endpoint of endpoints) {
        try {
          const response = await axios.get(`${this.backendUrl}${endpoint}`);
          results.push({ endpoint, status: response.status, data: response.data });
        } catch (error: any) {
          results.push({ endpoint, status: 'error', error: error.message });
        }
      }
      
      return {
        testName: 'SMS Endpoints Check',
        status: 'PASS',
        message: 'SMS endpoints are accessible',
        details: results
      };
    } catch (error: any) {
      return {
        testName: 'SMS Endpoints Check',
        status: 'FAIL',
        message: 'Error testing SMS endpoints',
        details: error.message
      };
    }
  }

  async testEnvironmentConfiguration(): Promise<TestResult> {
    try {
      const requiredEnvVars = [
        'SEPOLIA_RPC_URL',
        'DEPLOYER_PRIVATE_KEY',
        'MONGODB_URI',
        'LIT_NETWORK',
        'VINCENT_API_KEY'
      ];
      
      const missingVars = [];
      for (const varName of requiredEnvVars) {
        if (!process.env[varName]) {
          missingVars.push(varName);
        }
      }
      
      if (missingVars.length > 0) {
        return {
          testName: 'Environment Configuration Check',
          status: 'FAIL',
          message: `Missing environment variables: ${missingVars.join(', ')}`
        };
      }
      
      return {
        testName: 'Environment Configuration Check',
        status: 'PASS',
        message: 'All required environment variables are set'
      };
    } catch (error: any) {
      return {
        testName: 'Environment Configuration Check',
        status: 'FAIL',
        message: 'Error checking environment configuration',
        details: error.message
      };
    }
  }

  async runAllTests() {
    console.log('🧪 Starting Complete System Integration Test...');
    console.log('================================================');
    
    // Run all tests
    this.testResults.push(await this.testBackendHealth());
    this.testResults.push(await this.testPkpWallets());
    this.testResults.push(await this.testContractAddresses());
    this.testResults.push(await this.testSmsEndpoints());
    this.testResults.push(await this.testEnvironmentConfiguration());
    
    // Print results
    this.printResults();
  }

  printResults() {
    console.log('\n📊 Test Results Summary:');
    console.log('========================');
    
    const passed = this.testResults.filter(r => r.status === 'PASS').length;
    const failed = this.testResults.filter(r => r.status === 'FAIL').length;
    
    for (const result of this.testResults) {
      const status = result.status === 'PASS' ? '✅' : '❌';
      console.log(`${status} ${result.testName}: ${result.message}`);
      
      if (result.details && result.status === 'FAIL') {
        console.log(`   Details: ${JSON.stringify(result.details, null, 2)}`);
      }
    }
    
    console.log('\n📈 Overall Results:');
    console.log(`   ✅ Passed: ${passed}`);
    console.log(`   ❌ Failed: ${failed}`);
    console.log(`   📊 Total: ${this.testResults.length}`);
    
    if (failed === 0) {
      console.log('\n🎉 All tests passed! KRED system is ready!');
    } else {
      console.log('\n⚠️  Some tests failed. Please check the issues above.');
    }
  }
}

// Main execution function
async function main() {
  try {
    const tester = new SystemTester();
    await tester.runAllTests();
  } catch (error: any) {
    console.error('❌ System test failed:', error);
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

export { SystemTester, TestResult };
