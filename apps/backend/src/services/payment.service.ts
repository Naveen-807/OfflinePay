import { ethers } from 'ethers';
import axios from 'axios';

export class PaymentService {
  private provider: ethers.JsonRpcProvider;
  private sbtContract: ethers.Contract | null = null;
  private pyusdContract: ethers.Contract | null = null;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    
    const ERC20_ABI = ["function transfer(address to, uint256 amount) returns (bool)"];
    if (process.env.PYUSD_TOKEN_ADDRESS) {
      this.pyusdContract = new ethers.Contract(
        process.env.PYUSD_TOKEN_ADDRESS,
        ERC20_ABI,
        this.provider
      );
    }
    
    const SBT_ABI = ["function safeMint(address to)"];
    if (process.env.SBT_CONTRACT_ADDRESS) {
      this.sbtContract = new ethers.Contract(
        process.env.SBT_CONTRACT_ADDRESS,
        SBT_ABI,
        this.provider
      );
    }
  }

  async getUsdcAmount(usdAmount: number): Promise<bigint> {
    // Fetch price from Pyth (simplified)
    const decimals = 6; // PYUSD has 6 decimals
    return ethers.parseUnits(usdAmount.toString(), decimals);
  }

  async executePayment(
    fromPkpAddress: string,
    toAddress: string,
    amountUSD: number,
    pkpSigner?: ethers.Wallet
  ) {
    console.log(`💳 Executing payment: $${amountUSD} from ${fromPkpAddress} to ${toAddress}`);
    
    // Demo mode without deployed contracts
    if (!this.pyusdContract || !this.sbtContract || !pkpSigner) {
      console.log('⚠️ Running in demo mode - simulating transactions');
      return {
        transferTxHash: `0xdemo_transfer_${Date.now()}`,
        mintTxHash: `0xdemo_mint_${Date.now()}`
      };
    }
    
    // 1. Transfer PYUSD
    const tokenAmount = await this.getUsdcAmount(amountUSD);
    const pyusd = this.pyusdContract.connect(pkpSigner);
    const transferTx = await pyusd.transfer(toAddress, tokenAmount);
    await transferTx.wait();
    console.log(`✅ Transfer completed: ${transferTx.hash}`);
    
    // 2. Mint SBT
    const deployerWallet = new ethers.Wallet(
      process.env.DEPLOYER_PRIVATE_KEY!,
      this.provider
    );
    const sbt = this.sbtContract.connect(deployerWallet);
    const mintTx = await sbt.safeMint(fromPkpAddress);
    await mintTx.wait();
    console.log(`✅ SBT minted: ${mintTx.hash}`);
    
    return {
      transferTxHash: transferTx.hash,
      mintTxHash: mintTx.hash
    };
  }
}

export const paymentService = new PaymentService();
