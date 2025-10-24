import { ethers } from 'ethers';
import crypto from 'crypto';

export class EntropyService {
  private provider: ethers.JsonRpcProvider;
  private otpHelperContract: ethers.Contract | null = null;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    
    const OTP_HELPER_ABI = [
      "function requestOtp(bytes32 userRandomNumber) external payable returns (uint64)",
      "function userOtp(address) external view returns (uint256)",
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

  async generateOtp(userAddress: string, signerWallet?: ethers.Wallet): Promise<string> {
    console.log(`🎲 Generating OTP for ${userAddress}...`);
    
    // For demo purposes without deployed contracts, generate a random 6-digit OTP
    if (!this.otpHelperContract || !signerWallet) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      console.log(`✅ OTP Generated (demo): ${otp}`);
      return otp;
    }
    
    // Production code for on-chain OTP generation
    const userRandomNumber = '0x' + crypto.randomBytes(32).toString('hex');
    const fee = ethers.parseEther('0.001');
    
    const contract = this.otpHelperContract.connect(signerWallet);
    const tx = await contract.requestOtp(userRandomNumber, { value: fee });
    await tx.wait();
    
    // Wait for callback
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    const otp = await this.otpHelperContract.userOtp(userAddress);
    const otpString = otp.toString().padStart(6, '0');
    
    console.log(`✅ OTP Generated: ${otpString}`);
    return otpString;
  }
}

export const entropyService = new EntropyService();
