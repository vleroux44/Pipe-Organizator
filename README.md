# Organizator · Flûte à cheminée de Guérande

Ouvrir **Organizator.html** par double-clic dans Chrome. Tout est intégré, y compris Three.js et le CSV initial. La 3D demande WebGL. Enregistrer chaque variante en JSON puis utiliser **Importer** pour la reprendre. Fermer sans enregistrer perd les modifications. Le PDF fourni illustre le réglage initial.

## À l’atelier

1. Choisir le mode, saisir les dimensions de chaque plateau en millimètres. Le premier rang est à l’arrière. X part du bord gauche et Y du bord avant, en regardant les bouches. Les axes sont locaux à chaque plateau.
2. Choisir le nombre de rangs pour répartir les capacités ou saisir un maximum par rang pour recalculer leur nombre. Régler ensuite les capacités individuelles. Un dernier rang incomplet est permis. Le sens serpentin inverse les rangs pairs. Le tri par hauteur classe les paires selon le plus haut des deux en mode séparé. Sur un sommier réuni, les ut et ut♯ sont regroupés aux deux extrémités de chaque rang.
3. L’écart fixe sépare les enveloppes. Le mode réparti distribue la place restante au-delà du minimum. Le pourcentage s’applique à la largeur moyenne de deux voisins. Les enveloppes réservent le plus grand diamètre, les décalages et l’espace du trou saisi. Les deux plateaux partagent les mêmes réservations, avec Do7 seul côté ut.
4. Sous **Zones interdites**, ajouter une bande, indiquer Y au début de la bande depuis l’avant puis sa profondeur. Exemple fictif sur 900 × 450 mm, Y = 225 et profondeur = 25. **Ajuster au minimum** donne 489 mm de profondeur avec les autres réglages initiaux. Les rangs partent de la marge avant et évitent la bande entière, corps compris. Les rectangles sont définis par leur coin avant gauche, largeur et profondeur. Ils signalent les conflits sans déplacer les rangs. Vérifier leurs positions après redimensionnement. Ut♯ reçoit les rectangles en miroir.
5. Contrôler chaque section hors tout, saillies et oreilles comprises. Mesurer le décalage entre l’axe du pied et le centre du corps (ΔX positif vers la droite, ΔY vers l’arrière). Déterminer le siège et l’enfoncement sur une chute du même matériau. Saisir le diamètre retenu en cliquant sur la ligne dans **Tuyaux**. Recontrôler le plan après modification, les axes peuvent bouger.
6. **Exporter** fournit un tableau CSV de coordonnées, un gabarit SVG par sommier et une impression du plan avec le tableau de cotes. Le PDF est réduit. Pour le SVG imprimer sans ajustement, vérifier les 100 mm et les deux dimensions du plateau. Les croix seules sont des axes. Les décimales donnent la précision du calcul, sans garantir celle des données. Contrôler la distribution du vent, les fixations et les appuis séparément.

## Origine des données

Le CSV UTF-8 utilise le point-virgule et des millimètres. Conserver l’en-tête et les lignes en ordre chromatique. Importer le CSV modifié directement dans l’application. Les champs OP et OT restent documentaires. Le diamètre de perçage vide signifie inconnu.

- Bois, Do1 à Si1. L et LP additionnés, P, OP et OT lus en cm. Largeurs ut♯ estimées sur IMG_6738 et 6739, environ 71, 64, 59, 55, 51 et 47 mm. Les vues 6735 et 6740 confirment les changements de forme. La règle sur le cône ne donne pas le diamètre de pose.
- Métal, Do2 à Si3. OC, OB et OP lus en mm, L en cm. Premier Ré♯2 du doublon lu Ré2. Le saut de Mi3 (415) à Fa3 (519) est conservé. La longueur métal est traitée comme hauteur totale pour le rendu, malgré la légende « longueur du corps ». IMG_6741 montre des longueurs avec pied du même ordre. Ce point reste à confirmer.
- Aigus. Estimations visuelles arrondies des corps et longueurs d’après IMG_6737 et 6742 à 6744. Interpolation géométrique entre deux ut♯ voisins pour les notes côté ut, prolongée aux extrémités et séparée au changement de matière. La perspective, les cônes et la position de la règle limitent la précision. Pieds métalliques, cheminées, bouchons des aigus et finitions du rendu sont indicatifs. La 3D ne retranche aucun enfoncement.

## Développement

Le calcul commun se trouve dans layout.js. Le script python3 catalogue.py régénère et remplace tuyaux.csv depuis la transcription. python3 build.py reconstruit le HTML autonome. Pour les contrôles de géométrie, exécuter tests.js dans la console du navigateur sur le projet initial. Three.js r160 est distribué sous licence MIT (LICENSE-three.txt).
