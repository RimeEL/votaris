// Tests unitaires d'ElectionManager  —  Responsable : Rime EL HABCHI
// Lancement : npx hardhat test test/election.test.js

const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

const Phase = { None: 0n, Registration: 1n, Commit: 2n, Reveal: 3n, Closed: 4n };

describe("ElectionManager", function () {
  let em, admin, other, v1;
  let regDeadline, commitStart, commitEnd, revealStart, revealEnd;

  async function buildTimeline() {
    const now = await time.latest();
    regDeadline = now + 100;
    commitStart = now + 100; // registrationDeadline <= commitStart (egalite OK)
    commitEnd = now + 200;
    revealStart = now + 200; // commitEnd == revealStart (pas de zone grise)
    revealEnd = now + 300;
  }

  async function createDefaultElection(signer = admin) {
    return em
      .connect(signer)
      .createElection("Election BDE", regDeadline, commitStart, commitEnd, revealStart, revealEnd);
  }

  beforeEach(async function () {
    [admin, other, v1] = await ethers.getSigners();
    const EM = await ethers.getContractFactory("ElectionManager");
    em = await EM.deploy();
    await buildTimeline();
  });

  it("devrait definir le deployeur comme admin", async function () {
    expect(await em.admin()).to.equal(admin.address);
  });

  it("devrait creer une election avec une timeline valide", async function () {
    await expect(createDefaultElection())
      .to.emit(em, "ElectionCreated")
      .withArgs(1n, "Election BDE");

    expect(await em.electionCount()).to.equal(1n);
    expect(await em.electionExists(1)).to.equal(true);
    expect(await em.electionExists(2)).to.equal(false);
    expect(await em.getCurrentPhase(1)).to.equal(Phase.Registration);
    expect(await em.commitStart(1)).to.equal(commitStart);
    expect(await em.commitEnd(1)).to.equal(commitEnd);
    expect(await em.revealStart(1)).to.equal(revealStart);
    expect(await em.revealEnd(1)).to.equal(revealEnd);
  });

  it("devrait rejeter une timeline incoherente (phases qui se chevauchent/desordre)", async function () {
    // commitEnd <= commitStart
    await expect(
      em.createElection("X", regDeadline, commitStart, commitStart, revealStart, revealEnd)
    ).to.be.revertedWith("Invalid election timeline");
    // registrationDeadline > commitStart
    await expect(
      em.createElection("X", commitStart + 1, commitStart, commitEnd, revealStart, revealEnd)
    ).to.be.revertedWith("Invalid election timeline");
    // revealStart < commitEnd
    await expect(
      em.createElection("X", regDeadline, commitStart, commitEnd, commitEnd - 1, revealEnd)
    ).to.be.revertedWith("Invalid election timeline");
    // revealEnd <= revealStart
    await expect(
      em.createElection("X", regDeadline, commitStart, commitEnd, revealStart, revealStart)
    ).to.be.revertedWith("Invalid election timeline");
  });

  it("devrait rejeter une deadline d'inscription deja passee", async function () {
    const now = await time.latest();
    await expect(
      em.createElection("X", now, commitStart, commitEnd, revealStart, revealEnd)
    ).to.be.revertedWith("Deadline must be future");
  });

  it("devrait rejeter la creation par un non-admin", async function () {
    await expect(createDefaultElection(other)).to.be.revertedWith("Not admin");
  });

  it("devrait ajouter des candidats avec des IDs continus a partir de 0", async function () {
    await createDefaultElection();

    await expect(em.addCandidate(1, "Alice"))
      .to.emit(em, "CandidateAdded")
      .withArgs(1n, 0n, "Alice");
    await em.addCandidate(1, "Bob");
    await em.addCandidate(1, "Carol");

    expect(await em.candidateCount(1)).to.equal(3n);
    for (let i = 0; i < 3; i++) {
      expect(await em.candidateExists(1, i)).to.equal(true);
    }
    expect(await em.candidateExists(1, 3)).to.equal(false);

    const [id0, name0] = await em.getCandidate(1, 0);
    expect(id0).to.equal(0n);
    expect(name0).to.equal("Alice");
    const [id2, name2] = await em.getCandidate(1, 2);
    expect(id2).to.equal(2n);
    expect(name2).to.equal("Carol");

    await expect(em.addCandidate(99, "Ghost")).to.be.revertedWith("No election");
    await expect(em.connect(other).addCandidate(1, "Eve")).to.be.revertedWith("Not admin");
  });

  it("devrait inscrire un electeur pendant la phase d'inscription", async function () {
    await createDefaultElection();

    expect(await em.isRegistered(1, v1.address)).to.equal(false);
    await expect(em.registerVoter(1, v1.address))
      .to.emit(em, "VoterRegistered")
      .withArgs(1n, v1.address);
    expect(await em.isRegistered(1, v1.address)).to.equal(true);
    expect(await em.isRegistered(1, other.address)).to.equal(false);

    await expect(em.registerVoter(1, ethers.ZeroAddress)).to.be.revertedWith("Zero voter");
    await expect(em.registerVoter(99, v1.address)).to.be.revertedWith("No election");
    await expect(em.connect(other).registerVoter(1, other.address)).to.be.revertedWith(
      "Not admin"
    );

    // Inscription groupee
    await em.registerVoters(1, [other.address, admin.address]);
    expect(await em.isRegistered(1, other.address)).to.equal(true);
    expect(await em.isRegistered(1, admin.address)).to.equal(true);
  });

  it("devrait verrouiller candidats et inscriptions apres la phase d'inscription", async function () {
    await createDefaultElection();
    await time.increaseTo(commitStart);

    await expect(em.addCandidate(1, "Late")).to.be.revertedWith("Registration closed");
    await expect(em.registerVoter(1, v1.address)).to.be.revertedWith("Registration closed");
    await expect(em.registerVoters(1, [v1.address])).to.be.revertedWith("Registration closed");
  });

  it("devrait retourner la bonne phase selon block.timestamp", async function () {
    expect(await em.getCurrentPhase(1)).to.equal(Phase.None);

    await createDefaultElection();
    expect(await em.getCurrentPhase(1)).to.equal(Phase.Registration);

    await time.increaseTo(commitStart);
    expect(await em.getCurrentPhase(1)).to.equal(Phase.Commit);

    await time.increaseTo(revealStart);
    expect(await em.getCurrentPhase(1)).to.equal(Phase.Reveal);

    await time.increaseTo(revealEnd);
    expect(await em.getCurrentPhase(1)).to.equal(Phase.Closed);
  });
});
