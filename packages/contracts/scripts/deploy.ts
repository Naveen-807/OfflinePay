const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying contracts to Sepolia...");

  // Deploy MockPYUSD first
  const MockPYUSD = await ethers.getContractFactory("MockPYUSD");
  const mockPyusd = await MockPYUSD.deploy();
  await mockPyusd.waitForDeployment();
  const mockPyusdAddress = await mockPyusd.getAddress();
  console.log("MockPYUSD deployed to:", mockPyusdAddress);

  // Deploy ProofOfCommerceSBT
  const SBT = await ethers.getContractFactory("ProofOfCommerceSBT");
  const sbt = await SBT.deploy();
  await sbt.waitForDeployment();
  const sbtAddress = await sbt.getAddress();
  console.log("ProofOfCommerceSBT deployed to:", sbtAddress);

  // Deploy KredOtpHelper
  const ENTROPY_ADDRESS = process.env.PYTH_ENTROPY_ADDRESS!;
  const PROVIDER_ADDRESS = process.env.PYTH_PROVIDER_ADDRESS!;
  
  if (!ENTROPY_ADDRESS || !PROVIDER_ADDRESS) {
    console.log("⚠️  Warning: PYTH_ENTROPY_ADDRESS and PYTH_PROVIDER_ADDRESS not set");
    console.log("   KredOtpHelper will not be deployed");
  } else {
    const OtpHelper = await ethers.getContractFactory("KredOtpHelper");
    const otpHelper = await OtpHelper.deploy(ENTROPY_ADDRESS, PROVIDER_ADDRESS);
    await otpHelper.waitForDeployment();
    const otpHelperAddress = await otpHelper.getAddress();
    console.log("KredOtpHelper deployed to:", otpHelperAddress);
  }

  console.log("\n📝 Add these to your .env files:");
  console.log(`MOCK_PYUSD_CONTRACT_ADDRESS=${mockPyusdAddress}`);
  console.log(`SBT_CONTRACT_ADDRESS=${sbtAddress}`);
  if (ENTROPY_ADDRESS && PROVIDER_ADDRESS) {
    console.log(`OTP_HELPER_CONTRACT_ADDRESS=${otpHelperAddress}`);
  }
  
  console.log("\n🔧 Next steps:");
  console.log("1. Update your backend .env with these addresses");
  console.log("2. Fund the deployer wallet with Sepolia ETH");
  console.log("3. Get test PYUSD tokens: call faucet() on MockPYUSD contract");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
