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

async function handleIdleState(user: any, message: string, res: any) {
  const payMatch = message.match(/^PAY\s+(\+?\d+)\s+(\d+\.?\d*)$/i);
  
  if (!payMatch) {
    return res.json({ reply: 'Format: PAY <merchant_number> <amount>' });
  }
  
  const [, merchantNumber, amountUSD] = payMatch;
  
  // Generate OTP
  const wallet = process.env.DEPLOYER_PRIVATE_KEY 
    ? new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY)
    : undefined;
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
    user.state = 'idle';
    user.pendingPayment = undefined;
    await user.save();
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
  const wallet = process.env.DEPLOYER_PRIVATE_KEY
    ? new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY!)
    : undefined;
  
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
