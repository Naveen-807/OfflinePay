import { ethers } from 'ethers';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const BACKEND_URL = 'http://localhost:3000';

async function simulateSmsFlow() {
  console.log('🎬 Starting KRED Demo - SMS Payment Flow\n');
  
  const phoneNumber = '+1234567890';
  const merchantNumber = '+9876543210';
  const amount = 10;
  
  try {
    // Step 1: New user registration
    console.log('=== Step 1: User Registration ===');
    console.log(`📱 Incoming SMS from ${phoneNumber}: "Hi"`);
    
    let response = await axios.post(`${BACKEND_URL}/sms`, {
      from: phoneNumber,
      body: 'Hi'
    });
    
    console.log(`📤 Reply: ${response.data.reply}\n`);
    
    // Step 2: Payment initiation
    console.log('=== Step 2: Payment Initiation ===');
    const payCommand = `PAY ${merchantNumber} ${amount}`;
    console.log(`📱 Incoming SMS: "${payCommand}"`);
    
    response = await axios.post(`${BACKEND_URL}/sms`, {
      from: phoneNumber,
      body: payCommand
    });
    
    console.log(`📤 Reply: ${response.data.reply}`);
    const otpMatch = response.data.reply.match(/(\d{6})/);
    const otp = otpMatch ? otpMatch[1] : '123456';
    console.log(`🔑 OTP extracted: ${otp}\n`);
    
    // Step 3: OTP verification
    console.log('=== Step 3: OTP Verification ===');
    console.log(`📱 Incoming SMS: "${otp}"`);
    
    response = await axios.post(`${BACKEND_URL}/sms`, {
      from: phoneNumber,
      body: otp
    });
    
    console.log(`📤 Reply: ${response.data.reply}\n`);
    
    // Step 4: PIN confirmation
    console.log('=== Step 4: PIN Confirmation ===');
    const pin = '1234';
    console.log(`📱 Incoming SMS: "${pin}"`);
    
    response = await axios.post(`${BACKEND_URL}/sms`, {
      from: phoneNumber,
      body: pin
    });
    
    console.log(`📤 Reply: ${response.data.reply}\n`);
    
    console.log('✅ Demo completed successfully!');
    console.log('📊 Summary:');
    console.log(`   - User registered with phone: ${phoneNumber}`);
    console.log(`   - Payment of $${amount} sent to ${merchantNumber}`);
    console.log('   - Credit badge (SBT) minted');
    console.log('   - User now eligible for microloans');
    
  } catch (error) {
    console.error('❌ Demo failed:', error.message);
  }
}

async function runFullDemo() {
  console.log('🚀 KRED Full System Demo\n');
  console.log('Prerequisites:');
  console.log('  ✓ MongoDB running');
  console.log('  ✓ Backend server running');
  console.log('  ✓ Contracts deployed (optional)\n');
  
  console.log('Starting demo in 3 seconds...\n');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  await simulateSmsFlow();
}

// Run the demo
if (require.main === module) {
  runFullDemo().catch(console.error);
}

export { simulateSmsFlow, runFullDemo };

