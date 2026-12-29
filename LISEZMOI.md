# GDex

## Mise en ligne (GitHub Pages)
1. Crée un dépôt pour l'application (public si ton compte GitHub est gratuit) et envoie tous ces fichiers à la racine.
2. Settings > Pages > Deploy from a branch > main / root.

## Installation
- iPhone/iPad : Safari > Partager > Sur l'écran d'accueil.
- Mac : Safari > Fichier > Ajouter au Dock.
- Windows : Edge ou Chrome > Installer l'application.

## Import
Notion > base Vidéoludothèque (pleine page) > ... > Exporter > Markdown et CSV. Idem pour DLC.
Si l'archive contient un fichier `_all.csv`, prends celui-là. Puis Réglages > Importer.
Sur iPhone/iPad, importe bien depuis l'application installée (son stockage est séparé de Safari).

## Synchronisation
1. Crée un SECOND dépôt, privé, avec un README (il ne doit pas être vide).
2. GitHub > Settings > Developer settings > Fine-grained tokens : accès à ce seul dépôt, permission Contents en lecture et écriture.
3. Saisis dépôt et jeton dans Réglages sur chaque appareil.
Le jeton reste dans le stockage local de l'appareil. En cas de modification du même jeu sur deux appareils, la plus récente l'emporte.

## Non repris de Notion
Images, icônes et fichiers joints ; la Complétude est conservée sous forme de texte.

## Tes propres logos (facultatif)
Ajoute à la racine du dépôt un dossier `logos` contenant des PNG nommés :
PS1, PS2, PS3, PS4, PS5, PSP, Vita, GB, GBC, GBA, DS, DSi, 3DS, New3DS, N64, GC, Wii, WiiU, NSW, NSW2, 360, PC, iOS, Mobile, PSStore (+ `.png`, majuscules respectées).
Sans image, le pictogramme par défaut s'affiche.
