# Atelier partagé sur GitHub Pages

Le navigateur appelle directement le webhook POST de n8n. Grist reste privé. Les lecteurs disposent des variantes du CSV et les rédacteurs accèdent aussi aux plans et aux commentaires Grist. Aucune opération de suppression n’est proposée par le workflow.

## Installation

1. Dans le document Grist existant, importer Utilisateurs.csv comme nouvelle table **Utilisateurs**. Vérifier les identifiants internes Prenom et Empreinte (texte), Actif et Partage (cases à cocher). Conserver le document privé.
2. Remplacer le workflow précédent par la version Utilisateurs. Un seul workflow publié doit occuper le chemin POST `pipe-organizator-equipe`. Pour éviter de perdre les réglages, importer dans un nouveau workflow, dépublier l’ancien puis publier le nouveau.
3. Vérifier que les cinq requêtes HTTP utilisent le même identifiant Grist. Le webhook Atelier utilise **Authentication → None**. La branche Contrôle vérifie le code avant la lecture des plans. Ne jamais retirer cette étape. Ne pas conserver les données d’exécution, y compris les tests manuels, ni partager les en-têtes.
4. Vérifier que les requêtes sans code sont refusées et que les sept variantes sont lisibles avec le code partagé. Le webhook reçoit le code via X-Pipe-Code. Le nœud Empreinte calcule le SHA-256 en hexadécimal. Seule une correspondance unique et active permet l’accès. Les requêtes non authentifiées sollicitent la table Utilisateurs. Prévoir une limite de débit sur l’hébergement en cas de trafic important.

## Gestion des accès

Ouvrir [le générateur](Generateur.html) localement et saisir le code de son choix ou cliquer sur **Générer automatiquement**. L’empreinte est calculée au fil de la saisie. Les espaces de début et de fin sont conservés. Seule l’empreinte va dans Grist. Ne pas utiliser de mot de passe court ou personnel. Pour renouveler un accès, remplacer son empreinte. Décocher Actif bloque les prochaines requêtes. Le code reste dans le stockage de session de l’onglet jusqu’à la déconnexion.

Pour un accès personnel, laisser Partage décoché. Le prénom Grist est alors utilisé pour signer les enregistrements et les commentaires. Pour un code commun, cocher Partage afin de laisser chaque membre signer. Les suppressions se font uniquement dans Grist, en vérifiant les lignes liées dans Commentaires et Historique.

Les codes historiques de 24 à 128 caractères ASCII alphanumériques, tirets et tirets bas restent inchangés. Pour les autres saisies, le générateur et l’application utilisent la même fonction de conversion avant le calcul de l’empreinte. Utiliser uniquement le générateur pour produire celle-ci. Le navigateur conserve dans l’onglet la valeur transmise au webhook, qui donne accès à l’atelier.

## Développement

Exécuter `python3 grist/build.py` pour reconstruire le workflow sans identifiants. Deux chemins facultatifs permettent de lire un export existant puis de produire une copie personnalisée hors dépôt, avec les références Grist. Exécuter `node --test grist/test.mjs` pour tester les actions localement. Les tests simulent Grist et le nœud Code.
