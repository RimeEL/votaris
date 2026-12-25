# Analyse du gas

Solidity 0.8.24, optimiseur activé (200 runs), réseau local Hardhat.
Valeurs moyennes mesurées sur la suite de tests.

| Opération | Payée par | Gas moyen |
|---|---|---|
| Déploiement ElectionManager | Admin | 910 590 |
| Déploiement VotingSystem | Admin | 918 691 |
| createElection | Admin | 202 232 |
| addCandidate | Admin | 80 703 |
| registerVoter | Admin | 52 582 |
| registerVoters (lot) | Admin | 101 213 |
| commitVote | Électeur | 102 137 |
| revealVote | Électeur | 104 370 |

## Scrutin type (3 candidats, 3 électeurs, hors déploiement)

| Étape | Gas estimé |
|---|---|
| Création | 202 232 |
| 3 candidats | 242 109 |
| Inscription groupée | 101 213 |
| 3 commits | 306 411 |
| 3 révélations | 313 110 |
| **Total** | **1 165 075** |

## Observations
- Voter coûte environ 206 500 gas par électeur (commit + reveal).
- L'inscription groupée est moins chère par électeur que des
  inscriptions individuelles.
- Le premier commit et la première révélation coûtent environ
  17 000 gas de plus, car un compteur passe de zéro à une valeur non nulle.
- getResults est une lecture : gratuite lorsqu'elle est appelée hors transaction.
- Le coût des votes croît linéairement avec le nombre d'électeurs
  (environ 10,3 millions de gas pour 50 votants, par extrapolation).
