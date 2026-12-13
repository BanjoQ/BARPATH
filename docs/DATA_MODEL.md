# Modèle de données

## Stockage

IndexedDB `barpath` (version 2) :

| Store | Clé | Contenu |
|---|---|---|
| `kv` | `state` | état de l'application (JSON) — programme, séances, athlètes, réglages, `motion` |
| `videos` | id vidéo | fichier vidéo original (Blob) |
| `motion` | `raw:<analysisId>` | données brutes d'analyse |
| `motion` | `ft:<videoId>` | timestamps réels des images (s) |
| `thumbs` | id vidéo | miniature (data URL JPEG) |

Repli `localStorage` (état seulement) si IndexedDB est indisponible ; les vidéos nécessitent IndexedDB.

## `S.motion`

```js
{
  videos: [Video], analyses: [Analysis], collections: [{id, name, athleteId, createdAt}],
  memory: [{key, athleteId, status: 'auto'|'validated'|'rejected'|'deleted', text?, manual?, kind?, updated}],
  interventions: [Intervention], patterns: [{key, status, note}], targets: {movement: {metricId: {lo, hi}}},
  baselineVersions: [{id, athleteId, movement, date, label, metrics, pinned}], queue: [{videoId, status, analysisId?, progress?, error?}],
  settings: { defaultMode, discDiameter, view, overlays, scoreWeights: {key: {dimId: w}},
              learning: { recencyHalfLifeDays, minDQS, validatedBoost } }
}
```

### Video
`id, athleteId, fileName, size, mime, fingerprint, importedAt, lastModified, fileCreation, fileCreationSource, device,
duration, width, height, fps, fpsSource, frameCount, frameTimesEstimated, codec, container, rotation, vfr, slowFactor,
mode ('linked'|'free'|'historical'), link {logId?, workoutId?, sessionId, entryIdx, setIdx, setN}, movement, load,
realDate, realDatePrecision ('day'|'month'|'year'|'unknown'), reps, result, attempt, camera, cameraAuto, context, comp,
bw, rpe, objective, comment, cueUsed, coachComment, usage ('learning'|'history'|'analysis'|'reference'|'excluded'),
shareCoach, source, collections[], reference, hasMedia, mediaDeletedAt, lastAnalysis, lastMQS, lastDQS`

Dates distinctes : date réelle (avec précision), date de création du fichier, date d'import, dates des analyses (dans les analyses).

### Analysis
`id, videoId, athleteId, createdAt, updatedAt, engines{…}, status ('setup'|'processing'|'interrupted'|'completed'|'error'),
mode, movement, load, prRef {lift, value, date, approximate}, relInt, meta {camera, context, result},
video {width, height, fps, fpsSource, frameCount, duration, slowFactor, vfr}, range {t0, t1},
calib {method, discX, discY, discPx, discDiameterM, refA, refB, refPx, refDistM, pxPerM, verticalDeg, vertA, vertB,
facing, facingMode, facingAuto, roi, camComp, startT, auto, autoScore, quality},
captureMethod, analysisFps, poseFps, processingSec, hasPoseEngine, progress,
result {reps: [{kind, w {a, b, peak}, ev {event: index}, evT, src {event: 'detected'|'estimated'|'coach'},
metrics {id: {v, t, i, conf, confScore, confReasons}}, score {key, mqs, coverage, dims[], checklist[], reason}, result}],
dqs, dqsParts[], unit ('m'|'D'|'px'), view, viewAuto, side, fps, origFps, hasPose, classification, warnings[], filter, poseFilter, n},
report {summary, observations[], strengths[], limitations[], hypotheses[], corrections[], cues[], exercises[], protocol{},
missing[], sources[], triggered[], confidence, adaptations[], period},
overrides {events: {repIndex: {event: frameIndex}}}, corrections[], coachReview {status, comment, rejectedHyp[], at},
excluded, reviewRequired, history [{at, engines, mqs, dqs, reason}]`

### Données brutes (`raw:<id>`)
`idx[]` (indices d'image), `t[]` (temps média, s), `bar {x[], y[], score[], status[]}` (pixels continus de l'image affichée),
`cam {dx[], dy[]}`, `pose[]` (33 × [x, y, z, visibilité] en pixels ou null), `manualBar {k: [x, y]}`, `poseExcluded {k: true}`,
`poseOrig {k: […]}`, `next` (reprise).

### Intervention
`id, athleteId, createdAt, analysisId, rule, problem, cue, exercise, weeks, metric, initial, direction ('increase'|'decrease'),
movement, zone, unit, status, feedback {understand, apply, compensation}`

## Packages (transfert entre appareils)

ZIP (stockage sans compression) :
```
manifest.json   {format: 'barpath-package', kind: 'motion'|'complete', version, app, schema, exportedAt, athlete, counts}
data.json       {motion: {...}, athlete?, sessions?, logs?, readiness?, techScores?, macrocycles?, competitions?, autoreg?, reviews?, milestones?, exercises?}
raw/<analysisId>.json   ft/<videoId>.json   thumbs/<videoId>.txt   videos/<videoId>  (si demandé et vidéo partageable)
```
Import : fusion sans écrasement, doublons détectés par identifiant et empreinte vidéo.
