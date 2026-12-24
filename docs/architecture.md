# Architecture — Votaris

## Vue d'ensemble

Vote electronique decentralise fonde sur le mecanisme **Commit-Reveal**. Deux smart
contracts avec une separation stricte des responsabilites, communiquant via une seule
interface figee.

```
            Frontend React (MetaMask + Ethers.js)  — Aya
                               |
             +-----------------+-----------------+
             |                                   |
   ElectionManager.sol  <---- IElectionManager ---- VotingSystem.sol
        (Rime)               (lecture seule)           (Sanaa)
   - elections                                     - commitments
   - candidats (id, nom)                           - reveal + verif nonce
   - inscriptions                                  - comptage des votes
   - phases / dates                                - resultats (apres revealEnd)
        |                                               |
        +------------------ Hardhat local --------------+
                     (stockage + evenements)

                 Tests & audit (Slither, gas) — Hiba
```

## Decision d'architecture cle

Le **comptage appartient exclusivement a `VotingSystem`**. `ElectionManager` ne contient
aucun `voteCount`. Consequence : la dependance est **unidirectionnelle** — `VotingSystem`
ne fait que *lire* `ElectionManager` via `IElectionManager`, sans jamais y ecrire. Aucune
permission d'ecriture inter-contrats n'est donc necessaire (surface d'attaque reduite).

## Interface figee : `IElectionManager`

| Fonction | Retour | Utilite |
|---|---|---|
| `electionExists(id)` | `bool` | existence d'une election |
| `isRegistered(id, voter)` | `bool` | inscription d'un electeur |
| `candidateExists(id, candId)` | `bool` | existence d'un candidat |
| `candidateCount(id)` | `uint256` | nb de candidats (IDs continus 0..n-1) |
| `commitStart/commitEnd(id)` | `uint256` | bornes de la phase Commit |
| `revealStart/revealEnd(id)` | `uint256` | bornes de la phase Reveal |

## Developpement independant

`MockElectionManager` implemente la meme interface avec des donnees configurables. Sanaa,
Aya et Hiba travaillent dessus sans attendre Rime. A l'integration, on remplace l'adresse
du mock par celle du vrai `ElectionManager` (voir `scripts/deploy.js`).

## Diagramme des interactions (a produire)

> Livrable exige : diagramme d'architecture **et** diagramme des interactions (sequence
> commit -> reveal -> resultats). A dessiner (ex. Mermaid / draw.io) et a inserer ici et
> dans le rapport.
