// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@pythnetwork/entropy-sdk-solidity/IEntropy.sol";
import "@pythnetwork/entropy-sdk-solidity/IEntropyConsumer.sol";

contract KredOtpHelper is IEntropyConsumer {
    IEntropy public entropy;
    address public entropyProvider;
    
    mapping(uint64 => address) public sequenceToUser;
    mapping(address => uint256) public userOtp;
    
    event OtpRequested(address indexed user, uint64 sequenceNumber);
    event OtpGenerated(address indexed user, uint256 otp);

    constructor(address _entropy, address _provider) {
        entropy = IEntropy(_entropy);
        entropyProvider = _provider;
    }

    function requestOtp(bytes32 userRandomNumber) external payable returns (uint64) {
        uint128 requestFee = entropy.getFee(entropyProvider);
        require(msg.value >= requestFee, "Insufficient fee");
        
        uint64 sequenceNumber = entropy.requestWithCallback{value: requestFee}(
            entropyProvider,
            userRandomNumber
        );
        
        sequenceToUser[sequenceNumber] = msg.sender;
        emit OtpRequested(msg.sender, sequenceNumber);
        
        return sequenceNumber;
    }

    function entropyCallback(
        uint64 sequenceNumber,
        address,
        bytes32 randomNumber
    ) internal override {
        address user = sequenceToUser[sequenceNumber];
        require(user != address(0), "Invalid sequence");
        
        uint256 otp = (uint256(randomNumber) % 900000) + 100000; // 6-digit OTP
        userOtp[user] = otp;
        
        emit OtpGenerated(user, otp);
    }

    function getEntropy() internal view override returns (address) {
        return address(entropy);
    }
}
