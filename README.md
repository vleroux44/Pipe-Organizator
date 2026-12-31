# Pipe-Organizator · Flûte à cheminée de Guérande

[Ouvrir Pipe-Organizator en ligne](https://vleroux44.github.io/Pipe-Organizator/) · [Télécharger la version autonome](https://github.com/vleroux44/Pipe-Organizator/raw/refs/heads/main/index.html)

En ligne, utiliser **Partager → Copier le lien** pour transmettre une configuration. Hors ligne, ouvrir **index.html** par double-clic dans Chrome. Tout est intégré, y compris Three.js et le CSV initial. La 3D demande WebGL. Enregistrer chaque variante en JSON puis utiliser **Importer** pour la reprendre. Fermer sans enregistrer perd les modifications. Le PDF fourni illustre le réglage initial.

## Bibliothèque de variantes

Dans **Variantes**, cocher au moins deux fiches et choisir **Comparer la sélection**. Les miniatures partagent une échelle commune à largeur de carte égale. Les effectifs indiquent les tuyaux placés, de l’arrière vers l’avant. Le jeu horizontal est calculé entre les enveloppes réservées. Les mesures physiques et les perçages restent à contrôler.

**Ouvrir** charge le projet dans le plan. **Copier le lien** conserve le lien original. Pour mettre la bibliothèque à jour, ajouter une ligne dans [variantes.csv](./variantes.csv) avec un identifiant unique V suivi de chiffres. Le séparateur est le point-virgule, à éviter dans les champs. Le fichier est public. Relancer `python3 build.py` pour actualiser également la copie hors ligne et les références intégrées au plan.

## Sur téléphone

Ouvrir **Réglages** pour modifier le sommier, puis **Visualisation** pour revenir au plan. Pour éditer un tuyau, toucher le tuyau sur le plan puis **Modifier**, ou ouvrir **Tuyaux** et utiliser le bouton **Modifier** de la ligne. Les mesures acceptent la virgule ou le point. **Appliquer** valide la modification. Enregistrer le projet ou copier son lien pour le retrouver.

## Comparer des implantations

Choisir le sommier, le sens et l’espacement, puis cliquer sur **Répartir automatiquement**. Les trois priorités utilisent les mêmes limites de largeur, profondeur, marges, zones interdites, espacement entre les rangs et maximum par rang. Effacer le maximum pour le laisser libre.

- **Espacements réguliers** cherche aussi le nombre de rangs. Avec les réglages initiaux de 900 × 450 mm, en mode Réparti, on obtient 12, 12, 17 et 32 tuyaux avec des écarts horizontaux de 12,27 à 13,49 mm.
- **Nombre de rangs fixé** conserve le nombre choisi dans Implantation. Avec les cinq rangs initiaux, le calcul propose 10, 10, 12, 17 et 24 tuyaux.
- **Effectifs par rang** vise les nombres saisis dans Régler chaque rang. Si ces effectifs ne conviennent pas, le calcul minimise d’abord la somme des carrés des différences avec la demande, puis régularise les écarts. Le nombre de rangs reste fixé.

Les effectifs correspondent aux places côté ut sur deux sommiers. La dernière note d’un catalogue de taille impaire n’a pas de jumelle. Le calcul conserve les groupes de notes consécutives dans l’ordre choisi et teste les découpages par programmation dynamique. Il ne permute pas librement les notes entre les rangs. Il conserve le plan précédent si aucune solution ne tient.

Pour ajuster automatiquement les écarts, choisir **Réparti**. Le calcul minimise la somme des carrés des suppléments au minimum horizontal demandé. À nombre de rangs fixé et sans rang isolé, cela revient à minimiser la variance des écarts. Un rang isolé est pénalisé du carré de sa largeur libre. Avec Fixe, Proportionnel et Par rang, les écarts demandés restent imposés et le calcul équilibre la largeur inutilisée en la rapportant au nombre d’intervalles. En mode Par rang, tout nouveau rang reprend la valeur horizontale générale.

**Grands aux extrémités** place le plus haut à gauche, le suivant à droite, puis continue vers le milieu. **Grands au centre** inverse la progression. Ce tri porte sur les hauteurs à l’intérieur de chaque rang. Le tri décroissant optionnel intervient avant la constitution des rangs. En mode réuni, les côtés restent groupés. Avec deux sommiers, chaque paire est classée d’après le plus haut des deux tuyaux et les axes restent en miroir.

### Déplacement des rangs et dérogations

Sur le plan 2D, activer **Rang** puis faire glisser un tuyau pour déplacer son rang sur ce sommier. Pour saisir des cotes, utiliser **Placement des rangs → Position X/Y des rangs**. X est un décalage par rapport au placement calculé, Y est la distance absolue depuis le bord avant. Sur deux modules, choisir Ut, Ut♯ ou les deux en miroir. Les tuyaux fixés individuellement restent à leurs coordonnées. **Libérer ce rang** rétablit le calcul automatique.

**Examiner les conflits** permet d’accepter individuellement ou ensemble les chevauchements d’enveloppes, écarts réduits, dépassements des marges et surplombs de zones interdites. Une dérogation apparaît en orange et reste signalée dans les exports. Les conflits non acceptés restent rouges. Une modification des positions ou des dimensions concernées remet la dérogation en question. Les liens et les fichiers JSON conservent les dérogations.

Les enveloppes sont des projections en plan. Le jeu réel dépend des hauteurs, des embases et des pièces saillantes. Vérifier le montage avant perçage. Les axes ou perçages hors plateau, dans une zone interdite ou superposés restent bloquants. Sans diamètre saisi, le contrôle du perçage porte uniquement sur son axe.

### Alignement personnalisé et placement manuel

Dans **Relier deux rangs**, choisir le rang à déplacer puis sa référence, même non adjacente. Par exemple, avec quatre places en R1 et cinq en R3, choisir R1, R3 et Quinconce. Les quatre axes de R1 suivent les milieux des intervalles de R3. Le mode « Sur les mêmes axes » reprend les centres directement. Le décalage en places sélectionne les intervalles voisins et le décalage en mm affine la position. Si les effectifs diffèrent, les places sont centrées, avec prolongement du pas aux extrémités si nécessaire. Sur deux modules, chaque côté utilise ses propres axes, dans le sens inverse côté ut♯.

Dans le **Plan 2D**, activer **Tuyau** et faire glisser un tuyau. Le fond reste déplaçable. Pour une saisie précise, sélectionner le tuyau puis **Position X/Y**, ou ouvrir sa ligne dans **Coordonnées**. Les coordonnées sont absolues dans le sommier, le rang d’origine reste inchangé. Le tuyau fixé, en violet, garde sa position lors des recalculs. Son éventuel vis-à-vis reste indépendant. Les règles suivent les axes de référence par ordre horizontal.

Les positions manuelles priment sur les règles, qui priment sur le placement automatique. La commande **Rétablir la position calculée** libère un tuyau. Le panneau permet aussi de libérer toutes les positions ou de supprimer une règle. Le contrôle final signale les conflits mais ne déplace pas les voisins pour les résoudre. Le minimum affiché correspond au calcul avant ajustements. Les réglages sont inclus dans le lien et le JSON. Changer de catalogue réinitialise ces placements.

### Alignement des extrémités

Dans **Implantation → Géométrie des rangs**, **Aligner les axes aux extrémités** place le premier et le dernier axe de chaque rang à la même distance du bord, soit la marge latérale plus la moitié de la plus grande largeur réservée. Un tuyau isolé reste centré. Les écarts deviennent des minimums. Le rang incomplet est lissé automatiquement et le quinconce décale uniquement les tuyaux intérieurs. Si la place manque, relancer la répartition automatique. L’option est désactivée pour les anciens liens.

### Quinconce et lissage

Dans **Implantation → Géométrie des rangs**, activer **Rangs en quinconce**. Lorsque deux rangs voisins diffèrent d’un tuyau, chaque axe du rang court est à mi-distance des deux axes voisins du rang long, dans les deux sens et sur chaque sommier. Par exemple, les axes 50, 130 et 230 mm donnent 90 et 180 mm. Sur une suite 5–4–5, les deux rangs de cinq partagent leurs axes. Cette règle prime sur l’alignement des extrémités et le lissage. Les écarts saisis servent de minimums. Le décalage manuel ne concerne que les rangs sans voisin à un tuyau près.

Avec deux sommiers, **Lisser le rang incomplet côté ut♯** répartit la place libérée entre les intervalles du rang concerné, y compris en mode fixe. Seul ce rang perd la symétrie exacte. Un tuyau isolé est centré dans la portée du rang. Prévoir au moins deux places côté ut sur ce rang pour avoir un vis-à-vis.

Cliquer sur un tuyau du plan affiche sa fiche. La croix la masque.

## Catalogue, historique et partage

- Le menu à côté de Pipe-Organizator sélectionne un catalogue, ajoute un CSV ou télécharge celui qui est affiché. Les CSV importés restent disponibles dans le stockage local du navigateur si celui-ci l’autorise. Changer de navigateur ou déplacer le HTML peut changer ce stockage. Garder les CSV originaux. Une étoile signale que le catalogue actif diffère de la version enregistrée dans le menu. Exporter le CSV modifié ou enregistrer le projet avant de changer de catalogue.
- **Annuler** (⌘Z ou Ctrl+Z) et **Rétablir** (⌘⇧Z ou Ctrl+Maj+Z) gèrent jusqu’à 100 modifications pendant la session. Une répartition automatique constitue une seule action. Le zoom et les changements de vue ne modifient pas l’historique.
- L’adresse de la page contient les réglages après le symbole #. **Partager** permet de copier le lien complet ou, pour une application locale, le code seul. Un lien file:// pointe vers le fichier de son auteur. Sur une autre machine, ouvrir la même version du HTML, choisir Partager, coller le code ou le lien dans le champ de réception et cliquer sur Appliquer. Si le HTML est hébergé à une adresse web commune, le lien s’ouvre directement.
- Les modifications du catalogue et les données des CSV personnalisés sont incluses dans le lien. Pour le catalogue initial, les codes #o2 transmettent les écarts aux réglages et aux lignes de référence. Pour chaque CSV importé, le lien contient le nom et les données complètes compressées. Un fichier local homonyme reste disponible sous « original local ». Les anciens codes #org1 restent lisibles. Le catalogue initial est intégré au HTML. L’historique, les autres catalogues et la caméra ne sont pas transmis. Pour un lien trop long pour la messagerie, envoyer le projet JSON.

## À l’atelier

1. Choisir le mode, saisir les dimensions de chaque plateau en millimètres. Le premier rang est à l’arrière. X part du bord gauche et Y du bord avant, en regardant les bouches. Les axes sont locaux à chaque plateau.
2. Choisir le nombre de rangs pour répartir les capacités ou saisir un maximum par rang pour recalculer leur nombre. Régler ensuite les capacités individuelles. Un dernier rang incomplet est permis. Le sens serpentin inverse les rangs pairs. Le tri par hauteur classe les paires selon le plus haut des deux en mode séparé. Sur un sommier réuni, les ut et ut♯ sont regroupés aux deux extrémités de chaque rang.
3. L’écart fixe sépare les enveloppes. Le mode réparti distribue la place restante au-delà du minimum. Le pourcentage s’applique à la largeur moyenne de deux voisins. Les enveloppes réservent le plus grand diamètre, les décalages et l’espace du trou saisi. Les deux plateaux partagent les mêmes réservations, avec Do7 seul côté ut.
4. Sous **Zones interdites**, ajouter une bande, indiquer Y au début de la bande depuis l’avant puis sa profondeur. Exemple fictif sur 900 × 450 mm, Y = 225 et profondeur = 25. **Ajuster au minimum** donne 489 mm de profondeur avec les autres réglages initiaux. Les rangs partent de la marge avant et évitent la bande entière, corps compris. Les rectangles sont définis par leur coin avant gauche, largeur et profondeur. En placement manuel, les rectangles signalent les conflits. Le calcul automatique active leur évitement en décalant vers l’arrière chaque rang concerné. Le calcul réserve toute la profondeur du rang à chaque emplacement et ne déplace pas les tuyaux individuellement pour contourner un obstacle. Vérifier leurs positions après redimensionnement. Ut♯ reçoit les rectangles en miroir.
5. Contrôler chaque section hors tout, saillies et oreilles comprises. Mesurer le décalage entre l’axe du pied et le centre du corps (ΔX positif vers la droite, ΔY vers l’arrière). Déterminer le siège et l’enfoncement sur une chute du même matériau. Saisir le diamètre retenu en cliquant sur la ligne dans **Tuyaux**. Recontrôler le plan après modification, les axes peuvent bouger.
6. **Exporter** fournit un tableau CSV de coordonnées, un gabarit SVG par sommier et une impression du plan avec le tableau de cotes. Le PDF est réduit. Pour le SVG imprimer sans ajustement, vérifier les 100 mm et les deux dimensions du plateau. Les croix seules sont des axes. Les décimales donnent la précision du calcul, sans garantir celle des données. Contrôler la distribution du vent, les fixations et les appuis séparément.

## Origine des données

Le CSV UTF-8 utilise le point-virgule et des millimètres. Conserver l’en-tête et 1 à 128 lignes en ordre chromatique. Numéroter les identifiants à partir de 1 et alterner Ut et Ut# en commençant par Ut. Éviter les points-virgules dans les valeurs. Les nombres acceptent une virgule ou un point décimal. Importer le CSV modifié directement dans l’application. Les champs OP et OT restent documentaires. Le diamètre de perçage vide signifie inconnu.

- Bois, Do1 à Si1. L et LP additionnés, P, OP et OT lus en cm. Largeurs ut♯ estimées sur IMG_6738 et 6739, environ 71, 64, 59, 55, 51 et 47 mm. Les vues 6735 et 6740 confirment les changements de forme. La règle sur le cône ne donne pas le diamètre de pose.
- Métal, Do2 à Si3. OC, OB et OP lus en mm, L en cm. Premier Ré♯2 du doublon lu Ré2. Le saut de Mi3 (415) à Fa3 (519) est conservé. La longueur métal est traitée comme hauteur totale pour le rendu, malgré la légende « longueur du corps ». IMG_6741 montre des longueurs avec pied du même ordre. Ce point reste à confirmer.
- Aigus. Estimations visuelles arrondies des corps et longueurs d’après IMG_6737 et 6742 à 6744. Interpolation géométrique entre deux ut♯ voisins pour les notes côté ut, prolongée aux extrémités et séparée au changement de matière. La perspective, les cônes et la position de la règle limitent la précision. Pieds métalliques, cheminées, bouchons des aigus et finitions du rendu sont indicatifs. La 3D ne retranche aucun enfoncement.

## Développement

Le calcul commun se trouve dans layout.js, l’optimiseur dans optimize.js et les projets dans projects.js. Le script python3 catalogue.py régénère et remplace tuyaux.csv depuis la transcription. python3 build.py reconstruit le HTML autonome. Pour les contrôles de géométrie, exécuter tests.js dans la console du navigateur sur le projet initial. Three.js r160 est distribué sous licence MIT (LICENSE-three.txt).


## Publication

GitHub Pages publie la racine de la branche `main`. Après une modification des sources, lancer `python3 build.py` puis inclure le fichier `index.html` reconstruit dans le commit avant le push. Le fichier autonome `index.html` sert directement de page d’accueil. Pour récupérer une ancienne configuration, coller son lien dans **Partager**. Tous les fichiers publiés sont publics.
