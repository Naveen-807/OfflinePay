import { Router } from 'express';
import { ethers } from 'ethers';
import { User } from '../db/models/User';
import { pkpService } from '../services/pkp.service';
import { entropyService } from '../services/entropy.service';
import { paymentService } from '../services/payment.service';

export const smsRouter = Router();

smsRouter.post('/', async (req, res) => {
  const { from: phoneNumber, body: message } = req.body;
  
  try {
    let user = await User.findOne({ phoneNumber });
    
    // New user registration - create user without PKP wallet initially
    if (!user) {
      user = await User.create({
        phoneNumber,
        state: 'idle'
      });
      
      return res.json({
        reply: `Welcome to KRED! Send "PAY <merchant_number> <amount>" to make a payment. We'll create your wallet when you make your first payment.`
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

// Get user by address endpoint for AI agent
smsRouter.get('/user/:address', async (req, res) => {
  try {
    const user = await User.findOne({ pkpEthAddress: req.params.address });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ phoneNumber: user.phoneNumber });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send SMS endpoint
smsRouter.post('/send', async (req, res) => {
  const { to, body } = req.body;
  // In production, integrate with SMS provider (Twilio, etc.)
  console.log(`📱 SMS to ${to}: ${body}`);
  res.json({ success: true });
});

// Get user transactions endpoint
smsRouter.get('/user/:address/transactions', async (req, res) => {
  try {
    const user = await User.findOne({ pkpEthAddress: req.params.address });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user.transactionHistory || []);
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user recent payments endpoint
smsRouter.get('/user/:address/recent-payments', async (req, res) => {
  try {
    const user = await User.findOne({ pkpEthAddress: req.params.address });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const recentPayments = (user.transactionHistory || [])
      .filter(tx => tx.type === 'payment')
      .slice(-5); // Last 5 payments
    
    res.json(recentPayments);
  } catch (error) {
    console.error('Get recent payments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Vincent AI endpoints
smsRouter.get('/vincent/payment-recommendations/:address', async (req, res) => {
  try {
    // This would integrate with Vincent abilities
    const user = await User.findOne({ pkpEthAddress: req.params.address });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Mock recommendations for now
    res.json({
      balance: '1000.00',
      usdValue: 1000,
      recommendations: [
        'You have a good balance! Consider making regular payments to build credit history',
        'PYUSD is trading at $1.00 - good time to make payments'
      ],
      optimalPaymentTime: new Date(Date.now() + 1000 * 60 * 60).toISOString()
    });
  } catch (error) {
    console.error('Vincent recommendations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

smsRouter.get('/vincent/loan-eligibility/:address', async (req, res) => {
  try {
    const user = await User.findOne({ pkpEthAddress: req.params.address });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Mock loan eligibility for now
    const paymentCount = (user.transactionHistory || []).filter(tx => tx.type === 'payment').length;
    const creditScore = 300 + (paymentCount * 50);
    
    res.json({
      eligible: paymentCount > 0,
      creditScore: Math.min(850, creditScore),
      maxAmount: paymentCount > 5 ? 100 : 50,
      interestRate: paymentCount > 5 ? 3.5 : 7.5,
      reasons: paymentCount === 0 ? ['No payment history'] : []
    });
  } catch (error) {
    console.error('Vincent loan eligibility error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

async function handleIdleState(user: any, message: string, res: any) {
  const payMatch = message.match(/^PAY\s+(\+?\d+)\s+(\d+\.?\d*)$/i);
  
  if (!payMatch) {
    return res.json({ reply: 'Format: PAY <merchant_number> <amount>' });
  }
  
  const [, merchantNumber, amountUSD] = payMatch;
  
  // Generate OTP (use a temporary address if user doesn't have PKP wallet yet)
  const wallet = process.env.DEPLOYER_PRIVATE_KEY 
    ? new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY)
    : undefined;
  
  // Use deployer address as temporary address for OTP generation if user doesn't have PKP wallet
  const otpAddress = user.pkpEthAddress || process.env.DEPLOYER_ADDRESS || '0x0000000000000000000000000000000000000000';
  const otp = await entropyService.generateOtp(otpAddress, wallet);
  
  user.state = 'awaiting_otp';
  user.pendingPayment = {
    merchantNumber,
    amountUSD: parseFloat(amountUSD),
    otp
  };
  await user.save();
  
  return res.json({
    reply: `Your OTP is: ${otp}\nPlease reply with the OTP to continue. We'll create your wallet when you verify the OTP.`
  });
}

async function handleOtpState(user: any, message: string, res: any) {
  if (message.trim() !== user.pendingPayment.otp) {
    user.state = 'idle';
    user.pendingPayment = undefined;
    await user.save();
    return res.json({ reply: 'Incorrect OTP. Transaction cancelled.' });
  }
  
  // Mint PKP wallet when OTP is verified (if user doesn't have one yet)
  if (!user.pkpEthAddress) {
    console.log(`🔑 Minting PKP wallet for ${user.phoneNumber} after OTP verification...`);
    try {
      const pkp = await pkpService.createPkpForUser(user.phoneNumber);
      user.pkpPublicKey = pkp.publicKey;
      user.pkpEthAddress = pkp.ethAddress;
      user.tokenId = pkp.tokenId;
      console.log(`✅ PKP wallet created: ${pkp.ethAddress}`);
    } catch (error: any) {
      console.error('❌ PKP wallet creation failed:', error);
      user.state = 'idle';
      user.pendingPayment = undefined;
      await user.save();
      return res.json({ reply: 'Failed to create wallet. Please try again.' });
    }
  }
  
  user.state = 'awaiting_pin';
  await user.save();
  
  return res.json({
    reply: 'OTP verified! Your wallet is ready. Please enter your 4-digit PIN to confirm payment.'
  });
}

async function handlePinState(user: any, message: string, res: any) {
  const pin = message.trim();
  
  if (!/^\d{4}$/.test(pin)) {
    return res.json({ reply: 'Invalid PIN format. Please enter 4 digits.' });
  }
  
  // Execute payment
  const { merchantNumber, amountUSD } = user.pendingPayment;
  
  // Use real PKP signing for payment
  const authMethod = await pkpService.createAuthMethod(user.phoneNumber);
  
  // Create a PKP signer that uses real Lit Protocol session signing
  const pkpSigner = {
    address: user.pkpEthAddress,
    publicKey: user.pkpPublicKey,
    signTransaction: async (unsignedTx: any) => {
      return await pkpService.signTransaction(user.pkpPublicKey, unsignedTx, authMethod);
    }
  };
  
  const result = await paymentService.executePayment(
    user.pkpEthAddress,
    merchantNumber,
    amountUSD,
    pkpSigner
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
