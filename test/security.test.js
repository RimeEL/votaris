// Tests de securite (scenarios d'attaque)  —  Responsable : Hiba FAHIM
// Ces tests reprennent les scenarios exiges par le cahier des charges + le modele de menace.
// Lancement : npx hardhat test test/security.test.js

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Securite — scenarios d'attaque", function () {
  // Hiba peut utiliser soit MockElectionManager, soit les vrais contrats une fois prets.

  // TODO (Hiba) — chaque "it" doit prouver qu'une attaque est REJETEE :
  it("double vote : un electeur ne peut pas deposer deux engagements");
  it("double revelation : un electeur ne peut pas reveler deux fois");
  it("faux electeur : un non-inscrit ne peut pas voter");
  it("mauvais nonce : une revelation avec un nonce errone est rejetee");
  it("candidat inexistant : impossible de voter pour un candidat hors liste");
  it("revelation anticipee / tardive : rejetee hors de la phase Reveal");
  it("rejeu inter-elections : un commitment d'une election ne vaut pas pour une autre");
  it("rejeu inter-contrats/reseaux : chainid + address(this) dans le hash");
  it("admin malveillant : pas de modification des candidats apres l'inscription");
  it("consultation anticipee : getResults revert avant revealEnd");

  // Test pedagogique : montrer POURQUOI un nonce faible est dangereux (brute force).
  it("brute force : un nonce a faible entropie permet de retrouver le vote (demonstration)");
});
