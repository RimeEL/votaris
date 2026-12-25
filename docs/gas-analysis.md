# Analyse du gas

Solidity 0.8.24, optimiseur activé (200 runs), réseau local Hardhat.
Valeurs moyennes mesurées sur la suite de tests après correctif.

| Opération | Payée par | Gas moyen |
|---|---|---|
| Déploiement ElectionManager | Admin | 931 821 |
| Déploiement VotingSystem | Admin | 918 689 |
| createElection | Admin | 200 453 |
| addCandidate | Admin | 80 773 |
| registerVoter | Admin | 52 676 |
| registerVoters (lot) | Admin | 101 869 |
| commitVote | Électeur | 100 875 |
| revealVote | Électeur | 102 960 |

## Scrutin type (3 candidats, 3 électeurs, hors déploiement)

| Étape | Gas estimé |
|---|---|
| Création | 200 453 |
| 3 candidats | 242 319 |
| Inscription groupée | 101 869 |
| 3 commits | 302 625 |
| 3 révélations | 308 880 |
| **Total** | **1 156 146** |

## Observations
- Voter coûte environ 203 835 gas par électeur (commit + reveal).
- L'inscription groupée est moins chère par électeur que des
  inscriptions individuelles.
- Le premier commit et la première révélation coûtent environ
  17 000 gas de plus, car un compteur passe de zéro à une valeur non nulle.
- getResults est une lecture : gratuite lorsqu'elle est appelée hors transaction.
- Le coût des votes croît linéairement avec le nombre d'électeurs
  (environ 10,2 millions de gas pour 50 votants, par extrapolation).
