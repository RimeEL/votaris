// Tests unitaires de VotingSystem  —  Responsable : Sanaa AJRIR
// Montre comment tester VotingSystem de facon INDEPENDANTE, via MockElectionManager,
// sans attendre le vrai ElectionManager de Rime.
// Lancement : npx hardhat test test/voting.test.js

const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("VotingSystem (via MockElectionManager)", function () {
  const ELECTION_ID = 1;
  const CANDIDATES = 3;

  let mock, voting;
  let admin, v1, v2, v3;
  let now;

  async function commitFor(voter, candidateId) {
    const nonce = ethers.hexlify(ethers.randomBytes(32));
    const commitment = await voting.computeCommitment(
      ELECTION_ID,
      voter.address,
      candidateId,
      nonce
    );
    await voting.connect(voter).commitVote(ELECTION_ID, commitment);
    return { nonce, candidateId };
  }

  beforeEach(async function () {
    [admin, v1, v2, v3] = await ethers.getSigners();

    const Mock = await ethers.getContractFactory("MockElectionManager");
    mock = await Mock.deploy();

    const Voting = await ethers.getContractFactory("VotingSystem");
    voting = await Voting.deploy(await mock.getAddress());

    now = (await ethers.provider.getBlock("latest")).timestamp;
    // Commit : [now, now+100)   Reveal : [now+100, now+200)
    await mock.configureElection(ELECTION_ID, CANDIDATES, now, now + 100, now + 100, now + 200);
    for (const v of [v1, v2, v3]) {
      await mock.setRegistered(ELECTION_ID, v.address, true);
    }
  });

  it("devrait calculer un commitment deterministe", async function () {
    const nonce = ethers.hexlify(ethers.randomBytes(32));
    const c1 = await voting.computeCommitment(ELECTION_ID, v1.address, 0, nonce);
    const c2 = await voting.computeCommitment(ELECTION_ID, v1.address, 0, nonce);
    expect(c1).to.equal(c2);
  });

  it("devrait accepter un commit d'un electeur inscrit pendant la phase Commit", async function () {
    const nonce = ethers.hexlify(ethers.randomBytes(32));
    const commitment = await voting.computeCommitment(
      ELECTION_ID,
      v1.address,
      0,
      nonce
    );

    await expect(voting.connect(v1).commitVote(ELECTION_ID, commitment))
      .to.emit(voting, "Committed")
      .withArgs(ELECTION_ID, v1.address, commitment);
    expect(await voting.hasCommitted(ELECTION_ID, v1.address)).to.equal(true);
    expect(await voting.committedCount(ELECTION_ID)).to.equal(1n);
  });

  it("devrait rejeter un double commit", async function () {
    await commitFor(v1, 0);
    const otherNonce = ethers.hexlify(ethers.randomBytes(32));
    const otherCommitment = await voting.computeCommitment(
      ELECTION_ID,
      v1.address,
      1,
      otherNonce
    );

    await expect(voting.connect(v1).commitVote(ELECTION_ID, otherCommitment))
      .to.be.revertedWith("Already committed");
  });

  it("devrait rejeter un commit d'un non-inscrit", async function () {
    const nonce = ethers.hexlify(ethers.randomBytes(32));
    const commitment = await voting.computeCommitment(
      ELECTION_ID,
      admin.address,
      0,
      nonce
    );

    await expect(voting.connect(admin).commitVote(ELECTION_ID, commitment))
      .to.be.revertedWith("Not registered");
  });

  it("devrait rejeter un commit hors de la phase Commit", async function () {
    await time.increaseTo(now + 100);
    const nonce = ethers.hexlify(ethers.randomBytes(32));
    const commitment = await voting.computeCommitment(
      ELECTION_ID,
      v1.address,
      0,
      nonce
    );

    await expect(voting.connect(v1).commitVote(ELECTION_ID, commitment))
      .to.be.revertedWith("Not commit phase");
  });

  it("devrait accepter une revelation avec le bon nonce", async function () {
    const vote = await commitFor(v1, 1);
    await time.increaseTo(now + 100);

    await expect(voting.connect(v1).revealVote(ELECTION_ID, 1, vote.nonce))
      .to.emit(voting, "Revealed")
      .withArgs(ELECTION_ID, v1.address, 1n);
    expect(await voting.hasRevealed(ELECTION_ID, v1.address)).to.equal(true);
    expect(await voting.revealedCount(ELECTION_ID)).to.equal(1n);
  });

  it("devrait rejeter une revelation avec un mauvais nonce", async function () {
    await commitFor(v1, 0);
    await time.increaseTo(now + 100);
    const wrongNonce = ethers.hexlify(ethers.randomBytes(32));

    await expect(voting.connect(v1).revealVote(ELECTION_ID, 0, wrongNonce))
      .to.be.revertedWith("Bad reveal");
  });

  it("devrait rejeter une revelation anticipee (avant revealStart)", async function () {
    const vote = await commitFor(v1, 0);

    await expect(voting.connect(v1).revealVote(ELECTION_ID, 0, vote.nonce))
      .to.be.revertedWith("Not reveal phase");
  });

  it("devrait rejeter une revelation tardive", async function () {
    const vote = await commitFor(v1, 0);
    await time.increaseTo(now + 200);

    await expect(voting.connect(v1).revealVote(ELECTION_ID, 0, vote.nonce))
      .to.be.revertedWith("Not reveal phase");
  });

  it("devrait rejeter un candidat inexistant", async function () {
    await commitFor(v1, 0);
    await time.increaseTo(now + 100);

    await expect(voting.connect(v1).revealVote(ELECTION_ID, CANDIDATES, ethers.ZeroHash))
      .to.be.revertedWith("Bad candidate");
  });

  it("devrait rejeter une double revelation", async function () {
    const vote = await commitFor(v1, 0);
    await time.increaseTo(now + 100);
    await voting.connect(v1).revealVote(ELECTION_ID, 0, vote.nonce);

    await expect(voting.connect(v1).revealVote(ELECTION_ID, 0, vote.nonce))
      .to.be.revertedWith("Already revealed");
  });

  it("devrait exclure les votes non reveles du resultat (getUnrevealedVotes)", async function () {
    const vote1 = await commitFor(v1, 0);
    const vote2 = await commitFor(v2, 1);
    await commitFor(v3, 2);

    await time.increaseTo(now + 100);
    await voting.connect(v1).revealVote(ELECTION_ID, vote1.candidateId, vote1.nonce);
    await voting.connect(v2).revealVote(ELECTION_ID, vote2.candidateId, vote2.nonce);

    await time.increaseTo(now + 200);
    expect(await voting.getUnrevealedVotes(ELECTION_ID)).to.equal(1n);

    const results = await voting.getResults(ELECTION_ID);
    expect(results[0]).to.equal(1n);
    expect(results[1]).to.equal(1n);
    expect(results[2]).to.equal(0n);
    expect(results[0] + results[1] + results[2]).to.equal(2n);
  });

  it("ne devrait pas retourner les resultats avant revealEnd", async function () {
    await expect(voting.getResults(ELECTION_ID))
      .to.be.revertedWith("Results not available yet");
  });
});
