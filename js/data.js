/* ================================================================
   BARPATH — Seed data: exercise library, athlete, macrocycle generator
   ================================================================ */
const FAMILIES = [
  ['comp', 'Competition Lifts'], ['snatchVar', 'Snatch Variations'], ['cleanVar', 'Clean Variations'], ['jerkVar', 'Jerk Variations'],
  ['pulls', 'Pulls'], ['squats', 'Squats'], ['overhead', 'Overhead Strength'], ['core', 'Core Stability'],
  ['shoulder', 'Shoulder Stability'], ['hip', 'Hip Stability'], ['mobility', 'Mobility'], ['recovery', 'Recovery']];
const famName = k => (FAMILIES.find(f => f[0] === k) || [k, k])[1];

// Functional color code (consistent everywhere, incl. exports)
const COLORS = { snatch: '#4263EB', clean: '#0EA5B7', jerk: '#8057E8', strength: '#142039', phys: '#F4A340', recovery: '#00B894', comp: '#2946C7', alert: '#E45D6B' };
const COLOR_LABEL = () => ({ snatch: L('Arraché', 'Snatch'), clean: L('Épaulé', 'Clean'), jerk: L('Jeté', 'Jerk'), strength: L('Force / squat', 'Strength / squat'), phys: L('Prépa physique', 'Physical prep'), recovery: L('Récupération', 'Recovery'), comp: L('Compétition', 'Competition'), alert: L('Échec / alerte', 'Failure / alert') });

const REF_LABEL = () => ({ snatch: 'PR Snatch', cj: 'PR Clean & Jerk', clean: 'PR Clean', jerk: 'PR Jerk', backSquat: 'PR Back Squat', frontSquat: 'PR Front Squat', powerSnatch: 'PR Power Snatch', powerClean: 'PR Power Clean' });

function ex(id, name, fam, color, o = {}) {
  return Object.assign({ id, name, cat: fam, color, ref: null, unit: 'kg', method: 'pct', desc: '', goal: '', cues: '', errors: '', tempo: '', rest: 120, video: '', notes: '', sides: false, lift: null, components: null, progressions: '', regressions: '', custom: false }, o);
}
const SEED_EXERCISES = () => [
  ex('snatch', 'Snatch', 'comp', 'snatch', { ref: 'snatch', lift: 'snatch', desc: 'Arraché complet en réception basse.', goal: 'Mouvement de compétition.', cues: 'Barre proche · extension verticale · engagement actif sous la barre · stabiliser la réception', errors: 'Barre en arc de cercle, coup de bassin vers l\'avant, réception instable', rest: 120 }),
  ex('cj', 'Clean & Jerk', 'comp', 'clean', { ref: 'cj', lift: 'cj', components: ['Clean', 'Jerk'], desc: 'Épaulé-jeté complet.', goal: 'Mouvement de compétition.', cues: 'Épaulé solide · dip vertical · verrouillage immédiat', errors: 'Projection de la barre vers l\'avant au jeté, verrouillage tardif', rest: 150 }),
  ex('tall_snatch', 'Tall Snatch', 'snatchVar', 'snatch', { ref: 'snatch', desc: 'Départ debout sur pointes de pieds réduites, barre aux hanches ; passage sous la barre sans élan.', goal: 'Vitesse de passage et engagement actif des bras.', cues: 'Tirer le corps sous la barre · coudes hauts et dehors · réception active', errors: 'Saut vers l\'arrière, bras passifs', rest: 75 }),
  ex('pp_snatch_paused', 'Paused Power Position Snatch', 'snatchVar', 'snatch', { ref: 'snatch', desc: 'Arraché depuis la position de puissance avec pause de 2 s.', goal: 'Verticalité de l\'extension, réduction de l\'impulsion horizontale.', cues: 'Pause 2 s barre au contact · pousser le sol · barre proche', errors: 'Coup de hanche horizontal, barre qui s\'éloigne', tempo: 'Pause 2 s', rest: 90 }),
  ex('pp_snatch', 'Power Position Snatch', 'snatchVar', 'snatch', { ref: 'snatch', desc: 'Arraché depuis la position de puissance.', goal: 'Extension verticale et turnover.', cues: 'Poussée verticale · barre proche', rest: 90 }),
  ex('nofoot_snatch', 'No Foot Snatch', 'snatchVar', 'snatch', { ref: 'snatch', desc: 'Arraché sans déplacement des pieds.', goal: 'Verticalité de la trajectoire et stabilité des appuis.', cues: 'Pieds fixes · extension complète · réception équilibrée', errors: 'Barre devant, appuis instables', rest: 90 }),
  ex('snatch_balance_paused', 'Paused Snatch Balance', 'snatchVar', 'snatch', { ref: 'snatch', desc: 'Snatch balance avec pause en réception.', goal: 'Engagement sous la barre et stabilité en réception.', cues: 'Pousser activement sous la barre · pause 2 s en bas', tempo: 'Pause 2 s', rest: 90 }),
  ex('snatch_balance', 'Snatch Balance', 'snatchVar', 'snatch', { ref: 'snatch', desc: 'Passage rapide sous la barre depuis la nuque.', goal: 'Vitesse sous la barre.', rest: 90 }),
  ex('power_snatch', 'Power Snatch', 'snatchVar', 'snatch', { ref: 'powerSnatch', desc: 'Arraché en réception haute.', goal: 'Explosivité.', rest: 90 }),
  ex('hang_snatch', 'Hang Snatch', 'snatchVar', 'snatch', { ref: 'snatch', desc: 'Arraché départ suspendu au-dessus du genou.', goal: 'Position et extension.', rest: 90 }),
  ex('hang_snatch_snatch', 'Hang Snatch + Snatch', 'snatchVar', 'snatch', { ref: 'snatch', components: ['Hang Snatch', 'Snatch'], desc: 'Complexe arraché suspendu + arraché.', goal: 'Régularité de trajectoire.', rest: 120 }),
  ex('clean', 'Clean', 'cleanVar', 'clean', { ref: 'clean', lift: 'clean', desc: 'Épaulé complet.', goal: 'Force et technique de l\'épaulé.', rest: 120 }),
  ex('power_clean', 'Power Clean', 'cleanVar', 'clean', { ref: 'powerClean', desc: 'Épaulé en réception haute.', rest: 90 }),
  ex('hang_clean', 'Hang Clean', 'cleanVar', 'clean', { ref: 'clean', rest: 90 }),
  ex('clean_2jerks', 'Clean + 2 Jerks', 'cleanVar', 'clean', { ref: 'cj', components: ['Clean', 'Jerk', 'Jerk'], desc: 'Un épaulé suivi de deux jetés.', goal: 'Régularité et verticalité du jeté sous fatigue.', cues: 'Dip vertical · drive vertical · verrouillage immédiat', rest: 150 }),
  ex('clean_fs_jerk', 'Clean + Front Squat + Jerk', 'cleanVar', 'clean', { ref: 'cj', components: ['Clean', 'Front Squat', 'Jerk'], rest: 150 }),
  ex('tall_jerk', 'Tall Jerk', 'jerkVar', 'jerk', { ref: 'jerk', desc: 'Départ debout, barre sur les épaules : passage sous la barre sans dip/drive.', goal: 'Timing bras-jambes et vitesse de passage.', cues: 'Pousser le corps sous la barre · verrouillage immédiat', rest: 75 }),
  ex('tempo_jerk_dip', 'Tempo Jerk Dip', 'jerkVar', 'jerk', { ref: 'jerk', desc: 'Dip lent contrôlé puis drive.', goal: 'Verticalité du dip.', tempo: '3-1-X', cues: 'Poids sur le milieu du pied · buste vertical', errors: 'Genoux vers l\'avant, buste qui bascule', rest: 90 }),
  ex('jerk_balance', 'Jerk Balance', 'jerkVar', 'jerk', { ref: 'jerk', desc: 'Depuis la fente partielle, passage en fente complète.', goal: 'Stabilité de la fente, avancée du pied avant.', rest: 75 }),
  ex('paused_split_jerk', 'Paused Split Jerk', 'jerkVar', 'jerk', { ref: 'jerk', desc: 'Jeté fendu avec pause en fin de dip.', goal: 'Contrôle du dip et verticalité du drive.', tempo: 'Pause 1–2 s', rest: 90 }),
  ex('split_jerk_hold', 'Split Jerk Hold', 'jerkVar', 'jerk', { ref: 'jerk', unit: 'sec', desc: 'Maintien en fente, barre verrouillée.', goal: 'Stabilité de la fente et du bassin.', rest: 75 }),
  ex('jerk_rack', 'Split Jerk (from rack)', 'jerkVar', 'jerk', { ref: 'jerk', lift: 'jerk', desc: 'Jeté fendu depuis les chandelles.', goal: 'Spécificité du jeté.', rest: 120 }),
  ex('snatch_pull', 'Snatch Pull', 'pulls', 'snatch', { ref: 'snatch', desc: 'Tirage d\'arraché.', goal: 'Force spécifique et trajectoire.', cues: 'Barre proche · extension verticale complète', rest: 120 }),
  ex('clean_pull', 'Clean Pull', 'pulls', 'clean', { ref: 'clean', desc: 'Tirage d\'épaulé.', goal: 'Force spécifique.', rest: 120 }),
  ex('snatch_pull_snatch', 'Snatch Pull + Snatch', 'pulls', 'snatch', { ref: 'snatch', components: ['Snatch Pull', 'Snatch'], rest: 120 }),
  ex('back_squat', 'Back Squat', 'squats', 'strength', { ref: 'backSquat', method: 'rpe', lift: 'backSquat', desc: 'Squat barre sur la nuque.', goal: 'Force générale des membres inférieurs.', rest: 180 }),
  ex('front_squat', 'Front Squat', 'squats', 'strength', { ref: 'frontSquat', method: 'rpe', lift: 'frontSquat', desc: 'Squat barre devant.', goal: 'Force spécifique à l\'épaulé.', rest: 180 }),
  ex('paused_ohs', 'Paused Overhead Squat', 'squats', 'snatch', { ref: 'snatch', desc: 'Squat bras tendus avec pause en bas.', goal: 'Stabilité overhead et en réception.', tempo: 'Pause 2 s', rest: 90 }),
  ex('ohs', 'Overhead Squat', 'squats', 'snatch', { ref: 'snatch', rest: 90 }),
  ex('push_press', 'Push Press', 'overhead', 'jerk', { ref: 'jerk', rest: 120 }),
  ex('bn_press', 'Behind the Neck Press', 'overhead', 'jerk', { ref: 'jerk', method: 'rpe', rest: 90 }),
  ex('pallof_press', 'Pallof Press', 'core', 'phys', { unit: 'reps', method: 'rpe', sides: true, desc: 'Presse anti-rotation à l\'élastique ou à la poulie.', goal: 'Anti-rotation, contrôle lombo-pelvien.', cues: 'Bassin neutre · bras tendus 2 s · expiration contrôlée', errors: 'Rotation du buste, cambrure', progressions: 'Demi-genou → debout → fente', regressions: 'Genoux au sol', rest: 45 }),
  ex('loaded_dead_bug', 'Loaded Dead Bug', 'core', 'phys', { unit: 'reps', method: 'load', sides: true, desc: 'Dead bug avec charge légère.', goal: 'Anti-extension.', cues: 'Lombaires plaquées · extension lente 3 s', errors: 'Décollement lombaire', tempo: 'Extension 3 s', rest: 45 }),
  ex('suitcase_carry', 'Suitcase Carry', 'core', 'phys', { unit: 'm', method: 'load', sides: true, desc: 'Marche avec une charge unilatérale.', goal: 'Anti-inclinaison latérale.', cues: 'Épaules horizontales · pas contrôlés', errors: 'Inclinaison du buste', rest: 60 }),
  ex('side_plank', 'Side Plank', 'core', 'phys', { unit: 'sec', method: 'bw', sides: true, goal: 'Anti-inclinaison latérale.', rest: 45 }),
  ex('hollow_hold', 'Hollow Hold', 'core', 'phys', { unit: 'sec', method: 'bw', goal: 'Gainage antérieur.', rest: 45 }),
  ex('bu_kb_carry', 'Bottom-Up KB Overhead Carry', 'shoulder', 'phys', { unit: 'm', method: 'load', sides: true, desc: 'Marche kettlebell à l\'envers au-dessus de la tête.', goal: 'Stabilité overhead et scapulaire.', cues: 'Poignet neutre · coude verrouillé · côtes basses', errors: 'Cambrure, kettlebell qui bascule', rest: 60 }),
  ex('serratus_wall_slide', 'Serratus Wall Slide', 'shoulder', 'phys', { unit: 'reps', method: 'bw', desc: 'Glissement des avant-bras au mur avec protraction.', goal: 'Contrôle scapulaire.', tempo: 'Pause 2 s', rest: 45 }),
  ex('prone_ytw', 'Prone Y-T-W', 'shoulder', 'phys', { unit: 'reps', method: 'bw', goal: 'Stabilité scapulaire.', rest: 45 }),
  ex('iso_split_squat', 'Isometric Split Squat', 'hip', 'phys', { unit: 'sec', method: 'load', sides: true, desc: 'Maintien isométrique en fente.', goal: 'Stabilité des appuis et contrôle isométrique.', cues: 'Bassin de face · genou aligné', rest: 45 }),
  ex('sl_rdl', 'Single Leg RDL', 'hip', 'phys', { unit: 'reps', method: 'load', sides: true, desc: 'Soulevé de terre jambe tendue unilatéral.', goal: 'Contrôle unilatéral du bassin.', tempo: '3-2-1', cues: 'Bassin horizontal · dos neutre', errors: 'Ouverture de hanche', rest: 60 }),
  ex('copenhagen', 'Copenhagen Plank', 'hip', 'phys', { unit: 'sec', method: 'bw', sides: true, goal: 'Stabilité frontale du bassin.', rest: 45 }),
  ex('step_down', 'Controlled Step Down', 'hip', 'phys', { unit: 'reps', method: 'bw', sides: true, goal: 'Contrôle du genou et du bassin.', rest: 45 }),
  ex('thoracic_ext', 'Thoracic Extension', 'mobility', 'recovery', { unit: 'reps', method: 'bw', goal: 'Mobilité thoracique.', rest: 30 }),
  ex('ankle_mob', 'Ankle Dorsiflexion Drill', 'mobility', 'recovery', { unit: 'reps', method: 'bw', sides: true, goal: 'Mobilité de cheville.', rest: 30 }),
  ex('hip_9090', '90/90 Hip Switch', 'mobility', 'recovery', { unit: 'reps', method: 'bw', goal: 'Mobilité de hanche.', rest: 30 }),
  ex('easy_bike', 'Easy Bike', 'recovery', 'recovery', { unit: 'sec', method: 'rpe', goal: 'Récupération active.', rest: 0 }),
  ex('breathing', 'Breathing Reset (90/90)', 'recovery', 'recovery', { unit: 'sec', method: 'bw', goal: 'Retour au calme.', rest: 0 }),
];

/* ---------- Athlete ---------- */
function seedAthlete() {
  const id = uid('ath');
  return {
    id, firstName: '', lastName: '', photo: null, age: 31, bodyweight: null, category: '-57 kg', height: null, seniority: '', club: '',
    constraints: 'Lundi et vendredi : séances courtes (45–60 min). Mercredi et samedi : séances majeures (90–120 min).', injuries: '', availability: 'Lun · Mar · Mer · Ven · Sam', history: '',
    prs: { snatch: 68, cj: 82, clean: null, jerk: null, backSquat: null, frontSquat: null, powerSnatch: null, powerClean: null },
    prHistory: [{ id: uid('pr'), lift: 'snatch', value: 68, date: null, note: L('PR initial déclaré', 'Initial declared PR') }, { id: uid('pr'), lift: 'cj', value: 82, date: null, note: L('PR initial déclaré', 'Initial declared PR') }],
    competitions: [
      { id: uid('ch'), name: L('Meilleur total en compétition', 'Best competition total'), date: '', category: L('Autre catégorie', 'Other category'), snatch: null, cj: null, total: 149, note: L('Réalisé dans une autre catégorie de poids.', 'Achieved in another weight category.') },
      { id: uid('ch'), name: L('Dernière compétition', 'Last competition'), date: '', category: '', snatch: null, cj: null, total: 141, note: '' }],
    goals: { qualification: 145, prepMin: 147, prepMax: 150 },
    frequency: L('4 séances spécifiques + 1 séance complémentaire', '4 specific sessions + 1 complementary session'),
    strengths: ['Très bonne explosivité.', 'Très bonne mobilité.', 'Bonne maîtrise technique générale.', 'Épaulé relativement facile.', 'Potentiel de performance compatible avec la qualification.'],
    limiters: seedLimiters(),
    readinessWeights: null,
    createdAt: new Date().toISOString(),
  };
}
function lim(group, title, priority, correctives, objective, indicator, hypothesis = false) {
  return { id: uid('lim'), group, title, desc: '', priority, correctives, objective, indicator, initialObs: '', history: [], status: hypothesis ? 'hypothesis' : 'active', hypothesis };
}
function seedLimiters() {
  return [
    lim('snatch', 'Trajectoire de barre en arc de cercle', 'high', ['pp_snatch_paused', 'nofoot_snatch', 'snatch_pull'], 'Trajectoire plus verticale, barre proche du corps.', 'Critère « Proximité de la barre » du Snatch Score ≥ 1,5 en moyenne.'),
    lim('snatch', 'Impulsion horizontale excessive au niveau du bassin', 'high', ['pp_snatch_paused', 'tall_snatch'], 'Extension verticale sans projection.', 'Critère « Verticalité de l\'extension » ≥ 1,5 ; baisse de la cause « Coup de bassin excessif ».'),
    lim('snatch', 'Instabilité en réception', 'high', ['snatch_balance_paused', 'paused_ohs'], 'Réceptions stables à 70–75 % fin décembre.', 'Part de barres « réussie et propre » ≥ 70 % entre 70 et 80 %.'),
    lim('snatch', 'Régularité insuffisante sous charge', 'medium', ['snatch'], 'Taux de réussite stable au-dessus de 80 %.', 'Taux de réussite à l\'arraché ≥ 80 % dans la zone 80–89 %.'),
    lim('jerk', 'Projection de la barre vers l\'avant', 'high', ['tempo_jerk_dip', 'paused_split_jerk'], 'Dip et drive verticaux.', 'Critères « Verticalité du dip / drive » ≥ 1,5.'),
    lim('jerk', 'Verrouillage tardif des bras', 'high', ['tall_jerk', 'jerk_balance'], 'Verrouillage immédiat.', 'Critère « Verrouillage des coudes » ≥ 1,5 ; baisse de la cause « Verrouillage incomplet ».'),
    lim('jerk', 'Instabilité potentielle en fente', 'medium', ['split_jerk_hold', 'iso_split_squat'], 'Fente stable et symétrique.', 'Critère « Stabilité de la fente » ≥ 1,5.'),
    lim('jerk', 'Manque de régularité des tentatives', 'medium', ['clean_2jerks'], 'Régularité au-dessus de 85 %.', 'Taux de réussite au jeté ≥ 80 % au-dessus de 85 %.'),
    lim('phys', 'Core Stability', 'medium', ['loaded_dead_bug', 'pallof_press'], 'À évaluer.', 'Qualité d\'exécution et charges progressives.', true),
    lim('phys', 'Contrôle lombo-pelvien', 'medium', ['loaded_dead_bug', 'sl_rdl'], 'À évaluer.', 'Qualité d\'exécution observée.', true),
    lim('phys', 'Stabilité scapulaire', 'medium', ['serratus_wall_slide', 'prone_ytw'], 'À évaluer.', 'Qualité d\'exécution observée.', true),
    lim('phys', 'Stabilité overhead', 'medium', ['bu_kb_carry', 'paused_ohs'], 'À évaluer.', 'Distance / charge tenue avec contrôle.', true),
    lim('phys', 'Contrôle unilatéral du bassin', 'low', ['sl_rdl', 'suitcase_carry'], 'À évaluer.', 'Asymétrie droite / gauche observée.', true),
    lim('phys', 'Stabilité des appuis', 'low', ['iso_split_squat', 'step_down'], 'À évaluer.', 'Qualité d\'exécution observée.', true),
    lim('phys', 'Contrôle isométrique', 'low', ['iso_split_squat', 'split_jerk_hold'], 'À évaluer.', 'Durées tenues avec qualité.', true),
  ];
}

/* ---------- Macrocycle: Road to 145 kg ---------- */
const PHASES = [
  { key: 'diag', name: 'Diagnostic', goal: 'Calibration et correction technique', imin: 60, imax: 70, color: '#5B6B8C' },
  { key: 'tech', name: 'Technical Development', goal: 'Acquisition technique', imin: 65, imax: 75, color: '#4263EB' },
  { key: 'cons', name: 'Consolidation', goal: 'Stabilisation des corrections', imin: 70, imax: 80, color: '#3654D9' },
  { key: 'deload', name: 'Deload', goal: 'Assimilation et récupération', imin: 60, imax: 72, color: '#00B894' },
  { key: 'int', name: 'Intensification', goal: 'Transfert vers les charges élevées', imin: 75, imax: 85, color: '#8057E8' },
  { key: 'spec', name: 'Specific Development', goal: 'Technique sous charge', imin: 80, imax: 90, color: '#6B44D6' },
  { key: 'precomp', name: 'Pre-Competition', goal: 'Validation des capacités', imin: 85, imax: 94, color: '#2946C7' },
  { key: 'peak', name: 'Peaking', goal: 'Validation des ouvertures', imin: 85, imax: 92, color: '#1F359E' },
  { key: 'taper', name: 'Taper', goal: 'Affûtage et compétition', imin: 60, imax: 80, color: '#0EA5B7' },
];
function mesoSheet(o) {
  return Object.assign({ mainGoal: '', secondaryGoals: '', duration: '', rationale: '', physio: '', technical: '', priorityEx: '', intensity: '', volume: '', fatigue: '', success: '', transition: '', vigilance: '', coachNotes: '' }, o);
}
function seedMesocycles() {
  return [
    { id: uid('meso'), name: 'Technical Development', weeks: [1, 2, 3], color: '#4263EB', objectives: ['Améliorer la trajectoire à l\'arraché.', 'Réduire l\'impulsion horizontale.', 'Stabiliser la réception.', 'Corriger la verticalité du jeté.', 'Améliorer le timing des bras.', 'Développer les qualités complémentaires.'],
      sheet: mesoSheet({ mainGoal: 'Corriger les facteurs limitants techniques identifiés (trajectoire, impulsion horizontale, réception, verticalité du jeté).', secondaryGoals: 'Développer les qualités complémentaires (stabilité, contrôle lombo-pelvien) ; calibrer les charges.', duration: '3 semaines', rationale: 'Les corrections techniques s\'acquièrent mieux à intensité modérée, avec un volume d\'éducatifs élevé et un feedback fréquent, avant tout transfert vers les charges lourdes.', physio: 'Maintien de la force, coordination intra- et intermusculaire, tolérance au volume.', technical: 'Trajectoire plus verticale, barre proche, engagement actif sous la barre, dip/drive verticaux.', priorityEx: 'Paused Power Position Snatch, No Foot Snatch, Paused Snatch Balance, Tempo Jerk Dip, Paused Split Jerk.', intensity: '60–80 % selon les exercices', volume: 'Modéré à élevé sur les éducatifs', fatigue: 'Modérée', success: 'Snatch Score et Jerk Score en progression ; réceptions stables à 70–75 %.', transition: 'Scores techniques ≥ 7/10 sur les mouvements cibles ; absence de douleur.', vigilance: 'Ne pas augmenter les charges si les corrections ne tiennent pas ; surveiller la fatigue du mardi avant le mercredi.' }) },
    { id: uid('meso'), name: 'Deload', weeks: [4], color: '#00B894', objectives: ['Diminuer la fatigue.', 'Maintenir les automatismes.', 'Assimiler les corrections.', 'Préparer l\'intensification.'],
      sheet: mesoSheet({ mainGoal: 'Réduire la fatigue accumulée tout en conservant les automatismes.', secondaryGoals: 'Assimiler les corrections ; préparer l\'intensification.', duration: '1 semaine', rationale: 'Une réduction de volume d\'environ 30–40 % avec une intensité contenue favorise l\'expression des adaptations.', physio: 'Dissipation de la fatigue.', technical: 'Consolidation des automatismes.', priorityEx: 'Mouvements de compétition légers, éducatifs ciblés.', intensity: '60–72 %', volume: 'Réduit', fatigue: 'Faible', success: 'Readiness en hausse, sensations positives.', transition: 'Fatigue déclarée en baisse.', vigilance: 'Ne pas transformer le deload en semaine de tests.' }) },
    { id: uid('meso'), name: 'Intensification & Specific Development', weeks: [5, 6, 7], color: '#8057E8', objectives: ['Transférer les corrections aux charges élevées.', 'Maintenir la force.', 'Réduire progressivement les éducatifs.', 'Augmenter la spécificité compétitive.', 'Valider les performances intermédiaires.'],
      sheet: mesoSheet({ mainGoal: 'Transférer les corrections techniques aux charges de 80–94 %.', secondaryGoals: 'Maintenir la force ; valider les objectifs intermédiaires de mi- et fin janvier.', duration: '3 semaines', rationale: 'Augmentation progressive de l\'intensité et de la spécificité, réduction du volume d\'éducatifs.', physio: 'Expression de la force maximale spécifique.', technical: 'Stabilité de la technique sous charge.', priorityEx: 'Snatch, Clean & Jerk, Split Jerk, pulls lourds.', intensity: '75–94 %', volume: 'Modéré, en baisse', fatigue: 'Modérée à élevée', success: 'Arraché maîtrisé 62–64 kg et EJ 76–78 kg fin janvier.', transition: 'Taux de réussite ≥ 75 % au-dessus de 85 %.', vigilance: 'Deux échecs consécutifs : arrêt des tentatives lourdes. Surveiller la Readiness.' }) },
    { id: uid('meso'), name: 'Peaking & Taper', weeks: [8, 9], color: '#2946C7', objectives: ['Réduire la fatigue résiduelle.', 'Maintenir les sensations.', 'Valider les charges d\'ouverture.', 'Optimiser l\'expression de la performance.', 'Préparer la qualification.'],
      sheet: mesoSheet({ mainGoal: 'Arriver frais et confiant le jour de la compétition.', secondaryGoals: 'Valider les ouvertures (62 kg / 76 kg).', duration: '2 semaines', rationale: 'Réduction marquée du volume avec maintien d\'une intensité suffisante pour conserver les qualités.', physio: 'Dissipation de la fatigue, maintien de la force.', technical: 'Automatismes compétitifs.', priorityEx: 'Mouvements de compétition.', intensity: '60–92 %', volume: 'Faible', fatigue: 'Faible', success: 'Ouvertures validées facilement.', transition: '—', vigilance: 'Aucune nouveauté technique ; préparer la pesée.' }) },
  ];
}

// Prescription item helper
function it(exId, sets, reps, o = {}) { return Object.assign({ id: uid('it'), exId, sets, reps, pctMin: null, pctMax: null, rpeMin: null, rpeMax: null, tempo: '', rest: null, note: '', perSide: false, value: null, valueUnit: null, loadTxt: '' }, o); }
const P = (a, b) => ({ pctMin: a, pctMax: b });
const R = (a, b) => ({ rpeMin: a, rpeMax: b ?? a });

// Week-by-week program (base initiale à valider par le coach)
function weekProgram(w) {
  const prog = {};
  // ---- Monday: Snatch technical focus
  if (w <= 3) prog.mon = [it('tall_snatch', 3, 3, P(25, 35)), it('pp_snatch_paused', 4, 2, P(50, 60)), it('nofoot_snatch', 4, 2, P(60, 70)), it('snatch_balance_paused', 3, 2, P(65, 75)), it('pallof_press', 2, 8, Object.assign(R(6), { perSide: true }))];
  else if (w === 4) prog.mon = [it('tall_snatch', 2, 3, P(25, 30)), it('pp_snatch_paused', 3, 2, P(50, 55)), it('nofoot_snatch', 3, 2, P(60, 65)), it('snatch_balance_paused', 2, 2, P(60, 70))];
  else if (w <= 6) prog.mon = [it('tall_snatch', 2, 3, P(30, 35)), it('pp_snatch_paused', 3, 2, P(55, 65)), it('snatch', 4, 2, w === 5 ? P(70, 78) : P(72, 80)), it('snatch_balance_paused', 3, 2, P(70, 80))];
  else if (w === 7) prog.mon = [it('tall_snatch', 2, 2, P(30, 35)), it('snatch', 4, 1, P(75, 82)), it('snatch_balance', 2, 2, P(70, 78))];
  else if (w === 8) prog.mon = [it('tall_snatch', 2, 2, P(30, 35)), it('snatch', 3, 1, P(70, 78))];
  // ---- Tuesday: physical preparation
  const physFull = [it('loaded_dead_bug', 3, 6, { perSide: true, tempo: 'Extension 3 s' }), it('suitcase_carry', 3, 1, { perSide: true, value: 20, valueUnit: 'm', note: 'Contrôle postural' }), it('bu_kb_carry', 3, 1, { perSide: true, value: 15, valueUnit: 'm', loadTxt: 'Charge légère' }), it('serratus_wall_slide', 3, 10, { tempo: 'Pause 2 s' }), it('iso_split_squat', 3, 1, { perSide: true, value: 20, valueUnit: 's' }), it('sl_rdl', 2, 6, { perSide: true, tempo: '3-2-1' })];
  if (w <= 3) prog.tue = physFull;
  else if (w === 4) prog.tue = [it('loaded_dead_bug', 2, 6, { perSide: true, tempo: 'Extension 3 s' }), it('bu_kb_carry', 2, 1, { perSide: true, value: 15, valueUnit: 'm', loadTxt: 'Charge légère' }), it('serratus_wall_slide', 2, 10, { tempo: 'Pause 2 s' }), it('iso_split_squat', 2, 1, { perSide: true, value: 20, valueUnit: 's' })];
  else if (w <= 6) prog.tue = [it('loaded_dead_bug', 3, 6, { perSide: true, tempo: 'Extension 3 s' }), it('suitcase_carry', 2, 1, { perSide: true, value: 20, valueUnit: 'm' }), it('bu_kb_carry', 2, 1, { perSide: true, value: 15, valueUnit: 'm' }), it('iso_split_squat', 2, 1, { perSide: true, value: 20, valueUnit: 's' }), it('sl_rdl', 2, 6, { perSide: true, tempo: '3-2-1' })];
  else if (w === 7) prog.tue = [it('loaded_dead_bug', 2, 6, { perSide: true }), it('bu_kb_carry', 2, 1, { perSide: true, value: 15, valueUnit: 'm' }), it('iso_split_squat', 2, 1, { perSide: true, value: 15, valueUnit: 's' })];
  else if (w === 8) prog.tue = [it('loaded_dead_bug', 2, 6, { perSide: true }), it('serratus_wall_slide', 2, 10)];
  // ---- Wednesday: snatch focus (major)
  if (w <= 3) prog.wed = [it('pp_snatch', 3, 2, P(55, 65)), it('snatch', 6, 2, P(65, 80)), it('clean_2jerks', 4, 1, Object.assign(P(65, 75), { note: '(1+2)' })), it('snatch_pull', 3, 3, P(90, 100)), it('back_squat', 4, 4, R(7, 8)), it('paused_ohs', 3, 3, P(60, 75))];
  else if (w === 4) prog.wed = [it('pp_snatch', 2, 2, P(55, 60)), it('snatch', 4, 2, P(65, 72)), it('clean_2jerks', 3, 1, Object.assign(P(65, 70), { note: '(1+2)' })), it('back_squat', 3, 3, R(6, 7))];
  else if (w === 5) prog.wed = [it('snatch', 5, 2, P(75, 85)), it('cj', 4, 1, P(75, 82)), it('snatch_pull', 3, 3, P(95, 105)), it('back_squat', 4, 3, R(8)), it('paused_ohs', 2, 3, P(65, 75))];
  else if (w === 6) prog.wed = [it('snatch', 5, 1, P(80, 90)), it('cj', 4, 1, P(80, 88)), it('snatch_pull', 3, 2, P(100, 105)), it('back_squat', 3, 3, R(8))];
  else if (w === 7) prog.wed = [it('snatch', 4, 1, P(85, 92)), it('cj', 4, 1, P(85, 92)), it('snatch_pull', 3, 2, P(95, 100)), it('front_squat', 3, 2, R(8))];
  else if (w === 8) prog.wed = [it('snatch', 3, 1, P(80, 88)), it('cj', 3, 1, P(80, 88)), it('front_squat', 2, 2, R(7))];
  // ---- Friday: Jerk technical focus
  if (w <= 3) prog.fri = [it('tall_jerk', 3, 3, P(20, 30)), it('tempo_jerk_dip', 3, 3, P(70, 80)), it('jerk_balance', 3, 2, P(35, 45)), it('paused_split_jerk', 4, 2, P(60, 70)), it('split_jerk_hold', 2, 1, Object.assign(P(50, 60), { value: 15, valueUnit: 's' }))];
  else if (w === 4) prog.fri = [it('tall_jerk', 2, 3, P(20, 30)), it('jerk_balance', 2, 2, P(35, 40)), it('paused_split_jerk', 3, 2, P(60, 65))];
  else if (w <= 6) prog.fri = [it('tall_jerk', 2, 3, P(25, 30)), it('tempo_jerk_dip', 3, 3, P(75, 85)), it('paused_split_jerk', 3, 2, P(70, 78)), it('jerk_rack', 4, 1, w === 5 ? P(75, 85) : P(80, 88))];
  else if (w === 7) prog.fri = [it('tall_jerk', 2, 2, P(25, 30)), it('jerk_rack', 3, 1, P(85, 90)), it('jerk_balance', 2, 2, P(40, 45))];
  else if (w === 8) prog.fri = [it('tall_jerk', 2, 2, P(25, 30)), it('jerk_rack', 3, 1, P(75, 80))];
  // ---- Saturday: competition focus (progression table)
  const satT = { 1: [6, 70, 72], 2: [6, 72, 76], 3: [6, 75, 80], 4: [4, 65, 72], 5: [5, 78, 85], 6: [5, 83, 90], 7: [4, 87, 94], 8: [3, 85, 92] }[w];
  if (satT) {
    prog.sat = [it('snatch', satT[0], 1, P(satT[1], satT[2])), it('cj', satT[0], 1, P(satT[1], satT[2]))];
    if (w <= 3) prog.sat.push(it('front_squat', 4, 3, R(7, 8)), it('clean_pull', 3, 3, P(90, 100)));
    else if (w === 4) prog.sat.push(it('front_squat', 3, 3, R(6, 7)));
    else if (w <= 6) prog.sat.push(it('front_squat', 3, 2, R(8)), it('clean_pull', 3, 2, P(95, 105)));
    else if (w === 7) prog.sat.push(it('front_squat', 2, 2, R(8)));
  }
  return prog;
}
const PHYS_DUR = w => w <= 3 ? [35, 45] : w === 4 ? [20, 25] : w <= 6 ? [25, 30] : w === 7 ? [15, 20] : w === 8 ? [10, 15] : null;

const SESSION_TYPES = {
  snatchTech: { title: 'Snatch Technical Focus', color: 'snatch', type: 'tech', dur: [45, 60], rpe: 6, priority: 'Technique', objective: 'Trajectoire, extension verticale, turnover et réception.', cues: ['Poussée verticale.', 'Barre proche du corps.', 'Limiter la projection horizontale.', 'Engagement actif sous la barre.', 'Stabilisation en réception.'], warmup: '10 min : mobilité hanches/épaules/chevilles, barre à vide (Snatch Drills), montée progressive.' },
  phys: { title: 'Physical Preparation', color: 'phys', type: 'phys', dur: [35, 45], rpe: 5.5, priority: 'Stabilité', objective: 'Stabilité du tronc, contrôle lombo-pelvien et scapulaire, stabilité des appuis. RPE global cible 5–6.', cues: ['RPE global cible : 5–6.', 'Ne pas compromettre la séance du mercredi.', 'Qualité d\'exécution prioritaire.'], warmup: '5–8 min : mobilité générale et activation.' },
  snatchMajor: { title: 'Weightlifting — Snatch Focus', color: 'snatch', type: 'major', dur: [90, 120], rpe: 7.5, priority: 'Séance majeure', objective: 'Volume technique à l\'arraché, épaulé-jeté, force spécifique.', cues: ['Barre proche du corps.', 'Extension verticale.', 'Réception stable avant de monter.'], warmup: '12–15 min : mobilité, barre à vide, éducatifs, montée en charge progressive.' },
  jerkTech: { title: 'Jerk Technical Focus', color: 'jerk', type: 'tech', dur: [45, 60], rpe: 6, priority: 'Technique', objective: 'Verticalité du dip et du drive, timing bras-jambes, verrouillage, stabilité de la fente.', cues: ['Dip vertical.', 'Drive vertical.', 'Timing bras-jambes.', 'Passage rapide sous la barre.', 'Verrouillage immédiat.', 'Stabilité de la fente.'], warmup: '10 min : mobilité épaules/thoracique, jerk drills à vide.' },
  compFocus: { title: 'Weightlifting — Competition Focus', color: 'comp', type: 'major', dur: [90, 120], rpe: 8, priority: 'Séance majeure', objective: 'Spécificité compétitive : singles sur les mouvements de compétition.', cues: ['Routine de compétition sur chaque barre.', 'Une intention par tentative.', 'Respecter le temps de récupération.'], warmup: '15 min : routine d\'échauffement de compétition.' },
  compWeek: { title: 'Competition Week', color: 'comp', type: 'major', dur: [45, 60], rpe: 6, priority: 'Affûtage', objective: 'Maintien des sensations, affûtage.', cues: ['Vitesse et précision.', 'Aucune nouveauté technique.'], warmup: '10–12 min : routine de compétition.' },
  competition: { title: 'Compétition', color: 'comp', type: 'competition', dur: [120, 180], rpe: 9, priority: 'Compétition', objective: 'Qualification à 145 kg ou plus.', cues: ['Suivre le plan de tentatives.', 'Ouvertures validées.'], warmup: 'Stratégie d\'échauffement : voir Competition Center.' },
};

function mkSession(athleteId, macroId, week, date, typeKey, items, extra = {}) {
  const T = SESSION_TYPES[typeKey];
  return Object.assign({ id: uid('ses'), athleteId, macroId, week, date, typeKey, type: T.type, title: T.title, color: T.color, objective: T.objective, durMin: T.dur[0], durMax: T.dur[1], plannedRPE: T.rpe, priority: T.priority, warmup: T.warmup, cues: T.cues.slice(), notes: '', items: items || [], status: 'planned', createdAt: new Date().toISOString() }, extra);
}

function buildMacrocycle(athleteId, start = '2026-12-14', compDate = '2027-02-13') {
  const macroId = uid('mac');
  const weeks = PHASES.map((p, i) => ({ n: i + 1, phase: p.name, phaseKey: p.key, goal: p.goal, imin: p.imin, imax: p.imax, color: p.color, notes: '' }));
  const macro = { id: macroId, athleteId, name: 'Road to 145 kg', season: '2026–2027', start, compDate, weeks, mesocycles: seedMesocycles(), createdAt: new Date().toISOString() };
  const sessions = buildWeekSessions(athleteId, macro);
  return { macro, sessions };
}
function buildWeekSessions(athleteId, macro, onlyWeeks = null) {
  const out = [];
  for (const wk of macro.weeks) {
    const w = wk.n; if (onlyWeeks && !onlyWeeks.includes(w)) continue;
    const mon = addDays(macro.start, (w - 1) * 7);
    if (w < 9 || wk.phaseKey !== 'taper') {
      const pr = weekProgram(Math.min(w, 8));
      if (pr.mon) out.push(mkSession(athleteId, macro.id, w, mon, 'snatchTech', pr.mon));
      if (pr.tue) { const d = PHYS_DUR(w); out.push(mkSession(athleteId, macro.id, w, addDays(mon, 1), 'phys', pr.tue, d ? { durMin: d[0], durMax: d[1] } : {})); }
      if (pr.wed) out.push(mkSession(athleteId, macro.id, w, addDays(mon, 2), 'snatchMajor', pr.wed));
      if (pr.fri) out.push(mkSession(athleteId, macro.id, w, addDays(mon, 4), 'jerkTech', pr.fri));
      if (pr.sat) out.push(mkSession(athleteId, macro.id, w, addDays(mon, 5), 'compFocus', pr.sat));
    } else out.push(...buildTaperWeek(athleteId, macro, w));
  }
  return out;
}
// Competition week relative to competition day (J0)
function buildTaperWeek(athleteId, macro, w) {
  const j0 = macro.compDate, out = [];
  const mk = (d, title, items, o = {}) => out.push(mkSession(athleteId, macro.id, w, addDays(j0, d), 'compWeek', items, Object.assign({ title }, o)));
  mk(-5, 'J-5 — Openers rehearsal', [it('snatch', 4, 1, P(75, 80)), it('cj', 4, 1, P(75, 80))]);
  mk(-4, 'J-4 — Speed & Jerk', [it('snatch', 3, 2, P(60, 60)), it('jerk_rack', 3, 1, P(65, 65))], { durMin: 40, durMax: 50 });
  mk(-2, 'J-2 — Activation', [it('snatch', 3, 1, P(60, 70)), it('cj', 3, 1, P(60, 70))], { durMin: 35, durMax: 45 });
  out.push(mkSession(athleteId, macro.id, w, j0, 'competition', [], { title: L('Compétition — Qualification', 'Competition — Qualification') }));
  return out;
}

function seedMilestones(compDate) {
  return [
    { id: uid('ms'), date: '2026-12-31', title: L('Fin décembre', 'End of December'), items: ['Réceptions maîtrisées à 70–75 %.', 'Réduction de la projection horizontale.', 'Amélioration du verrouillage.'], criteria: 'Snatch Score et Jerk Score ≥ 7/10 ; barres « réussie et propre » majoritaires à 70–75 %.', auto: null, status: 'pending', note: '' },
    { id: uid('ms'), date: '2027-01-15', title: L('Mi-janvier', 'Mid-January'), items: ['Arraché maîtrisé autour de 57–60 kg.', 'Épaulé-jeté maîtrisé autour de 69–73 kg.'], criteria: 'Barre « réussie et propre » enregistrée.', auto: { snatch: 57, cj: 69 }, status: 'pending', note: '' },
    { id: uid('ms'), date: '2027-01-31', title: L('Fin janvier', 'End of January'), items: ['Arraché maîtrisé autour de 62–64 kg.', 'Épaulé-jeté maîtrisé autour de 76–78 kg.'], criteria: 'Barre « réussie et propre » enregistrée.', auto: { snatch: 62, cj: 76 }, status: 'pending', note: '' },
    { id: uid('ms'), date: compDate, title: L('Février — Compétition', 'February — Competition'), items: ['Qualification à 145 kg ou plus.'], criteria: 'Total officiel ≥ 145 kg.', auto: { total: 145 }, status: 'pending', note: '' },
  ];
}

function seedCompetition(athleteId, compDate) {
  return {
    id: uid('comp'), athleteId, name: L('Compétition de qualification', 'Qualifying competition'), date: compDate, place: '', category: '-57 kg', minima: 145, weighIn: '', startTime: '', targetTotal: 145,
    plan: { snatch: [62, 65, 67], cj: [76, 80, 81] }, planNote: L('3e tentatives : 67–68 kg à l\'arraché, 81–82 kg à l\'épaulé-jeté, selon les deux premières barres.', '3rd attempts: 67–68 kg snatch, 81–82 kg C&J, depending on the first two lifts.'),
    warmup: '', checklist: [
      { id: uid('ck'), t: L('Licence et pièce d\'identité', 'Licence and ID'), done: false }, { id: uid('ck'), t: L('Chaussures d\'haltérophilie', 'Weightlifting shoes'), done: false },
      { id: uid('ck'), t: L('Ceinture, genouillères, straps', 'Belt, knee sleeves, straps'), done: false }, { id: uid('ck'), t: L('Tenue réglementaire', 'Regulation singlet'), done: false },
      { id: uid('ck'), t: L('Magnésie, bandes de poignets', 'Chalk, wrist wraps'), done: false }, { id: uid('ck'), t: L('Ravitaillement et hydratation après la pesée', 'Post weigh-in food & hydration'), done: false },
      { id: uid('ck'), t: L('Poids de corps contrôlé la veille', 'Bodyweight checked the day before'), done: false }],
    notes: '', live: { attempts: [] }, finished: false, result: null, review: null, createdAt: new Date().toISOString(),
  };
}

function defaultSettings() {
  return {
    rounding: 1, mode: 'coach',
    readinessWeights: { sleepH: 1, sleepQ: 1, fatigue: 1.2, muscle: 1, stress: 0.8, motivation: 0.8, soreness: 0.8, recovery: 1.4, pain: 1.2 },
    techThresholds: { mastered: 9, perfectible: 7 },
    autoreg: { progMin: 1, progMax: 2, techErrors: 2, reducMin: 5, reducMax: 10, fails: 2, fatigueHigh: 4 },
    exportDefaults: { style: 'glacier', coachName: '', hideSensitive: true, format: 'portrait', jpegQ: 0.9 },
    lastBackup: null,
  };
}

function createInitialState() {
  const ath = seedAthlete();
  const { macro, sessions } = buildMacrocycle(ath.id);
  return {
    schema: SCHEMA_VERSION, meta: { createdAt: new Date().toISOString(), lastSaved: null, app: APP_VERSION },
    settings: defaultSettings(), activeAthleteId: ath.id, athletes: [ath], macrocycles: [macro], sessions, logs: [], readiness: [], techScores: [],
    autoreg: [], reviews: [], competitions: [seedCompetition(ath.id, macro.compDate)], milestones: { [ath.id]: seedMilestones(macro.compDate) },
    exercises: SEED_EXERCISES(), templates: [], videos: [], exports: [], changes: [], activeWorkout: null, backups: [],
    motion: defaultMotion(),
  };
}
function defaultMotion() {
  return { videos: [], analyses: [], collections: [], memory: [], interventions: [], cues: [], patterns: [], targets: {}, references: [], baselineVersions: [], queue: [], consent: {},
    settings: { defaultMode: 'quick', discDiameter: 0.45, view: 'expert', weights: null, tolerances: null, learning: { recencyHalfLifeDays: 365, minDQS: 50, validatedBoost: 1.5 } } };
}
function migrate(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.schema) S.schema = 1;
  const d = createInitialState();
  for (const k of Object.keys(d)) if (S[k] === undefined) S[k] = (k === 'athletes' || k === 'macrocycles') ? [] : d[k];
  S.settings = Object.assign(defaultSettings(), S.settings || {});
  S.settings.autoreg = Object.assign(defaultSettings().autoreg, S.settings.autoreg || {});
  S.settings.readinessWeights = Object.assign(defaultSettings().readinessWeights, S.settings.readinessWeights || {});
  // keep library up to date with new seed exercises (never overwrite user edits)
  const ids = new Set(S.exercises.map(e => e.id)); for (const e of SEED_EXERCISES()) if (!ids.has(e.id)) S.exercises.push(e);
  S.motion = Object.assign(defaultMotion(), S.motion || {}); S.motion.settings = Object.assign(defaultMotion().settings, S.motion.settings || {});
  // v1 → v2 : vidéos attachées aux séries deviennent des VideoAssets du Video Center
  (S.videos || []).forEach(v => { if (!S.motion.videos.some(x => x.id === v.id)) S.motion.videos.push({ id: v.id, athleteId: v.athleteId, fileName: v.name, size: v.size, mime: v.type, importedAt: v.date ? v.date + 'T12:00:00' : new Date().toISOString(), realDate: v.date || null, realDatePrecision: v.date ? 'day' : 'unknown', movement: null, load: v.load ?? null, context: 'training', mode: 'linked', link: v.workoutId ? { workoutId: v.workoutId, logId: v.logId || null, setN: v.setN } : null, exName: v.exName, hasMedia: true, usage: 'learning', collections: [], tags: [] }); });
  S.schema = SCHEMA_VERSION;
  return S;
}

Object.assign(BP, { defaultMotion, FAMILIES, famName, COLORS, COLOR_LABEL, REF_LABEL, PHASES, SESSION_TYPES, weekProgram, buildMacrocycle, buildWeekSessions, mkSession, it, seedAthlete, seedMilestones, seedCompetition, createInitialState, migrate, SEED_EXERCISES });
