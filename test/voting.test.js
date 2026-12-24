// Tests unitaires de VotingSystem  —  Responsable : Sanaa AJRIR
// Montre comment tester VotingSystem de facon INDEPENDANTE, via MockElectionManager,
// sans attendre le vrai ElectionManager de Rime.
// Lancement : npx hardhat test test/voting.test.js

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("VotingSystem (via MockElectionManager)", function () {
  const ELECTION_ID = 1;
  const CANDIDATES = 3;

  let mock, voting;
  let admin, v1, v2, v3;
  let now;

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

  // TODO (Sanaa) — a implementer une fois commitVote / revealVote ecrits :
  //
  //   const nonce = ethers.hexlify(ethers.randomBytes(32));
  //   const commitment = await voting.computeCommitment(ELECTION_ID, v1.address, 0, nonce);
  //   await expect(voting.connect(v1).commitVote(ELECTION_ID, commitment))
  //       .to.emit(voting, "Committed");
  //
  it("devrait accepter un commit d'un electeur inscrit pendant la phase Commit");
  it("devrait rejeter un double commit");
  it("devrait rejeter un commit d'un non-inscrit");
  it("devrait rejeter un commit hors de la phase Commit");
  it("devrait accepter une revelation avec le bon nonce");
  it("devrait rejeter une revelation avec un mauvais nonce");
  it("devrait rejeter une revelation anticipee (avant revealStart)");
  it("devrait exclure les votes non reveles du resultat (getUnrevealedVotes)");
  it("ne devrait pas retourner les resultats avant revealEnd");
});
