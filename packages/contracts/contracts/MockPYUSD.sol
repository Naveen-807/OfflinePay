// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockPYUSD
 * @dev Mock PYUSD token for testing on Sepolia testnet
 * This simulates PayPal USD (PYUSD) for KRED payment system testing
 */
contract MockPYUSD is ERC20, Ownable {
    uint8 private constant DECIMALS = 6; // PYUSD has 6 decimals
    
    constructor() ERC20("Mock PayPal USD", "mPYUSD") Ownable(msg.sender) {
        // Mint initial supply to deployer for testing
        _mint(msg.sender, 1000000 * 10**DECIMALS); // 1M tokens
    }
    
    function decimals() public pure override returns (uint8) {
        return DECIMALS;
    }
    
    /**
     * @dev Mint tokens for testing purposes
     * @param to Address to mint tokens to
     * @param amount Amount of tokens to mint (in smallest unit)
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
    
    /**
     * @dev Faucet function for easy testing
     * Anyone can call this to get test tokens
     */
    function faucet() external {
        uint256 amount = 1000 * 10**DECIMALS; // 1000 tokens
        _mint(msg.sender, amount);
    }
}
