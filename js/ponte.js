/* === PONTE VERSO IL CLOUD === */
// Il codice Firebase (più in basso, nel secondo <script>) usa queste funzioni per leggere e scrivere i dati
function getCloudData() {
  // Nel cloud tengo solo gli ultimi 60 giorni di storico
  const recentLog = {};
  for (let offset = 0; offset > -60; offset--) {
    const key = getDateKey(getDateWithOffset(offset));
    if (doneLog[key] !== undefined) { recentLog[key] = doneLog[key]; }
  }
  // Anche per la salute teniamo nel cloud solo gli ultimi 60 giorni di acqua e di cose prese
  const recentHealth = Object.assign({}, health, { taken: {}, water: {} });
  for (let offset = 0; offset > -60; offset--) {
    const key = getDateKey(getDateWithOffset(offset));
    if (health.taken[key] !== undefined) { recentHealth.taken[key] = health.taken[key]; }
    if (health.water[key] !== undefined) { recentHealth.water[key] = health.water[key]; }
  }
  return { products: products, profile: profile, log: recentLog, health: recentHealth, cycles: cycles };
}

// true = su questo telefono non c'è ancora niente di suo
function isPhoneEmpty() {
  return products.length === 0 && cycles.length === 0 && health.therapies.length === 0 && health.appointments.length === 0 && getPeriod().starts.length === 0 &&
    Object.keys(doneLog).length === 0 && Object.keys(health.water).length === 0;
}

// Aggiunge ai giorni del cloud quelli più vecchi di 60 giorni, che stanno solo sul telefono
function keepOldDays(fromCloud, fromPhone) {
  const result = Object.assign({}, fromCloud);
  const limit = getTodayNumber() - 59;
  Object.keys(fromPhone || {}).forEach(function (key) {
    const parts = key.split('-').map(Number);
    const dayNumber = Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
    if (result[key] === undefined && dayNumber < limit) { result[key] = fromPhone[key]; }
  });
  return result;
}

function setCloudData(data) {
  data = Object.assign({}, data, { log: keepOldDays(data.log, doneLog) });
  if (data.health) {
    data.health = Object.assign({}, data.health, { taken: keepOldDays(data.health.taken, health.taken), water: keepOldDays(data.health.water, health.water), nana: mergeNana(data.health.nana, health.nana), period: data.health.period || health.period });
  }
  writeJson('care2-products', data.products || []);
  writeJson('care2-profile', data.profile || {});
  writeJson('care2-log', data.log || {});
  // I dati vecchi nel cloud non hanno la salute: in quel caso teniamo quella del dispositivo
  if (data.health !== undefined) { writeJson('care2-health', data.health); }
  // Lo stesso per i cicli: nei dati vecchi non ci sono
  if (data.cycles !== undefined) { writeJson('care2-cycles', data.cycles); }
  loadSavedData();
  recordVisit();
  renderStreakPill();
  applyTheme(profile.theme);
  renderAvatar();
  renderAll();
}

// Promemoria dei prossimi 7 giorni (solo quelli non ancora fatti): il server li manda all'orario giusto
function buildReminders() {
  // Se non riapri l'app il ciclo resta fermo: i promemoria già pronti non devono correre avanti
  waitAhead = true;
  try { return collectReminders(); } finally { waitAhead = false; }
}

function collectReminders() {
  const reminders = [];
  const week = planWeek();
  const now = Date.now();

  for (let offset = 0; offset < 7; offset++) {
    const date = getDateWithOffset(offset);
    const dateKey = getDateKey(date);

    getItemsForDate(date, week).forEach(function (item) {
      if (isItemDone(dateKey, item.id)) { return; }

      const minutes = timeToMinutes(item.time);
      const at = new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(minutes / 60), minutes % 60).getTime();
      if (at <= now) { return; }

      reminders.push({
        at: at,
        title: 'È ora della tua routine ✨',
        body: item.name + ' (' + item.time + ')',
        tag: item.id + '_' + dateKey
      });
    });
  }

  // Salute: terapie, acqua e appuntamenti, preparati per i prossimi 30 giorni
  const allReminders = reminders.concat(collectHealthReminders(now));

  allReminders.sort(function (a, b) { return a.at - b.at; });
  // Al massimo 500, ma le visite restano sempre
  let room = 500 - allReminders.filter(function (item) { return item.tag.startsWith('a_'); }).length;
  return allReminders.filter(function (item) {
    if (item.tag.startsWith('a_')) { return true; }
    room = room - 1;
    return room >= 0;
  });
}

window.appBridge = { isEmpty: isPhoneEmpty, getData: getCloudData, setData: setCloudData, buildReminders: buildReminders };
