import { ethers } from 'ethers';
import axios from 'axios';

/**
 * Vincent Ability: Payment Monitor
 * 
 * Monitors user wallet balances and payment opportunities
 * Suggests optimal payment timing based on price feeds
 * Provides payment optimization recommendations
 */
export class PaymentMonitorAbility {
  private provider: ethers.JsonRpcProvider;
  private backendUrl: string;
  private pythPriceFeedContract: ethers.Contract | null = null;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    this.backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    
    // Pyth Price Feed ABI
    const PYTH_PRICE_FEED_ABI = [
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

  /**
   * Monitor user wallet balance and suggest payment opportunities
   */
  async monitorUserBalance(userAddress: string): Promise<{
    balance: string;
    usdValue: number;
    recommendations: string[];
    optimalPaymentTime: Date | null;
  }> {
    try {
      // Get user balance from backend
      const response = await axios.get(`${this.backendUrl}/user/${userAddress}`);
      const user = response.data;
      
      // Get current PYUSD price
      const currentPrice = await this.getCurrentPrice();
      
      // Calculate USD value
      const balance = ethers.formatUnits(user.balance || '0', 6);
      const usdValue = parseFloat(balance) * currentPrice;
      
      // Generate recommendations
      const recommendations = await this.generateRecommendations(userAddress, parseFloat(balance), currentPrice);
      
      // Determine optimal payment time
      const optimalPaymentTime = await this.calculateOptimalPaymentTime();
      
      return {
        balance,
        usdValue,
        recommendations,
        optimalPaymentTime
      };
      
    } catch (error) {
      console.error('Payment monitoring failed:', error);
      return {
        balance: '0',
        usdValue: 0,
        recommendations: ['Unable to monitor balance'],
        optimalPaymentTime: null
      };
    }
  }

  /**
   * Analyze payment patterns and suggest optimizations
   */
  async analyzePaymentPatterns(userAddress: string): Promise<{
    averagePaymentSize: number;
    paymentFrequency: number;
    suggestedOptimizations: string[];
    riskScore: number;
  }> {
    try {
      // Get user transaction history
      const response = await axios.get(`${this.backendUrl}/user/${userAddress}/transactions`);
      const transactions = response.data;
      
      if (transactions.length === 0) {
        return {
          averagePaymentSize: 0,
          paymentFrequency: 0,
          suggestedOptimizations: ['Start making payments to build credit history'],
          riskScore: 0.5
        };
      }
      
      // Calculate metrics
      const totalPayments = transactions.length;
      const totalAmount = transactions.reduce((sum: number, tx: any) => sum + tx.amountUSD, 0);
      const averagePaymentSize = totalAmount / totalPayments;
      
      // Calculate payment frequency (payments per month)
      const firstPayment = new Date(transactions[0].timestamp);
      const lastPayment = new Date(transactions[transactions.length - 1].timestamp);
      const daysDiff = (lastPayment.getTime() - firstPayment.getTime()) / (1000 * 60 * 60 * 24);
      const paymentFrequency = totalPayments / (daysDiff / 30);
      
      // Generate optimizations
      const suggestedOptimizations = this.generateOptimizations(averagePaymentSize, paymentFrequency);
      
      // Calculate risk score
      const riskScore = this.calculateRiskScore(averagePaymentSize, paymentFrequency, totalPayments);
      
      return {
        averagePaymentSize,
        paymentFrequency,
        suggestedOptimizations,
        riskScore
      };
      
    } catch (error) {
      console.error('Payment pattern analysis failed:', error);
      return {
        averagePaymentSize: 0,
        paymentFrequency: 0,
        suggestedOptimizations: ['Unable to analyze patterns'],
        riskScore: 0.5
      };
    }
  }

  /**
   * Get current PYUSD/USD price from Pyth
   */
  private async getCurrentPrice(): Promise<number> {
    if (!this.pythPriceFeedContract || !process.env.PYUSD_USD_FEED_ID) {
      return 1.0; // Default 1:1 ratio
    }
    
    try {
      const feedId = process.env.PYUSD_USD_FEED_ID;
      const priceData = await this.pythPriceFeedContract.getPrice(feedId);
      const price = Number(priceData.price) / Math.pow(10, Math.abs(Number(priceData.expo)));
      
      return price;
    } catch (error) {
      console.error('Failed to get current price:', error);
      return 1.0;
    }
  }

  /**
   * Generate payment recommendations based on balance and market conditions
   */
  private async generateRecommendations(userAddress: string, balance: number, currentPrice: number): Promise<string[]> {
    const recommendations: string[] = [];
    
    if (balance < 10) {
      recommendations.push('Consider adding more PYUSD to your wallet for better payment flexibility');
    }
    
    if (balance > 100) {
      recommendations.push('You have a good balance! Consider making regular payments to build credit history');
    }
    
    if (currentPrice < 0.99) {
      recommendations.push('PYUSD is trading below $1 - good time to make payments');
    } else if (currentPrice > 1.01) {
      recommendations.push('PYUSD is trading above $1 - consider timing your payments');
    }
    
    // Check if user has made payments recently
    try {
      const response = await axios.get(`${this.backendUrl}/user/${userAddress}/recent-payments`);
      const recentPayments = response.data;
      
      if (recentPayments.length === 0) {
        recommendations.push('Start making payments to establish your credit profile');
      } else {
        recommendations.push('Keep up the good payment history!');
      }
    } catch (error) {
      // Ignore if endpoint doesn't exist
    }
    
    return recommendations;
  }

  /**
   * Calculate optimal payment time based on market conditions
   */
  private async calculateOptimalPaymentTime(): Promise<Date | null> {
    try {
      const currentPrice = await this.getCurrentPrice();
      
      // Simple heuristic: if price is below $1, it's a good time
      if (currentPrice < 1.0) {
        return new Date(Date.now() + 1000 * 60 * 60); // 1 hour from now
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Generate optimization suggestions based on payment patterns
   */
  private generateOptimizations(averagePaymentSize: number, paymentFrequency: number): string[] {
    const optimizations: string[] = [];
    
    if (averagePaymentSize < 5) {
      optimizations.push('Consider making larger payments to build stronger credit history');
    }
    
    if (paymentFrequency < 2) {
      optimizations.push('Increase payment frequency to improve your credit score');
    }
    
    if (averagePaymentSize > 50 && paymentFrequency > 4) {
      optimizations.push('Excellent payment pattern! You may qualify for higher credit limits');
    }
    
    return optimizations;
  }

  /**
   * Calculate risk score based on payment behavior
   */
  private calculateRiskScore(averagePaymentSize: number, paymentFrequency: number, totalPayments: number): number {
    let score = 0.5; // Base score
    
    // More payments = lower risk
    if (totalPayments > 10) score -= 0.2;
    else if (totalPayments > 5) score -= 0.1;
    
    // Higher frequency = lower risk
    if (paymentFrequency > 4) score -= 0.2;
    else if (paymentFrequency > 2) score -= 0.1;
    
    // Larger payments = lower risk (up to a point)
    if (averagePaymentSize > 20 && averagePaymentSize < 100) score -= 0.1;
    
    return Math.max(0, Math.min(1, score));
  }

  /**
   * Send notification to user about payment opportunities
   */
  async notifyPaymentOpportunity(userAddress: string, message: string): Promise<void> {
    try {
      await axios.post(`${this.backendUrl}/sms/send`, {
        to: userAddress,
        body: `🤖 Vincent AI: ${message}`
      });
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  }
}

export const paymentMonitorAbility = new PaymentMonitorAbility();
