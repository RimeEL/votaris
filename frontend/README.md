# Frontend — Votaris  (Responsable : Aya BOUKNANA)

Ce dossier est volontairement laisse en **placeholder** : Aya choisit et initialise l'app
React (ex. `npm create vite@latest frontend -- --template react`) puis installe `ethers`.

## Trois espaces a developper

### Espace administrateur
- Creer une election (`createElection`)
- Ajouter les candidats (`addCandidate`)
- Inscrire les electeurs (`registerVoter`)
- Consulter le statut / la phase (`getCurrentPhase`)

### Espace electeur
- Lister les elections, selectionner un candidat
- **Generer un nonce de 256 bits** (voir ci-dessous)
- Calculer le commitment et le deposer (`commitVote`)
- Sauvegarder (candidat + nonce) puis reveler (`revealVote`)

### Espace verificateur
- Consulter candidats et resultats (apres `revealEnd`, via `getResults`)
- Lire les evenements `Committed` / `Revealed` pour recalculer independamment

## Fonctions a appeler
- Lecture election / candidats / phases : **ElectionManager** (+ `getCandidate`)
- Commit / Reveal / resultats : **VotingSystem**
- Adresses des contrats : sortie de `scripts/deploy.js`

## Generation du nonce (OBLIGATOIRE : 256 bits, CSPRNG)

```js
function generateNonce() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return "0x" + Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}
```

## Calcul du commitment (doit correspondre EXACTEMENT au contrat)

```js
import { ethers } from "ethers";

function computeCommitment(chainId, votingSystemAddress, electionId, voter, candidateId, nonce) {
  return ethers.keccak256(
    ethers.AbiCoder.defaultAbiCoder().encode(
      ["uint256", "address", "uint256", "address", "uint256", "bytes32"],
      [chainId, votingSystemAddress, electionId, voter, candidateId, nonce]
    )
  );
}
```

> Astuce : pour verifier, comparer avec la fonction `computeCommitment` du contrat
> `VotingSystem` (meme ordre de champs). Le nonce ne doit JAMAIS etre envoye au moment du
> commit. Prevoir une sauvegarde locale (candidat + nonce) sinon l'electeur ne pourra plus
> reveler.
