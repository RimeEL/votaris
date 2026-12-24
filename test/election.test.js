// Tests unitaires d'ElectionManager  —  Responsable : Rime EL HABCHI
// Lancement : npx hardhat test test/election.test.js

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ElectionManager", function () {
  let em, admin, other, v1;

  beforeEach(async function () {
    [admin, other, v1] = await ethers.getSigners();
    const EM = await ethers.getContractFactory("ElectionManager");
    em = await EM.deploy();
  });

  it("devrait definir le deployeur comme admin", async function () {
    expect(await em.admin()).to.equal(admin.address);
  });

  // TODO (Rime) — a activer au fur et a mesure de l'implementation :
  it("devrait creer une election avec une timeline valide"); // pending
  it("devrait rejeter une timeline incoherente (phases qui se chevauchent/desordre)");
  it("devrait rejeter la creation par un non-admin");
  it("devrait ajouter des candidats avec des IDs continus a partir de 0");
  it("devrait inscrire un electeur pendant la phase d'inscription");
  it("devrait verrouiller candidats et inscriptions apres la phase d'inscription");
  it("devrait retourner la bonne phase selon block.timestamp");
});
