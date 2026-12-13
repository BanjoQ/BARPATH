# Limites connues

## Ce qu'une vidéo monoculaire ne mesure pas
Forces au sol, centre de pression, activation musculaire, moments articulaires réels, profondeur (axe caméra), risque de blessure.
Les forces et puissances affichées sont des **estimations** d'un modèle « masse ponctuelle = charge seule », uniquement si la vidéo est calibrée et la charge connue.
**Aucun diagnostic médical** n'est produit.

## Mesure
* **Pose** : MediaPipe Pose est un modèle généraliste. Ses performances sur l'haltérophilie (positions profondes, occlusion des membres par la barre,
  bras au-dessus de la tête, vêtements amples) n'ont **pas** été validées dans le cadre de ce développement (aucune vidéo réelle annotée disponible).
  Les angles articulaires sont des **angles apparents dans le plan de l'image** : exacts seulement en vue de profil stricte.
  → À valider selon [PROTOCOLE_VALIDATION.md](PROTOCOLE_VALIDATION.md).
* **Suivi de barre** : validé sur vidéos synthétiques à vérité terrain (voir [TESTS.md](TESTS.md)) — pas encore sur vidéos réelles.
  Risques : disque masqué (mains, rack, autre athlète), disques identiques proches, flou de mouvement important à 30 i/s, contre-jour.
  Les images où le suivi est perdu ne sont pas interpolées au-delà de 60 ms.
* **Calibration** : l'échelle suppose que le disque est dans le plan de la barre et perpendiculaire à l'axe optique. Une erreur de rayon de 5 %
  donne ≈ 5 % d'erreur sur distances et vitesses. La perspective (barre plus proche/éloignée que le plan du disque) n'est pas corrigée.
* **Fréquence** : à 30 i/s, le pic de vitesse est sous-estimé d'environ 8 % sur la vidéo de test ; 60 i/s minimum recommandé.
* **Filtrage** : le lissage sous-estime légèrement les pics très brefs (≈ 3 % sur le pic de vitesse du test à 60 i/s).
* **Événements** : sans pose, « passage des genoux » et « début du second tirage » sont **estimés** à partir de la vitesse (marqués ≈).
* **Classification automatique** du mouvement : règles heuristiques (positions relatives barre/corps), pas un modèle entraîné ; toujours confirmée par l'utilisateur.
* **Orientation** de l'athlète : détectée par la pose (nez devant les oreilles) ; sans pose, valeur choisie par l'utilisateur.

## Scores et apprentissage
* Les **tolérances générales** sont des hypothèses de coaching, pas des normes scientifiques ; elles s'effacent devant le référentiel individuel (≥ 5 valeurs comparables) et les cibles du coach.
* Les **patterns** sont des associations statistiques avec effectifs minimaux ; ce ne sont pas des causalités. Aucune probabilité de réussite n'est calculée.
* L'efficacité des corrections est une **association temporelle** à conditions comparables.

## Plateforme
* Le traitement nécessite que l'application reste **au premier plan** (les navigateurs mobiles suspendent les onglets en arrière-plan) ; reprise automatique.
* WebCodecs requis pour l'accès rapide aux images (iOS 16.4+, Chrome) ; sinon lecture/rVFC (plus lent) ou recherche image par image (lent, quelques minutes pour 10 s de vidéo).
* HEVC n'est pas décodable par tous les navigateurs Android.
* L'export vidéo annotée enregistre en temps réel (durée de lecture) ; format MP4 (Safari) ou WebM (Chrome selon version).
* Pas de synchronisation cloud (choix « Local + packages ») ; pas de modèle de langage (choix « moteur local de règles »).

## Non testé sur appareil réel
Les tests automatisés ont été exécutés sur Chromium (Linux, sans GPU). Le fonctionnement sur iPhone Safari et Google Pixel Chrome physiques,
les performances réelles et la consommation mémoire sur de longues vidéos 4K doivent être vérifiés par l'utilisateur.
