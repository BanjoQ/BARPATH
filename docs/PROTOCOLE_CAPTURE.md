# Protocole de capture vidéo

La qualité des mesures dépend d'abord de la vidéo. Chaque mesure affiche un niveau de confiance ;
une vidéo mal cadrée produit des mesures « non évaluables » plutôt que des valeurs fausses.

## Réglages du téléphone

| | iPhone | Google Pixel |
|---|---|---|
| Fréquence | Réglages › Appareil photo › Enregistrer une vidéo › **1080p à 60 i/s** | Appareil photo › Paramètres › Vidéo › **1080p 60 i/s** |
| Format | « Le plus compatible » (H.264) si analyse sur Android ; sinon HEVC accepté | H.264 par défaut |
| Ralenti | 120 ou 240 i/s accepté. Si la vidéo exportée est ralentie (lecture 30 i/s), indiquez le **facteur de ralenti** (4 ou 8) | idem |
| Stabilisation | indifférent (caméra fixe sur trépied) | idem |
| Zoom | **aucun** pendant la prise ; ne pas changer d'objectif en cours d'enregistrement | idem |

## Placement

1. **Profil strict** : axe optique perpendiculaire au plan de la barre (90°), du côté où le disque est entièrement visible.
2. **Hauteur** : objectif à hauteur de hanche (≈ 0,9–1,1 m). **Distance** : 3 à 5 m.
3. **Cadrage** : athlète entier (pieds compris), barre et disques visibles de la position de départ jusqu'au-dessus de la tête.
   En portrait : laisser de la marge en haut pour l'arraché/jeté.
4. **Caméra immobile** : trépied ou appui stable. Sinon, activer « Compenser les mouvements de caméra » (moins précis).
5. **Arrière-plan** contrasté avec le disque ; éviter le contre-jour et les disques identiques en arrière-plan proche.
6. Démarrer l'enregistrement **avant** la mise en place et l'arrêter après la stabilisation.

## Calibration

* Disque standard (bumper / compétition) : **450 mm** → calibration métrique automatique (tolérance attendue ± 1–2 % sur l'échelle).
* Autre disque : saisissez son diamètre réel.
* Sans disque visible : tracez une **distance de référence** connue dans le plan de la barre (ex. hauteur d'un montant mesurée).
* Sans calibration : trajectoires et vitesses en pixels ou en diamètres de disque, angles exploitables.

Une erreur de 5 % sur le rayon du disque produit ≈ 5 % d'erreur sur toutes les distances et vitesses
(mesuré : voir [TESTS.md](TESTS.md)). Vérifiez visuellement le cercle de calibration.

## Pour enrichir l'apprentissage individuel

* Filmez aussi les **barres échouées** et les **charges lourdes** (≥ 90 %).
* Renseignez la **charge** (intensité relative), le **résultat** et la **date réelle**.
* Gardez le même placement de caméra d'une séance à l'autre : les comparaisons et le suivi des corrections deviennent fiables.
