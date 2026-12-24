/* ===================================================================
   === SEZIONE SALUTE: terapie, integratori, acqua e appuntamenti ===
   L'app NON dà consigli medici: ricorda solo quello che scrivi tu.
   =================================================================== */

// Frasi dolci per i giorni in cui qualcosa resta indietro: le puoi cambiare o aggiungere qui
const sweetMessages = [
  'Nessun problema, cucciola: si riparte da adesso. Un passettino alla volta.',
  'Anche un solo bicchiere d\'acqua adesso conta. Ci sei, e questo basta.',
  'Se oggi è dura, va bene lo stesso. Prenditi cura di te, ci tengo.',
  'Ehi cucciola, ti sei ricordata di te? Io ti aspetto, senza fretta.',
  'Bastano pochi secondi e poi puoi riposare. Ce la fai.',
  'Ti voglio bene, e voglio che tu stia bene. Ci pensi un attimo?'
];
const ALL_DONE_MESSAGE = 'Oggi hai fatto tutto, cucciola. Brava! 💗';
const QUIET_MESSAGE = 'Oggi è una giornata no, e va bene così. Ti ricordo solo le cose importanti. 💗';

const WATER_TIMES = ['10:30', '15:00', '18:30'];   // orari dei promemoria dell'acqua
const HEALTH_DAYS_AHEAD = 30;                      // quanti giorni di promemoria preparo in anticipo
const APPOINTMENT_DAYS_AHEAD = 90;                 // quanto in anticipo preparo quelli degli appuntamenti
const REPEAT_AFTER_MINUTES = 30;                   // se non spunti la terapia, la ricordo ancora dopo tanti minuti

// Elementi della sezione Salute
const beautySection = document.querySelector('#beauty-section');
const healthSection = document.querySelector('#health-section');
const sectionTabs = document.querySelectorAll('.section-tab');
const healthTabs = document.querySelectorAll('.htab');
const healthPercentText = document.querySelector('#health-percent');
const healthCounterText = document.querySelector('#health-counter');
const healthDayText = document.querySelector('#health-day');
const healthProgressBar = document.querySelector('#health-bar');
const sweetMessageBox = document.querySelector('#sweet-message');
const healthTodayView = document.querySelector('#health-today');
const healthCalendarView = document.querySelector('#health-calendar');
const healthManageView = document.querySelector('#health-manage');
const healthCalendarMonth = document.querySelector('#health-calendar-month');
const healthCalendarGrid = document.querySelector('#health-calendar-grid');
const healthCalendarDetail = document.querySelector('#health-calendar-detail');

// Finestra della terapia
const therapyDialog = document.querySelector('#therapy-dialog');
const therapyForm = document.querySelector('#therapy-form');
const therapyTitle = document.querySelector('#therapy-title');
const therapyName = document.querySelector('#therapy-name');
const therapyDose = document.querySelector('#therapy-dose');
const therapyDays = document.querySelector('#therapy-days');
const therapyTimes = document.querySelector('#therapy-times');
const therapyNote = document.querySelector('#therapy-note');
const therapyUntil = document.querySelector('#therapy-until');
const therapyHint = document.querySelector('#therapy-hint');
const therapyDelete = document.querySelector('#therapy-delete');

// Finestra dell'appuntamento
const appointmentDialog = document.querySelector('#appointment-dialog');
const appointmentForm = document.querySelector('#appointment-form');
const appointmentTitle = document.querySelector('#appointment-title');
const appointmentName = document.querySelector('#appointment-name');
const appointmentDate = document.querySelector('#appointment-date');
const appointmentTime = document.querySelector('#appointment-time');
const appointmentPlace = document.querySelector('#appointment-place');
const appointmentNote = document.querySelector('#appointment-note');
const appointmentDelete = document.querySelector('#appointment-delete');

// Stato della sezione Salute
let healthSelected = getTodayNumber();       // giorno scelto nel calendario
let healthMonthStart = getTodayNumber();     // mese mostrato nel calendario
let healthEditing = false;                   // true = stai correggendo un giorno passato
let editingTherapyId = '';                   // vuoto = stai creando una terapia nuova
let editingAppointmentId = '';
let selectedDays = [];                       // giorni scelti nella finestra della terapia (0 = lunedì)

/* --- Dati e salvataggio --- */
function createEmptyHealth() {
  return {
    therapies: [],          // terapie e integratori
    appointments: [],       // visite e appuntamenti
    taken: {},              // cosa è stato preso, giorno per giorno
    water: {},              // bicchieri bevuti, giorno per giorno
    waterGoal: 8,           // bicchieri al giorno
    waterReminders: false,  // promemoria dell'acqua (spenti finché non li accende lei)
    quietDay: '',           // giorno in cui ha premuto "giornata no"
    nana: null,             // monete e cose comprate per Nana (vedi monete.js)
    period: null            // ciclo mestruale (vedi mestruo.js)
  };
}

health = createEmptyHealth();   // parte vuota: i dati salvati arrivano in avvio.js

// Rimette in ordine i dati letti (anche da versioni vecchie o dal cloud)
function normalizeHealth(saved) {
  const empty = createEmptyHealth();
  const goal = Number(saved.waterGoal);

  return {
    therapies: Array.isArray(saved.therapies) ? saved.therapies : [],
    appointments: Array.isArray(saved.appointments) ? saved.appointments : [],
    taken: saved.taken !== null && typeof saved.taken === 'object' ? saved.taken : {},
    water: saved.water !== null && typeof saved.water === 'object' ? saved.water : {},
    waterGoal: goal >= 1 && goal <= 20 ? Math.round(goal) : empty.waterGoal,
    waterReminders: saved.waterReminders === true,
    quietDay: typeof saved.quietDay === 'string' ? saved.quietDay : '',
    nana: normalizeNana(saved.nana),
    period: normalizePeriod(saved.period)
  };
}

function saveHealth() {
  writeJson('care2-health', health);
  touchSaved();
}

function hasHealthData() {
  return health.therapies.length > 0 || health.appointments.length > 0 || health.waterReminders;
}

/* --- Date e orari --- */
// Chiave di un giorno a partire dal suo numero (stesso formato di getDateKey)
function getDateKeyFromDayNumber(dayNumber) {
  const date = dayNumberToDate(dayNumber);
  return date.getUTCFullYear() + '-' + (date.getUTCMonth() + 1) + '-' + date.getUTCDate();
}

// Momento preciso (in millisecondi) di un giorno e di un orario espresso in minuti dalla mezzanotte
function makeTimestamp(dayNumber, minutes) {
  const date = dayNumberToDate(dayNumber);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), Math.floor(minutes / 60), minutes % 60).getTime();
}

// Da minuti a testo: 545 -> "09:05"
function minutesToTime(minutes) {
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
  const rest = String(minutes % 60).padStart(2, '0');
  return hours + ':' + rest;
}

// "Oggi", "Domani" oppure "giovedì 5 novembre"
function relativeDayText(dayNumber) {
  const diff = dayNumber - getTodayNumber();
  if (diff === 0) { return 'Oggi'; }
  if (diff === 1) { return 'Domani'; }
  return capitalize(formatDayNumber(dayNumber));
}

function sortByTimeText(a, b) {
  return timeToMinutes(a.time) - timeToMinutes(b.time);
}

/* --- Terapie: cosa è previsto in un giorno --- */
function isTherapyActiveOn(therapy, dayNumber) {
  if (!therapy.days.includes(getWeekdayIndexFromDayNumber(dayNumber))) {
    return false;
  }
  // Cura a tempo: dopo l'ultimo giorno non è più prevista
  return !(therapy.until > 0 && dayNumber > therapy.until);
}

// Una voce per ogni orario di ogni terapia prevista quel giorno
function getHealthItemsForDay(dayNumber) {
  const items = [];

  health.therapies.forEach(function (therapy) {
    if (!isTherapyActiveOn(therapy, dayNumber)) {
      return;
    }
    therapy.times.forEach(function (time) {
      items.push({ key: therapy.id + '@' + time, therapy: therapy, time: time });
    });
  });

  return items.sort(sortByTimeText);
}

function isDoseTaken(dateKey, key) {
  const entries = health.taken[dateKey];
  return entries !== undefined && entries.some(function (entry) { return entry.key === key; });
}

// Segna (o toglie) una terapia come presa; salvo anche nome e orario per lo storico
function setDoseTaken(dateKey, item, isTaken) {
  const entries = (health.taken[dateKey] || []).filter(function (entry) {
    return entry.key !== item.key;
  });

  if (isTaken) {
    entries.push({ key: item.key, name: item.therapy.name, dose: item.therapy.dose || '', time: item.time });
  }

  health.taken[dateKey] = entries;
  saveHealth();
}

// Testo sotto il nome: "09:00 · 1 bustina · dopo mangiato"
function describeDose(time, dose, note) {
  const parts = [time];
  if (dose) { parts.push(dose); }
  if (note) { parts.push(note); }
  return parts.join(' · ');
}

function getAppointmentsForDay(dayNumber) {
  return health.appointments.filter(function (appointment) {
    return appointment.day === dayNumber;
  }).sort(sortByTimeText);
}

// Appuntamenti da oggi in poi, in ordine di data
function getUpcomingAppointments(daysAhead) {
  const todayNumber = getTodayNumber();

  return health.appointments.filter(function (appointment) {
    return appointment.day >= todayNumber && appointment.day <= todayNumber + daysAhead;
  }).sort(function (a, b) {
    return a.day - b.day || sortByTimeText(a, b);
  });
}

// Aggiunge o toglie un bicchiere: si ferma a zero e all'obiettivo del giorno
function changeWater(dateKey, step) {
  const now = Math.min(getWaterCount(dateKey), health.waterGoal);
  health.water[dateKey] = Math.min(health.waterGoal, Math.max(0, now + step));
}

function getWaterCount(dateKey) {
  return health.water[dateKey] || 0;
}

/* --- Frase dolce --- */
// Una terapia aggiunta oggi dopo il suo orario non conta come "dimenticata"
function wasAddedAfterTime(item, dayNumber) {
  return item.therapy.createdOn === dayNumber && timeToMinutes(item.time) <= item.therapy.createdMin;
}

function getSweetMessage() {
  const todayNumber = getTodayNumber();
  const dateKey = getDateKey(new Date());
  const items = getHealthItemsForDay(todayNumber);

  if (health.quietDay === dateKey) {
    return QUIET_MESSAGE;
  }

  const takenToday = items.filter(function (item) { return isDoseTaken(dateKey, item.key); }).length;
  if (items.length > 0 && takenToday === items.length) {
    return ALL_DONE_MESSAGE;
  }

  const now = new Date();
  const minutesNow = now.getHours() * 60 + now.getMinutes();

  // Qualcosa di oggi è rimasto indietro da almeno un'ora
  const isLateToday = items.some(function (item) {
    return !isDoseTaken(dateKey, item.key) && !wasAddedAfterTime(item, todayNumber) && timeToMinutes(item.time) + 60 <= minutesNow;
  });

  // Ieri qualcosa non è stato preso e oggi non è ancora iniziata
  const yesterday = todayNumber - 1;
  const yesterdayItems = getHealthItemsForDay(yesterday).filter(function (item) {
    return item.therapy.createdOn < yesterday;
  });
  const yesterdayTaken = (health.taken[getDateKeyFromDayNumber(yesterday)] || []).length;
  const missedYesterday = yesterdayItems.length > 0 && yesterdayTaken < yesterdayItems.length;

  if (isLateToday || (missedYesterday && items.length > 0 && takenToday === 0)) {
    return sweetMessages[todayNumber % sweetMessages.length];
  }
  return '';
}

/* --- Promemoria (per le notifiche) --- */
// Prepara i promemoria della salute dal momento "fromMs" in poi.
// Servono sia alle notifiche locali sia al cloud (che li manda anche ad app chiusa)
function collectHealthReminders(fromMs) {
  const reminders = [];
  const todayNumber = getTodayNumber();

  for (let offset = 0; offset < HEALTH_DAYS_AHEAD; offset++) {
    const dayNumber = todayNumber + offset;
    const dateKey = getDateKeyFromDayNumber(dayNumber);

    // Terapie: un promemoria all'ora, e uno dolce dopo se non l'hai spuntata
    getHealthItemsForDay(dayNumber).forEach(function (item, index) {
      if (isDoseTaken(dateKey, item.key)) { return; }
    if (wasAddedAfterTime(item, dayNumber)) { return; }   // aggiunta oggi dopo l'orario: si parte dalla prossima volta

      const at = makeTimestamp(dayNumber, timeToMinutes(item.time));
      const body = item.therapy.name + (item.therapy.dose ? ' · ' + item.therapy.dose : '') + (item.therapy.note ? ' (' + item.therapy.note + ')' : '');
      const repeatAt = at + REPEAT_AFTER_MINUTES * 60000;
      const phrase = sweetMessages[(dayNumber + index) % sweetMessages.length];

      if (at >= fromMs) {
        reminders.push({ at: at, title: 'È ora di prenderti cura di te 💗', body: body, tag: 'h_' + item.key + '_' + dateKey, kind: 'dose', label: item.therapy.name });
      }
      if (repeatAt >= fromMs) {
        reminders.push({ at: repeatAt, title: 'Ehi cucciola 💗', body: phrase + ' (' + item.therapy.name + ')', tag: 'h_' + item.key + '_' + dateKey + '_r', kind: 'repeat', label: item.therapy.name });
      }
    });

    // Acqua: solo se i promemoria sono accesi, non nelle giornate no e non se l'obiettivo di oggi è già raggiunto
    const isQuiet = health.quietDay === dateKey;
    const goalReached = offset === 0 && getWaterCount(dateKey) >= health.waterGoal;
    if (health.waterReminders && !isQuiet && !goalReached) {
      WATER_TIMES.forEach(function (time) {
        const at = makeTimestamp(dayNumber, timeToMinutes(time));
        if (at >= fromMs) {
          reminders.push({ at: at, title: 'Acqua 💧', body: 'Un bicchiere d\'acqua, cucciola?', tag: 'w_' + dateKey + '_' + time, kind: 'water', label: 'Acqua' });
        }
      });
    }
  }

  // Appuntamenti: la sera prima alle 19:00 e un'ora e mezza prima
  getUpcomingAppointments(APPOINTMENT_DAYS_AHEAD).forEach(function (appointment) {
    const minutes = timeToMinutes(appointment.time);
    const place = appointment.place ? ' · ' + appointment.place : '';
    const eveAt = makeTimestamp(appointment.day - 1, 19 * 60);
    const soonAt = makeTimestamp(appointment.day, Math.max(0, minutes - 90));

    if (eveAt >= fromMs) {
      reminders.push({ at: eveAt, title: 'Domani hai un appuntamento 📅', body: appointment.title + ' alle ' + appointment.time + place, tag: 'a_' + appointment.id + '_eve', kind: 'appointment-eve', label: appointment.title });
    }
    if (soonAt >= fromMs) {
      reminders.push({ at: soonAt, title: 'Tra poco hai un appuntamento 📅', body: appointment.title + ' alle ' + appointment.time + place, tag: 'a_' + appointment.id + '_soon', kind: 'appointment', label: appointment.title });
    }
  });

  return reminders;
}

/* --- Disegno: pezzi comuni --- */
// Card semplice con icona, titolo e riga sotto
function createInfoCard(icon, color, title, meta) {
  const card = document.createElement('li');
  card.className = 'product';
  card.appendChild(createIconBox(icon, color));

  const info = document.createElement('div');
  info.className = 'product__info';

  const name = document.createElement('p');
  name.className = 'product__name';
  name.textContent = title;

  const metaLine = document.createElement('p');
  metaLine.className = 'product__meta';
  metaLine.textContent = meta;

  info.appendChild(name);
  info.appendChild(metaLine);
  card.appendChild(info);
  return card;
}

// Piccolo pulsante "matita" in fondo a una card: apre la finestra per modificare
function createEditButton(attributeName, id) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-button';
  button.setAttribute('aria-label', 'Modifica');
  button.dataset[attributeName] = id;
  button.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-edit"/></svg>';
  return button;
}

function createAppointmentCard(appointment, showDay) {
  const parts = [];
  if (showDay) { parts.push(relativeDayText(appointment.day)); }
  parts.push(appointment.time);
  if (appointment.place) { parts.push(appointment.place); }
  if (appointment.note) { parts.push(appointment.note); }

  const card = createInfoCard('event', 'gold', appointment.title, parts.join(' · '));
  card.appendChild(createEditButton('editAppointment', appointment.id));
  return card;
}

// Card di una terapia da prendere oggi: con la spunta
function createDoseCard(item, isTaken) {
  const card = createInfoCard('medication', 'pink', item.therapy.name, describeDose(item.time, item.therapy.dose, item.therapy.note));
  card.classList.toggle('is-done', isTaken);

  const label = document.createElement('label');
  label.className = 'check';
  label.innerHTML = `
    <input type="checkbox" class="check__input" aria-label="Segna come preso">
    <span class="check__circle"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg></span>
  `;
  const checkbox = label.querySelector('.check__input');
  checkbox.checked = isTaken;
  checkbox.dataset.doseKey = item.key;
  card.insertBefore(label, card.firstChild);

  return card;
}

function createGroupTitle(text) {
  const title = document.createElement('h3');
  title.className = 'group-title';
  title.textContent = text;
  return title;
}

function createList() {
  const list = document.createElement('ul');
  list.className = 'checklist__list';
  return list;
}

function createEmptyText(text) {
  const empty = document.createElement('p');
  empty.className = 'empty-day';
  empty.textContent = text;
  return empty;
}

// Bicchiere disegnato: il livello sale con quanto hai bevuto (sono solo numeri, quindi è sicuro)
function glassSvg(count, goal) {
  const y = 96 - Math.min(1, count / goal) * 74;
  return '<svg class="water__glass-svg" viewBox="0 0 90 112" aria-hidden="true"><defs><clipPath id="glass"><path d="M14 12H76L69 98Q68 104 62 104H28Q22 104 21 98Z"/></clipPath></defs>' +
    '<g clip-path="url(#glass)"><rect width="90" height="112" fill="#5aa9df" opacity=".16"/><g class="water__level" style="transform:translateY(' + (count > 0 ? y : 112) + 'px)">' +
    '<path class="water__wave" d="M-10 4q10-7 20 0t20 0t20 0t20 0t20 0t20 0t20 0V112H-10Z" fill="#5fb4ea"/><path d="M-10 10q15 6 30 0t30 0t30 0t30 0V112H-10Z" fill="#2f86c9" opacity=".7"/></g></g>' +
    '<path d="M14 12H76L69 98Q68 104 62 104H28Q22 104 21 98Z" fill="none" stroke="#5aa9df" stroke-width="4" stroke-linejoin="round"/><path d="M24 24L29 78" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/></svg>';
}

// Acqua: contatore con bicchieri, pulsanti grandi e interruttore dei promemoria
function createWaterCard(dateKey) {
  const count = Math.min(getWaterCount(dateKey), health.waterGoal);   // oltre l'obiettivo non si conta
  const goal = health.waterGoal;
  const card = document.createElement('div');
  card.className = 'water';

  

  // Qui dentro ci sono solo numeri e testi fissi, quindi innerHTML è sicuro
  card.innerHTML = `
    ${glassSvg(count, goal)}
    <p class="water__count">${count} / ${goal} bicchieri</p>
    <p class="water__sub">Acqua di oggi</p>

<div class="water__buttons">
      <button type="button" class="water__button" data-action="water-minus" aria-label="Togli un bicchiere">−</button>
      <button type="button" class="water__button water__button--primary" data-action="water-plus">+ 1 bicchiere</button>
    </div>
    <button type="button" class="switch-row" data-action="water-reminders" role="switch" aria-checked="${health.waterReminders ? 'true' : 'false'}">${iconSvg('notifications')}<span>Promemoria acqua</span><i></i></button>
  `;
  return card;
}

/* --- Disegno: avanzamento e frase dolce --- */
function updateHealthProgress() {
  const today = new Date();
  const dateKey = getDateKey(today);
  const items = getHealthItemsForDay(getTodayNumber());
  const takenCount = items.filter(function (item) { return isDoseTaken(dateKey, item.key); }).length;

  healthDayText.textContent = weekdayNames[today.getDay()] + ' ' + today.getDate() + ' ' + monthNames[today.getMonth()];
  healthProgressBar.innerHTML = '';

  if (items.length === 0) {
    healthCounterText.textContent = 'Niente da prendere oggi';
    healthPercentText.textContent = '–';
    return;
  }

  healthCounterText.textContent = takenCount + ' / ' + items.length + ' prese';
  healthPercentText.textContent = Math.round((takenCount / items.length) * 100) + '%';

  items.slice(0, 12).forEach(function (item, index) {
    healthProgressBar.insertAdjacentHTML('beforeend', iconSvg('favorite', index < takenCount ? 'is-filled' : ''));
  });
}

function updateSweetMessage() {
  const message = getSweetMessage();
  sweetMessageBox.textContent = message;
  sweetMessageBox.hidden = message === '';
}

/* --- Disegno: scheda "Oggi" --- */
function renderHealthToday() {
  healthTodayView.innerHTML = '';

  const todayNumber = getTodayNumber();
  const dateKey = getDateKey(new Date());

  healthTodayView.appendChild(createWaterCard(dateKey));

  // Cosa prendere oggi
  healthTodayView.appendChild(createGroupTitle('Da prendere oggi'));
  const items = getHealthItemsForDay(todayNumber);

  if (health.therapies.length === 0) {
    const welcome = document.createElement('div');
    welcome.className = 'empty-message';
    welcome.innerHTML = `
      <svg class="ico" aria-hidden="true"><use href="#i-medication"/></svg>
      <strong>Le tue cose da ricordare</strong>
      Nella scheda "Le mie cose" aggiungi le terapie e gli integratori che ti hanno indicato, con giorni e orari. Ti avviso io.
    `;
    healthTodayView.appendChild(welcome);
  } else if (items.length === 0) {
    healthTodayView.appendChild(createEmptyText('Oggi non c\'è niente da prendere.'));
  } else {
    const list = createList();
    items.forEach(function (item) {
      list.appendChild(createDoseCard(item, isDoseTaken(dateKey, item.key)));
    });
    healthTodayView.appendChild(list);
  }

  // Prossimi appuntamenti
  healthTodayView.appendChild(createGroupTitle('Prossimi appuntamenti'));
  const appointments = getUpcomingAppointments(30);

  if (appointments.length === 0) {
    healthTodayView.appendChild(createEmptyText('Nessun appuntamento nei prossimi 30 giorni.'));
  } else {
    const list = createList();
    appointments.forEach(function (appointment) {
      list.appendChild(createAppointmentCard(appointment, true));
    });
    healthTodayView.appendChild(list);
  }

  // Giornata no
  healthTodayView.appendChild(createQuietCard(health.quietDay === dateKey));

  // Scorciatoia per correggere ieri
  if (isAfterMidnight()) {
    healthTodayView.prepend(createActionRow('edit-yesterday', 'edit', 'È passata mezzanotte', 'Hai appena preso qualcosa di ieri sera? Segnalo qui'));
  } else {
    healthTodayView.appendChild(createActionRow('edit-yesterday', 'edit', 'Dimenticato qualcosa ieri?', 'Tocca per segnarlo adesso'));
  }
}

// "Giornata no": la gattina che dorme sotto la coperta. Un tocco la accende o la spegne
function createQuietCard(isQuiet) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'quiet-card';
  button.classList.toggle('is-on', isQuiet);
  button.dataset.action = 'quiet';
  button.setAttribute('aria-pressed', isQuiet ? 'true' : 'false');
  // Qui dentro ci sono solo testi fissi, quindi innerHTML è sicuro
  button.innerHTML = `
    <svg viewBox="0 0 120 84" aria-hidden="true">
      <path d="M96 8a13 13 0 1 0 9 20A11 11 0 0 1 96 8z" fill="#f7e7ad"/><g fill="#f7e7ad"><circle cx="18" cy="16" r="1.800"/><circle cx="64" cy="8" r="1.500"/><circle cx="76" cy="24" r="1.200"/></g>
      <ellipse cx="60" cy="72" rx="54" ry="10" fill="var(--accent)"/><ellipse cx="60" cy="68" rx="50" ry="9" fill="var(--wax-2)"/>
      <g class="quiet-cat"><path d="M40 66C38 44 56 34 74 36c18 2 28 16 26 30z" fill="#241b2d"/>
      <path d="M16 38l3-14 10 8h12l10-8 3 14c2 14-6 24-19 24S14 52 16 38z" fill="#17121c"/><path d="M21 34l1.500-5 4 3.500zM49 34l-1.500-5-4 3.500z" fill="#d9899b"/>
      <path d="M22 46q4.500 4 9 0M39 46q4.500 4 9 0" stroke="#cbb8da" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M33.500 50h3l-1.500 2z" fill="#d9899b"/></g>
      <path d="M52 67C54 50 70 44 84 48c12 3 20 10 21 19z" fill="var(--accent)"/><path d="M52 67c1-6 3-10 7-13l7 13zM74 47l9 20h9L83 47.500z" fill="#fff" opacity=".22"/>
    </svg>
    <span class="action-row__text"><strong>${isQuiet ? 'Oggi si riposa' : 'Giornata no?'}</strong><span>${isQuiet ? 'Promemoria dell\'acqua spenti. Le terapie te le ricordo lo stesso.' : 'Tocca qui e per oggi spengo i promemoria dell\'acqua.'}</span>${isQuiet ? '<em>Riaccendili</em>' : ''}</span>
  `;
  return button;
}

/* --- Disegno: calendario della salute --- */
// Cosa mostrare in un giorno: nel passato quello che hai preso, da oggi in poi quello previsto
function getHealthDayInfo(dayNumber) {
  const todayNumber = getTodayNumber();
  const dateKey = getDateKeyFromDayNumber(dayNumber);
  const appointments = getAppointmentsForDay(dayNumber);
  let doses = [];

  if (dayNumber < todayNumber) {
    doses = (health.taken[dateKey] || []).slice().sort(sortByTimeText).map(function (entry) {
      return { name: entry.name, meta: describeDose(entry.time, entry.dose, ''), taken: true };
    });
  } else {
    doses = getHealthItemsForDay(dayNumber).map(function (item) {
      return { name: item.therapy.name, meta: describeDose(item.time, item.therapy.dose, item.therapy.note), taken: isDoseTaken(dateKey, item.key) };
    });
  }

  return { doses: doses, appointments: appointments };
}

function renderHealthCalendar() {
  const todayNumber = getTodayNumber();
  const first = dayNumberToDate(healthMonthStart);
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth();
  const firstNumber = Math.floor(Date.UTC(year, month, 1) / 86400000);
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const startOffset = getWeekdayIndexFromDayNumber(firstNumber);

  healthCalendarMonth.textContent = monthNames[month] + ' ' + year;
  healthCalendarGrid.innerHTML = '';

  shortDayNames.forEach(function (name) {
    const head = document.createElement('div');
    head.className = 'calendar__dow';
    head.textContent = name;
    healthCalendarGrid.appendChild(head);
  });

  for (let i = 0; i < startOffset; i++) {
    const empty = document.createElement('div');
    empty.className = 'calendar__day calendar__day--empty';
    healthCalendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dayNumber = firstNumber + day - 1;
    const info = getHealthDayInfo(dayNumber);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar__day';
    button.dataset.day = String(dayNumber);
    button.classList.toggle('calendar__day--today', dayNumber === todayNumber);
    button.classList.toggle('calendar__day--selected', dayNumber === healthSelected);

    const number = document.createElement('span');
    number.textContent = String(day);
    const dot = document.createElement('span');
    dot.className = 'calendar__dot';
    if (info.doses.length === 0 && info.appointments.length === 0) {
      dot.classList.add('calendar__dot--none');
    }

    button.appendChild(number);
    button.appendChild(dot);
    healthCalendarGrid.appendChild(button);
  }

  renderHealthCalendarDetail();
}

// Elenco in chiaro del giorno scelto
function renderHealthCalendarDetail() {
  const todayNumber = getTodayNumber();
  const info = getHealthDayInfo(healthSelected);
  healthCalendarDetail.innerHTML = '';

  const title = document.createElement('h3');
  title.className = 'agenda__title';
  title.classList.toggle('agenda__title--today', healthSelected === todayNumber);
  title.textContent = (healthSelected === todayNumber ? 'Oggi · ' : '') + capitalize(formatDayNumber(healthSelected));
  healthCalendarDetail.appendChild(title);

  // Giorno passato: puoi correggere cosa hai preso e quanta acqua hai bevuto
  if (healthSelected < todayNumber) {
    healthCalendarDetail.appendChild(createActionButton(healthEditing ? 'Finito' : 'Modifica', 'toggle-health-edit'));
    if (healthEditing) {
      renderHealthEditList();
      return;
    }
  }

  if (info.appointments.length === 0 && info.doses.length === 0) {
    healthCalendarDetail.appendChild(createEmptyText(healthSelected < todayNumber ? 'Non hai segnato nulla in questo giorno.' : 'Niente in programma.'));
  }

  if (info.appointments.length > 0 || info.doses.length > 0) {
    const list = createList();
    info.appointments.forEach(function (appointment) {
      list.appendChild(createAppointmentCard(appointment, false));
    });
    info.doses.forEach(function (dose) {
      const card = createInfoCard('medication', 'pink', dose.name, dose.meta);
      card.classList.toggle('is-done', dose.taken);
      if (dose.taken) {
        card.insertAdjacentHTML('beforeend', iconSvg('check_circle', 'product__done-mark'));
      }
      list.appendChild(card);
    });
    healthCalendarDetail.appendChild(list);
  }
  // Giorno passato: anche quanta acqua hai bevuto
  const pastWater = getWaterCount(getDateKeyFromDayNumber(healthSelected));
  if (healthSelected < todayNumber && pastWater > 0) {
    healthCalendarDetail.appendChild(createEmptyText('Acqua: ' + pastWater + (pastWater === 1 ? ' bicchiere' : ' bicchieri')));
  }

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'small-button small-button--spaced';
  addButton.dataset.action = 'add-appointment-here';
  addButton.textContent = '+ Appuntamento in questo giorno';
  healthCalendarDetail.appendChild(addButton);
}

// Giorno passato in modifica: le terapie previste con la spunta e il contatore dell'acqua
function renderHealthEditList() {
  const dateKey = getDateKeyFromDayNumber(healthSelected);
  const items = getHealthItemsForDay(healthSelected).filter(function (item) {
    return item.therapy.createdOn <= healthSelected;   // la terapia esisteva già in quel giorno
  });

  const hint = document.createElement('p');
  hint.className = 'group-note';
  hint.textContent = 'Tocca il cerchio per segnare (o togliere) quello che hai preso in questo giorno.';
  healthCalendarDetail.appendChild(hint);

  if (items.length > 0) {
    const list = createList();
    items.forEach(function (item) {
      list.appendChild(createDoseCard(item, isDoseTaken(dateKey, item.key)));
    });
    healthCalendarDetail.appendChild(list);
  }

  // Acqua di quel giorno
  const water = document.createElement('div');
  water.className = 'water';
  water.innerHTML = `
    ${glassSvg(getWaterCount(dateKey), health.waterGoal)}
    <p class="water__count">${Math.min(getWaterCount(dateKey), health.waterGoal)} / ${health.waterGoal} bicchieri</p>
    <p class="water__sub">Acqua di questo giorno</p>
    <div class="water__buttons">
      <button type="button" class="water__button" data-action="water-day-minus" aria-label="Togli un bicchiere">−</button>
      <button type="button" class="water__button water__button--primary" data-action="water-day-plus">+ 1 bicchiere</button>
    </div>
  `;
  healthCalendarDetail.appendChild(water);
}

// Dalla scheda Oggi: salta alla correzione di ieri
function openHealthYesterdayEdit() {
  healthSelected = getTodayNumber() - 1;
  healthMonthStart = healthSelected;
  healthEditing = true;
  renderHealthCalendar();
  document.querySelector('.htab[data-hview="calendar"]').click();
}

function moveHealthMonth(step) {
  const first = dayNumberToDate(healthMonthStart);
  healthMonthStart = Math.floor(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + step, 1) / 86400000);
  renderHealthCalendar();
}

/* --- Disegno: scheda "Le mie cose" --- */
function describeDays(days) {
  if (days.length === 7) { return 'Ogni giorno'; }
  return days.slice().sort().map(function (index) { return shortDayNames[index]; }).join(' · ');
}

function createManageButton(text, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'add-button';
  button.dataset.action = action;
  button.textContent = text;
  return button;
}

function renderHealthManage() {
  healthManageView.innerHTML = '';

  const note = document.createElement('p');
  note.className = 'group-note';
  note.textContent = 'Qui scrivi quello che ti hanno indicato il medico o il farmacista. L\'app ti ricorda gli orari, ma non dà consigli medici.';
  healthManageView.appendChild(note);

  // Terapie e integratori
  healthManageView.appendChild(createGroupTitle('Terapie e integratori'));
  if (health.therapies.length === 0) {
    healthManageView.appendChild(createEmptyText('Non hai ancora aggiunto niente.'));
  } else {
    const list = createList();
    health.therapies.forEach(function (therapy) {
      let meta = describeDays(therapy.days) + ' · ' + therapy.times.join(', ');
      if (therapy.dose) { meta = meta + ' · ' + therapy.dose; }
      if (therapy.until > 0) { meta = meta + ' · fino al ' + formatDayNumber(therapy.until); }

      const card = createInfoCard('medication', 'pink', therapy.name, meta);
      card.appendChild(createEditButton('editTherapy', therapy.id));
      list.appendChild(card);
    });
    healthManageView.appendChild(list);
  }
  healthManageView.appendChild(createManageButton('+ Terapia o integratore', 'add-therapy'));

  // Appuntamenti
  healthManageView.appendChild(createGroupTitle('Appuntamenti'));
  const appointments = getUpcomingAppointments(365);
  if (appointments.length === 0) {
    healthManageView.appendChild(createEmptyText('Nessun appuntamento in programma.'));
  } else {
    const list = createList();
    appointments.forEach(function (appointment) {
      list.appendChild(createAppointmentCard(appointment, true));
    });
    healthManageView.appendChild(list);
  }
  healthManageView.appendChild(createManageButton('+ Appuntamento', 'add-appointment'));

  // Obiettivo dell'acqua
  healthManageView.appendChild(createGroupTitle('Acqua'));
  const goalLabel = document.createElement('label');
  goalLabel.className = 'field';
  goalLabel.textContent = 'Quanti bicchieri al giorno';

  const goalInput = document.createElement('input');
  goalInput.className = 'field__input';
  goalInput.type = 'number';
  goalInput.min = '1';
  goalInput.max = '20';
  goalInput.value = String(health.waterGoal);
  goalInput.addEventListener('change', function () {
    const value = Math.round(Number(goalInput.value));
    if (value >= 1 && value <= 20) {
      health.waterGoal = value;
      saveHealth();
      renderHealth();
    } else {
      goalInput.value = String(health.waterGoal);
    }
  });

  goalLabel.appendChild(goalInput);
  healthManageView.appendChild(goalLabel);
}

/* --- Tutto insieme --- */
function renderHealth() {
  updateHealthProgress();
  updateSweetMessage();
  renderHealthToday();
  renderHealthCalendar();
  renderHealthManage();
}

/* --- Cambio sezione e schede --- */
function showSection(section) {
  sectionTabs.forEach(function (tab) {
    const isActive = tab.dataset.section === (section === 'period' ? 'beauty' : section);
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  beautySection.hidden = section !== 'beauty';
  healthSection.hidden = section !== 'health';
  document.querySelector('#nana-section').hidden = section !== 'nana';
  document.querySelector('#period-section').hidden = section !== 'period';
  document.dispatchEvent(new CustomEvent('sezione', { detail: section }));   // avvisa nana.js
  writeJson('care2-section', section);
}

function handleHealthTabClick(event) {
  const clickedTab = event.currentTarget;
  const view = clickedTab.dataset.hview;

  healthTabs.forEach(function (tab) {
    const isActive = tab === clickedTab;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  healthTodayView.hidden = view !== 'today';
  healthCalendarView.hidden = view !== 'calendar';
  healthManageView.hidden = view !== 'manage';
}

sectionTabs.forEach(function (tab) {
  tab.addEventListener('click', function () { showSection(tab.dataset.section); window.scrollTo(0, 0); });
});
healthTabs.forEach(function (tab) {
  tab.addEventListener('click', handleHealthTabClick);
});

/* --- Azioni: acqua, giornata no, spunte --- */
function handleHealthTodayClick(event) {
  if (isScreenOld()) { return; }
  const editButton = event.target.closest('[data-edit-appointment]');
  if (editButton !== null) {
    openAppointmentDialog(editButton.dataset.editAppointment);
    return;
  }

  const button = event.target.closest('[data-action]');
  if (button === null) {
    return;
  }

  const action = button.dataset.action;
  const dateKey = getDateKey(new Date());

  if (action === 'edit-yesterday') {
    openHealthYesterdayEdit();
    return;
  }

  if (action === 'water-plus') { changeWater(dateKey, 1); }
  if (action === 'water-minus') { changeWater(dateKey, -1); }
  if (action === 'water-reminders') { health.waterReminders = !health.waterReminders; }
  if (action === 'quiet') { health.quietDay = health.quietDay === dateKey ? '' : dateKey; }

  saveHealth();
  renderHealth();
}

function handleHealthTodayChange(event) {
  const target = event.target;
  if (!target.classList.contains('check__input')) {
    return;
  }
  if (isScreenOld()) { return; }

  const item = getHealthItemsForDay(getTodayNumber()).find(function (candidate) {
    return candidate.key === target.dataset.doseKey;
  });
  if (item === undefined) {
    return;
  }

  setDoseTaken(getDateKey(new Date()), item, target.checked);
  renderHealth();
}

function handleHealthCalendarClick(event) {
  const dayButton = event.target.closest('.calendar__day[data-day]');
  if (dayButton === null) {
    return;
  }
  healthSelected = Number(dayButton.dataset.day);
  healthEditing = false;
  renderHealthCalendar();
}

// Spunta in un giorno passato
function handleHealthDetailChange(event) {
  const target = event.target;
  if (!target.classList.contains('check__input')) {
    return;
  }

  const item = getHealthItemsForDay(healthSelected).find(function (candidate) {
    return candidate.key === target.dataset.doseKey;
  });
  if (item === undefined) {
    return;
  }

  setDoseTaken(getDateKeyFromDayNumber(healthSelected), item, target.checked);
  renderHealth();
}

function handleHealthDetailClick(event) {
  const editButton = event.target.closest('[data-edit-appointment]');
  if (editButton !== null) {
    openAppointmentDialog(editButton.dataset.editAppointment);
    return;
  }

  const actionButton = event.target.closest('[data-action]');
  if (actionButton !== null) {
    const action = actionButton.dataset.action;
    const dateKey = getDateKeyFromDayNumber(healthSelected);

    if (action === 'toggle-health-edit') { healthEditing = !healthEditing; }
    if (action === 'water-day-plus') { changeWater(dateKey, 1); }
    if (action === 'water-day-minus') { changeWater(dateKey, -1); }

    if (action === 'toggle-health-edit' || action === 'water-day-plus' || action === 'water-day-minus') {
      if (action !== 'toggle-health-edit') { saveHealth(); }
      renderHealth();
      return;
    }
  }
  if (event.target.closest('[data-action="add-appointment-here"]') !== null) {
    openAppointmentDialog('', healthSelected);
  }
}

function handleHealthManageClick(event) {
  const editTherapy = event.target.closest('[data-edit-therapy]');
  const editAppointment = event.target.closest('[data-edit-appointment]');
  const actionButton = event.target.closest('[data-action]');

  if (editTherapy !== null) { openTherapyDialog(editTherapy.dataset.editTherapy); return; }
  if (editAppointment !== null) { openAppointmentDialog(editAppointment.dataset.editAppointment); return; }
  if (actionButton === null) { return; }

  if (actionButton.dataset.action === 'add-therapy') { openTherapyDialog(''); }
  if (actionButton.dataset.action === 'add-appointment') { openAppointmentDialog(''); }
}

healthTodayView.addEventListener('click', handleHealthTodayClick);
healthTodayView.addEventListener('change', handleHealthTodayChange);
healthCalendarGrid.addEventListener('click', handleHealthCalendarClick);
healthCalendarDetail.addEventListener('click', handleHealthDetailClick);
healthCalendarDetail.addEventListener('change', handleHealthDetailChange);
healthManageView.addEventListener('click', handleHealthManageClick);
document.querySelector('#health-calendar-prev').addEventListener('click', function () { moveHealthMonth(-1); });
document.querySelector('#health-calendar-next').addEventListener('click', function () { moveHealthMonth(1); });

/* --- Finestra della terapia --- */
// Disegna i giorni della settimana come bottoncini da accendere e spegnere
function renderDayChips() {
  therapyDays.innerHTML = '';

  shortDayNames.forEach(function (name, index) {
    const chip = document.createElement('button');
    const isSelected = selectedDays.includes(index);
    chip.type = 'button';
    chip.className = 'chip';
    chip.classList.toggle('is-selected', isSelected);
    chip.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    chip.dataset.day = String(index);
    chip.textContent = name;
    therapyDays.appendChild(chip);
  });

  const allChip = document.createElement('button');
  allChip.type = 'button';
  allChip.className = 'chip';
  allChip.classList.toggle('is-selected', selectedDays.length === 7);
  allChip.dataset.day = 'all';
  allChip.textContent = 'Tutti';
  therapyDays.appendChild(allChip);
}

function handleDayChipClick(event) {
  const chip = event.target.closest('.chip');
  if (chip === null) {
    return;
  }

  if (chip.dataset.day === 'all') {
    selectedDays = selectedDays.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6];
  } else {
    const index = Number(chip.dataset.day);
    if (selectedDays.includes(index)) {
      selectedDays = selectedDays.filter(function (day) { return day !== index; });
    } else {
      selectedDays.push(index);
    }
  }
  renderDayChips();
}

// Aggiunge una riga con un orario (e il pulsante per toglierla)
function addTimeRow(value) {
  const row = document.createElement('div');
  row.className = 'time-row';

  const input = document.createElement('input');
  input.className = 'field__input';
  input.type = 'time';
  input.required = true;
  input.value = value;

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'icon-button';
  remove.setAttribute('aria-label', 'Togli questo orario');
  remove.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-close"/></svg>';
  remove.addEventListener('click', function () {
    if (therapyTimes.children.length > 1) {
      row.remove();
    }
  });

  row.appendChild(input);
  row.appendChild(remove);
  therapyTimes.appendChild(row);
}

function resetDeleteButton(button) {
  button.classList.remove('is-armed');
  button.textContent = 'Elimina';
}

function openTherapyDialog(therapyId) {
  const therapy = health.therapies.find(function (item) { return item.id === therapyId; });

  therapyForm.reset();
  therapyTimes.innerHTML = '';
  editingTherapyId = therapy === undefined ? '' : therapy.id;
  therapyTitle.textContent = therapy === undefined ? 'Nuova terapia o integratore' : 'Modifica';
  therapyHint.textContent = 'Scrivi quello che ti hanno indicato il medico o il farmacista.';
  resetDeleteButton(therapyDelete);
  therapyDelete.hidden = therapy === undefined;

  if (therapy === undefined) {
    selectedDays = [0, 1, 2, 3, 4, 5, 6];
    addTimeRow('09:00');
  } else {
    selectedDays = therapy.days.slice();
    therapyName.value = therapy.name;
    therapyDose.value = therapy.dose || '';
    therapyNote.value = therapy.note || '';
    therapyUntil.value = therapy.until > 0 ? dayNumberToInputValue(therapy.until) : '';
    therapy.times.forEach(addTimeRow);
  }

  renderDayChips();
  therapyDialog.showModal();
  therapyName.focus();
}

// Se cambi l'orario di una terapia già presa oggi, resta presa: se no te la ricorderei due volte
function moveTakenDoses(therapy, times) {
  const entries = health.taken[getDateKey(new Date())] || [];
  const isMine = function (entry) { return entry.key.startsWith(therapy.id + '@'); };
  const used = entries.filter(function (entry) { return isMine(entry) && times.includes(entry.time); }).map(function (entry) { return entry.time; });
  entries.filter(function (entry) { return isMine(entry) && !times.includes(entry.time); }).forEach(function (entry) {
    const free = times.filter(function (time) { return !used.includes(time) && !therapy.times.includes(time); })
      .sort(function (a, b) { return Math.abs(timeToMinutes(a) - timeToMinutes(entry.time)) - Math.abs(timeToMinutes(b) - timeToMinutes(entry.time)); });
    if (free.length === 0) { return; }
    entry.time = free[0];
    entry.key = therapy.id + '@' + free[0];
    used.push(free[0]);
  });
}

function handleTherapySubmit(event) {
  event.preventDefault();

  const name = therapyName.value.trim();
  if (name === '') {
    return;
  }
  if (selectedDays.length === 0) {
    therapyHint.textContent = 'Scegli almeno un giorno.';
    return;
  }

  // Orari: tolgo i doppioni e li metto in ordine
  const times = [];
  therapyTimes.querySelectorAll('input').forEach(function (input) {
    if (input.value !== '' && !times.includes(input.value)) {
      times.push(input.value);
    }
  });
  times.sort(function (a, b) { return timeToMinutes(a) - timeToMinutes(b); });
  if (times.length === 0) {
    therapyHint.textContent = 'Scegli almeno un orario.';
    return;
  }

  const values = {
    name: name,
    dose: therapyDose.value.trim(),
    note: therapyNote.value.trim(),
    days: selectedDays.slice().sort(),
    times: times,
    until: therapyUntil.value === '' ? 0 : inputValueToDayNumber(therapyUntil.value)
  };

  const existing = health.therapies.find(function (item) { return item.id === editingTherapyId; });
  if (existing !== undefined) {
    moveTakenDoses(existing, times);
    Object.assign(existing, values);
  } else {
    const now = new Date();
    idCounter = idCounter + 1;
    health.therapies.push(Object.assign({
      id: 't' + Date.now() + 'x' + idCounter,
      createdOn: getDayNumber(now),
      createdMin: now.getHours() * 60 + now.getMinutes()
    }, values));
  }

  saveHealth();
  renderHealth();
  updateNextReminder(planWeek());
  checkReminders();
  therapyDialog.close();
}

// Elimina in due passaggi: il primo tocco chiede conferma
function handleTherapyDelete() {
  if (!therapyDelete.classList.contains('is-armed')) {
    therapyDelete.classList.add('is-armed');
    therapyDelete.textContent = 'Confermi? Tocca ancora';
    return;
  }

  health.therapies = health.therapies.filter(function (item) { return item.id !== editingTherapyId; });
  saveHealth();
  renderHealth();
  updateNextReminder(planWeek());
  therapyDialog.close();
}

therapyDays.addEventListener('click', handleDayChipClick);
therapyForm.addEventListener('submit', handleTherapySubmit);
therapyDelete.addEventListener('click', handleTherapyDelete);
document.querySelector('#therapy-add-time').addEventListener('click', function () {
  if (therapyTimes.children.length < 6) { addTimeRow('12:00'); }
});
document.querySelector('#therapy-cancel').addEventListener('click', function () { therapyDialog.close(); });

/* --- Finestra dell'appuntamento --- */
// dayNumber (facoltativo) = giorno da proporre per un appuntamento nuovo
function openAppointmentDialog(appointmentId, dayNumber) {
  const appointment = health.appointments.find(function (item) { return item.id === appointmentId; });

  appointmentForm.reset();
  editingAppointmentId = appointment === undefined ? '' : appointment.id;
  appointmentTitle.textContent = appointment === undefined ? 'Nuovo appuntamento' : 'Modifica appuntamento';
  resetDeleteButton(appointmentDelete);
  appointmentDelete.hidden = appointment === undefined;

  if (appointment === undefined) {
    appointmentDate.value = dayNumberToInputValue(dayNumber === undefined ? getTodayNumber() : dayNumber);
    appointmentTime.value = '09:00';
  } else {
    appointmentName.value = appointment.title;
    appointmentDate.value = dayNumberToInputValue(appointment.day);
    appointmentTime.value = appointment.time;
    appointmentPlace.value = appointment.place || '';
    appointmentNote.value = appointment.note || '';
  }

  appointmentDialog.showModal();
  appointmentName.focus();
}

function handleAppointmentSubmit(event) {
  event.preventDefault();

  const title = appointmentName.value.trim();
  if (title === '' || appointmentDate.value === '' || appointmentTime.value === '') {
    return;
  }

  const values = {
    title: title,
    day: inputValueToDayNumber(appointmentDate.value),
    time: appointmentTime.value,
    place: appointmentPlace.value.trim(),
    note: appointmentNote.value.trim()
  };

  const existing = health.appointments.find(function (item) { return item.id === editingAppointmentId; });
  if (existing !== undefined) {
    Object.assign(existing, values);
  } else {
    idCounter = idCounter + 1;
    health.appointments.push(Object.assign({ id: 'a' + Date.now() + 'x' + idCounter }, values));
  }

  // Nel calendario mostro il giorno dell'appuntamento
  healthSelected = values.day;
  healthMonthStart = values.day;

  saveHealth();
  renderHealth();
  updateNextReminder(planWeek());
  appointmentDialog.close();
}

function handleAppointmentDelete() {
  if (!appointmentDelete.classList.contains('is-armed')) {
    appointmentDelete.classList.add('is-armed');
    appointmentDelete.textContent = 'Confermi? Tocca ancora';
    return;
  }

  health.appointments = health.appointments.filter(function (item) { return item.id !== editingAppointmentId; });
  saveHealth();
  renderHealth();
  updateNextReminder(planWeek());
  appointmentDialog.close();
}

appointmentForm.addEventListener('submit', handleAppointmentSubmit);
appointmentDelete.addEventListener('click', handleAppointmentDelete);
document.querySelector('#appointment-cancel').addEventListener('click', function () { appointmentDialog.close(); });
