const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying contracts to Sepolia...");

  // Deploy ProofOfCommerceSBT
  const SBT = await ethers.getContractFactory("ProofOfCommerceSBT");
  const sbt = await SBT.deploy();
  await sbt.waitForDeployment();
  const sbtAddress = await sbt.getAddress();
  console.log("ProofOfCommerceSBT deployed to:", sbtAddress);

  // Deploy KredOtpHelper
  const ENTROPY_ADDRESS = process.env.PYTH_ENTROPY_ADDRESS!;
  const PROVIDER_ADDRESS = process.env.PYTH_PROVIDER_ADDRESS!;
  
  const OtpHelper = await ethers.getContractFactory("KredOtpHelper");
  const otpHelper = await OtpHelper.deploy(ENTROPY_ADDRESS, PROVIDER_ADDRESS);
  await otpHelper.waitForDeployment();
  const otpHelperAddress = await otpHelper.getAddress();
  console.log("KredOtpHelper deployed to:", otpHelperAddress);

  console.log("\n📝 Add these to your .env file:");
  console.log(`SBT_CONTRACT_ADDRESS=${sbtAddress}`);
  console.log(`OTP_HELPER_CONTRACT_ADDRESS=${otpHelperAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
