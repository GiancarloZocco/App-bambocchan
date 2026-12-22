/* === AVVIO === */
// Prima apertura della nuova versione: metto da parte una copia dei dati com'erano
if (readJson('care2-safety-copy', null) === null && readJson('care2-products', null) !== null) {
  writeJson('care2-safety-copy', {
    savedAt: Date.now(),
    products: readJson('care2-products', []), profile: readJson('care2-profile', {}), log: readJson('care2-log', {}),
    health: readJson('care2-health', {}), cycles: readJson('care2-cycles', [])
  });
}

// All'apertura: carica i dati salvati, prepara le finestre e disegna tutto
loadSavedData();
applyTheme(profile.theme);
renderAvatar();
loadSent();

fillTypeSelect();
fillNeedsList();
renderRules();
updateGreeting();
renderAll();
showSection(readJson('care2-section', 'beauty') === 'health' ? 'health' : 'beauty');
checkVisit();   // conta il giorno di oggi (js/costanza.js)
updateNotifyButton();
checkReminders();
setInterval(tick, 20000);

// Registra il service worker (serve per installare l'app e usarla offline)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(function () {});
}
