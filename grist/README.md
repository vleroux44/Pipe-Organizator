# Essai Grist de Pipe-Organizator

Le document Grist reste privé. Le serveur de l’atelier conserve les sessions et vérifie les codes. Le workflow reçoit le rôle vérifié du serveur. Aucun secret ne doit être ajouté au JSON. La version GitHub Pages seule ne fournit pas de serveur.

## Installation

1. Vérifier les identifiants internes des tables et colonnes dans Grist après import. Les colonnes Date peuvent être de type Texte pour conserver les horodatages ISO.
   - Configurations — Reference, Nom, Description, Statut, Date, Configuration, Auteur, Revision (entier)
   - Commentaires — Reference, Auteur, Date, Commentaire
   - Historique — Reference, Revision (entier), Configuration, Auteur, Date

   Créer Commentaires si la feuille vide a été ignorée. Reference contient du texte. Configuration commence par #.
2. Dans n8n, importer Pipe-Organizator.json dans un nouveau workflow privé. Garder le workflow inactif pendant le paramétrage.
3. Créer un identifiant Header Auth pour les quatre requêtes HTTP Configurations, Commentaires, Historique et Enregistrer. Saisir Authorization comme nom et Bearer suivi d’une espace et de la clé API Grist comme valeur. Privilégier un compte limité au document de test.
4. Créer un deuxième identifiant Header Auth pour le déclencheur Atelier. Utiliser X-Atelier et un secret aléatoire indépendant de 32 octets minimum. Ce secret donne accès aux opérations administrateur. Ne jamais le communiquer aux utilisateurs. Vérifier que les exécutions ne sont pas enregistrées et que le workflow reste privé.
5. Vérifier que l’adresse de production du webhook correspond à celle de server.mjs. Publier le workflow puis configurer le même secret dans GRIST_WEBHOOK_TOKEN sur le serveur de test uniquement. Cela bascule les données de l’atelier vers Grist. Sans ce secret le serveur continue à utiliser D1. Les anciennes données de D1 ne sont pas transférées.

## Contrôles

Après connexion, vérifier V01 à V07, créer une copie, commenter, modifier et vérifier l’historique puis supprimer la copie en admin. Ne pas modifier les originaux. Les lectures des trois tables précèdent le contrôle de révision. Deux écritures strictement simultanées restent possibles. Éviter les modifications simultanées d’une même fiche pendant l’essai.

Régénérer le workflow avec python3 grist/build.py. Exécuter node --test grist/test.mjs server.test.mjs avec Node 22.16 ou ultérieur. Les tests simulent Grist et le nœud Code sans accès au service.
