# Votaris — Vote electronique decentralise

DApp de scrutin sur Ethereum fondee sur le mecanisme **Commit-Reveal** : resultats
publiquement verifiables, un electeur = un vote, aucun vote valide modifiable apres
enregistrement.

Mini-projet Blockchain — 3e annee Cybersecurite.

## Equipe & modules

| Membre | Module | Livrable principal | Branche |
|---|---|---|---|
| **Rime EL HABCHI** | Gestion des elections | `contracts/ElectionManager.sol` | `feature/election-management` |
| **Sanaa AJRIR** | Commit-Reveal & comptage | `contracts/VotingSystem.sol` (+ mock) | `feature/commit-reveal` |
| **Aya BOUKNANA** | Frontend Web3 | `frontend/` (React + Ethers.js) | `feature/frontend` |
| **Hiba FAHIM** | Securite, tests, audit | `test/security.test.js`, `docs/` | `feature/security` |

Chacune developpe contre l'interface figee `IElectionManager` (et `MockElectionManager`
pour celles qui n'attendent pas Rime), donc **personne n'est bloquee par le travail d'une autre**.

## Stack
Solidity 0.8.24 · Hardhat · (OpenZeppelin en option) · React · Ethers.js · MetaMask · Slither.

## Installation

```bash
npm install
npx hardhat compile
npx hardhat test
```

Deploiement local :

```bash
npx hardhat node          # terminal 1
npm run deploy:local      # terminal 2
```

## Structure

```
votaris/
├── contracts/
│   ├── interfaces/IElectionManager.sol   # interface FIGEE (complete)
│   ├── ElectionManager.sol               # squelette + TODO (Rime)
│   ├── VotingSystem.sol                  # squelette + TODO (Sanaa)
│   └── mocks/MockElectionManager.sol     # simulateur complet (tests)
├── test/                                 # election / voting / security / integration
├── scripts/deploy.js
├── frontend/                             # placeholder (Aya)
├── docs/                                 # architecture, threat-model, gas-analysis
└── hardhat.config.js
```

## Etat du code
- **Complets** : `IElectionManager`, `MockElectionManager`, les getters de consultation,
  `computeCommitment`, la config Hardhat, le script de deploiement.
- **A implementer (TODO)** : la logique d'ecriture d'`ElectionManager` (create/add/register/
  phase) et le coeur de `VotingSystem` (commitVote/revealVote/getResults), ainsi que les tests.
  Le projet **compile en l'etat** ; les fonctions non implementees `revert("TODO: ...")`.

## Decisions techniques validees
1. Deux contrats, comptage **exclusivement** dans `VotingSystem` (dependance unidirectionnelle).
2. Commitment : `keccak256(abi.encode(chainid, address(this), electionId, voter, candidateId, nonce))`.
3. Nonce = alea **256 bits** (`bytes32`, `crypto.getRandomValues`).
4. Phases pilotees par les dates ; invariant chronologique verifie dans `createElection` :
   `registrationDeadline <= commitStart < commitEnd <= revealStart < revealEnd`.
5. Resultats consultables **uniquement apres `revealEnd`**.

## Securite — a retenir pour le rapport
Commit-Reveal protege le choix pendant le depot mais **ne garantit pas l'anonymat apres
revelation** (adresse liee au vote). Voir `docs/threat-model.md`.

## Livrables attendus (cahier des charges)
Code + instructions · smart contracts + deploiement · tests + resultats · diagrammes
architecture & interactions · analyse des menaces · rapport Slither · rapport 10 pages
(+ analyse gas) · demo 10-15 min.
