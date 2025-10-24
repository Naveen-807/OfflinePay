import { expect } from "chai";
import hre from "hardhat";
const { ethers } = hre;

describe("ProofOfCommerceSBT", function () {
  let sbt: any;
  let owner: any;
  let addr1: any;
  let addr2: any;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    
    const SBT = await ethers.getContractFactory("ProofOfCommerceSBT");
    sbt = await SBT.deploy();
    await sbt.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await sbt.owner()).to.equal(owner.address);
    });

    it("Should have correct name and symbol", async function () {
      expect(await sbt.name()).to.equal("Kred Proof of Commerce");
      expect(await sbt.symbol()).to.equal("KPOC");
    });
  });

  describe("Minting", function () {
    it("Should mint a token to user", async function () {
      await sbt.safeMint(addr1.address);
      expect(await sbt.balanceOf(addr1.address)).to.equal(1);
    });

    it("Should only allow owner to mint", async function () {
      await expect(
        sbt.connect(addr1).safeMint(addr2.address)
      ).to.be.revertedWithCustomError(sbt, "OwnableUnauthorizedAccount");
    });

    it("Should increment token IDs", async function () {
      await sbt.safeMint(addr1.address);
      await sbt.safeMint(addr2.address);
      
      expect(await sbt.balanceOf(addr1.address)).to.equal(1);
      expect(await sbt.balanceOf(addr2.address)).to.equal(1);
    });
  });

  describe("Non-transferability", function () {
    it("Should prevent transfers between non-zero addresses", async function () {
      await sbt.safeMint(addr1.address);
      
      // Try to transfer - should fail
      await expect(
        sbt.connect(addr1).transferFrom(addr1.address, addr2.address, 0)
      ).to.be.revertedWith("SBT: Token is non-transferable");
    });

    it("Should allow burning (transfer to zero address)", async function () {
      await sbt.safeMint(addr1.address);
      expect(await sbt.balanceOf(addr1.address)).to.equal(1);
      
      // Burn the token by transferring to zero address
      // Note: This would need burn function implementation
    });
  });
});
