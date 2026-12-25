# Modele de menace — Votaris

> Livrable exige : actifs, acteurs, hypotheses de confiance, contre-mesures.
> A completer par Hiba, chaque contre-mesure devant etre justifiee par un test.

## 1. Actifs a proteger
- L'integrite du scrutin (aucun vote valide modifie ou supprime).
- L'unicite du vote (un electeur = un vote).
- Le secret du choix pendant la phase de depot.
- La verifiabilite publique du resultat.

## 2. Acteurs
- **Administrateur** : configure le scrutin, inscrit les electeurs. *Honnete-mais-curieux / potentiellement malveillant.*
- **Electeur inscrit** : depose puis revele. *Peut tenter double vote, rejeu, mauvaise revelation.*
- **Verificateur / observateur** : lit et recalcule, sans privilege.
- **Attaquant externe** : non inscrit, observe la chaine.

## 3. Hypotheses de confiance
- L'administrateur inscrit correctement les electeurs legitimes (hors perimetre on-chain).
- Les electeurs conservent leur nonce en securite.
- La blockchain locale/testnet est disponible et ne reorganise pas les blocs de facon adversariale.

## 4. Menaces -> contre-mesures

| Menace | Contre-mesure | Preuve (test) |
|---|---|---|
| Double vote | `hasCommitted` : un seul depot par electeur/scrutin | `security.test.js` |
| Double revelation | `hasRevealed` | `security.test.js` |
| Rejeu entre elections | `electionId` dans le hash | `security.test.js` |
| Rejeu entre reseaux/contrats | `chainid` + `address(this)` dans le hash | `security.test.js` |
| Modification du commitment | aucun depot multiple autorise | `security.test.js` |
| Mauvais nonce | recalcul + comparaison du hash au Reveal | `security.test.js` |
| Faux electeur | `isRegistered` via IElectionManager | `security.test.js` |
| Candidat inexistant | `candidateExists` | `security.test.js` |
| Vote hors periode | verification des bornes (timestamps) | `security.test.js` |
| Admin malveillant (pendant le Commit) | ajouts bloqués à partir de commitStart | `security.test.js` |
| Ajout après registrationDeadline | corrigé (require registrationDeadline dans addCandidate et _registerVoter) | `security.test.js` |
| Consultation anticipee | `getResults` revert avant `revealEnd` | `security.test.js` |

## 5. Limites a assumer honnetement (rapport)
1. **Commit-Reveal ne garantit PAS l'anonymat apres revelation** : l'adresse de l'electeur
   est liee a son choix au moment du Reveal.
2. Les **adresses des electeurs inscrits sont publiques** on-chain (extension : arbre de Merkle).
3. `block.timestamp` est legerement influencable par le producteur de bloc -> utiliser des
   periodes de phase suffisamment longues ; ne jamais s'en servir comme source d'aleatoire.
4. La blockchain prouve qu'une action autorisee a eu lieu, **pas** que l'electeur n'a pas ete
   contraint ou influence hors chaine.
5. Un vote non revele ne participe pas au resultat final (compte separement).
6. Les **résultats partiels sont calculables pendant le Reveal** : les révélations
   sont des transactions publiques.
7. Un **administrateur malveillant peut inscrire de fausses adresses** qu'il contrôle.
8. Un **nonce sauvegardé dans le navigateur peut être volé** (XSS, poste partagé).

## 6. Faille identifiée par les tests
`registrationDeadline` est enregistrée mais n'est pas vérifiée par `addCandidate`
ni `_registerVoter` : des ajouts restent possibles jusqu'à `commitStart`.
Correction proposée : exiger `block.timestamp < registrationDeadline`
dans les deux fonctions. Statut : corrigée (commit : 3a54f38).