# Protocole de validation scientifique (à réaliser sur vidéos réelles)

Objectif : quantifier l'erreur de BARPATH par rapport à une référence, avant d'utiliser les mesures pour des décisions fines.

## 1. Références possibles
| Grandeur | Référence |
|---|---|
| Trajectoire, vitesse de barre | système optoélectronique (Vicon, Qualisys), capteur de vitesse linéaire (encodeur à câble), ou **annotation manuelle image par image** du centre du disque sur vidéo haute fréquence (≥ 120 i/s) |
| Angles articulaires | capture 3D avec marqueurs, ou annotation manuelle par 2 évaluateurs (fiabilité inter-évaluateurs) |
| Événements (décollage, réception…) | annotation manuelle par 2 évaluateurs |

## 2. Échantillon
* ≥ 3 athlètes, ≥ 30 répétitions par mouvement (arraché, épaulé, jeté), intensités 70–100 %, réussites et échecs.
* Conditions : profil strict, 60 et 120 i/s, iPhone et Pixel, éclairages différents.

## 3. Statistiques
* **MAE**, **RMSE**, **biais** moyen et **limites d'accord de Bland–Altman** (biais ± 1,96 SD) — fonctions disponibles dans `SIG.errors`.
* Corrélation de Pearson / Spearman, **ICC(2,1)** pour la fiabilité.
* Erreur temporelle des événements (ms) ; taux de détection des répétitions.
* Répétabilité : même vidéo analysée 3 fois (variabilité liée au placement manuel du disque).

## 4. Critères indicatifs
| Mesure | Acceptable pour le coaching |
|---|---|
| Position du centre du disque | erreur < 1 % de la hauteur de soulevé |
| Pic de vitesse verticale | MAE < 0,05 m/s, biais < 0,03 m/s |
| Projection horizontale | MAE < 1 cm |
| Angles (genou, hanche, coude) en profil | MAE < 5° |
| Événements | < 2 images à 60 i/s |

## 5. Procédure dans BARPATH
1. Analyser chaque vidéo (mode approfondi), exporter le **CSV brut** et le **CSV filtré**.
2. Aligner temporellement avec la référence (événement de décollage ou corrélation croisée).
3. Calculer les statistiques ; consigner les versions des moteurs (export JSON) — un changement de version impose de revalider.
4. Ajuster si besoin : seuils de détection, fenêtres de filtrage, seuil NCC, tolérances. Documenter chaque changement.

## 6. Déjà réalisé
Validation sur **vidéos synthétiques à vérité terrain** (suivi, calibration, filtrage, dérivées, phases sans pose) : voir [TESTS.md](TESTS.md).
La pose (MediaPipe) a été vérifiée fonctionnellement (chargement local, inférence, landmarks cohérents sur une photo réelle),
**sans évaluation de précision**.
