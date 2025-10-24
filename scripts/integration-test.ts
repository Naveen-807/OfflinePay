import { ethers } from 'ethers';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const BACKEND_URL = 'http://localhost:3000';

/**
 * Comprehensive Integration Test for KRED Full Implementation
 * Tests all components working together
 */
class KredIntegrationTest {
  private testResults: any[] = [];

  async runAllTests(): Promise<void> {
    console.log('🧪 KRED Full Implementation Integration Tests');
    console.log('=============================================\n');

    try {
      await this.testBackendHealth();
      await this.testUserRegistration();
      await this.testPaymentFlow();
      await this.testVincentAbilities();
      await this.testContractIntegration();
      
      this.printResults();
    } catch (error) {
      console.error('❌ Integration test failed:', error);
      process.exit(1);
    }
  }

  private async testBackendHealth(): Promise<void> {
    console.log('🔍 Testing Backend Health...');
    
    try {
      const response = await axios.get(`${BACKEND_URL}/health`);
      
      if (response.status === 200) {
        this.recordTest('Backend Health', true, 'Backend is running');
      } else {
        this.recordTest('Backend Health', false, `Unexpected status: ${response.status}`);
      }
    } catch (error) {
      this.recordTest('Backend Health', false, `Connection failed: ${error.message}`);
    }
  }

  private async testUserRegistration(): Promise<void> {
    console.log('👤 Testing User Registration...');
    
    const testPhone = '+1234567890';
    
    try {
      // Test new user registration
      const response = await axios.post(`${BACKEND_URL}/sms`, {
        from: testPhone,
        body: 'Hello'
      });
      
      if (response.data.reply && response.data.reply.includes('Welcome to KRED')) {
        this.recordTest('User Registration', true, 'User registered successfully');
      } else {
        this.recordTest('User Registration', false, 'Unexpected response format');
      }
    } catch (error) {
      this.recordTest('User Registration', false, `Registration failed: ${error.message}`);
    }
  }

  private async testPaymentFlow(): Promise<void> {
    console.log('💳 Testing Payment Flow...');
    
    const testPhone = '+1234567890';
    const merchantPhone = '+9876543210';
    const amount = 10;
    
    try {
      // Step 1: Initiate payment
      const payResponse = await axios.post(`${BACKEND_URL}/sms`, {
        from: testPhone,
        body: `PAY ${merchantPhone} ${amount}`
      });
      
      if (!payResponse.data.reply.includes('OTP')) {
        this.recordTest('Payment Initiation', false, 'OTP not generated');
        return;
      }
      
      // Extract OTP from response
      const otpMatch = payResponse.data.reply.match(/(\d{6})/);
      const otp = otpMatch ? otpMatch[1] : '123456';
      
      // Step 2: Verify OTP
      const otpResponse = await axios.post(`${BACKEND_URL}/sms`, {
        from: testPhone,
        body: otp
      });
      
      if (!otpResponse.data.reply.includes('PIN')) {
        this.recordTest('OTP Verification', false, 'PIN not requested');
        return;
      }
      
      // Step 3: Enter PIN
      const pinResponse = await axios.post(`${BACKEND_URL}/sms`, {
        from: testPhone,
        body: '1234'
      });
      
      if (pinResponse.data.reply.includes('Payment') || pinResponse.data.reply.includes('✅')) {
        this.recordTest('Payment Flow', true, 'Complete payment flow successful');
      } else {
        this.recordTest('Payment Flow', false, 'Payment completion failed');
      }
      
    } catch (error) {
      this.recordTest('Payment Flow', false, `Payment flow failed: ${error.message}`);
    }
  }

  private async testVincentAbilities(): Promise<void> {
    console.log('🧠 Testing Vincent AI Abilities...');
    
    const testAddress = '0x1234567890123456789012345678901234567890';
    
    try {
      // Test payment recommendations
      const recommendationsResponse = await axios.get(
        `${BACKEND_URL}/vincent/payment-recommendations/${testAddress}`
      );
      
      if (recommendationsResponse.status === 200) {
        this.recordTest('Vincent Recommendations', true, 'Recommendations API working');
      } else {
        this.recordTest('Vincent Recommendations', false, 'Recommendations API failed');
      }
      
      // Test loan eligibility
      const eligibilityResponse = await axios.get(
        `${BACKEND_URL}/vincent/loan-eligibility/${testAddress}`
      );
      
      if (eligibilityResponse.status === 200) {
        this.recordTest('Vincent Loan Eligibility', true, 'Loan eligibility API working');
      } else {
        this.recordTest('Vincent Loan Eligibility', false, 'Loan eligibility API failed');
      }
      
    } catch (error) {
      this.recordTest('Vincent Abilities', false, `Vincent abilities failed: ${error.message}`);
    }
  }

  private async testContractIntegration(): Promise<void> {
    console.log('📜 Testing Contract Integration...');
    
    try {
      // Test if contracts are configured
      const hasSbtAddress = process.env.SBT_CONTRACT_ADDRESS;
      const hasOtpAddress = process.env.OTP_HELPER_CONTRACT_ADDRESS;
      const hasPyusdAddress = process.env.MOCK_PYUSD_CONTRACT_ADDRESS;
      
      if (hasSbtAddress && hasOtpAddress && hasPyusdAddress) {
        this.recordTest('Contract Configuration', true, 'All contract addresses configured');
      } else {
        this.recordTest('Contract Configuration', false, 'Missing contract addresses');
      }
      
      // Test Pyth configuration
      const hasPythEntropy = process.env.PYTH_ENTROPY_ADDRESS;
      const hasPythProvider = process.env.PYTH_PROVIDER_ADDRESS;
      const hasPythPriceFeed = process.env.PYTH_PRICE_FEED_ADDRESS;
      
      if (hasPythEntropy && hasPythProvider && hasPythPriceFeed) {
        this.recordTest('Pyth Configuration', true, 'Pyth Network addresses configured');
      } else {
        this.recordTest('Pyth Configuration', false, 'Missing Pyth Network addresses');
      }
      
      // Test Lit Protocol configuration
      const hasLitNetwork = process.env.LIT_NETWORK;
      const hasLitTokenId = process.env.LIT_CAPACITY_CREDIT_TOKEN_ID;
      
      if (hasLitNetwork && hasLitTokenId) {
        this.recordTest('Lit Protocol Configuration', true, 'Lit Protocol configured');
      } else {
        this.recordTest('Lit Protocol Configuration', false, 'Missing Lit Protocol configuration');
      }
      
    } catch (error) {
      this.recordTest('Contract Integration', false, `Contract integration test failed: ${error.message}`);
    }
  }

  private recordTest(testName: string, passed: boolean, message: string): void {
    this.testResults.push({
      name: testName,
      passed,
      message
    });
    
    const status = passed ? '✅' : '❌';
    console.log(`  ${status} ${testName}: ${message}`);
  }

  private printResults(): void {
    console.log('\n📊 Test Results Summary');
    console.log('======================');
    
    const passed = this.testResults.filter(r => r.passed).length;
    const total = this.testResults.length;
    
    this.testResults.forEach(result => {
      const status = result.passed ? '✅' : '❌';
      console.log(`${status} ${result.name}`);
    });
    
    console.log(`\n🎯 Overall: ${passed}/${total} tests passed`);
    
    if (passed === total) {
      console.log('🎉 All integration tests passed! KRED is ready for use.');
    } else {
      console.log('⚠️  Some tests failed. Please check the configuration and try again.');
    }
  }
}

// Run the integration tests
async function main() {
  const tester = new KredIntegrationTest();
  await tester.runAllTests();
}

if (require.main === module) {
  main().catch(console.error);
}

export { KredIntegrationTest };
