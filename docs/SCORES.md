# Scores — Motion Quality Score, Data Quality Score, couverture

Trois indicateurs **distincts** :

| Indicateur | Mesure | Ne mesure pas |
|---|---|---|
| **Motion Quality Score** (MQS, /100) | la conformité technique de la répétition aux références | la fiabilité des données |
| **Data Quality Score** (DQS, /100) | la fiabilité de l'acquisition : résolution, fréquence, suivi de barre (NCC, pertes), visibilité de la pose, occlusions, calibration, stabilité caméra, vue, netteté | la technique |
| **Couverture** (%) | la part (pondérée) des critères effectivement évaluables | — |

**Règle :** aucun MQS global n'est affiché si la couverture est inférieure à 50 % (« Couverture insuffisante »).
Les dimensions sans critère évaluable sont affichées « — » et ne comptent pas.

## Référence utilisée pour chaque critère (par priorité)

1. **Cible technique du coach** (Athlete Intelligence › Référentiels) — intervalle [min ; max].
2. **Référentiel individuel** : médiane et écart interquartile de l'athlète pour des tentatives comparables (même mouvement, zone d'intensité ±1, même vue, mêmes unités ; au moins 5 valeurs). Score : z robuste `z = (x − médiane) / (IQR / 1,349)` → 100 si |z| ≤ 1, 50 à |z| = 2, 0 à |z| ≥ 3 (unilatéral si « plus haut / plus bas est mieux »). Une version figée du référentiel peut être imposée.
3. **Tolérance générale** — hypothèse de coaching explicite (pas une norme scientifique) ; convertie en D si la vidéo n'est pas calibrée en mètres (disque 450 mm supposé, signalé) ; non utilisée en pixels.

Barème des tolérances : 100 dans la zone « bonne », décroissance linéaire jusqu'à 50 à la limite « modérée », puis jusqu'à 0.
Statuts : conforme (≥ 80), écart modéré (≥ 50), écart significatif (< 50), non évaluable.

## Pondérations par défaut (modifiables dans Réglages › Motion Intelligence)

### Arraché et dérivés (réception au-dessus de la tête)

| Dimension | Poids | Critères |
|---|---|---|
| Setup & First Pull | 10 % | `bar_x_first`, `bar_mf_start`, `trunk_start` |
| Transition | 10 % | `bar_v_dip`, `t_transition` |
| Second Pull & Extension | 20 % | `bar_vy_max`, `knee_ext`, `hip_ext`, `hip_dx_second` |
| Bar Path Efficiency | 15 % | `bar_x_fwd`, `bar_vx_fwd` |
| Pull Under & Timing | 15 % | `t_under`, `bar_drop` |
| Catch & Lockout | 20 % | `elbow_catch`, `t_lockout`, `bar_mf_catch`, `bar_x_catch` |
| Stabilization | 10 % | `t_stab`, `stab_corr` |

### Épaulé et dérivés (réception en rack)

| Dimension | Poids | Critères |
|---|---|---|
| Setup & First Pull | 10 % | `bar_x_first`, `bar_mf_start` |
| Transition | 10 % | `bar_v_dip`, `t_transition` |
| Second Pull & Extension | 25 % | `bar_vy_max`, `knee_ext`, `hip_ext` |
| Bar Path Efficiency | 15 % | `bar_x_fwd` |
| Turnover & Timing | 15 % | `t_under`, `bar_drop` |
| Rack Reception | 15 % | `bar_mf_catch`, `bar_x_catch` |
| Stabilization | 10 % | `t_stab`, `stab_corr` |

### Jetés

| Dimension | Poids | Critères |
|---|---|---|
| Setup | 5 % | `trunk_catch` |
| Dip Mechanics | 20 % | `dip_trunk`, `dip_dx`, `dip_depth`, `dip_hip_dx` |
| Drive Mechanics | 25 % | `drive_dx`, `bar_vy_max`, `t_dip_to_v` |
| Push Under & Timing | 20 % | `t_under`, `bar_x_catch` |
| Lockout | 15 % | `elbow_catch`, `t_lockout` |
| Split Position | 10 % | `split_len`, `front_knee`, `bar_mf_catch` |
| Stabilization | 5 % | `t_stab`, `stab_corr` |

### Push press / press

| Dimension | Poids | Critères |
|---|---|---|
| Dip Mechanics | 30 % | `dip_trunk`, `dip_dx`, `dip_depth` |
| Drive Mechanics | 40 % | `drive_dx`, `bar_vy_max` |
| Lockout | 30 % | `elbow_catch`, `stab_corr` |

### Squats

| Dimension | Poids | Critères |
|---|---|---|
| Depth & Position | 40 % | `sq_depth`, `knee_bottom`, `trunk_catch` |
| Concentric Velocity | 60 % | `sq_mcv`, `sq_t_asc` |

### Tirages

| Dimension | Poids | Critères |
|---|---|---|
| First Pull | 30 % | `bar_x_first`, `bar_mf_start` |
| Transition | 20 % | `bar_v_dip` |
| Second Pull | 50 % | `bar_vy_max`, `bar_x_fwd`, `knee_ext`, `hip_ext` |
