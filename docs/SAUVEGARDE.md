# Sauvegarde et transfert entre appareils

BARPATH n'utilise **aucun serveur** : les données sont dans le navigateur de chaque appareil. Il n'y a donc
**pas de synchronisation automatique** entre l'iPhone, le Pixel et l'ordinateur (et l'application ne prétend pas en faire).

## Ce qui protège vos données

1. **Stockage persistant** : Video Center › Guide de capture › *Demander le stockage persistant* (après installation sur l'écran d'accueil).
   Sans cela, le navigateur peut effacer les données en cas de manque d'espace.
2. **Sauvegarde JSON** (Réglages › Sauvegarde) : programme, séances, réglages, métadonnées vidéo et analyses (sans fichiers vidéo ni données brutes).
3. **Motion Data Package** (Réglages › Motion Intelligence) : analyses + données brutes + référentiels + mémoire + corrections, sans vidéos. Léger.
4. **Complete Athlete Package** : tout le profil de l'athlète + Motion Intelligence + vidéos marquées « partageables » (option).

## Transférer de l'iPhone vers le Pixel (ou l'inverse)

1. Appareil source : Réglages › Motion Intelligence › **Exporter un package** → partager le ZIP (AirDrop, Fichiers, Drive, e-mail…).
2. Appareil cible : Réglages › Motion Intelligence › **Importer un package** → choisir le ZIP → vérifier le résumé → Importer.
3. Les éléments déjà présents (même identifiant ou même empreinte vidéo) sont ignorés : on peut réimporter sans créer de doublons.

Limites : un package avec vidéos est construit en mémoire ; au-delà de quelques centaines de Mo, préférez le package sans vidéos
ou un transfert depuis un ordinateur. Les vidéos HEVC d'un iPhone peuvent ne pas être lisibles sur certains Android
(les analyses importées restent consultables : mesures, rapport, graphiques).

## Supprimer

* Video Center › sélection › Supprimer : **fichiers vidéo seulement** (les mesures restent, « Média source supprimé ») ou **tout**
  (le référentiel individuel est alors recalculé sans ces données).
* Réglages › Motion Intelligence › Supprimer les données vidéo (athlète actif).
