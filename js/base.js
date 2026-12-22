/* === ELEMENTI DELLA PAGINA === */
// Prendiamo una volta sola gli elementi fissi della pagina
const greeting = document.querySelector('#greeting');
const profileButton = document.querySelector('#profile-button');
const percentText = document.querySelector('#percent-text');
const counterText = document.querySelector('#counter-text');
const dayNameText = document.querySelector('#day-name');
const scene = document.querySelector('#scene');
const productsView = document.querySelector('#products-view');
const tabButtons = document.querySelectorAll('.tab');
const calendarView = document.querySelector('#calendar-view');
const calendarMonth = document.querySelector('#calendar-month');
const calendarGrid = document.querySelector('#calendar-grid');
const calendarDetail = document.querySelector('#calendar-detail');
const agendaView = document.querySelector('#agenda-view');
const historyView = document.querySelector('#history-view');
const myProductsList = document.querySelector('#my-products-list');
const addButton = document.querySelector('#add-button');
const notifyButton = document.querySelector('#notify-button');
const nextReminderText = document.querySelector('#next-reminder');
const rulesBody = document.querySelector('#rules-body');
const myCyclesList = document.querySelector('#my-cycles-list');
const addCycleButton = document.querySelector('#add-cycle-button');

// Finestra "Nuovo prodotto"
const addDialog = document.querySelector('#add-dialog');
const addForm = document.querySelector('#add-form');
const addCancel = document.querySelector('#add-cancel');
const newName = document.querySelector('#new-name');
const newType = document.querySelector('#new-type');
const newFreq = document.querySelector('#new-freq');
const newFirst = document.querySelector('#new-first');
const newFirstField = document.querySelector('#new-first-field');
const newHint = document.querySelector('#new-hint');
const newWarning = document.querySelector('#new-warning');

// Finestra "Il mio profilo"
const profileDialog = document.querySelector('#profile-dialog');
const profileForm = document.querySelector('#profile-form');
const profileCancel = document.querySelector('#profile-cancel');
const avatarList = document.querySelector('#avatar-list');
const themeList = document.querySelector('#theme-list');
const photoButton = document.querySelector('#photo-button');
const photoRemove = document.querySelector('#photo-remove');
const photoInput = document.querySelector('#photo-input');
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const needsList = document.querySelector('#needs-list');

/* === STATO DELL'APP === */
let products = [];                          // i prodotti dell'utente
let profile = { needs: [], theme: 'rosa', avatar: '', photo: '' };      // bisogni, tema, avatar e foto
let doneLog = {};                           // cosa è stato fatto, giorno per giorno
let sentNotifications = [];                 // notifiche già inviate oggi (per non ripeterle)
let renderedDayKey = '';                    // giorno mostrato (serve a cambiare giorno a mezzanotte)
let armedDeleteId = '';                     // prodotto che aspetta la conferma di eliminazione
let idCounter = 0;                          // serve a creare id sempre diversi
let health = null;               // sezione Salute: terapie, appuntamenti, acqua
let cycles = [];                            // cicli a fasi (esfoliazione, riparazione, pausa...)

/* === SALVATAGGIO NEL BROWSER (localStorage) === */
// Legge un valore salvato; se non c'è (o il browser lo blocca) restituisce quello di riserva
function readJson(key, fallbackValue) {
  let text = null;

  try {
    text = localStorage.getItem(key);
  } catch (error) {
    text = null;
  }

  if (text === null) {
    return fallbackValue;
  }

  try {
    return JSON.parse(text); // da testo a dati
  } catch (error) {
    return fallbackValue;
  }
}

// Salva un valore (localStorage salva solo testo, quindi JSON.stringify)
function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // se il browser non permette di salvare, l'app funziona lo stesso fino alla chiusura
  }
}

// Dopo ogni salvataggio avviso il codice del cloud (se c'è un account collegato sincronizza)
function touchSaved() {
  collectCoins();   // ogni salvataggio aggiorna anche le monete di Nana
  writeJson('care2-updated', Date.now());
  window.dispatchEvent(new Event('app-saved'));
}
function saveProducts() { writeJson('care2-products', products); touchSaved(); }
function saveProfile() { writeJson('care2-profile', profile); touchSaved(); }
function saveLog() { writeJson('care2-log', doneLog); touchSaved(); }

/* === DATE === */
// Data di oggi spostata di "offset" giorni (-1 = ieri, 1 = domani). Alle 12 per evitare problemi di ora legale
function getDateWithOffset(offset) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}

// Chiave di una data (es. "2026-10-28"): serve per salvare le spunte di quel giorno
function getDateKey(date) {
  return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
}

// Numero progressivo del giorno: serve per confrontare le date
function getDayNumber(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

// Posizione nel giorno della settimana: 0 = lunedì ... 6 = domenica
function getWeekdayIndex(date) {
  return (date.getDay() + 6) % 7;
}

// Numero del giorno di oggi
function getTodayNumber() {
  return getDayNumber(new Date());
}

// Da numero del giorno a data (a mezzanotte UTC: per i nomi si usano le funzioni getUTC...)
function dayNumberToDate(dayNumber) {
  return new Date(dayNumber * 86400000);
}

// Posizione nella settimana di un giorno: 0 = lunedì ... 6 = domenica
function getWeekdayIndexFromDayNumber(dayNumber) {
  return (dayNumberToDate(dayNumber).getUTCDay() + 6) % 7;
}

// Testo di un giorno: "giovedì 5 novembre"
function formatDayNumber(dayNumber) {
  const date = dayNumberToDate(dayNumber);
  return longDayNames[getWeekdayIndexFromDayNumber(dayNumber)] + ' ' + date.getUTCDate() + ' ' + monthNames[date.getUTCMonth()];
}

// Da numero del giorno a testo per il campo data ("2026-11-05") e viceversa
function dayNumberToInputValue(dayNumber) {
  return dayNumberToDate(dayNumber).toISOString().slice(0, 10);
}

function inputValueToDayNumber(value) {
  const parts = value.split('-');
  return Math.floor(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) / 86400000);
}

// Trasforma "08:15" in minuti dalla mezzanotte (08:15 -> 495)
function timeToMinutes(time) {
  const parts = time.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

// Titolo di un giorno nell'agenda: "Oggi · Mercoledì 28 ottobre"
function getDayLabel(offset, date) {
  let text = weekdayNames[date.getDay()] + ' ' + date.getDate() + ' ' + monthNames[date.getMonth()];

  if (offset === 0) { text = 'Oggi · ' + text; }
  if (offset === 1) { text = 'Domani · ' + text; }
  if (offset === -1) { text = 'Ieri · ' + text; }
  return text;
}

/* === ICONE === */
// Le icone sono disegni dentro la pagina (in fondo al body): niente font da scaricare
function iconSvg(name, extraClass) {
  const safeName = /^[a-z_]+$/.test(name || '') ? name : 'spa';
  return '<svg class="ico ' + (extraClass || '') + '" aria-hidden="true"><use href="#i-' + safeName + '"/></svg>';
}
