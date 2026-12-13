# Architecture

Application web statique (HTML/CSS/JavaScript, sans framework ni étape de build), installable (PWA),
servie par GitHub Pages. Tous les calculs sont locaux.

## Couches

```
UI  ───── views_* (Performance Studio) · views_videos · views_player · views_lab · views_intel · integration
            │                         ui_common (overlays, graphiques SVG, cache)        exports_motion
Moteurs ─── analysis (pipeline, file batch) ── coach (ENGINE 07) ── learning (ENGINE 06)
            │                                   knowledge (ENGINE 05)   scoring
            biomech (ENGINE 03 calculs + 04 phases) ── signal (filtres, stats)
            pose (ENGINE 01, MediaPipe)    bartrack_core + worker (ENGINE 02)
            videoio (capacités, chargement, recherche) ── mp4meta (conteneur MP4/MOV)
Stockage ── IndexedDB `barpath` v2 : kv (état), videos (fichiers), motion (données brutes, timestamps), thumbs
```

| Fichier | Rôle |
|---|---|
| `js/motion/mp4meta.js` | lecture des boîtes MP4/MOV sans charger le fichier : timestamps exacts (`stts`/`ctts`/`elst`), codec, dimensions, rotation, dates de création (mvhd/mdhd, clés Apple QuickTime), marque/modèle ; table des échantillons + configuration `avcC`/`hvcC` pour WebCodecs |
| `js/motion/videoio.js` | détection des capacités (WASM, SIMD, WebGL, WebGPU, WebCodecs, rVFC, MediaRecorder, codecs, mémoire, stockage), recommandation du mode, chargement et recherche d'image, mesure de fréquence, miniature, empreinte SHA-256 (doublons) |
| `js/motion/bartrack_core.js` | Hough (détection), ajustement sub-pixel du cercle, suivi NCC (exécuté dans un Web Worker, repli sur le fil principal) |
| `js/motion/pose.js` | chargement local de MediaPipe Pose, détection, post-traitement (inversions G/D, visibilité, aberrants, interpolation limitée, lissage), côté et vue |
| `js/motion/signal.js` | polynôme local sur timestamps réels, trous, statistiques robustes, Spearman, Cliff, DTW, erreurs (MAE, RMSE, biais, limites d'accord) |
| `js/motion/biomech.js` | séries cinématiques, angles, répétitions, événements et phases, registre de 60 métriques, cinétique estimée, confiance |
| `js/motion/scoring.js` | Motion Quality Score (dimensions pondérées), Data Quality Score, couverture |
| `js/motion/knowledge.js` | règles structurées, niveaux de preuve, sources vérifiées, dosage selon la phase du cycle |
| `js/motion/learning.js` | éligibilité, pondération (ancienneté, qualité, validation), référentiels, patterns, maturité, couverture, mémoire, efficacité des corrections, consignes |
| `js/motion/coach.js` | rapport structuré validé par schéma, assistant analytique local à intentions |
| `js/motion/analysis.js` | import, liaison aux séries, pipeline (WebCodecs → lecture/rVFC → recherche), reprise, finalisation, classification heuristique, orientation, file batch |

## Flux d'une analyse

1. **Import** : sonde MP4 (timestamps, rotation, dates), lecture d'essai, miniature, empreinte → `S.motion.videos` + fichier dans IndexedDB.
2. **Préparation** : contexte, fenêtre, calibration (Hough + ajustement de cercle), orientation, zone athlète, mode.
3. **Traitement** : chaque image de la fenêtre est décodée (WebCodecs si possible), réduite, envoyée au worker de suivi ; la pose est détectée
   à 30 Hz (rapide) ou sur chaque image (approfondi). Sauvegarde intermédiaire toutes les 60 images (`raw:<id>`), reprise possible.
4. **Finalisation** : calibration → séries filtrées → répétitions/phases → métriques + confiance → score (référentiel comparable) → DQS →
   avertissements → rapport du coach → enregistrement. Les données brutes restent disponibles pour recalcul (corrections, nouvelles cibles, nouvelle version des moteurs).
5. **Apprentissage** : chaque analyse éligible alimente les observations ; référentiels, patterns, mémoire et suivi des corrections sont **recalculés à la demande** à partir des observations (pas de modèle opaque).

## Versions

Chaque analyse enregistre la version de chaque moteur (`pipeline`, `pose`, `bar`, `signal`, `biomech`, `scoring`, `knowledge`, `coach`, `app`)
et la méthode d'accès aux images. L'historique des versions conserve MQS/DQS précédents à chaque recalcul.

## Sécurité et confidentialité

* Aucun appel réseau sortant hors chargement des fichiers de l'application (même origine).
* Pas de clé d'API, pas de modèle de langage, pas de télémétrie.
* Service Worker : cache de l'application ; le moteur de pose est mis en cache à la demande.
