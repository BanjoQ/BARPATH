/* ================================================================
   BARPATH — Boot
   ================================================================ */
(async function boot() {
  document.documentElement.lang = BP.lang;
  let S = null;
  try { S = await loadState(); } catch (e) { console.error(e); }
  if (S) { try { S = migrate(S); } catch (e) { console.error('migration failed', e); toast(L('Données locales illisibles : profil initial chargé. Restaurez une sauvegarde si besoin.', 'Local data unreadable: initial profile loaded. Restore a backup if needed.'), 'err', 7000); S = null; } }
  const fresh = !S; BP.S = S || createInitialState();
  if (BP.S.settings.mode) { /* keep */ }
  if (fresh) { logChange(L('Initialisation — profil préconfiguré « Road to 145 kg »', 'Initialised — preconfigured "Road to 145 kg" profile')); await persist(); }
  UI.shell();
  UI.route();
  if (fresh) setTimeout(() => toast(L('Bienvenue dans BARPATH — profil et macrocycle préconfigurés', 'Welcome to BARPATH — profile and macrocycle preconfigured'), 'ok', 4200), 400);
  if (!BP.storage.ok) toast(L('Stockage local indisponible : les données ne seront pas conservées après fermeture.', 'Local storage unavailable: data will not persist after closing.'), 'err', 8000);
  window.addEventListener('pagehide', () => { persist(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });
  // Service worker: only in the hosted PWA package (never claimed for the standalone file)
  if (window.BP_PWA && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('service-worker.js').catch(e => console.warn('SW', e));
  // Backup reminder
  const lb = BP.S.settings.lastBackup; const hasData = BP.S.logs.length > 0;
  if (hasData && (!lb || Date.now() - new Date(lb) > 7 * 86400000)) setTimeout(() => toast(L('Pensez à exporter une sauvegarde JSON (Settings).', 'Remember to export a JSON backup (Settings).'), 'warn', 5000), 2500);
})();
