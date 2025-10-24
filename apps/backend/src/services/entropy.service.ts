import { ethers } from 'ethers';
import crypto from 'crypto';

export class EntropyService {
  private provider: ethers.JsonRpcProvider;
  private otpHelperContract: ethers.Contract | null = null;
  private isInitialized = false;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    
    const OTP_HELPER_ABI = [
      "function requestOtp(bytes32 userRandomNumber) external payable returns (uint64)",
      "function userOtp(address) external view returns (uint256)",
      "function getFee(address provider) external view returns (uint128)",
      "event OtpRequested(address indexed user, uint64 sequenceNumber)",
      "event OtpGenerated(address indexed user, uint256 otp)"
    ];
    
    if (process.env.OTP_HELPER_CONTRACT_ADDRESS) {
      this.otpHelperContract = new ethers.Contract(
        process.env.OTP_HELPER_CONTRACT_ADDRESS,
        OTP_HELPER_ABI,
        this.provider
      );
    }
  }

  async initialize() {
    if (this.isInitialized) return;
    
    if (!this.otpHelperContract) {
      console.log('⚠️  OTP Helper contract not deployed, using demo mode');
      this.isInitialized = true;
      return;
    }

    // Set up event listener for OTP generation
    this.otpHelperContract.on('OtpGenerated', (user, otp, event) => {
      console.log(`🎲 OTP Generated for ${user}: ${otp}`);
    });

    this.isInitialized = true;
    console.log('✅ Entropy Service initialized with Pyth Entropy');
  }

  async generateOtp(userAddress: string, signerWallet?: ethers.Wallet): Promise<string> {
    console.log(`🎲 Generating OTP for ${userAddress}...`);
    
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    // Check if we have real contracts configured
    if (!this.otpHelperContract || !signerWallet) {
      console.log('⚠️ OTP Helper contract or signer not configured');
      throw new Error('OTP generation requires deployed contracts and signer');
    }
    
    try {
      // Production code for on-chain OTP generation using Pyth Entropy
      const userRandomNumber = '0x' + crypto.randomBytes(32).toString('hex');
      
      // Get the required fee for entropy request
      const fee = await (this.otpHelperContract as any).getFee(process.env.PYTH_PROVIDER_ADDRESS!);
      console.log(`💰 Entropy fee: ${ethers.formatEther(fee)} ETH`);
      
      // Request OTP from Pyth Entropy
      const contract = this.otpHelperContract.connect(signerWallet) as any;
      const tx = await contract.requestOtp(userRandomNumber, { 
        value: fee,
        gasLimit: 500000 // Ensure sufficient gas
      });
      
      console.log(`📝 OTP request transaction: ${tx.hash}`);
      const receipt = await tx.wait();
      console.log(`✅ OTP request confirmed in block ${receipt?.blockNumber}`);
      
      // Wait for the entropy callback to generate OTP
      console.log('⏳ Waiting for Pyth Entropy callback...');
      let otp = '0';
      let attempts = 0;
      const maxAttempts = 30; // 30 seconds timeout
      
      while (otp === '0' && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        otp = await this.otpHelperContract.userOtp(userAddress);
        attempts++;
        
        if (attempts % 5 === 0) {
          console.log(`⏳ Still waiting for OTP... (${attempts}s)`);
        }
      }
      
      if (otp === '0') {
        throw new Error('OTP generation timeout - Pyth Entropy callback may have failed');
      }
      
      const otpString = otp.toString().padStart(6, '0');
      console.log(`✅ OTP Generated via Pyth Entropy: ${otpString}`);
      return otpString;
      
    } catch (error: any) {
      console.error('❌ Real Pyth Entropy OTP generation failed:', error);
      throw new Error(`OTP generation failed: ${error.message}`);
    }
  }

  async getEntropyFee(): Promise<bigint> {
    if (!this.otpHelperContract) {
      return ethers.parseEther('0.001'); // Default fee
    }
    
    try {
      return await (this.otpHelperContract as any).getFee(process.env.PYTH_PROVIDER_ADDRESS!);
    } catch (error) {
      console.error('Failed to get entropy fee:', error);
      return ethers.parseEther('0.001');
    }
  }
}

export const entropyService = new EntropyService();
