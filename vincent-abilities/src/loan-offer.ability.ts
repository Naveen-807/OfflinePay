import { ethers } from 'ethers';
import axios from 'axios';

/**
 * Vincent Ability: Loan Offer Generator
 * 
 * Monitors SBT mints and generates personalized loan offers
 * Calculates creditworthiness scores
 * Triggers automated SMS notifications
 */
export class LoanOfferAbility {
  private provider: ethers.JsonRpcProvider;
  private backendUrl: string;
  private sbtContract: ethers.Contract | null = null;
  private isMonitoring = false;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    this.backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    
    // SBT contract ABI
    const SBT_ABI = [
      "function balanceOf(address owner) view returns (uint256)",
      "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)"
    ];
    
    if (process.env.SBT_CONTRACT_ADDRESS) {
      this.sbtContract = new ethers.Contract(
        process.env.SBT_CONTRACT_ADDRESS,
        SBT_ABI,
        this.provider
      );
    }
  }

  /**
   * Start monitoring for new SBT mints
   */
  async startMonitoring(): Promise<void> {
    if (this.isMonitoring) {
      console.log('Already monitoring for SBT mints');
      return;
    }

    if (!this.sbtContract) {
      console.log('⚠️  SBT contract not configured, using demo mode');
      this.isMonitoring = true;
      return;
    }

    console.log('🤖 Vincent AI: Starting SBT monitoring for loan offers...');
    
    // Set up event listener for SBT mints
    this.sbtContract.on('Transfer', async (from, to, tokenId, event) => {
      if (from === '0x0000000000000000000000000000000000000000') { // Mint event
        console.log(`🎉 New SBT minted to ${to} (Token ID: ${tokenId})`);
        await this.processNewSbtMint(to, tokenId);
      }
    });

    this.isMonitoring = true;
    console.log('✅ SBT monitoring started');
  }

  /**
   * Process new SBT mint and generate loan offer
   */
  private async processNewSbtMint(userAddress: string, tokenId: string): Promise<void> {
    try {
      console.log(`🔍 Analyzing creditworthiness for ${userAddress}...`);
      
      // Get user data from backend
      const userData = await this.getUserData(userAddress);
      if (!userData) {
        console.log('❌ User not found in database');
        return;
      }

      // Calculate credit score
      const creditScore = await this.calculateCreditScore(userAddress, userData);
      
      // Generate loan offer based on credit score
      const loanOffer = await this.generateLoanOffer(creditScore, userData);
      
      // Send loan offer SMS
      await this.sendLoanOffer(userData.phoneNumber, loanOffer);
      
      console.log(`✅ Loan offer sent to ${userData.phoneNumber}`);
      
    } catch (error) {
      console.error('❌ Failed to process SBT mint:', error);
    }
  }

  /**
   * Get user data from backend
   */
  private async getUserData(userAddress: string): Promise<any> {
    try {
      const response = await axios.get(`${this.backendUrl}/user/${userAddress}`);
      return response.data;
    } catch (error) {
      console.error('Failed to get user data:', error);
      return null;
    }
  }

  /**
   * Calculate credit score based on payment history and SBT data
   */
  private async calculateCreditScore(userAddress: string, userData: any): Promise<number> {
    let score = 300; // Base score (300-850 range)
    
    try {
      // Get payment history
      const paymentHistory = await this.getPaymentHistory(userAddress);
      
      // Factor in payment frequency
      if (paymentHistory.length > 10) score += 100;
      else if (paymentHistory.length > 5) score += 50;
      else if (paymentHistory.length > 0) score += 25;
      
      // Factor in average payment size
      if (paymentHistory.length > 0) {
        const avgPayment = paymentHistory.reduce((sum: number, p: any) => sum + p.amountUSD, 0) / paymentHistory.length;
        if (avgPayment > 50) score += 75;
        else if (avgPayment > 20) score += 50;
        else if (avgPayment > 10) score += 25;
      }
      
      // Factor in recent activity
      const recentPayments = paymentHistory.filter((p: any) => {
        const paymentDate = new Date(p.timestamp);
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        return paymentDate > thirtyDaysAgo;
      });
      
      if (recentPayments.length > 3) score += 50;
      else if (recentPayments.length > 1) score += 25;
      
      // Factor in SBT ownership (proof of commerce)
      score += 50; // Having an SBT is a positive factor
      
      // Cap the score
      score = Math.min(850, Math.max(300, score));
      
      console.log(`📊 Credit score calculated: ${score}`);
      return score;
      
    } catch (error) {
      console.error('Failed to calculate credit score:', error);
      return 400; // Default score
    }
  }

  /**
   * Get payment history for user
   */
  private async getPaymentHistory(userAddress: string): Promise<any[]> {
    try {
      const response = await axios.get(`${this.backendUrl}/user/${userAddress}/transactions`);
      return response.data || [];
    } catch (error) {
      console.error('Failed to get payment history:', error);
      return [];
    }
  }

  /**
   * Generate personalized loan offer based on credit score
   */
  private async generateLoanOffer(creditScore: number, userData: any): Promise<{
    amount: number;
    interestRate: number;
    term: string;
    message: string;
  }> {
    let amount = 0;
    let interestRate = 0;
    let term = '';
    let message = '';

    if (creditScore >= 700) {
      amount = 100;
      interestRate = 3.5;
      term = '30 days';
      message = `🎉 Excellent credit! You qualify for a $${amount} microloan at ${interestRate}% APR for ${term}.`;
    } else if (creditScore >= 600) {
      amount = 75;
      interestRate = 5.0;
      term = '30 days';
      message = `👍 Good credit! You qualify for a $${amount} microloan at ${interestRate}% APR for ${term}.`;
    } else if (creditScore >= 500) {
      amount = 50;
      interestRate = 7.5;
      term = '21 days';
      message = `💪 Building credit! You qualify for a $${amount} microloan at ${interestRate}% APR for ${term}.`;
    } else {
      amount = 25;
      interestRate = 10.0;
      term = '14 days';
      message = `🚀 Start building credit! You qualify for a $${amount} microloan at ${interestRate}% APR for ${term}.`;
    }

    // Add personalized message
    message += `\n\nYour credit score: ${creditScore}\nReply LOAN to apply or BALANCE to check your status.`;

    return {
      amount,
      interestRate,
      term,
      message
    };
  }

  /**
   * Send loan offer via SMS
   */
  private async sendLoanOffer(phoneNumber: string, loanOffer: any): Promise<void> {
    try {
      await axios.post(`${this.backendUrl}/sms/send`, {
        to: phoneNumber,
        body: loanOffer.message
      });
    } catch (error) {
      console.error('Failed to send loan offer:', error);
    }
  }

  /**
   * Check user's current loan eligibility
   */
  async checkLoanEligibility(userAddress: string): Promise<{
    eligible: boolean;
    creditScore: number;
    maxAmount: number;
    interestRate: number;
    reasons: string[];
  }> {
    try {
      const userData = await this.getUserData(userAddress);
      if (!userData) {
        return {
          eligible: false,
          creditScore: 0,
          maxAmount: 0,
          interestRate: 0,
          reasons: ['User not found']
        };
      }

      const creditScore = await this.calculateCreditScore(userAddress, userData);
      const paymentHistory = await this.getPaymentHistory(userAddress);
      
      const reasons: string[] = [];
      let eligible = true;
      let maxAmount = 0;
      let interestRate = 0;

      // Check minimum requirements
      if (paymentHistory.length === 0) {
        eligible = false;
        reasons.push('No payment history');
      }

      if (creditScore < 400) {
        eligible = false;
        reasons.push('Credit score too low');
      }

      if (eligible) {
        if (creditScore >= 700) {
          maxAmount = 100;
          interestRate = 3.5;
        } else if (creditScore >= 600) {
          maxAmount = 75;
          interestRate = 5.0;
        } else if (creditScore >= 500) {
          maxAmount = 50;
          interestRate = 7.5;
        } else {
          maxAmount = 25;
          interestRate = 10.0;
        }
      }

      return {
        eligible,
        creditScore,
        maxAmount,
        interestRate,
        reasons
      };

    } catch (error) {
      console.error('Failed to check loan eligibility:', error);
      return {
        eligible: false,
        creditScore: 0,
        maxAmount: 0,
        interestRate: 0,
        reasons: ['System error']
      };
    }
  }

  /**
   * Stop monitoring
   */
  stopMonitoring(): void {
    if (this.sbtContract && this.isMonitoring) {
      this.sbtContract.removeAllListeners('Transfer');
      this.isMonitoring = false;
      console.log('🛑 SBT monitoring stopped');
    }
  }
}

export const loanOfferAbility = new LoanOfferAbility();
