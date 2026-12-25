// Tests de securite (scenarios d'attaque)  —  Responsable : Hiba FAHIM
// Lancement : npx hardhat test test/security.test.js

const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-network-helpers");

describe("Securite — scenarios d'attaque", function () {
  const nonce = () => ethers.hexlify(ethers.randomBytes(32));

  async function deploy() {
    const [admin, e1, e2, e3, intrus] = await ethers.getSigners();
    const em = await (await ethers.getContractFactory("ElectionManager")).deploy();
    const Voting = await ethers.getContractFactory("VotingSystem");
    const vs = await Voting.deploy(em.target);

    const now = await time.latest();
    const t = { deadline: now + 100, cs: now + 200, ce: now + 300, rs: now + 400, re: now + 500 };
    for (const id of [1, 2]) {
      await em.createElection("Election " + id, t.deadline, t.cs, t.ce, t.rs, t.re);
      for (const nom of ["A", "B", "C"]) await em.addCandidate(id, nom);
      await em.registerVoters(id, [e1.address, e2.address, e3.address]);
    }
    return { admin, e1, e2, e3, intrus, em, vs, Voting, t };
  }

  // Election 1 : e1 a depose un engagement pour le candidat 0
  async function committed() {
    const f = await deploy();
    const n = nonce();
    const c = await f.vs.computeCommitment(1, f.e1.address, 0, n);
    await time.increaseTo(f.t.cs);
    await f.vs.connect(f.e1).commitVote(1, c);
    return { ...f, n, c };
  }

  it("double vote : un electeur ne peut pas deposer deux engagements", async function () {
    const { vs, e1, c } = await loadFixture(committed);
    await expect(vs.connect(e1).commitVote(1, c)).to.be.revertedWith("Already committed");
  });

  it("double revelation : rejetee et score inchange", async function () {
    const { vs, e1, n, t } = await loadFixture(committed);
    await time.increaseTo(t.rs);
    await vs.connect(e1).revealVote(1, 0, n);
    await expect(vs.connect(e1).revealVote(1, 0, n)).to.be.revertedWith("Already revealed");
    await time.increaseTo(t.re);
    expect(await vs.votesFor(1, 0)).to.equal(1n);
  });

  it("faux electeur : un non-inscrit ne peut pas voter", async function () {
    const { vs, intrus, t } = await loadFixture(deploy);
    await time.increaseTo(t.cs);
    await expect(vs.connect(intrus).commitVote(1, nonce())).to.be.revertedWith("Not registered");
  });

  it("mauvais nonce ou choix modifie : revelation rejetee", async function () {
    const { vs, e1, n, t } = await loadFixture(committed);
    await time.increaseTo(t.rs);
    await expect(vs.connect(e1).revealVote(1, 0, nonce())).to.be.revertedWith("Bad reveal");
    await expect(vs.connect(e1).revealVote(1, 1, n)).to.be.revertedWith("Bad reveal");
  });

  it("candidat inexistant : rejete", async function () {
    const { vs, e1, n, t } = await loadFixture(committed);
    await time.increaseTo(t.rs);
    await expect(vs.connect(e1).revealVote(1, 3, n)).to.be.revertedWith("Bad candidate");
  });

  it("commit hors periode : rejete avant commitStart et a commitEnd", async function () {
    const { vs, e1, t } = await loadFixture(deploy);
    await expect(vs.connect(e1).commitVote(1, nonce())).to.be.revertedWith("Not commit phase");
    await time.increaseTo(t.ce);
    await expect(vs.connect(e1).commitVote(1, nonce())).to.be.revertedWith("Not commit phase");
  });

  it("revelation anticipee / tardive : rejetee hors de la phase Reveal", async function () {
    const { vs, e1, n, t } = await loadFixture(committed);
    await expect(vs.connect(e1).revealVote(1, 0, n)).to.be.revertedWith("Not reveal phase");
    await time.increaseTo(t.re);
    await expect(vs.connect(e1).revealVote(1, 0, n)).to.be.revertedWith("Not reveal phase");
  });

  it("rejeu inter-elections : un commitment ne vaut pas pour une autre election", async function () {
    const { vs, e1, n, c, t } = await loadFixture(committed);
    await vs.connect(e1).commitVote(2, c);
    await time.increaseTo(t.rs);
    await expect(vs.connect(e1).revealVote(2, 0, n)).to.be.revertedWith("Bad reveal");
  });

  it("copie d'un commitment par un autre electeur : revelation rejetee", async function () {
    const { vs, e2, n, c, t } = await loadFixture(committed);
    await vs.connect(e2).commitVote(1, c);
    await time.increaseTo(t.rs);
    await expect(vs.connect(e2).revealVote(1, 0, n)).to.be.revertedWith("Bad reveal");
  });

  it("rejeu inter-contrats : un commitment ne vaut pas sur un autre contrat", async function () {
    const { em, Voting, e1, n, c, t } = await loadFixture(committed);
    const autre = await Voting.deploy(em.target);
    await autre.connect(e1).commitVote(1, c);
    await time.increaseTo(t.rs);
    await expect(autre.connect(e1).revealVote(1, 0, n)).to.be.revertedWith("Bad reveal");
  });

  it("rejeu inter-reseaux : un hash calcule avec un autre chainId est rejete", async function () {
    const { vs, e1, t } = await loadFixture(deploy);
    const n = nonce();
    const faux = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
      ["uint256", "address", "uint256", "address", "uint256", "bytes32"],
      [1n, vs.target, 1, e1.address, 0, n]));
    await time.increaseTo(t.cs);
    await vs.connect(e1).commitVote(1, faux);
    await time.increaseTo(t.rs);
    await expect(vs.connect(e1).revealVote(1, 0, n)).to.be.revertedWith("Bad reveal");
  });

  it("calendrier incoherent : creation rejetee", async function () {
    const { em, t } = await loadFixture(deploy);
    await expect(em.createElection("X", t.deadline, t.ce, t.cs, t.rs, t.re))
      .to.be.revertedWith("Invalid election timeline");
  });

  it("acces : un non-admin ne peut rien administrer", async function () {
    const { em, intrus, t } = await loadFixture(deploy);
    const x = em.connect(intrus);
    await expect(x.createElection("X", t.deadline, t.cs, t.ce, t.rs, t.re)).to.be.revertedWith("Not admin");
    await expect(x.addCandidate(1, "Z")).to.be.revertedWith("Not admin");
    await expect(x.registerVoter(1, intrus.address)).to.be.revertedWith("Not admin");
    await expect(x.registerVoters(1, [intrus.address])).to.be.revertedWith("Not admin");
  });

  it("admin malveillant : aucune modification pendant le Commit", async function () {
    const { em, intrus, t } = await loadFixture(deploy);
    await time.increaseTo(t.cs);
    await expect(em.addCandidate(1, "Z")).to.be.revertedWith("Registration closed");
    await expect(em.registerVoter(1, intrus.address)).to.be.revertedWith("Registration closed");
  });

  it("verrouillage : aucune modification apres registrationDeadline", async function () {
    const { em, intrus, t } = await loadFixture(deploy);
    await time.increaseTo(t.deadline + 1);
    await expect(em.addCandidate(1, "Z")).to.be.revertedWith("Registration closed");
    await expect(em.registerVoter(1, intrus.address)).to.be.revertedWith("Registration closed");
  });

  it("consultation anticipee : resultats bloques avant revealEnd", async function () {
    const { vs, t } = await loadFixture(committed);
    await time.increaseTo(t.rs);
    await expect(vs.getResults(1)).to.be.revertedWith("Results not available yet");
    await expect(vs.votesFor(1, 0)).to.be.revertedWith("Results not available yet");
  });

  it("brute force : un nonce faible permet de retrouver le vote (demonstration)", async function () {
    const { vs, e1 } = await loadFixture(deploy);
    const faible = (i) => ethers.toBeHex(i, 32);
    const cible = await vs.computeCommitment(1, e1.address, 2, faible(42));
    let trouve;
    for (let i = 0; i < 100 && trouve === undefined; i++) {
      for (let cand = 0; cand < 3; cand++) {
        if ((await vs.computeCommitment(1, e1.address, cand, faible(i))) === cible) trouve = cand;
      }
    }
    expect(trouve).to.equal(2);
  });
});
