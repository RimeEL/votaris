# Rapport Slither (version 0.11.6)

Analyse finale : 8 résultats sur 4 contrats, tous de type `timestamp`.

## timestamp (8 résultats, sévérité faible) : accepté
Fonctions : createElection, addCandidate, _registerVoter, getCurrentPhase,
commitVote, revealVote, getResults, votesFor.

Les échéances et les phases du scrutin reposent volontairement sur
block.timestamp. Sur Ethereum en preuve d'enjeu, l'horodatage est lié au
créneau du bloc, donc la marge de manipulation est très limitée.
Les phases doivent durer bien plus que quelques blocs.

## immutable-states : corrigé
La première analyse signalait ElectionManager.admin.
Correction appliquée : address public immutable admin;
