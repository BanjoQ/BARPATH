# Licences

## BARPATH
Code de l'application (dossiers `js/`, `css/`, `docs/`, `tools/`, `index.html`, `service-worker.js`, `manifest.webmanifest`, `icons/`) :
propriété de son auteur. Choisissez la licence à appliquer au dépôt GitHub (par ex. « All rights reserved » pour un dépôt privé).

## Composants tiers

| Composant | Version | Licence | Emplacement | Usage |
|---|---|---|---|---|
| MediaPipe Pose (`@mediapipe/pose`) — Google LLC | 0.5.1675469404 | Apache License 2.0 | `vendor/mediapipe/pose/` (fichiers non modifiés, texte de licence inclus : `vendor/mediapipe/pose/LICENSE`) | estimation de pose locale (BlazePose, 33 points) |

Modèle BlazePose : Bazarevsky V. et al. (2020), *BlazePose: On-device real-time body pose tracking*, arXiv:2006.10204.

Aucune autre bibliothèque tierce n'est incluse : interface, graphiques, export PDF/ZIP, lecture MP4, suivi de barre,
filtrage et statistiques sont implémentés dans BARPATH.

Outils de développement (non distribués avec l'application, non requis pour l'utiliser) : Python 3, OpenCV, NumPy, SciPy, FFmpeg,
Playwright — utilisés uniquement par `tools/` pour générer les vidéos synthétiques et exécuter les tests.
