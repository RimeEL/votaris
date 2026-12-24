// Tests d'integration  —  Responsable : Hiba FAHIM (avec Rime & Sanaa)
// Branche le VRAI ElectionManager au VRAI VotingSystem et deroule un scrutin complet.
// Lancement : npx hardhat test test/integration.test.js

const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("Integration — ElectionManager + VotingSystem", function () {
  let em, voting;
  let admin, v1, v2, v3;

  beforeEach(async function () {
    [admin, v1, v2, v3] = await ethers.getSigners();

    const EM = await ethers.getContractFactory("ElectionManager");
    em = await EM.deploy();

    const VS = await ethers.getContractFactory("VotingSystem");
    voting = await VS.deploy(await em.getAddress());
  });

  // TODO (equipe) — scenario complet attendu en demonstration :
  //  1. admin.createElection(...)
  //  2. addCandidate x3, registerVoter(v1..v3)
  //  3. avancer le temps jusqu'a la phase Commit (time.increaseTo)
  //  4. v1..v3 commitVote(...)
  //  5. avancer jusqu'a la phase Reveal
  //  6. v1, v2 revealVote(...) ; v3 ne revele pas
  //  7. avancer apres revealEnd
  //  8. getResults => [1, 1, 0] et getUnrevealedVotes => 1
  //  9. le verificateur (other) recalcule le resultat sans privilege
  it("devrait derouler un scrutin complet de bout en bout");
  it("devrait exposer les resultats seulement apres revealEnd");
  it("devrait permettre a un verificateur de recalculer le resultat");
});
