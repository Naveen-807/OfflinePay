import { paymentMonitorAbility } from './payment-monitor.ability';
import { loanOfferAbility } from './loan-offer.ability';

/**
 * KRED Vincent AI Abilities
 * 
 * This module provides Vincent AI abilities for the KRED payment system:
 * - Payment monitoring and optimization
 * - Automated loan offer generation
 * - Credit score calculation
 * - Smart payment recommendations
 */

export class KredVincentAbilities {
  private isInitialized = false;

  /**
   * Initialize all Vincent abilities
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('Vincent abilities already initialized');
      return;
    }

    console.log('🤖 Initializing KRED Vincent AI abilities...');
    
    try {
      // Start loan offer monitoring
      await loanOfferAbility.startMonitoring();
      
      console.log('✅ Vincent abilities initialized successfully');
      this.isInitialized = true;
      
    } catch (error) {
      console.error('❌ Failed to initialize Vincent abilities:', error);
      throw error;
    }
  }

  /**
   * Get payment monitoring recommendations for a user
   */
  async getPaymentRecommendations(userAddress: string): Promise<any> {
    return await paymentMonitorAbility.monitorUserBalance(userAddress);
  }

  /**
   * Analyze payment patterns for a user
   */
  async analyzePaymentPatterns(userAddress: string): Promise<any> {
    return await paymentMonitorAbility.analyzePaymentPatterns(userAddress);
  }

  /**
   * Check loan eligibility for a user
   */
  async checkLoanEligibility(userAddress: string): Promise<any> {
    return await loanOfferAbility.checkLoanEligibility(userAddress);
  }

  /**
   * Send payment opportunity notification
   */
  async notifyPaymentOpportunity(userAddress: string, message: string): Promise<void> {
    return await paymentMonitorAbility.notifyPaymentOpportunity(userAddress, message);
  }

  /**
   * Stop all monitoring
   */
  stopAll(): void {
    loanOfferAbility.stopMonitoring();
    this.isInitialized = false;
    console.log('🛑 All Vincent abilities stopped');
  }
}

// Export singleton instance
export const kredVincentAbilities = new KredVincentAbilities();

// Export individual abilities for direct use
export { paymentMonitorAbility, loanOfferAbility };
