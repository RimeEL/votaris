# Analyse du cout en gas — Votaris

> Livrable exige : analyse du cout en gas des operations principales (dans le rapport 10 pages).
> A completer par Hiba.

## Methode
Le `hardhat-toolbox` inclut `hardhat-gas-reporter`. Pour l'activer, ajouter dans
`hardhat.config.js` :

```js
gasReporter: { enabled: true, currency: "EUR" }
```

puis lancer `npx hardhat test`. Le rapport s'affiche par fonction.

## Operations principales a mesurer

| Operation | Contrat | Gas (a remplir) | Commentaire |
|---|---|---|---|
| `createElection` | ElectionManager | | ecriture struct + evenement |
| `addCandidate` | ElectionManager | | |
| `registerVoter` | ElectionManager | | 1 ecriture par electeur |
| `commitVote` | VotingSystem | | 1 slot (commitment) + flag |
| `revealVote` | VotingSystem | | verif hash + incrementation |
| `getResults` | VotingSystem | | `view` (gratuit en lecture) |

## Points d'analyse attendus
- Cout de l'inscription proportionnel au nombre d'electeurs (scalabilite on-chain).
- Comparaison commit vs reveal.
- Pistes d'optimisation (packing de struct, `calldata`, evenements vs stockage) — a discuter,
  pas forcement a implementer.
