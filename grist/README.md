# Atelier partagé sur GitHub Pages

Le navigateur appelle directement le webhook POST de n8n. Grist reste privé. Les lecteurs disposent des variantes du CSV et les rédacteurs accèdent aussi aux plans et aux commentaires Grist. Aucune opération de suppression n’est proposée par le workflow.

## Installation

1. Créer un nouveau workflow à partir de `Pipe-Organizator.json`. Garder l’ancien workflow pendant la validation. Le chemin du nouveau webhook est `pipe-organizator-equipe`.
2. Dans **Atelier**, choisir **Header Auth** et créer un identifiant dédié. Le champ **Name** doit contenir `X-Pipe-Code`. Dans **Value**, coller le code aléatoire de l’équipe, sans préfixe. Ne jamais utiliser ici le secret de l’ancien webhook, une clé Grist ou un code administrateur.
3. Vérifier les identifiants des quatre requêtes HTTP **Configurations**, **Commentaires**, **Historique** et **Enregistrer**. Sélectionner l’identifiant Grist déjà utilisé dans n8n. L’export du dépôt omet les références personnelles.
4. Vérifier l’origine autorisée `https://vleroux44.github.io` et l’URL de production définie dans `team.js`. Désactiver l’enregistrement des données d’exécution, y compris les tests manuels. Les en-têtes contiennent le code partagé. Ne pas partager les captures ou épingler de requêtes.
5. Publier, puis vérifier depuis GitHub Pages la connexion, les sept originaux, la création d’une copie et l’historique. Une fois la migration validée, dépublier l’ancien workflow `pipe-organizator-grist`. Ne pas supprimer le document Grist.

## Gestion des accès

Pour changer le code de toute l’équipe, modifier uniquement la valeur de l’identifiant **X-Pipe-Code** dans n8n. Le code est vérifié à chaque requête. La signature est déclarative. Le navigateur mémorise le code dans le stockage de session de l’onglet. Cliquer sur **Déconnexion** sur les appareils partagés.

Dans Grist, les tables Configurations, Historique et Commentaires sont reliées par le texte Reference. Pour supprimer une variante et ses données, filtrer les trois tables sur sa référence exacte et supprimer les lignes correspondantes. Les originaux du CSV restent disponibles publiquement. Une mise à jour vérifie Revision mais deux écritures simultanées peuvent se croiser.

## Développement

Exécuter `python3 grist/build.py` pour reconstruire le workflow sans identifiants. Deux chemins facultatifs permettent de lire un export existant puis de produire une copie personnalisée hors dépôt, avec les références Grist. Exécuter `node --test grist/test.mjs` pour tester les actions localement. Les tests simulent Grist et le nœud Code.
