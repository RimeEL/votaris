// Tests d'integration : ElectionManager + VotingSystem
// Lancement : npx hardhat test test/integration.test.js

const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-network-helpers");

describe("Integration — ElectionManager + VotingSystem", function () {
  async function scrutin() {
    const [, e1, e2, e3] = await ethers.getSigners();
    const em = await (await ethers.getContractFactory("ElectionManager")).deploy();
    const vs = await (await ethers.getContractFactory("VotingSystem")).deploy(em.target);

    const now = await time.latest();
    const t = { deadline: now + 100, cs: now + 200, ce: now + 300, rs: now + 400, re: now + 500 };
    await em.createElection("Delegue", t.deadline, t.cs, t.ce, t.rs, t.re);
    for (const nom of ["A", "B", "C"]) await em.addCandidate(1, nom);
    await em.registerVoters(1, [e1.address, e2.address, e3.address]);

    const votes = [[e1, 0], [e2, 1], [e3, 2]].map(([voter, candidat]) => ({
      voter, candidat, nonce: ethers.hexlify(ethers.randomBytes(32)),
    }));

    await time.increaseTo(t.cs);
    for (const v of votes) {
      const c = await vs.computeCommitment(1, v.voter.address, v.candidat, v.nonce);
      await vs.connect(v.voter).commitVote(1, c);
    }

    await time.increaseTo(t.rs);
    for (const v of votes.slice(0, 2)) {
      await vs.connect(v.voter).revealVote(1, v.candidat, v.nonce);
    }
    return { vs, t };
  }

  it("devrait derouler un scrutin complet de bout en bout", async function () {
    const { vs, t } = await loadFixture(scrutin);
    await time.increaseTo(t.re);
    expect(await vs.getResults(1)).to.deep.equal([1n, 1n, 0n]);
    expect(await vs.committedCount(1)).to.equal(3n);
    expect(await vs.revealedCount(1)).to.equal(2n);
    expect(await vs.getUnrevealedVotes(1)).to.equal(1n);
  });

  it("devrait exposer les resultats seulement apres revealEnd", async function () {
    const { vs, t } = await loadFixture(scrutin);
    await expect(vs.getResults(1)).to.be.revertedWith("Results not available yet");
    await time.increaseTo(t.re);
    expect(await vs.getResults(1)).to.have.lengthOf(3);
  });

  it("devrait permettre a un verificateur de recalculer le resultat", async function () {
    const { vs, t } = await loadFixture(scrutin);
    await time.increaseTo(t.re);

    const recompte = [0n, 0n, 0n];
    for (const e of await vs.queryFilter(vs.filters.Revealed(1))) {
      recompte[Number(e.args.candidateId)]++;
    }
    expect(recompte).to.deep.equal([...(await vs.getResults(1))]);
  });
});
