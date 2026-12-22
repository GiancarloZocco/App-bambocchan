/* === MONETE E NEGOZIETTO DI NANA ===
   Una moneta per ogni prodotto, bicchiere o terapia segnati, più i premi di BONUSES.
   Tutto sta in health.nana, quindi segue l'account come gli altri dati.
   Le monete guadagnate restano: togliere una spunta non le toglie, rimetterla non ne dà altre. */

const START_COINS = 30;      // regalo di benvenuto
const MAX_DAY_COINS = 50;
const WEEK_GIFT = 10;        // ogni 7 giorni in cui ha segnato qualcosa, anche non di fila

// I premi di oggi: check dice a che punto è (fatto, su quanto). total 0 = oggi non c'entra
const BONUSES = [
  { id: 'routine', name: 'Tutta la routine di oggi', coins: 3, check: function (key) {
    const items = getItemsForDate(new Date(), planWeek());
    return { done: items.filter(function (item) { return isItemDone(key, item.id); }).length, total: items.length };
  } },
  { id: 'acqua', name: 'Tutta l\'acqua di oggi', coins: 3, check: function (key) { return { done: Math.min(getWaterCount(key), health.waterGoal), total: health.waterGoal }; } },
  { id: 'terapie', name: 'Tutte le terapie di oggi', coins: 3, check: function (key) {
    const items = getHealthItemsForDay(getTodayNumber());
    return { done: items.filter(function (item) { return isDoseTaken(key, item.key); }).length, total: items.length };
  } },
  { id: 'cura', name: 'Pennelli, asciugamano e cose della settimana', coins: 3, check: function (key) {
    const items = getItemsForDate(new Date(), planWeek()).filter(function (item) { return getEffectiveKind(getProductById(item.productId)) === 'rolling'; });
    return { done: items.filter(function (item) { return isItemDone(key, item.id); }).length, total: items.length };
  } },
  { id: 'pappa', name: 'Dai 3 croccantini a Nana', coins: 2, check: function () { return { done: Math.min(getMarks().fed, 3), total: 3 }; } },
  { id: 'carezza', name: 'Una carezza a Nana', coins: 1, check: function () { return { done: Math.min(getMarks().pet, 1), total: 1 }; } },
  { id: 'ascolto', name: 'Segna un prodotto quando te lo ricorda Nana', coins: 2, check: function () { return { done: Math.min(getMarks().heed, 1), total: 1 }; } },
  { id: 'riposo', name: 'Giornata no: regalo di Nana', coins: 5, check: function (key) { const isQuiet = health.quietDay === key; return { done: isQuiet ? 1 : 0, total: isQuiet ? 1 : 0 }; } }
];

// Cosa ha fatto oggi con Nana (carezze, croccantini, promemoria ascoltati)
function getMarks() {
  const marks = health.nana && health.nana.marks;
  return marks && marks.day === getTodayNumber() ? marks : { day: getTodayNumber(), pet: 0, fed: 0, heed: 0 };
}
function markNana(name) {
  updateCoins();
  const marks = getMarks();
  if (marks[name] >= 3) { return; }   // oltre non serve: evito salvataggi inutili
  marks[name] = marks[name] + 1;
  health.nana.marks = marks;
  saveHealth();
}

// slot = dove va: due cose nello stesso posto si danno il cambio
const SHOP_ITEMS = [
  { id: 'campanellino', name: 'Campanellino', price: 20, place: 'nana', slot: 'collo' },
  { id: 'fiocco', name: 'Fiocco rosso', price: 25, place: 'nana', slot: 'testa' },
  { id: 'collare-croce', name: 'Collare con croce', price: 40, place: 'nana', slot: 'collo' },
  { id: 'occhiali', name: 'Occhiali da Axton', price: 50, place: 'nana', slot: 'occhi' },
  { id: 'cappello', name: 'Cappello da strega', price: 70, place: 'nana', slot: 'testa' },
  { id: 'ali', name: 'Ali da pipistrello', price: 90, place: 'nana', slot: 'schiena' },
  { id: 'cornini', name: 'Cornini', price: 45, place: 'nana', slot: 'testa' },
  { id: 'rose', name: 'Corona di rose', price: 80, place: 'nana', slot: 'testa' },
  { id: 'mantello', name: 'Mantello', price: 100, place: 'nana', slot: 'schiena' },
  { id: 'corona', name: 'Corona', price: 120, place: 'nana', slot: 'testa' },
  // Questi non si comprano: si sbloccano arrivando a tanti giorni di fila
  { id: 'papillon', name: 'Papillon', price: 0, streak: 3, place: 'nana', slot: 'collo' },
  { id: 'coniglio', name: 'Orecchie da coniglio', price: 0, streak: 7, place: 'nana', slot: 'testa' },
  { id: 'sciarpa', name: 'Sciarpa stellata', price: 0, streak: 14, place: 'nana', slot: 'collo' },
  { id: 'aureola', name: 'Aureola', price: 0, streak: 30, place: 'nana', slot: 'testa' },
  { id: 'ali-angelo', name: 'Ali d\'angelo', price: 0, streak: 60, place: 'nana', slot: 'schiena' },
  { id: 'diadema', name: 'Diadema di rubino', price: 0, streak: 90, place: 'nana', slot: 'fronte' },
  { id: 'stelle', name: 'Arco di stelle', price: 0, streak: 365, place: 'nana', slot: 'stelle' },
  { id: 'gomitolo', name: 'Gomitolo', price: 15, place: 'casa', slot: 'gomitolo' },
  { id: 'tappeto', name: 'Tappeto', price: 20, place: 'casa', slot: 'tappeto' },
  { id: 'libri', name: 'Libri di magia', price: 25, place: 'casa', slot: 'libri' },
  { id: 'ragnatela', name: 'Ragnatela', price: 25, place: 'casa', slot: 'ragnatela' },
  { id: 'candele', name: 'Candele', price: 30, place: 'casa', slot: 'candele' },
  { id: 'zucca', name: 'Zucca', price: 35, place: 'casa', slot: 'zucca' },
  { id: 'edera', name: 'Edera', price: 40, place: 'casa', slot: 'edera' },
  { id: 'viola', name: 'Pareti viola', price: 40, place: 'casa', slot: 'pareti' },
  { id: 'lucine', name: 'Lucine', price: 45, place: 'casa', slot: 'lucine' },
  { id: 'luna', name: 'Luna e stelle', price: 55, place: 'casa', slot: 'luna' },
  { id: 'pipistrelli', name: 'Pipistrelli', price: 65, place: 'casa', slot: 'pipistrelli' },
  { id: 'mattoni', name: 'Pareti di mattoni', price: 60, place: 'casa', slot: 'pareti' },
  { id: 'fantasmino', name: 'Fantasmino', price: 80, place: 'casa', slot: 'fantasmino' },
  { id: 'tetto', name: 'Tetto gotico', price: 100, place: 'casa', slot: 'tetto' }
];

function createNana() {
  return { from: getTodayNumber(), gift: START_COINS, days: {}, owned: [], active: [], marks: null, visits: null, shown: 0 };
}

function normalizeNana(saved) {
  if (saved === null || typeof saved !== 'object') { return null; }
  const known = function (list) {
    return Array.isArray(list) ? list.filter(function (id, index) { return SHOP_ITEMS.some(function (item) { return item.id === id; }) && list.indexOf(id) === index; }) : [];
  };
  const days = {};
  Object.keys(saved.days || {}).forEach(function (key) { if (Number(saved.days[key]) > 0) { days[key] = Math.min(Number(saved.days[key]), MAX_DAY_COINS); } });
  const owned = known(saved.owned);
  const old = saved.marks || {};
  const marks = { day: Number(old.day) || 0, pet: Number(old.pet) || 0, fed: Number(old.fed) || 0, heed: Number(old.heed) || 0 };
  const visits = Array.isArray(saved.visits) ? Array.from(new Set(saved.visits.map(Number).filter(function (day) { return day > 0 && day <= getTodayNumber() + 1; }))) : null;
  return { marks: marks, visits: visits, shown: Number(saved.shown) || 0, from: Number(saved.from) || getTodayNumber(), gift: Number(saved.gift) || 0, days: days, owned: owned, active: known(saved.active).filter(function (id) { return owned.includes(id) || SHOP_ITEMS.some(function (item) { return item.id === id && item.streak; }); }) };
}

// Due telefoni con lo stesso account: tengo il meglio di tutti e due, così non sparisce niente
function mergeNana(fromCloud, fromPhone) {
  const cloud = normalizeNana(fromCloud), phone = normalizeNana(fromPhone);
  if (cloud === null || phone === null) { return cloud || phone; }
  const days = Object.assign({}, cloud.days);
  Object.keys(phone.days).forEach(function (key) { days[key] = Math.max(days[key] || 0, phone.days[key]); });
  return { from: Math.min(cloud.from, phone.from), gift: Math.max(cloud.gift, phone.gift), days: days, owned: Array.from(new Set(cloud.owned.concat(phone.owned))), active: cloud.active, shown: Math.max(cloud.shown, phone.shown),
    visits: cloud.visits === null && phone.visits === null ? null : Array.from(new Set((cloud.visits || []).concat(phone.visits || []))), marks: cloud.marks.day >= phone.marks.day ? cloud.marks : phone.marks };
}

// Quante cose sono state segnate in un giorno
function countDayCoins(dayNumber) {
  const key = getDateKeyFromDayNumber(dayNumber);
  const routine = new Set((doneLog[key] || []).map(function (entry) { return entry.itemId; })).size;
  let coins = routine + (health.taken[key] || []).length + Math.min(getWaterCount(key), health.waterGoal);
  if (dayNumber === getTodayNumber()) {
    BONUSES.forEach(function (bonus) {
      const state = bonus.check(key);
      if (state.total > 0 && state.done >= state.total) { coins += bonus.coins; }
    });
  }
  return Math.min(coins, MAX_DAY_COINS);
}

// Aggiorna il conto di oggi e dei giorni appena passati (potrebbe averli corretti)
function updateCoins() {
  if (health.nana === null) { health.nana = createNana(); }
  const today = getTodayNumber();
  for (let day = Math.max(health.nana.from, today - 14); day <= today; day++) {
    const key = getDateKeyFromDayNumber(day);
    const coins = countDayCoins(day);
    if (coins > (health.nana.days[key] || 0)) { health.nana.days[key] = coins; }
  }
}

// La chiama touchSaved a ogni salvataggio, prima che i dati partano per il cloud
function collectCoins() {
  if (health === null) { return; }
  updateCoins();
  writeJson('care2-health', health);
}

function getCoins() {
  updateCoins();
  const earned = Object.keys(health.nana.days).reduce(function (sum, key) { return sum + health.nana.days[key]; }, health.nana.gift) + Math.floor(Object.keys(health.nana.days).length / 7) * WEEK_GIFT + getTrophyCoins();
  const spent = SHOP_ITEMS.reduce(function (sum, item) { return sum + (health.nana.owned.includes(item.id) ? item.price : 0); }, 0);
  return Math.max(0, earned - spent);
}

// Sua perché comprata, oppure perché sbloccata con i giorni di fila
function isItemOwned(item) {
  return item.streak ? getStreak().best >= item.streak : health.nana.owned.includes(item.id);
}

function buyItem(id) {
  const item = SHOP_ITEMS.find(function (candidate) { return candidate.id === id; });
  if (item === undefined || item.streak || health.nana.owned.includes(id) || getCoins() < item.price) { return false; }
  health.nana.owned.push(id);
  setItemActive(id, true);
  return true;
}

// Mette o toglie una cosa comprata
function setItemActive(id, isActive) {
  const item = SHOP_ITEMS.find(function (candidate) { return candidate.id === id; });
  health.nana.active = health.nana.active.filter(function (other) {
    return other !== id && !(isActive && SHOP_ITEMS.find(function (candidate) { return candidate.id === other; }).slot === item.slot);
  });
  if (isActive) { health.nana.active.push(id); }
  saveHealth();
}

// Come starebbe con questa cosa addosso (per provarla prima di comprarla)
function getActiveWith(id) {
  const active = health.nana === null ? [] : health.nana.active;
  const item = SHOP_ITEMS.find(function (candidate) { return candidate.id === id; });
  if (item === undefined) { return active; }
  return active.filter(function (other) { return SHOP_ITEMS.find(function (candidate) { return candidate.id === other; }).slot !== item.slot; }).concat(id);
}

/* --- Disegni delle decorazioni (coordinate della stanza: 360 x 400, pavimento a 318) --- */
const candle = function (x, y, height, color) {
  return '<g transform="translate(' + x + ' ' + y + ')"><circle class="glow" cy="' + (-height - 9) + '" r="17" fill="#ffc66b" opacity=".35"/><rect x="-6" y="' + -height + '" width="12" height="' + height + '" rx="3" fill="' + color + '"/><path class="flame" d="M0 ' + (-height - 17) + 'q7 10 0 15q-7-5 0-15z" fill="#ffd76a"/></g>';
};
const bat = function (x, y, scale) {
  return '<path class="bat" transform="translate(' + x + ' ' + y + ') scale(' + scale + ')" d="M0-5l3-5 2 5q8-9 22-6-6 4-6 11-5-4-9 0-3-3-7 0l-5 7-5-7q-4-3-7 0-4-4-9 0 0-7-6-11 14-3 22 6l2-5z" fill="#7a5596"/>';
};
const star = function (x, y, r) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + r + ')" d="M0-5Q.8-.8 5 0 .8.8 0 5-.8.8-5 0-.8-.8 0-5z"/>'; };
// Il tetto della casetta va da (43,186) a (180,61) a (317,186)
const roofPoint = function (t) { return t < .5 ? [43 + 274 * t, 186 - 250 * t] : [180 + 274 * (t - .5), 61 + 250 * (t - .5)]; };
const wall = 'M64 331V172L180 70l116 102v159h-56V222c0-44-32-63-60-81-28 18-60 37-60 81v109z';   // pareti, senza la porta
const leaf = function (x, y, a) { return '<path transform="translate(' + x + ' ' + y + ') rotate(' + a + ')" d="M0 0q-9-5-7-13 5-1 7-6 2 5 7 6 2 8-7 13z"/>'; };
const DECOR = {
  viola: '<path d="' + wall + '" fill="#7d5aa6"/><path d="' + wall + '" fill="none" stroke="#5b3d80" stroke-width="2"/>',
  mattoni: '<clipPath id="wall-clip"><path d="' + wall + '"/></clipPath><g clip-path="url(#wall-clip)"><path d="M50 60h260v280H50z" fill="#a5485a"/><path d="' + Array.from({ length: 19 }, function (_, row) {
    const y = 76 + row * 14; let line = 'M50 ' + y + 'h260'; for (let x = 58 + (row % 2) * 13; x < 310; x += 26) { line += 'M' + x + ' ' + y + 'v14'; } return line; }).join('') + '" stroke="#d58c94" stroke-width="2" fill="none"/></g>',
  ragnatela: '<g fill="none" stroke="#f3eaf7" stroke-width="1.600" stroke-linecap="round"><path d="M296 184l-52 4M296 184l-46 32M296 184l-26 52M296 184v58M262 187q0 12 10 14 2 14 14 13 2 8 10 8M248 188q-1 20 18 24 5 18 20 16 3 8 10 8"/></g><g transform="translate(270 240)"><path d="M0-24v18" stroke="#f3eaf7" stroke-width="1.500"/><circle r="6" fill="#1b1422"/><path d="M-5-2l-7-4M-5 1l-8 1M-4 4l-6 5M5-2l7-4M5 1l8 1M4 4l6 5" stroke="#1b1422" stroke-width="1.800" stroke-linecap="round"/></g>',
  edera: '<path d="M72 332C60 290 84 262 74 226 68 204 86 190 96 170" fill="none" stroke="#3c6b45" stroke-width="3.500" stroke-linecap="round"/><g fill="#5c9a5f">' + leaf(68, 318, -60) + leaf(76, 300, 70) + leaf(74, 280, -50) + leaf(80, 262, 65) + leaf(76, 242, -70) + leaf(74, 222, 60) + leaf(76, 206, -40) + leaf(88, 186, 50) + leaf(96, 172, 0) + '</g>',
  libri: '<g transform="translate(92 334)"><rect x="-24" y="-11" width="48" height="11" rx="2" fill="#5a3b85"/><rect x="-20" y="-21" width="42" height="10" rx="2" fill="#b8325c"/><rect x="-23" y="-31" width="40" height="10" rx="2" fill="#2f6b55"/><path d="M-16-5.500h22M-13-16h18M-16-26h16" stroke="#f2ce74" stroke-width="2.500" stroke-linecap="round"/></g>',
  fantasmino: '<g class="ghost" transform="translate(312 236)"><path d="M-17 20V-4a17 17 0 0 1 34 0v24l-6-6-5.500 6-5.500-6-5.500 6-5.500-6z" fill="#fff" opacity=".93"/><circle cx="-6" cy="-4" r="2.800" fill="#2a1c34"/><circle cx="6" cy="-4" r="2.800" fill="#2a1c34"/><path d="M-3 3q3 3 6 0" stroke="#2a1c34" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="-11" cy="2" r="3" fill="#f7a9bb"/><circle cx="11" cy="2" r="3" fill="#f7a9bb"/></g>',
  luna: '<g fill="#ffeeb0"><path d="M312 72a27 27 0 1 0 17 45 23 23 0 0 1-17-45z"/>' + star(262, 40, 1.3) + star(268, 92, .9) + star(326, 146, 1.1) + star(120, 36, 1) + star(34, 104, 1.2) + '</g>',
  pipistrelli: bat(66, 88, 1.15) + bat(292, 128, .85) + bat(104, 58, .65),
  tetto: '<path d="M43 186L180 61l137 125" fill="none" stroke="#1b1422" stroke-width="18" stroke-linejoin="round" stroke-linecap="round"/><path d="M43 178L180 53l137 125" fill="none" stroke="#5d4470" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M176 50V32h-10v-8h10V12h8v12h10v8h-10v18z" fill="#1b1422" stroke="#5d4470" stroke-width="1.500"/>',
  lucine: [.04, .14, .24, .34, .44, .56, .66, .76, .86, .96].map(function (t, index) {
    const p = roofPoint(t), color = ['#ffd45e', '#ff7d9c', '#8fe0c0', '#c79bff'][index % 4];
    return '<g class="bulb" style="animation-delay:' + (index % 4) * .45 + 's"><circle cx="' + p[0] + '" cy="' + (p[1] + 21) + '" r="11" fill="' + color + '" opacity=".28"/><path d="M' + p[0] + ' ' + (p[1] + 6) + 'v8" stroke="#1b1422" stroke-width="2"/><circle cx="' + p[0] + '" cy="' + (p[1] + 20) + '" r="6" fill="' + color + '"/></g>';
  }).join(''),
  tappeto: '<ellipse cx="180" cy="364" rx="128" ry="27" fill="#7c2347"/><ellipse cx="180" cy="363" rx="112" ry="22" fill="none" stroke="#e9b44c" stroke-width="3" stroke-dasharray="7 6"/><ellipse cx="180" cy="363" rx="88" ry="16" fill="#a43461"/>',
  zucca: '<g transform="translate(286 326)"><path d="M-3-31q-1-12 9-14l4 5q-6 2-5 9z" fill="#4d7a3a"/><ellipse cx="-13" rx="17" ry="24" cy="-8" fill="#e07b24"/><ellipse cx="13" rx="17" ry="24" cy="-8" fill="#e07b24"/><ellipse rx="15" ry="26" cy="-8" fill="#f29338"/><path d="M-15-12l5-9 5 9zM5-12l5-9 5 9zM-16-3q16 9 32 0-3 14-16 14T-16-3z" fill="#5a2208"/></g>',
  candele: candle(36, 340, 42, '#f2e6d8') + candle(54, 348, 27, '#b8325c') + candle(70, 342, 34, '#3a2f47')
};
