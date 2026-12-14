# Guide utilisateur — Motion Intelligence

## 0. Le plus simple : onglet « Vidéo » (Analyse vidéo)

1. **Choisir une vidéo** (filmée de profil).
2. Vérifier que le **cercle bleu** entoure le disque **de la barre**. L'application choisit le disque qui bouge pendant la vidéo (les disques rangés sont écartés) et montre les autres disques trouvés en blanc. Pour corriger : touchez un autre disque, touchez le centre du bon disque, ou faites glisser le cercle ; ajustez la taille avec le curseur pour que le cercle épouse le bord du disque (450 mm). Choisissez le mouvement, éventuellement la charge.
3. **Lancer l'analyse** : la vidéo défile au ralenti et l'analyse se dessine en direct (trajectoire de la barre, squelette, hauteur, vitesse).
4. **Rapport** : note globale /100, fiabilité, correction prioritaire avec sa consigne, chiffres clés, note par critère (touchez un critère pour le détail),
   puis « Revoir avec l'analyse ». Les analyses récentes restent accessibles depuis le même écran.

Les sections suivantes décrivent les outils avancés (vidéothèque, analyse détaillée, comparaison, apprentissage).

## 1. Importer

**Video Center › Import Studio**, trois modes :

* **Vidéo liée à une séance** : choisissez la séance, l'exercice et la série. Charge, date, phase du cycle, résultat,
  RPE et consigne sont repris **sans créer de nouvelle performance**. Pendant une séance (Train), le bouton
  « Associer une vidéo » de la série fait la même chose.
* **Analyse libre** : une vidéo ponctuelle ; vous renseignez le contexte.
* **Import historique (lot)** : sélection multiple (compétitions, records, anciennes séances). Pour chaque fichier :
  miniature, durée, fréquence, codec, appareil, **date réelle proposée** (date de création QuickTime / MP4 ou nom de fichier —
  à confirmer ; la date d'import est conservée séparément), **mouvement et charge suggérés** à partir du nom de fichier
  (avec niveau de confiance), détection des **doublons**. L'éditeur en masse applique une valeur aux lignes cochées.
  Option : ajout à la **file d'analyse** (détection automatique du disque ; revue requise).

Aucune métadonnée n'est inventée : un champ inconnu reste « à déterminer » et la vidéo est marquée *Metadata Incomplete*.

## 2. Analyser

**Motion Analysis** (depuis une vidéo : *Analyser*) :
1. **Contexte** : mouvement (obligatoire), charge, résultat, angle, date, ralenti. La liste de contrôle signale fréquence, résolution, HEVC, VFR…
2. **Fenêtre** : placez la vidéo au début puis à la fin des répétitions (« Début / Fin = image actuelle »).
3. **Calibration** : *Détection automatique* (cercle proposé à vérifier) ou *Placer le disque* (toucher le centre, glisser jusqu'au bord),
   ajustement fin du rayon ±. Orientation de l'athlète : automatique (pose) ou manuelle. Verticale de référence et zone athlète facultatives.
4. **Analyse** : *Rapide* (recommandée sur téléphone) ou *Approfondie*. Progression réelle, annulation possible ;
   une analyse interrompue **reprend** là où elle s'était arrêtée. Gardez l'application au premier plan.

## 3. Lire le résultat

* **Lecteur** : superpositions (trajectoire colorée par phase, barre, squelette, angles, vecteur vitesse, verticale, médio-pied,
  référence fantôme, événements, traînée), vitesses ×0,1 à ×2, image par image, boucle répétition / phase, zoom ×2–×3 avec suivi de la barre.
* **Mesures en direct** : temps, phase, hauteur, vitesses, distance barre-hanche, angles, état du suivi.
* **Timeline** : phases et événements cliquables (≈ = événement estimé).
* **Scores** : Motion Quality Score (si couverture ≥ 50 %), Data Quality Score, couverture, détail par dimension.
* **Rapport** : résumé, corrections prioritaires (consigne, objectif mesurable), exercices (séries, répétitions, intensité selon la phase du cycle),
  adaptations du programme **à valider par le coach**, protocole de la prochaine analyse, observations cliquables, points forts,
  facteurs limitants, hypothèses (pour / contre / manquant), données manquantes, sources.
* **Checklist** : chaque critère avec valeur, référence (cible du coach, référentiel individuel ou tolérance générale), écart, statut et confiance.
* **Graphiques** : trajectoire (échelle identique sur les deux axes), hauteur et vitesse, accélération, vitesse horizontale, angles,
  vitesses angulaires, distance barre-hanche, force et puissance estimées. Un clic sur une courbe positionne la vidéo.
* **Vue Simple / Expert** : la vue simple (athlète) montre l'essentiel ; la vue expert ajoute données, révision et historique.

## 4. Réviser (coach)

*Révision coach* : valider ou rejeter l'analyse, commenter, exclure de l'apprentissage, **déplacer un événement** sur l'image courante,
**corriger la position de la barre** (toucher le disque), marquer une pose invalide, puis **Recalculer**. Toutes les corrections sont tracées ;
l'historique des versions conserve les scores précédents.

## 5. Comparer

*Comparison Lab* : 2 à 4 analyses, alignées sur un événement (décollage, pic de vitesse, réception, bas du dip…), lecture synchronisée,
trajectoires superposées, vitesses alignées, tableau des écarts, export avant/après.

## 6. Apprendre l'athlète

*Athlete Intelligence* : maturité (critères explicites), matrice de couverture, recommandations (« ce qu'il manque »), initialisation en 10 étapes,
référentiels (historique > 120 j, actuel ≤ 60 j, performance ≥ 85 % réussies, compétition), **cibles techniques du coach**, versions figées
du référentiel, mémoire de l'athlète (valider / modifier / rejeter), patterns statistiques, suivi des corrections et apprentissage des consignes,
progression par mesure, analyse des vidéos de compétition, assistant analytique.

*Suivre une correction* (depuis le rapport) crée une intervention dont l'efficacité est mesurée automatiquement sur les analyses suivantes
comparables (même mouvement, zone d'intensité voisine, mêmes unités).

## 7. Exporter et transférer

Depuis une analyse : rapport technique (PNG mobile ou PDF), image annotée, **vidéo annotée** (enregistrement réel via MediaRecorder),
CSV brut / filtré, JSON. *Réglages › Motion Intelligence* : packages de transfert, rapport de progression, pondérations du score.
