# Installation — GitHub Pages, iPhone, Google Pixel

BARPATH est une application web statique : il suffit de publier les fichiers. Aucun serveur applicatif,
aucune base de données distante, aucune clé d'API.

## 1. Publier sur GitHub Pages

1. Sur github.com : **New repository** → nom `barpath` (public ou privé selon votre offre GitHub ; Pages sur dépôt privé nécessite un plan payant).
2. **Add file › Upload files** : glissez **le contenu** du dossier (pas le dossier lui-même) : `index.html`, `manifest.webmanifest`, `service-worker.js`, `.nojekyll`, `css/`, `js/`, `vendor/`, `icons/`, `docs/`, `tools/`, `README.md`, `LICENCES.md`.
   *Astuce : l'interface web accepte les dossiers par glisser-déposer depuis un ordinateur. Avec Git : `git clone`, copier les fichiers, `git add . && git commit -m "BARPATH 2.0" && git push`.*
3. **Settings › Pages** → *Source : Deploy from a branch* → branche `main`, dossier `/ (root)` → **Save**.
4. Attendez 1 à 2 minutes : l'adresse `https://<compte>.github.io/barpath/` s'affiche dans Settings › Pages.

Le fichier `.nojekyll` désactive le traitement Jekyll (les fichiers sont servis tels quels).
Taille du dépôt ≈ 26 Mo, dont 24 Mo pour le moteur de pose (fichiers < 7 Mo chacun, sous la limite GitHub de 100 Mo).

## 2. iPhone (Safari, iOS 16.4 ou plus récent recommandé)

1. Ouvrez l'adresse GitHub Pages dans **Safari** (l'installation n'est possible que depuis Safari).
2. Bouton **Partager** → **Sur l'écran d'accueil** → **Ajouter**.
3. Lancez BARPATH depuis l'icône : plein écran, fonctionnement hors connexion après le premier chargement.
4. Dans **Video Center › Guide de capture**, touchez **Moteur de pose hors ligne** pour télécharger le moteur (≈ 24 Mo) dans le cache, puis **Demander le stockage persistant**.

Importer des vidéos : *Choisir un fichier* → **Photothèque** (ou Fichiers). Si l'iPhone filme en HEVC
(« Haute efficacité »), la vidéo est lisible sur iPhone ; pour l'analyser aussi sur Android, réglez
*Réglages › Appareil photo › Formats › Le plus compatible* (H.264).

## 3. Google Pixel / Android (Chrome)

1. Ouvrez l'adresse dans **Chrome**.
2. Menu **⋮** → **Installer l'application** (ou *Ajouter à l'écran d'accueil*).
3. Même étape « Moteur de pose hors ligne » et « stockage persistant » que ci-dessus.

Importer des vidéos : sélecteur de fichiers → **Galerie / Photos** ou **Fichiers**.

## 4. Ordinateur

Chrome, Edge, Safari ou Firefox récents. Ouvrez l'adresse GitHub Pages ; Chrome/Edge proposent l'installation
dans la barre d'adresse. L'analyse approfondie est recommandée sur ordinateur (plus rapide).

## 5. Test en local (développement)

```bash
cd barpath
python3 -m http.server 8000
# puis http://localhost:8000
```
La détection de pose et le Service Worker nécessitent `http://localhost` ou `https://` (pas `file://`).

## 6. Mises à jour

Publiez les nouveaux fichiers sur GitHub. L'application récupère la nouvelle version au lancement suivant
(stratégie *network first* pour la page, cache mis à jour en arrière-plan pour les scripts). Les données locales
(programme, séances, vidéos, analyses) ne sont **pas** affectées par une mise à jour. Le numéro de version du cache
se trouve dans `service-worker.js` (`VERSION`) : incrémentez-le à chaque publication pour forcer le renouvellement.

## 7. Compatibilité vérifiée / attendue

| Fonction | iPhone Safari | Pixel Chrome | Ordinateur Chrome |
|---|---|---|---|
| Application, hors connexion, installation | oui | oui | oui |
| Lecture H.264 | oui | oui | oui |
| Lecture HEVC | oui | selon l'appareil | selon l'OS |
| Décodage WebCodecs (analyse rapide) | iOS 16.4+ | oui | oui |
| Repli lecture + `requestVideoFrameCallback` | iOS 15.4+ | oui | oui |
| Détection de pose (WASM + WebGL) | oui | oui | oui |
| Export vidéo annotée (MediaRecorder) | MP4 | WebM ou MP4 selon version | WebM / MP4 |
| Partage natif de fichiers | oui | oui | selon l'OS |

Les tests automatisés ont été exécutés sur Chromium 158 (Linux, sans GPU) ; voir [TESTS.md](TESTS.md).
Les tests sur iPhone et Pixel physiques restent à réaliser par l'utilisateur (voir [PROTOCOLE_VALIDATION.md](PROTOCOLE_VALIDATION.md)).
