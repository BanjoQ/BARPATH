# Tests — résultats réels

Date d'exécution : 2026-12-13 20:10:17 · Chromium 158 headless (Linux, 2 cœurs, sans GPU : rendu WebGL logiciel).
Les durées de traitement sont donc **pessimistes** par rapport à un téléphone récent.

## 1. Validation synthétique à vérité terrain (`tools/validate.py`)

Vidéos générées par `tools/synth_video.py` : un disque de 450 mm (texturé, rebord, moyeu, inscription) suit une trajectoire
d'arraché physiquement plausible et **connue** (positions, vitesses, accélérations analytiques ; décollage à 0,60 s, pic de vitesse
≈ 2,26 m/s, hauteur maximale ≈ 0,89 m, projection avant 6 cm), sur fond texturé, avec bruit capteur, encodée en H.264.
Le pipeline réel (même code que l'application) est exécuté dans le navigateur ; calibration par le disque placé.

| Variante | Accès aux images | Suivi : erreur moy. / p95 (px) | vy : RMSE (biais) m/s | h : MAE (mm) | Erreur pic vy | Erreur hauteur max | Durée (s) |
|---|---|---|---|---|---|---|---|
| 60 i/s, bruit 6, caméra fixe (référence) | `webcodecs` | 0.57 / 1.10 | 0.022 (-0.001) | 1.4 | -0.063 m/s | -0.2 cm | 5.3 |
| 30 i/s | `webcodecs` | 0.58 / 1.05 | 0.058 (+0.000) | 1.5 | -0.182 m/s | -1.2 cm | 3.1 |
| 120 i/s (ralenti natif) | `webcodecs` | 0.66 / 1.47 | 0.022 (-0.001) | 1.7 | -0.063 m/s | -0.3 cm | 4.7 |
| bruit 14 + flou de mouvement | `webcodecs` | 0.80 / 1.91 | 0.023 (-0.001) | 2.1 | -0.056 m/s | -0.3 cm | 6.5 |
| caméra tenue à la main (±1,5 px) + compensation | `webcodecs` | 0.61 / 1.12 | 0.039 (-0.002) | 7.9 | +0.008 m/s | -0.2 cm | 4.4 |
| fichier pivoté 90° (type iPhone portrait) | `webcodecs` | 0.70 / 1.46 | 0.021 (-0.001) | 1.9 | -0.070 m/s | -0.4 cm | 7.0 |
| lecture + requestVideoFrameCallback (repli) | `playback-rvfc` | 0.77 / 1.53 | 0.035 (-0.001) | 2.0 | -0.058 m/s | -0.3 cm | 97.3 |
| recherche image par image (repli) | `seek` | 0.78 / 1.50 | 0.021 (-0.001) | 2.0 | -0.060 m/s | -0.4 cm | 118.6 |
| sensibilité : rayon du disque surestimé de 5 % | `webcodecs` | 0.93 / 2.53 | 0.043 (-0.018) | 40.5 | -0.147 m/s | -4.5 cm | 4.8 |

Lecture :
* **Suivi du disque** : erreur moyenne < 1 px (≈ 2–3 mm) dans toutes les variantes ; aucune image perdue.
* **Vitesse verticale** : RMSE ≈ 0,02 m/s à 60–120 i/s ; ≈ 0,06 m/s à 30 i/s.
* **Pic de vitesse** sous-estimé de ≈ 3 % à 60 i/s (lissage d'un pic bref), ≈ 8 % à 30 i/s → 60 i/s minimum recommandé.
* **Fichier pivoté** (type iPhone portrait, rotation dans le conteneur) : décodage WebCodecs avec rotation vérifié, même précision.
* **Caméra tenue à la main** : la compensation par patch d'arrière-plan limite l'erreur de hauteur à ≈ 8 mm.
* **Sensibilité à la calibration** : un rayon de disque surestimé de 5 % entraîne ≈ 5 % d'erreur sur toutes les distances et vitesses
  (h : 40 mm, pic vy : −0,15 m/s) → vérifier le cercle de calibration.
* **Accès aux images** : WebCodecs ≈ 5 s pour 240 images ; repli lecture + rVFC et recherche image par image : même précision, 20× plus lents.

Détection automatique du disque (Hough + ajustement de cercle) sur la vidéo de référence : centre à 0,1 px, rayon 81,8 px pour 81 px réels (+1 %).

Ce que ces tests **ne valident pas** : l'estimation de pose et les métriques qui en dépendent (angles, relation barre-corps,
passage des genoux mesuré, verrouillage), ni le comportement sur de vraies vidéos (disques masqués, reflets, perspective).

## 1 bis. Version 2.2 — vidéos réelles et détection du disque

Vidéos réelles d'iPhone (HEVC 1080p 60 i/s, portrait avec rotation dans le conteneur, squats en salle, nombreux disques
rangés sur des racks et au sol), transcodées en H.264 pour le navigateur de test, analysées par l'écran « Vidéo » :

| Contrôle | Résultat |
|---|---|
| Disque proposé automatiquement | disque de la barre retenu ; le disque rangé sur le rack (meilleur cercle détecté, score 0,84) est écarté car **immobile** pendant la vidéo |
| Correction manuelle | toucher un autre disque = sélection ; toucher dans le cercle = déplacer le centre ; glisser le cercle ; curseur de taille — tous vérifiés |
| Suivi du disque | 0 image perdue sur 358 (vidéo 1) et 360 (vidéo 2, fichier pivoté) |
| Posture | athlète détecté sur 125 à 158 images, orientation déterminée automatiquement |
| Mesures (squat arrière) | amplitude 0,78–0,82 m, vitesse moyenne concentrique 0,98–1,21 m/s : valeurs plausibles |
| Contrôle d'échelle | un cercle de mauvaise taille produit l'avertissement « Échelle douteuse » et une fiabilité faible |

Le suivi porte désormais sur la moitié centrale du disque (moins d'arrière-plan) : sur la vidéo synthétique de référence,
erreur moyenne de suivi 0,37 px (au lieu de 0,57) et RMSE de vitesse verticale 0,021 m/s.

## 2. Moteur de pose (MediaPipe Pose)

* Chargement local des fichiers WASM / modèle depuis `vendor/` : OK (≈ 0,3 s).
* Inférence sur une photographie réelle (image « astronaut » de scikit-image, buste) : 33 points retournés, nez / épaules / coude / hanche
  positionnés de façon cohérente avec l'image ; ≈ 200 ms par image en rendu logiciel (sans GPU).
* Vidéo synthétique sans personne : aucun athlète détecté, signalé dans l'analyse (pas de valeur inventée).
* **Précision non évaluée** (aucune vidéo réelle annotée disponible) → [PROTOCOLE_VALIDATION.md](PROTOCOLE_VALIDATION.md).

## 3. Tests d'interface automatisés (Playwright, `index.html` servi en HTTP)

Parcours complet sur bureau (1440 × 900) et mobile (390 × 844) :
import d'une vidéo par le sélecteur de fichiers → suggestion du mouvement depuis le nom de fichier → « Importer et analyser » →
détection automatique du disque → analyse (WebCodecs, pose activée) → résultat : lecteur, superpositions, timeline, mesures en direct,
6 onglets (Rapport, Checklist, Graphiques, Données, Révision coach, Historique), image suivante, zoom ×2 →
Video Center, Comparison Lab, Athlete Intelligence (9 onglets), assistant (question libre), Réglages, Overview.
Résultat : **0 erreur JavaScript, 0 débordement horizontal** sur mobile.

Non-régression du Performance Studio (tests de la version précédente, rejoués sur la nouvelle application) :
16 vues + 4 nouvelles vues sans erreur ; séance complète (saisie, complexe, fin de séance, tonnage, charge interne, PR, readiness),
12 modèles × 4 formats d'export, PDF, ZIP, sauvegarde / restauration / fusion, mode compétition en direct ;
date de début et charges du jour ; affichage mobile sans débordement. **Tous passés.**

## 4. Non testé ici
* iPhone Safari et Google Pixel Chrome **physiques** (installation PWA, HEVC, performances réelles, mémoire sur vidéos 4K longues).
* Export vidéo annotée (MediaRecorder) — code présent, non exécuté en headless.
* Import/export de packages volumineux (> 500 Mo).
* Précision de la pose et des angles sur haltérophilie réelle.

Résultats détaillés (JSON) : `docs/TESTS_RESULTS.json`.
