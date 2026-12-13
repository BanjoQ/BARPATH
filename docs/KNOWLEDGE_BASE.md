# Base de connaissances — ENGINE 05

La base de connaissances est **structurée** (règles versionnées : `knowledge-1.0`), pas un texte libre.
Chaque règle déclare : mouvements et phase concernés, données nécessaires, **niveau de preuve**, sources,
conditions de déclenchement (à partir des statuts de la checklist, donc des références individuelles quand elles existent),
hypothèses avec les mesures qui les **soutiennent** ou les **contredisent**, explications alternatives, consignes,
éducatifs et métrique de suivi.

## Niveaux de preuve
| Niveau | Signification |
|---|---|
| Donnée publiée | constat issu d'une publication vérifiée (référence complète ci-dessous) |
| Principe de coaching | consensus pratique, non démontré par une étude citée — présenté comme tel |
| Observation individuelle | appris sur l'athlète (référentiel, patterns, corrections) |
| Hypothèse | proposée, à confirmer |

**Aucune étude, aucun auteur, aucun DOI n'a été inventé.** Les références ci-dessous ont été vérifiées
(revues, volumes, pages). Les seuils de tolérance générale sont des **hypothèses de coaching** et sont remplacés
par le référentiel individuel dès qu'il existe (≥ 5 valeurs comparables).

## Principes généraux affichés dans les rapports
- **GEN-PATH** (Donnée publiée) : Il n'existe pas de trajectoire de barre unique idéale : une trajectoire légèrement courbe peut être compatible avec une technique performante. Les références de BARPATH sont individualisées.
- **GEN-VLOSS** (Principe de coaching) : La perte de vitesse entre répétitions est un indicateur descriptif ; elle n'est pas une mesure directe de la fatigue neuromusculaire.
- **GEN-VIDEO** (Principe de coaching) : Une vidéo monoculaire mesure des positions, angles apparents, trajectoires, vitesses et durées ; elle ne mesure pas les forces au sol, l'activation musculaire, le centre de pression ni le risque de blessure.

## Règles
### SN-FWD — Second Pull
* Niveau : **Donnée publiée** · Sources : kipp2017, stone1998, cunanan2020
* Données utilisées : `bar_x_fwd`, `hip_dx_second`, `bar_hip_contact`, `bar_x_first`, `knee_ext` · métrique suivie : `bar_x_fwd`
* Hypothèses testées : Extension de hanche orientée vers l'avant (contact bassin/barre trop horizontal) ; Barre éloignée du corps avant le contact ; Relation jambes / hanches perfectible (extension des genoux incomplète au pic de vitesse)
* Explications alternatives : Perspective (caméra non perpendiculaire) ; Position initiale des pieds / de la barre ; Variabilité individuelle : une trajectoire légèrement courbe peut être efficace (Stone 1998 ; Cunanan 2020)
* Consignes : « Pousse le sol, reste vertical » / « Amène les hanches à la barre, pas la barre vers l'avant »
* Éducatifs (bibliothèque) : `pp_snatch_paused`, `pp_snatch`, `nofoot_snatch`, `snatch_pull`, `hang_snatch`

### SN-TRANS — Transition
* Niveau : **Donnée publiée** · Sources : kipp2015, garhammer1985
* Données utilisées : `bar_v_dip`, `t_transition` · métrique suivie : `bar_v_dip`
* Hypothèses testées : Réorganisation posturale longue entre les deux tirages ; Premier tirage trop rapide puis « attente » au genou
* Explications alternatives : Une décélération en fin de 1er tirage est fréquente chez les haltérophiles de haut niveau (Garhammer 1985) : n'interpréter que les baisses marquées
* Consignes : « Continue d'accélérer en passant les genoux »
* Éducatifs (bibliothèque) : `snatch_pull`, `hang_snatch`, `pp_snatch`

### SN-UNDER — Turnover / Pull Under
* Niveau : **Principe de coaching**
* Données utilisées : `t_under`, `bar_drop` · métrique suivie : `t_under`
* Hypothèses testées : Engagement des bras passif sous la barre ; Extension prolongée avant de passer dessous
* Explications alternatives : Charge proche du maximum : passage plus bas attendu
* Consignes : « Tire-toi sous la barre » / « Termine les jambes puis passe dessous »
* Éducatifs (bibliothèque) : `tall_snatch`, `snatch_balance`, `snatch_balance_paused`

### SN-CATCHPOS — Catch
* Niveau : **Principe de coaching** · Sources : whitehead2014
* Données utilisées : `bar_mf_catch`, `bar_x_fwd`, `bar_x_catch` · métrique suivie : `bar_mf_catch`
* Hypothèses testées : Conséquence de la projection avant au second tirage ; Placement des pieds à la réception
* Explications alternatives : Un recul de la barre vers l'athlète au passage dessous n'est pas en soi un défaut (Whitehead 2014)
* Consignes : « Reçois la barre au-dessus du milieu du pied »
* Éducatifs (bibliothèque) : `snatch_balance_paused`, `paused_ohs`, `pp_snatch_paused`

### SN-LOCK — Catch
* Niveau : **Principe de coaching**
* Données utilisées : `t_lockout`, `elbow_catch` · métrique suivie : `t_lockout`
* Hypothèses testées : Press-out : les bras finissent de pousser après la réception ; Stabilité overhead à évaluer (hypothèse physique, non démontrable par la vidéo)
* Explications alternatives : Coude non visible ou mal détecté (vérifier la confiance)
* Consignes : « Fixe immédiatement » / « Reçois activement, pousse la barre vers le plafond »
* Éducatifs (bibliothèque) : `snatch_balance`, `tall_snatch`, `paused_ohs`

### SN-STAB — Stabilization
* Niveau : **Principe de coaching**
* Données utilisées : `t_stab`, `stab_corr`, `bar_mf_catch`, `t_lockout` · métrique suivie : `stab_corr`
* Hypothèses testées : Barre réceptionnée hors des appuis ; Verrouillage tardif ; Stabilité overhead / contrôle lombo-pelvien (hypothèse, test complémentaire)
* Explications alternatives : Mouvement de caméra ; Charge maximale
* Consignes : « Reçois et fige deux secondes »
* Éducatifs (bibliothèque) : `snatch_balance_paused`, `paused_ohs`, `bu_kb_carry`

### JK-DIP — Dip
* Niveau : **Principe de coaching**
* Données utilisées : `dip_trunk`, `dip_dx`, `dip_hip_dx` · métrique suivie : `dip_trunk`
* Hypothèses testées : Poids qui passe sur l'avant-pied, genoux vers l'avant ; Bassin qui recule (charnière de hanche) ; Mobilité de cheville / contrôle du tronc (hypothèses physiques, test complémentaire)
* Explications alternatives : Position initiale du rack
* Consignes : « Descends droit, poids au milieu du pied »
* Éducatifs (bibliothèque) : `tempo_jerk_dip`, `paused_split_jerk`, `push_press`

### JK-DRIVE — Drive
* Niveau : **Principe de coaching**
* Données utilisées : `drive_dx`, `dip_trunk`, `dip_dx` · métrique suivie : `drive_dx`
* Hypothèses testées : Conséquence d'un dip non vertical ; Tête non dégagée / trajectoire contournant le visage
* Explications alternatives : Perspective (vue non strictement de profil)
* Consignes : « Pousse verticalement » / « Reste au-dessus de tes appuis »
* Éducatifs (bibliothèque) : `tempo_jerk_dip`, `push_press`, `paused_split_jerk`

### JK-LOCK — Lockout
* Niveau : **Principe de coaching**
* Données utilisées : `t_lockout`, `elbow_catch`, `split_len` · métrique suivie : `t_lockout`
* Hypothèses testées : Mauvais timing bras-jambes (les bras poussent après la réception des pieds) ; Déplacement insuffisant sous la barre (fente plus courte que d'habitude — à comparer au référentiel)
* Explications alternatives : Coude mal détecté
* Consignes : « Fixe en même temps que les pieds touchent »
* Éducatifs (bibliothèque) : `tall_jerk`, `jerk_balance`, `split_jerk_hold`

### JK-SPLIT — Split Catch
* Niveau : **Principe de coaching**
* Données utilisées : `stab_corr`, `t_stab`, `bar_mf_catch` · métrique suivie : `stab_corr`
* Hypothèses testées : Barre hors du centre des appuis ; Stabilité de la fente / du bassin (hypothèse physique, test complémentaire)
* Explications alternatives : 
* Consignes : « Fente active, bassin sous la barre »
* Éducatifs (bibliothèque) : `split_jerk_hold`, `jerk_balance`, `iso_split_squat`

### CL-FWD — Second Pull
* Niveau : **Donnée publiée** · Sources : kipp2017
* Données utilisées : `bar_x_fwd` · métrique suivie : `bar_x_fwd`
* Hypothèses testées : Contact bassin trop horizontal
* Explications alternatives : 
* Consignes : « Barre proche, coudes hauts et dehors »
* Éducatifs (bibliothèque) : `clean_pull`, `hang_clean`

## Sources vérifiées
- **stone1998** — Stone M.H., O'Bryant H.S., Williams F.E., Johnson R.L., Pierce K.C. (1998). Analysis of bar paths during the snatch in elite male weightlifters. Strength and Conditioning Journal, 20(4), 30–38.  
  *Utilisation dans BARPATH :* Trajectoires très variables entre barres réussies et échouées ; la réussite d'un arraché est multifactorielle.
- **garhammer1985** — Garhammer J. (1985). Biomechanical profiles of Olympic weightlifters. International Journal of Sport Biomechanics, 1(2), 122–130.  
  *Utilisation dans BARPATH :* La plupart des haltérophiles médaillés décéléraient la barre en fin de premier tirage pendant la réorganisation posturale.
- **kipp2015** — Kipp K., Harris C. (2015). Patterns of barbell acceleration during the snatch in weightlifting competition. Journal of Sports Sciences, 33(14), 1467–1471.  
  *Utilisation dans BARPATH :* Les arrachés plus lourds (rapportés à la masse corporelle) présentaient une diminution moindre de l'accélération pendant la transition.
- **kipp2017** — Kipp K., Meinerz C.M. (2017). A biomechanical comparison of successful and unsuccessful power clean attempts. Marquette University, Exercise Science Faculty Research and Publications, 106.  
  *Utilisation dans BARPATH :* Les power cleans échoués montraient un déplacement maximal de la barre vers l'avant plus important et des vitesses vers l'arrière plus faibles au second tirage.
- **ho2014** — Ho L.K.W., Lorenzen C., Wilson C.J., Saunders J.E., Williams M.D. (2014). Reviewing current knowledge in snatch performance and technique: the need for future directions in applied research. Journal of Strength and Conditioning Research, 28(2), 574–586.  
  *Utilisation dans BARPATH :* L'analyse technique de l'arraché repose surtout sur la cinématique 2D de la barre et des articulations.
- **whitehead2014** — Whitehead P.N., Schilling B.K., Stone M.H., Kilgore J.L., Chiu L.Z.F. (2014). Snatch technique of United States national level weightlifters. Journal of Strength and Conditioning Research.  
  *Utilisation dans BARPATH :* Un déplacement vers l'arrière pendant le passage sous la barre n'apparaît pas préjudiciable à la performance.
- **cunanan2020** — Cunanan A.J., Hornsby W.G., South M.A., Ushakova K.P., Mizuguchi S., Sato K., Pierce K.C., Stone M.H. (2020). Survey of barbell trajectory and kinematics of the snatch lift from the 2015 World and 2017 Pan-American Weightlifting Championships. Sports, 8(9), 118.  
  *Utilisation dans BARPATH :* La réussite au plus haut niveau est obtenue avec des profils techniques variés.
- **schilling2002** — Schilling B.K., Stone M.H., O'Bryant H.S., Fry A.C., Coglianese R.H., Pierce K.C. (2002). Snatch technique of collegiate national level weightlifters. Journal of Strength and Conditioning Research, 16(4), 551–555.  
  *Utilisation dans BARPATH :* Découpage de l'arraché en phases (départ, 1er tirage, transition, 2e tirage, réception, remontée) ; relation entre déplacement des pieds et trajectoire.
- **savitzky1964** — Savitzky A., Golay M.J.E. (1964). Smoothing and differentiation of data by simplified least squares procedures. Analytical Chemistry, 36(8), 1627–1639.  
  *Utilisation dans BARPATH :* Lissage et dérivation par moindres carrés locaux (méthode utilisée par BARPATH).
- **bazarevsky2020** — Bazarevsky V., Grishchenko I., Raveendran K., Zhu T., Zhang F., Grundmann M. (2020). BlazePose: On-device real-time body pose tracking. arXiv:2006.10204.  
  *Utilisation dans BARPATH :* Modèle de pose utilisé (33 points, inférence locale).

## Garde-fous du moteur de coaching (ENGINE 07)
* Le rapport est construit uniquement à partir des mesures calculées, des règles et de l'historique ; il est validé par un schéma (9 sections).
* Une association temporelle n'est jamais présentée comme une causalité ; chaque hypothèse montre ce qui la soutient, la contredit et ce qui manque.
* 1 à 3 corrections prioritaires (1 seule et familière en phase d'affûtage / pré-compétition).
* Les consignes déjà efficaces pour l'athlète (Correction Effectiveness Engine) sont privilégiées.
* Aucune modification du programme sans validation explicite du coach.
* Aucun diagnostic médical.
* Pas de modèle de langage : l'assistant est un moteur analytique local à intentions. Si un modèle de langage externe était ajouté un jour,
  il ne devrait jamais calculer de métrique, ne recevoir que des données structurées avec consentement explicite, et aucune clé d'API ne devrait
  être intégrée dans les fichiers distribués.
