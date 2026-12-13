# Calculs biomécaniques — BARPATH Motion Intelligence

Ce document décrit **exactement** ce que calcule l'application. Toutes les valeurs affichées
proviennent de ces calculs, à partir des mesures extraites de la vidéo. Aucune valeur n'est simulée.

## 1. Repères et unités

| Élément | Convention |
|---|---|
| Coordonnées image | pixels continus de l'image affichée (rotation du conteneur appliquée), origine en haut à gauche, centre du pixel *i* = *i* + 0,5 |
| Axe horizontal *x* | positif **vers l'avant de l'athlète** (orientation détectée par la pose — nez devant les oreilles — ou choisie par le coach) |
| Axe vertical *h* | positif vers le haut ; les hauteurs affichées sont relatives à la position de décollage (ou de début de dip / descente) |
| Verticale | corrigée de l'inclinaison de la caméra si une verticale de référence a été tracée (rotation de −θ) |
| Unités | **m** si calibration (disque de diamètre connu, 450 mm par défaut, ou distance de référence) ; **D** (diamètres de disque) si disque placé sans diamètre ; **px** sinon |
| Temps | timestamps réels des images lus dans le conteneur MP4/MOV (tables `stts`/`ctts`, liste d'édition `elst`) ; fréquence variable gérée ; divisés par le facteur de ralenti si la vidéo a été exportée ralentie |

Échelle : `k = D_disque / (2 · r_px)` (m/px). Calibration par distance : `k = L_réf / ‖P₂ − P₁‖`.

## 2. Acquisition des images

Ordre de préférence (le premier disponible est utilisé, la méthode est enregistrée dans l'analyse) :
1. **WebCodecs** : décodage séquentiel des échantillons du fichier (table `stsz`/`stco`/`stsc`/`stss`, configuration `avcC`/`hvcC`), sans recherche ; rotation du conteneur appliquée.
2. **Lecture + `requestVideoFrameCallback`** : la vidéo est lue et mise en pause à chaque image présentée ; les images manquées sont récupérées dans l'ordre par recherche.
3. **Recherche image par image** (`seeked` + `requestVideoFrameCallback`).

Mode rapide : barre jusqu'à 120 Hz, pose ≈ 30 Hz (modèle *lite*). Mode approfondi : toutes les images jusqu'à 240 Hz, modèle de pose *full* sur chaque image analysée.

## 3. Suivi de la barre (ENGINE 02)

* Initialisation sur le disque placé par l'utilisateur ou détecté automatiquement (transformée de Hough sur les gradients de Sobel à basse résolution, puis **ajustement sub-pixel du cercle** à résolution native : maximisation du gradient radial moyen sur 180 points, recherche par coordonnées sur centre et rayon).
* Suivi par **corrélation croisée normalisée** (NCC) d'un gabarit centré sur le disque (2,2 × rayon), à une échelle où le disque mesure ≈ 24 px.
* Prédiction à vitesse constante (filtre α-β, β = 0,6, vitesse plafonnée à 40 rayons/s), rayon de recherche adaptatif, recherche grossière (pas 2) puis fine, **raffinement sub-pixel** par parabole sur le pic NCC.
* Double gabarit : gabarit initial + gabarit adaptatif (mis à jour seulement si NCC > 0,82).
* Seuil d'acceptation NCC 0,55 ; sinon statut **perdu** (aucune position inventée).
* Compensation optionnelle du mouvement de caméra : suivi NCC d'un patch d'arrière-plan éloigné de l'athlète, soustrait à la position de la barre.
* Suivi arrière si le disque a été marqué après le début de la fenêtre.
* Corrections manuelles du coach (position de barre à une image) : prioritaires, tracées dans l'historique.

## 4. Détection de pose (ENGINE 01)

MediaPipe Pose (BlazePose, 33 points, exécution locale WASM/WebGL). Traitement :
* zone athlète optionnelle (recadrage) ; image réduite à 640 px max ;
* correction des **inversions gauche/droite** (comparaison des distances avec l'image précédente sur les paires symétriques) ;
* points de visibilité < 0,35 → absents ; suppression des valeurs aberrantes (*despike*) ;
* interpolation **limitée à 100 ms** ; lissage polynomial local ;
* côté analysé = côté le plus visible ; vue estimée (profil / trois-quarts / face) par le rapport largeur d'épaules / longueur du tronc.

## 5. Filtrage et dérivées

Régression **polynomiale locale de degré 2 sur les timestamps réels** (généralisation de Savitzky–Golay aux échantillonnages irréguliers) :
* position et vitesse : fenêtre ≈ 0,08 s ; accélération : fenêtre ≈ 0,12 s ;
* trous ≤ 60 ms interpolés linéairement, au-delà : donnée absente ;
* fenêtres asymétriques aux bords.

Les données **brutes** (positions mesurées, scores NCC, statuts, landmarks) et les paramètres de filtre sont conservés avec chaque analyse et exportables (CSV brut / filtré).

## 6. Grandeurs dérivées

* Vitesse : `v = √(vx² + vy²)` ; accélération `ax = d²x/dt²`, `ay = d²h/dt²`.
* Angle articulaire au point B entre A et C : `θ = arccos( (BA·BC) / (‖BA‖‖BC‖) )`.
* Inclinaison du tronc : angle entre le segment hanche→épaule et la verticale.
* Vitesse angulaire : dérivée (polynôme local, fenêtre 0,1 s) de la série d'angles.
* Forces et puissance (modèle **masse ponctuelle = charge seule**, uniquement si calibré en mètres et charge connue) :
  `Fx = m·ax`, `Fy = m·(ay + g)`, `P = Fx·vx + Fy·vy`, travail `W = ∫ P dt`, énergie potentielle `m·g·Δh`, énergie cinétique `½·m·v²`. Ce sont des **estimations** (le système athlète + barre n'est pas modélisé).

## 7. Détection des répétitions et des phases (ENGINE 04)

* Répétitions : pics de hauteur avec proéminence ≥ 30 % de l'amplitude (inversé pour les squats).
* Arraché / épaulé : décollage (hauteur > seuil puis retour arrière), passage des genoux (hauteur de la barre = hauteur des genoux si pose, sinon premier minimum local de vy, marqué « estimé »), fin de transition (minimum de vy), contact barre-bassin apparent (distance horizontale minimale), pic de vitesse, hauteur maximale (premier sommet après le pic de vitesse), réception (vy repasse ≥ 0), verrouillage (coude ≥ 165° pendant 0,1 s), stabilisation (immobilité 0,3 s), fin de remontée (premier plateau debout).
* Jeté : début de dip, bas du dip, pic de vitesse, sommet, réception, verrouillage, stabilisation, écart des pieds.
* Épaulé-jeté : épaulé puis jeté dans la fenêtre suivant la remontée.
* Chaque événement peut être **redéfini par le coach** (image courante) ; les mesures sont recalculées.

## 8. Registre des métriques (60)

| Identifiant | Mesure | Phase | Unité | Définition |
|---|---|---|---|---|
| `bar_h_max` | Hauteur maximale de la barre | Turnover | longueur (m · D · px) | max h(t) |
| `bar_drop` | Drop distance | Catch | longueur (m · D · px) | h(peakH) − h(catch) |
| `bar_vy_max` | Vitesse verticale maximale | Second Pull | vitesse | max vy, vy = dh/dt |
| `bar_v_max` | Vitesse résultante maximale | Second Pull | vitesse | max √(vx²+vy²) |
| `bar_vy_mean` | Vitesse verticale moyenne (décollage → pic) | Pull | vitesse | ∫vy dt / Δt |
| `bar_v_dip` | Baisse de vitesse pendant la transition | Transition | % | (max vy[1er tirage] − vy(transitionEnd)) / max vy[1er tirage] × 100 |
| `bar_ay_max` | Accélération verticale maximale | Second Pull | accélération | max ay, ay = dvy/dt |
| `bar_x_first` | Déplacement horizontal au 1er tirage | First Pull | longueur (m · D · px) | x(kneePass) − x(liftoff) |
| `bar_x_fwd` | Projection horizontale avant (second tirage) | Second Pull | longueur (m · D · px) | max x(t) − x(ref), t ∈ [ref, peakH] |
| `bar_vx_fwd` | Vitesse horizontale avant max (second tirage) | Second Pull | vitesse | max vx, t ∈ [ref, peakH] |
| `bar_x_catch` | Position horizontale à la réception | Catch | longueur (m · D · px) | x(catch) − x(liftoff) |
| `bar_x_range` | Amplitude horizontale totale | Pull | longueur (m · D · px) | max x − min x |
| `bar_mf_start` | Barre / milieu du pied au départ | Setup | longueur (m · D · px) | x_bar − x_midfoot |
| `bar_mf_catch` | Barre / milieu du pied à la réception | Catch | longueur (m · D · px) | x_bar − x_midfoot |
| `bar_hip_contact` | Distance barre / bassin au contact | Second Pull | longueur (m · D · px) | min ∣x_bar − x_hip∣ |
| `hip_dx_second` | Déplacement horizontal du bassin (second tirage) | Second Pull | longueur (m · D · px) | x_hip(peakV) − x_hip(transitionEnd) |
| `sh_bar_knee` | Épaules / barre au passage des genoux | First Pull | longueur (m · D · px) | x_shoulder − x_bar |
| `knee_start` | Angle du genou au départ | Setup | degrés | θ = arccos(BA·BC / ∣BA∣∣BC∣) |
| `hip_start` | Angle de hanche au départ | Setup | degrés | θ(épaule, hanche, genou) |
| `trunk_start` | Inclinaison du tronc au départ | Setup | degrés | angle(hanche→épaule, verticale) |
| `trunk_knee` | Inclinaison du tronc au passage des genoux | First Pull | degrés | angle(hanche→épaule, verticale) |
| `knee_ext` | Angle du genou à la vitesse max | Second Pull | degrés | θ(hanche, genou, cheville) |
| `hip_ext` | Angle de hanche à la vitesse max | Second Pull | degrés | θ(épaule, hanche, genou) |
| `knee_av_max` | Vitesse angulaire max du genou (extension) | Second Pull | degrés/s | max dθ/dt |
| `hip_av_max` | Vitesse angulaire max de la hanche (extension) | Second Pull | degrés/s | max dθ/dt |
| `knee_catch` | Angle du genou à la réception | Catch | degrés | θ(hanche, genou, cheville) |
| `trunk_catch` | Inclinaison du tronc à la réception | Catch | degrés | angle(hanche→épaule, verticale) |
| `elbow_catch` | Angle du coude à la réception | Catch | degrés | θ(épaule, coude, poignet) |
| `shoulder_catch` | Angle bras / tronc à la réception | Catch | degrés | θ(hanche, épaule, coude) |
| `t_first` | Durée du 1er tirage | First Pull | secondes | t(kneePass) − t(liftoff) |
| `t_transition` | Durée de la transition | Transition | secondes | t(transitionEnd) − t(kneePass) |
| `t_second` | Durée du second tirage | Second Pull | secondes | t(peakV) − t(transitionEnd) |
| `t_to_vmax` | Temps avant vitesse maximale | Pull | secondes | t(peakV) − t(liftoff) |
| `t_under` | Temps de passage sous la barre | Turnover | secondes | t(catch) − t(peakV) |
| `t_lockout` | Temps de verrouillage (après réception) | Catch | secondes | t(lockout) − t(catch) |
| `t_stab` | Temps de stabilisation | Stabilization | secondes | t(stab) − t(catch) |
| `t_total` | Durée totale du mouvement | — | secondes | t(fin) − t(début) |
| `stab_osc` | Oscillation de la barre après réception | Stabilization | longueur (m · D · px) | √(sd(x)² + sd(h)²) |
| `stab_corr` | Déplacement correctif après réception | Stabilization | longueur (m · D · px) | max ∣x(t) − x(catch)∣ |
| `dip_depth` | Profondeur du dip | Dip | longueur (m · D · px) | Δh |
| `dip_dur` | Durée du dip | Dip | secondes | Δt |
| `dip_vmin` | Vitesse de descente max du dip | Dip | vitesse | min vy |
| `dip_dx` | Déplacement horizontal de la barre pendant le dip | Dip | longueur (m · D · px) | Δx |
| `drive_dx` | Déplacement horizontal pendant le drive | Drive | longueur (m · D · px) | Δx |
| `dip_trunk` | Variation d'inclinaison du tronc pendant le dip | Dip | degrés | Δangle |
| `dip_hip_dx` | Déplacement horizontal du bassin pendant le dip | Dip | longueur (m · D · px) | Δx_hip |
| `t_dip_to_v` | Bas du dip → vitesse max | Drive | secondes | Δt |
| `split_len` | Longueur de fente | Split Catch | longueur (m · D · px) | ∣x_ankleA − x_ankleR∣ |
| `front_knee` | Angle du genou avant (fente) | Split Catch | degrés | θ(hanche, genou, cheville) |
| `sq_depth` | Amplitude du squat | Descent | longueur (m · D · px) | Δh |
| `sq_mcv` | Vitesse moyenne concentrique | Ascent | vitesse | ∫vy dt / Δt |
| `sq_t_desc` | Durée de la descente | Descent | secondes | Δt |
| `sq_t_asc` | Durée de la remontée | Ascent | secondes | Δt |
| `knee_bottom` | Angle du genou en position basse | Descent | degrés | θ(hanche, genou, cheville) |
| `F_peak` | Force verticale estimée max (barre) | Second Pull | newtons | Fy = m (ay + g) |
| `P_peak` | Puissance mécanique estimée max (barre) | Second Pull | watts | P = Fx·vx + Fy·vy |
| `P_mean` | Puissance moyenne estimée (décollage → pic) | Pull | watts | ∫P dt / Δt |
| `W_pull` | Travail mécanique estimé (décollage → hauteur max) | Pull | joules | ∫P dt |
| `E_pot` | Variation d'énergie potentielle | Pull | joules | m g Δh |
| `E_kin_max` | Énergie cinétique de translation max | Pull | joules | ½ m v² |

Chaque métrique porte : valeur, image et temps de référence, niveau de confiance (élevé / moyen / faible / non évaluable) et raisons.

## 9. Confiance d'une mesure

Score combinant : qualité du suivi de barre autour de l'image concernée (NCC, statut), visibilité des points de pose requis,
calibration (requise pour les grandeurs métriques), fréquence d'images (vitesses / accélérations), vue (mesures sagittales en profil),
caractère estimé de l'événement. Une mesure **non évaluable** n'entre ni dans le score, ni dans le référentiel, ni dans les patterns ;
une mesure à confiance **faible** n'entre pas dans le référentiel individuel.
