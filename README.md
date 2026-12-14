# BARPATH — Weightlifting Performance Studio & Motion Intelligence

**Precision. Progression. Performance.**

Application web (PWA) de planification, de coaching et d'**analyse vidéo biomécanique** en haltérophilie.
Elle fonctionne entièrement dans le navigateur, **hors connexion** une fois installée, sur iPhone (Safari),
Google Pixel / Android (Chrome) et ordinateur. Aucune donnée n'est envoyée sur un serveur.

## Ce que fait l'application

**Performance Studio** (programme « Road to 145 kg ») : macrocycle 14/12/2026 → 13/02/2027, planification,
saisie des séances, charges du jour, PR, readiness, analyses, centre de compétition, Export Studio (12 modèles).

**Analyse vidéo (onglet « Vidéo »)** : choisir une vidéo → vérifier le disque → l'analyse se dessine en direct pendant la lecture → note globale /100 avec les critères, la correction prioritaire et le revisionnage annoté.

**Outils avancés** :

| Module | Contenu |
|---|---|
| **Video Center** | bibliothèque (filtres, tri, collections, statuts), Import Studio en 3 modes (vidéo liée à une série, analyse libre, import historique en lot avec éditeur de métadonnées en masse), file d'analyse (batch), guide de capture, capacités de l'appareil |
| **Motion Analysis** | calibration (disque 450 mm détecté automatiquement ou placé, distance de référence, verticale, zone athlète), traitement local avec progression réelle et annulation/reprise, lecteur avec superpositions (trajectoire par phase, squelette, angles, vecteur vitesse, verticale, référence fantôme), mesures en direct, timeline des phases, ralenti ×0,1 → ×2, image par image, boucles, zoom avec suivi de barre, graphiques, checklist, rapport du coach, révision (événements, correction manuelle, validation) |
| **Comparison Lab** | 2 à 4 analyses synchronisées sur un événement, trajectoires superposées, vitesses alignées, tableau des écarts, export avant/après |
| **Athlete Intelligence** | maturité (5 niveaux), matrice de couverture, recommandations issues des données réelles, initialisation en 10 étapes, référentiels (historique / actuel / performance / compétition) et cibles du coach, mémoire « Ce que BARPATH sait de l'athlète », patterns statistiques, efficacité des corrections et des consignes, progression, compétition, assistant analytique local |

Moteurs : pose **MediaPipe Pose (BlazePose, 33 points)** exécuté localement · suivi du disque par corrélation
normalisée sub-pixel · décodage **WebCodecs** · filtrage polynomial local sur timestamps réels · 60 métriques
avec niveau de confiance · Motion Quality Score / Data Quality Score / couverture · base de connaissances à
sources vérifiées · coach analytique local (pas de modèle de langage, pas de clé d'API).

## Démarrage rapide (GitHub Pages)

1. Créez un dépôt GitHub (par ex. `barpath`) et déposez **tout le contenu de ce dossier** à la racine.
2. *Settings › Pages › Build and deployment* : *Deploy from a branch*, branche `main`, dossier `/ (root)`.
3. Ouvrez `https://<votre-compte>.github.io/barpath/` sur l'iPhone ou le Pixel.
4. Installez : iPhone (Safari) › Partager › **Sur l'écran d'accueil** · Pixel (Chrome) › ⋮ › **Installer l'application**.

Détails : [docs/INSTALLATION.md](docs/INSTALLATION.md). Test local : `python3 -m http.server 8000` puis `http://localhost:8000`
(la détection de pose exige `http(s)://`, pas `file://`).

## Documentation

| Document | Contenu |
|---|---|
| [GUIDE_UTILISATEUR](docs/GUIDE_UTILISATEUR.md) | parcours complet : importer, calibrer, analyser, lire le rapport, comparer, apprendre |
| [PROTOCOLE_CAPTURE](docs/PROTOCOLE_CAPTURE.md) | comment filmer pour des mesures fiables (iPhone / Pixel) |
| [CALCULS](docs/CALCULS.md) | repères, filtres, formules, détection des phases, registre des 60 métriques |
| [SCORES](docs/SCORES.md) | Motion Quality Score, Data Quality Score, couverture, pondérations |
| [KNOWLEDGE_BASE](docs/KNOWLEDGE_BASE.md) | règles, niveaux de preuve, sources vérifiées |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | modules, moteurs, flux de données, stockage |
| [DATA_MODEL](docs/DATA_MODEL.md) | schéma des données, IndexedDB, packages |
| [SAUVEGARDE](docs/SAUVEGARDE.md) | sauvegarde, transfert entre appareils, stockage persistant |
| [TESTS](docs/TESTS.md) | validations réalisées et résultats réels |
| [PROTOCOLE_VALIDATION](docs/PROTOCOLE_VALIDATION.md) | protocole de validation scientifique sur vidéos réelles |
| [LIMITATIONS](docs/LIMITATIONS.md) | ce que l'application ne mesure pas / ne fait pas |
| [ROADMAP](docs/ROADMAP.md) | V1 → V5 : état réel |
| [LICENCES](LICENCES.md) | licences des composants tiers |

## Confidentialité

Vidéos, analyses et données restent dans le stockage local du navigateur (IndexedDB). Aucune vidéo n'est envoyée
à un service externe, aucune clé d'API n'est intégrée. Le transfert entre appareils se fait par **package ZIP**
que vous déplacez vous-même (AirDrop, Fichiers, Drive, câble). Chaque vidéo possède son réglage d'utilisation
(apprentissage, historique, analyse seule, exclue) et de partage. Aucun diagnostic médical n'est produit.

## Structure

```
index.html  manifest.webmanifest  service-worker.js
css/        styles.css (design system) · motion.css
js/         Performance Studio (core, data, calc, charts, ui, views_*, export, main)
js/motion/  signal · mp4meta · videoio · bartrack_core (+ worker) · pose · biomech · scoring ·
            knowledge · learning · coach · analysis · ui_common · views_videos · views_player ·
            views_lab · views_intel · exports_motion · integration
vendor/mediapipe/pose/   MediaPipe Pose 0.5.1675469404 (Apache-2.0), fichiers non modifiés
icons/      icônes PWA            docs/  documentation          tools/  validation synthétique
```

Version : 2.1.0 · schéma de données 2.
