import { expect } from 'chai';
import { ethers } from 'hardhat';

describe('Window Seat on-chain', () => {
  async function setup() {
    const [admin, relayer, alice, bob, treasury] = await ethers.getSigners();
    const C = await ethers.getContractFactory('WindowSeatCollectibles');
    const collection = await C.deploy('https://game.example/nft/', 50, 141, admin.address, treasury.address, 500);
    await collection.grantRole(await collection.MINTER_ROLE(), relayer.address);
    const M = await ethers.getContractFactory('WindowSeatMarket');
    const market = await M.deploy(admin.address, 250, treasury.address);
    return { admin, relayer, alice, bob, treasury, collection, market };
  }

  describe('Collectibles', () => {
    it('has the expected metadata', async () => {
      const { collection } = await setup();
      expect(await collection.name()).to.equal('Window Seat Collectibles');
      expect(await collection.uri(7)).to.equal('https://game.example/nft/7.json');
      expect(await collection.contractURI()).to.equal('https://game.example/nft/collection.json');
    });

    it('validates the token id scheme', async () => {
      const { collection } = await setup();
      expect(await collection.isValidToken(0)).to.equal(false);
      expect(await collection.isValidToken(1)).to.equal(true);
      expect(await collection.isValidToken(50)).to.equal(true);
      expect(await collection.isValidToken(51)).to.equal(false);
      expect(await collection.isValidToken(1000)).to.equal(false);
      expect(await collection.isValidToken(1001)).to.equal(true);
      expect(await collection.isValidToken(1141)).to.equal(true);
      expect(await collection.isValidToken(1142)).to.equal(false);
    });

    it('lets the relayer mint once per player per token (gasless claim)', async () => {
      const { collection, relayer, alice } = await setup();
      await expect(collection.connect(relayer).mintClaimBatch(alice.address, [1, 1001]))
        .to.emit(collection, 'Claimed').withArgs(alice.address, 1, true);
      expect(await collection.balanceOf(alice.address, 1)).to.equal(1n);
      expect(await collection.balanceOf(alice.address, 1001)).to.equal(1n);
      expect(await collection.claimedBatch(alice.address, [1, 2, 1001])).to.deep.equal([true, false, true]);
      await expect(collection.connect(relayer).mintClaim(alice.address, 1)).to.be.revertedWithCustomError(collection, 'AlreadyClaimed');
      await expect(collection.connect(relayer).mintClaim(alice.address, 999)).to.be.revertedWithCustomError(collection, 'InvalidToken');
    });

    it('blocks minting by non-minters', async () => {
      const { collection, alice } = await setup();
      await expect(collection.connect(alice).mintClaim(alice.address, 1)).to.be.revertedWithCustomError(collection, 'AccessControlUnauthorizedAccount');
    });

    it('supports optional self-claim', async () => {
      const { collection, admin, alice } = await setup();
      await expect(collection.connect(alice).claim(2)).to.be.revertedWithCustomError(collection, 'ClaimClosed');
      await collection.connect(admin).setOpenClaim(true);
      await collection.connect(alice).claimBatch([2, 3]);
      expect(await collection.balanceOf(alice.address, 3)).to.equal(1n);
      expect(await collection['totalSupply(uint256)'](2)).to.equal(1n);
    });

    it('reports ERC-2981 royalties and supported interfaces', async () => {
      const { collection, treasury } = await setup();
      const [rcv, amt] = await collection.royaltyInfo(1, ethers.parseEther('1'));
      expect(rcv).to.equal(treasury.address);
      expect(amt).to.equal(ethers.parseEther('0.05'));
      expect(await collection.supportsInterface('0xd9b67a26')).to.equal(true); // ERC-1155
      expect(await collection.supportsInterface('0x2a55205a')).to.equal(true); // ERC-2981
    });
  });

  describe('Marketplace', () => {
    async function listed() {
      const s = await setup();
      await s.collection.connect(s.relayer).mintClaim(s.alice.address, 5);
      await s.collection.connect(s.alice).setApprovalForAll(await s.market.getAddress(), true);
      await s.market.connect(s.alice).list(await s.collection.getAddress(), 5, 1, ethers.parseEther('1'));
      return s;
    }

    it('requires approval and balance to list', async () => {
      const { collection, market, relayer, alice } = await setup();
      const addr = await collection.getAddress();
      await expect(market.connect(alice).list(addr, 5, 1, 1n)).to.be.revertedWithCustomError(market, 'InsufficientBalance');
      await collection.connect(relayer).mintClaim(alice.address, 5);
      await expect(market.connect(alice).list(addr, 5, 1, 1n)).to.be.revertedWithCustomError(market, 'NotApproved');
    });

    it('sells with marketplace fee and royalty split', async () => {
      const { collection, market, alice, bob, treasury } = await listed();
      const before = { alice: await ethers.provider.getBalance(alice.address), treasury: await ethers.provider.getBalance(treasury.address) };
      await expect(market.connect(bob).buy(1, 1, { value: ethers.parseEther('1') }))
        .to.emit(market, 'Purchased').withArgs(1, bob.address, 1, ethers.parseEther('1'), ethers.parseEther('0.025'), ethers.parseEther('0.05'));
      expect(await collection.balanceOf(bob.address, 5)).to.equal(1n);
      expect(await collection.balanceOf(alice.address, 5)).to.equal(0n);
      // seller gets 1 - 2.5% fee - 5% royalty
      expect((await ethers.provider.getBalance(alice.address)) - before.alice).to.equal(ethers.parseEther('0.925'));
      // treasury is both fee recipient and royalty receiver here
      expect((await ethers.provider.getBalance(treasury.address)) - before.treasury).to.equal(ethers.parseEther('0.075'));
      const l = await market.listings(1);
      expect(l.active).to.equal(false);
    });

    it('rejects wrong payment, bad amounts and inactive listings', async () => {
      const { market, bob } = await listed();
      await expect(market.connect(bob).buy(1, 1, { value: 1n })).to.be.revertedWithCustomError(market, 'WrongPayment');
      await expect(market.connect(bob).buy(1, 2, { value: ethers.parseEther('2') })).to.be.revertedWithCustomError(market, 'InvalidAmount');
      await expect(market.connect(bob).buy(99, 1, { value: 1n })).to.be.revertedWithCustomError(market, 'InactiveListing');
    });

    it('supports partial fills', async () => {
      const { collection, market, admin, alice, bob } = await setup();
      const addr = await collection.getAddress();
      // admin is also a minter; give alice 1 via relayer path and add more supply by claim from others then transfer
      await collection.connect(admin).mintClaim(admin.address, 9);
      await collection.connect(admin).mintClaim(alice.address, 9);
      await collection.connect(admin).safeTransferFrom(admin.address, alice.address, 9, 1, '0x');
      await collection.connect(alice).setApprovalForAll(await market.getAddress(), true);
      await market.connect(alice).list(addr, 9, 2, ethers.parseEther('0.1'));
      await market.connect(bob).buy(1, 1, { value: ethers.parseEther('0.1') });
      const l = await market.listings(1);
      expect(l.amount).to.equal(1n);
      expect(l.active).to.equal(true);
    });

    it('lets sellers cancel and reprice', async () => {
      const { market, alice, bob } = await listed();
      await expect(market.connect(bob).cancel(1)).to.be.revertedWithCustomError(market, 'NotSeller');
      await market.connect(alice).updatePrice(1, ethers.parseEther('2'));
      expect((await market.listings(1)).price).to.equal(ethers.parseEther('2'));
      await expect(market.connect(alice).cancel(1)).to.emit(market, 'Cancelled').withArgs(1);
      await expect(market.connect(bob).buy(1, 1, { value: ethers.parseEther('2') })).to.be.revertedWithCustomError(market, 'InactiveListing');
    });

    it('fails a sale if the seller moved the token away', async () => {
      const { collection, market, alice, bob, admin } = await listed();
      await collection.connect(alice).safeTransferFrom(alice.address, admin.address, 5, 1, '0x');
      await expect(market.connect(bob).buy(1, 1, { value: ethers.parseEther('1') })).to.be.reverted;
    });

    it('pages listings for the frontend', async () => {
      const { market } = await listed();
      const [ids, rows] = await market.getListings(1, 50);
      expect(ids.length).to.equal(1);
      expect(rows[0].id).to.equal(5n);
      expect(rows[0].active).to.equal(true);
    });

    it('caps the marketplace fee', async () => {
      const { market, admin, treasury } = await setup();
      await expect(market.connect(admin).setFee(1001, treasury.address)).to.be.revertedWithCustomError(market, 'FeeTooHigh');
    });
  });
});
