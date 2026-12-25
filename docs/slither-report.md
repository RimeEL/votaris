# Rapport Slither (version 0.11.6)

7 résultats sur 4 contrats.

## timestamp (6 résultats, sévérité faible) : accepté
Les phases du scrutin reposent volontairement sur block.timestamp.
Sur Ethereum en preuve d'enjeu, l'horodatage est lié au créneau du bloc,
donc la marge de manipulation est très limitée. Les phases de l'élection
doivent durer bien plus que quelques blocs.

## immutable-states (1 résultat, optimisation) : à corriger
ElectionManager.admin n'est modifié que dans le constructeur.
Correction : address public immutable admin;
