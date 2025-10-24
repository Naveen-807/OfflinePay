import { ethers } from 'ethers';
import axios from 'axios';

export class PaymentService {
  private provider: ethers.JsonRpcProvider;
  private sbtContract: ethers.Contract | null = null;
  private pyusdContract: ethers.Contract | null = null;
  private pythPriceFeedContract: ethers.Contract | null = null;
  private isInitialized = false;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    
    const ERC20_ABI = [
      "function transfer(address to, uint256 amount) returns (bool)",
      "function balanceOf(address account) view returns (uint256)",
      "function decimals() view returns (uint8)"
    ];
    
    if (process.env.MOCK_PYUSD_CONTRACT_ADDRESS) {
      this.pyusdContract = new ethers.Contract(
        process.env.MOCK_PYUSD_CONTRACT_ADDRESS,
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

    // Pyth Price Feed ABI
    const PYTH_PRICE_FEED_ABI = [
      "function getPriceNoOlderThan(bytes32 id, uint256 age) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint256 publishTime) price)",
      "function getPrice(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint256 publishTime) price)"
    ];
    
    if (process.env.PYTH_PRICE_FEED_ADDRESS) {
      this.pythPriceFeedContract = new ethers.Contract(
        process.env.PYTH_PRICE_FEED_ADDRESS,
        PYTH_PRICE_FEED_ABI,
        this.provider
      );
    }
  }

  async initialize() {
    if (this.isInitialized) return;
    
    if (!this.pythPriceFeedContract) {
      console.log('⚠️  Pyth Price Feed not configured, using fixed rate');
    } else {
      console.log('✅ Payment Service initialized with Pyth Price Feeds');
    }
    
    this.isInitialized = true;
  }

  async getPyusdAmount(usdAmount: number): Promise<bigint> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    // Get real PYUSD/USD price from Pyth Network
    let priceRatio = 1.0;
    
    if (!this.pythPriceFeedContract || !process.env.PYUSD_USD_FEED_ID) {
      throw new Error('Pyth Price Feed not configured - cannot get real price');
    }
    
    try {
      const feedId = process.env.PYUSD_USD_FEED_ID;
      const priceData = await (this.pythPriceFeedContract as any).getPrice(feedId);
      
      // Convert price from Pyth format
      const price = Number(priceData.price) / Math.pow(10, Math.abs(Number(priceData.expo)));
      const confidence = Number(priceData.conf) / Math.pow(10, Math.abs(Number(priceData.expo)));
      
      console.log(`📊 Real PYUSD/USD Price from Pyth: $${price.toFixed(6)} (confidence: ${confidence.toFixed(6)})`);
      
      // Check if price is stale (older than 5 minutes)
      const currentTime = Math.floor(Date.now() / 1000);
      const publishTime = Number(priceData.publishTime);
      const age = currentTime - publishTime;
      
      if (age > 300) { // 5 minutes
        throw new Error(`Price is stale (${age}s old) - cannot use for payment`);
      }
      
      priceRatio = price;
      
    } catch (error: any) {
      console.error('❌ Failed to fetch real Pyth price:', error);
      throw new Error(`Price feed error: ${error.message}`);
    }
    
    // Calculate token amount based on price ratio
    const adjustedAmount = usdAmount / priceRatio;
    const decimals = 6; // PYUSD has 6 decimals
    const tokenAmount = ethers.parseUnits(adjustedAmount.toString(), decimals);
    
    console.log(`💰 Converting $${usdAmount} USD to ${ethers.formatUnits(tokenAmount, decimals)} PYUSD (ratio: ${priceRatio})`);
    
    return tokenAmount;
  }

  async checkBalance(address: string, requiredAmount: bigint): Promise<boolean> {
    if (!this.pyusdContract) {
      console.log('⚠️  PYUSD contract not configured, skipping balance check');
      return true;
    }
    
    try {
      const balance = await (this.pyusdContract as any).balanceOf(address);
      const hasEnough = balance >= requiredAmount;
      
      console.log(`💰 Balance check: ${ethers.formatUnits(balance, 6)} PYUSD (required: ${ethers.formatUnits(requiredAmount, 6)})`);
      
      return hasEnough;
    } catch (error) {
      console.error('❌ Balance check failed:', error);
      return false;
    }
  }

  async executePayment(
    fromPkpAddress: string,
    toAddress: string,
    amountUSD: number,
    pkpSigner?: any
  ) {
    console.log(`💳 Executing payment: $${amountUSD} from ${fromPkpAddress} to ${toAddress}`);
    
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    // Check if we have real contracts and PKP signer
    if (!this.pyusdContract || !this.sbtContract || !pkpSigner) {
      console.log('⚠️ Missing contracts or PKP signer - cannot execute real payment');
      throw new Error('Missing required contracts or PKP signer');
    }
    
    try {
      // 1. Calculate required token amount
      const tokenAmount = await this.getPyusdAmount(amountUSD);
      
      // 2. Check balance
      const hasBalance = await this.checkBalance(fromPkpAddress, tokenAmount);
      if (!hasBalance) {
        throw new Error('Insufficient PYUSD balance');
      }
      
      // 3. Transfer PYUSD using real PKP signing
      console.log('🔐 Signing PYUSD transfer with real PKP...');
      const pyusd = this.pyusdContract.connect(pkpSigner) as any;
      const transferTx = await pyusd.transfer(toAddress, tokenAmount, {
        gasLimit: 100000 // Ensure sufficient gas
      });
      
      console.log(`📝 Transfer transaction: ${transferTx.hash}`);
      const transferReceipt = await transferTx.wait();
      console.log(`✅ Transfer completed in block ${transferReceipt?.blockNumber}`);
      
      // 4. Mint SBT
      const deployerWallet = new ethers.Wallet(
        process.env.DEPLOYER_PRIVATE_KEY!,
        this.provider
      );
      const sbt = this.sbtContract.connect(deployerWallet) as any;
      const mintTx = await sbt.safeMint(fromPkpAddress, {
        gasLimit: 100000
      });
      
      console.log(`📝 SBT mint transaction: ${mintTx.hash}`);
      const mintReceipt = await mintTx.wait();
      console.log(`✅ SBT minted in block ${mintReceipt?.blockNumber}`);
      
      return {
        transferTxHash: transferTx.hash,
        mintTxHash: mintTx.hash
      };
      
    } catch (error) {
      console.error('❌ Payment execution failed:', error);
      throw error;
    }
  }

  async getCurrentPrice(): Promise<number> {
    if (!this.pythPriceFeedContract || !process.env.PYUSD_USD_FEED_ID) {
      return 1.0; // Default 1:1 ratio
    }
    
    try {
      const feedId = process.env.PYUSD_USD_FEED_ID;
      const priceData = await (this.pythPriceFeedContract as any).getPrice(feedId);
      const price = Number(priceData.price) / Math.pow(10, Math.abs(Number(priceData.expo)));
      
      return price;
    } catch (error) {
      console.error('Failed to get current price:', error);
      return 1.0;
    }
  }
}

export const paymentService = new PaymentService();
