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
