/* === GIORNI DI FILA E TROFEI ===
   Un giorno conta se ha aperto l'app. Il conto si rifà ogni volta dalla lista dei giorni (health.nana.visits),
   quindi non può "rompersi" e due telefoni con lo stesso account si sommano.
   Senza sensi di colpa: i trofei restano per sempre e i cuscini salvano da soli i giorni saltati. */

const START_CUSHIONS = 1;    // cuscini all'inizio
const MAX_CUSHIONS = 2;      // quanti se ne possono tenere
const CUSHION_EVERY = 7;     // se ne guadagna uno ogni 7 giorni di fila
const TROPHY_COINS = 10;

// Occhi, guance e nasino uguali per tutti, così sembrano una famiglia
const petFace = function (y, gap, nose, dark) {
  return '<g fill="' + (dark || '#2a1c34') + '"><circle cx="' + (40 - gap) + '" cy="' + y + '" r="4"/><circle cx="' + (40 + gap) + '" cy="' + y + '" r="4"/></g><g fill="#fff"><circle cx="' + (41.5 - gap) + '" cy="' + (y - 1.5) + '" r="1.400"/><circle cx="' + (41.5 + gap) + '" cy="' + (y - 1.5) + '" r="1.400"/></g>' +
    '<g fill="#f58aa3" opacity=".6"><circle cx="' + (34 - gap) + '" cy="' + (y + 7) + '" r="3.500"/><circle cx="' + (46 + gap) + '" cy="' + (y + 7) + '" r="3.500"/></g>' + (nose || '<path d="M37.500 ' + (y + 5) + 'h5l-2.500 3z" fill="#d9657f"/><path d="M36 ' + (y + 10.5) + 'q2 2.500 4 0 2 2.500 4 0" fill="none" stroke="#2a1c34" stroke-width="1.600" stroke-linecap="round"/>');
};

const TROPHIES = [
  { days: 3, name: 'Gattino', color: '#ffd9a8', art: '<path d="M19 40l1-22 13 9h14l13-9 1 22z" fill="#8f8aa3"/><path d="M24 26l1 9 6-5zM56 26l-1 9-6-5z" fill="#f5a9b8"/><ellipse cx="40" cy="45" rx="23" ry="19" fill="#8f8aa3"/><path d="M40 27v8M34 28l1 6M46 28l-1 6" stroke="#6d6884" stroke-width="2.500" stroke-linecap="round"/><ellipse cx="40" cy="52" rx="9" ry="7" fill="#e9e6f0"/>' + petFace(44, 10) },
  { days: 7, name: 'Coniglietto', color: '#cfe8c9', art: '<g fill="#fff"><ellipse cx="30" cy="22" rx="6.500" ry="17" transform="rotate(-9 30 22)"/><ellipse cx="50" cy="22" rx="6.500" ry="17" transform="rotate(9 50 22)"/></g><g fill="#f7b6c4"><ellipse cx="30" cy="23" rx="3" ry="12" transform="rotate(-9 30 23)"/><ellipse cx="50" cy="23" rx="3" ry="12" transform="rotate(9 50 23)"/></g><ellipse cx="40" cy="48" rx="21" ry="18" fill="#fff"/><path d="M37.500 58h5v5h-5z" fill="#fff" stroke="#d8cdd8"/>' + petFace(46, 9.5) },
  { days: 14, name: 'Volpina', color: '#ffe0b8', art: '<path d="M16 38l2-23 16 12h12l16-12 2 23z" fill="#e9803a"/><path d="M22 24l1 10 7-6zM58 24l-1 10-7-6z" fill="#5a2a1c"/><path d="M16 40q24-22 48 0-2 20-24 27-22-7-24-27z" fill="#e9803a"/><path d="M17 45q12-3 23 12 11-15 23-12-4 16-23 22-19-6-23-22z" fill="#fff5ea"/>' + petFace(43, 10, '<ellipse cx="40" cy="62" rx="3.500" ry="2.600" fill="#2a1c34"/>') },
  { days: 21, name: 'Gufetto', color: '#c9c2f0', art: '<path d="M19 20q8 1 12 7h18q4-6 12-7-1 10 1 22 1 26-22 26T18 42q2-12 1-22z" fill="#8a6248"/><path d="M28 56q12-9 24 0-3 11-12 11t-12-11z" fill="#d9b48c"/><circle cx="30" cy="40" r="10.500" fill="#fff3dc"/><circle cx="50" cy="40" r="10.500" fill="#fff3dc"/>' + petFace(40, 10, '<path d="M36.500 46h7L40 53z" fill="#f0a63a"/>') },
  { days: 30, name: 'Pipistrello', color: '#f2c4d8', art: '<path d="M22 44Q12 28 2 32q5 7 2 16 7-1 9 6 5-3 11 0zM58 44q10-16 20-12-5 7-2 16-7-1-9 6-5-3-11 0z" fill="#5d4270"/><path d="M23 38l-1-21 13 10h10l13-10-1 21z" fill="#7a5a92"/><path d="M27 25l1 8 5-4zM53 25l-1 8-5-4z" fill="#f5a9b8"/><ellipse cx="40" cy="46" rx="19" ry="17" fill="#7a5a92"/><path d="M36 56l1.500 4 1.500-4zM41 56l1.500 4 1.500-4z" fill="#fff"/>' + petFace(43, 8.5) },
  { days: 45, name: 'Riccio', color: '#d8ecc4', art: '<path d="M40 12l5 7 7-4 2 8 8-1-1 8 8 2-4 7 6 5-6 5 4 7-8 2H19l-8-2 4-7-6-5 6-5-4-7 8-2-1-8 8 1 2-8 7 4z" fill="#7b5641"/><ellipse cx="40" cy="48" rx="19" ry="17" fill="#f6dcb9"/><circle cx="24" cy="33" r="5" fill="#f6dcb9"/><circle cx="56" cy="33" r="5" fill="#f6dcb9"/>' + petFace(46, 9, '<ellipse cx="40" cy="53" rx="3.500" ry="2.800" fill="#2a1c34"/><path d="M36 58q4 3.500 8 0" fill="none" stroke="#2a1c34" stroke-width="1.600" stroke-linecap="round"/>') },
  { days: 60, name: 'Panda', color: '#c4e6e0', art: '<circle cx="22" cy="25" r="9" fill="#2b2533"/><circle cx="58" cy="25" r="9" fill="#2b2533"/><ellipse cx="40" cy="44" rx="25" ry="22" fill="#fff"/><ellipse cx="29" cy="43" rx="8" ry="9.500" transform="rotate(25 29 43)" fill="#2b2533"/><ellipse cx="51" cy="43" rx="8" ry="9.500" transform="rotate(-25 51 43)" fill="#2b2533"/>' + petFace(43, 10.5, '<ellipse cx="40" cy="51" rx="3.500" ry="2.500" fill="#2b2533"/><path d="M36 56q2 2.500 4 0 2 2.500 4 0" fill="none" stroke="#2b2533" stroke-width="1.600" stroke-linecap="round"/>', '#110d16') },
  { days: 90, name: 'Cerbiatto', color: '#f7d3c4', art: '<g fill="none" stroke="#7a4a30" stroke-width="4" stroke-linecap="round"><path d="M31 26Q28 16 21 11M28 18l-9 1M49 26q3-10 10-15M52 18l9 1"/></g><path d="M20 38Q6 34 7 26q11-2 17 7zM60 38q14-4 13-12-11-2-17 7z" fill="#c98455"/><path d="M40 22q20 0 19 20-1 26-19 26T21 42q-1-20 19-20z" fill="#d9966a"/><ellipse cx="40" cy="58" rx="11" ry="9" fill="#fbe9d8"/><g fill="#fbe9d8"><circle cx="40" cy="29" r="2"/><circle cx="34" cy="32" r="1.600"/><circle cx="46" cy="32" r="1.600"/></g>' + petFace(44, 11, '<ellipse cx="40" cy="55" rx="4" ry="3" fill="#2a1c34"/>') },
  { days: 150, name: 'Lupacchiotto', color: '#bcd3ee', art: '<path d="M15 40l3-27 15 13h14l15-13 3 27z" fill="#5f6f8c"/><path d="M21 23l1 11 7-7zM59 23l-1 11-7-7z" fill="#c9d3e6"/><path d="M14 41q26-24 52 0l-5 4 3 6-8 1q-5 15-16 15T24 52l-8-1 3-6z" fill="#5f6f8c"/><path d="M22 46q10-2 18 5 8-7 18-5-3 21-18 21T22 46z" fill="#eef2fa"/>' + petFace(43, 10, '<ellipse cx="40" cy="54" rx="4" ry="3" fill="#2a1c34"/><path d="M36 60q2 2.500 4 0 2 2.500 4 0" fill="none" stroke="#2a1c34" stroke-width="1.600" stroke-linecap="round"/>') },
  { days: 365, name: 'Unicorno', color: '#e6c9f5', art: '<path d="M36 25L40 4l4 21z" fill="#f2c04a"/><path d="M37.500 17l5-2M37 22l6-2" stroke="#c98f1e" stroke-width="1.600"/><path d="M24 34l-3-17 12 8zM56 34l3-17-12 8z" fill="#fff"/><ellipse cx="40" cy="46" rx="21" ry="20" fill="#fff"/><path d="M40 23q-12-3-19 7-6 10-3 24 7-3 7-12 8-1 9-10 6 0 6-9z" fill="#c78bea"/><path d="M40 23q-9 0-14 7-4 7-3 14 6-3 7-9 7-2 10-12z" fill="#f59ac0"/><ellipse cx="40" cy="57" rx="11" ry="8" fill="#fbe3ec"/>' + petFace(45, 9.5, '<g fill="#d9657f"><circle cx="37" cy="56" r="1.300"/><circle cx="43" cy="56" r="1.300"/></g><path d="M36.500 60q3.500 3 7 0" fill="none" stroke="#2a1c34" stroke-width="1.600" stroke-linecap="round"/>') }
];

/* --- Il conto dei giorni --- */
// I giorni già segnati prima che arrivasse Nana contano anche loro
function getOldVisits() {
  return Array.from(new Set(Object.keys(doneLog).concat(Object.keys(health.taken), Object.keys(health.water)))).map(function (key) {
    const parts = key.split('-').map(Number);
    return Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
  }).filter(function (day) { return day > 0 && day <= getTodayNumber(); });
}

// Segna che oggi l'app è stata aperta. Resta sul telefono e parte per il cloud con la prossima cosa che salva:
// aprire e basta non deve far sembrare questo telefono "più aggiornato" del cloud
function recordVisit() {
  if (health.nana === null) { health.nana = createNana(); }
  const today = getTodayNumber();
  if (health.nana.visits === null) { health.nana.visits = getOldVisits(); }
  if (!health.nana.visits.includes(today)) { health.nana.visits.push(today); }
  writeJson('care2-health', health);
}

// Ripercorre i giorni dal primo a oggi
function getStreak() {
  const visits = new Set((health.nana && health.nana.visits) || []);
  const today = getTodayNumber();
  const result = { current: 0, best: 0, cushions: START_CUSHIONS, saved: [] };
  if (visits.size === 0) { return result; }
  for (let day = Math.min.apply(null, Array.from(visits)); day <= today; day++) {
    if (visits.has(day)) {
      result.current = result.current + 1;
      result.best = Math.max(result.best, result.current);
      if (result.current % CUSHION_EVERY === 0) { result.cushions = Math.min(MAX_CUSHIONS, result.cushions + 1); }
    } else if (day < today) {
      if (result.current > 0 && result.cushions > 0) {
        result.cushions = result.cushions - 1;   // il cuscino salva il giorno: il conto non sale ma non riparte
        result.saved.push(day);
      } else {
        result.current = 0;
      }
    }
  }
  return result;
}

function getTrophyCoins() {
  const best = getStreak().best;
  return TROPHIES.filter(function (trophy) { return best >= trophy.days; }).length * TROPHY_COINS;
}

/* --- Disegni --- */
function trophySvg(trophy, isWon) {
  return '<svg viewBox="0 0 80 96" aria-hidden="true"' + (isWon ? '' : ' class="is-locked"') + '><path d="M26 66l-7 27 11-5 6 7 6-25zM54 66l7 27-11-5-6 7-6-25z" fill="' + (isWon ? '#c3305a' : 'var(--line)') + '"/><circle cx="40" cy="40" r="39" fill="' + (isWon ? '#e8b13d' : 'var(--line)') + '"/><circle cx="40" cy="40" r="34" fill="' + (isWon ? trophy.color : 'var(--bg)') + '"/><g class="trophy-art" transform="translate(6 5) scale(.85)">' + trophy.art + '</g></svg>';
}

const dayWord = function (count) { return count === 1 ? '1 giorno' : count + ' giorni'; };

function renderStreak() {
  const streak = getStreak();
  const next = TROPHIES.find(function (trophy) { return streak.best < trophy.days; });
  const today = getTodayNumber(), visits = new Set(health.nana.visits);
  document.querySelector('#streak-count').textContent = streak.current;
  document.querySelector('#streak-label').textContent = streak.current === 1 ? 'giorno di fila' : 'giorni di fila';
  // Gli ultimi 7 giorni: visitati, salvati dal cuscino, vuoti
  let week = '';
  for (let day = today - 6; day <= today; day++) {
    const state = visits.has(day) ? 'is-on' : (streak.saved.includes(day) ? 'is-saved' : '');
    week += '<li class="' + state + '"><i>' + (state === '' ? '' : iconSvg(state === 'is-on' ? 'pets' : 'favorite')) + '</i>' + shortDayNames[getWeekdayIndex(dayNumberToDate(day))] + '</li>';
  }
  document.querySelector('#streak-week').innerHTML = week;
  const text = document.querySelector('#streak-next');
  text.textContent = next === undefined ? 'Hai vinto tutti i trofei. Nana è senza parole.' : 'Prossimo trofeo: ' + next.name + ', a ' + dayWord(next.days) + ' di fila' + (streak.current > 0 ? ' (' + (next.days - streak.current === 1 ? 'manca 1 giorno' : 'mancano ' + (next.days - streak.current) + ' giorni') + ')' : '') + '.';
  document.querySelector('#streak-bar').style.width = (next === undefined ? 100 : Math.round(streak.current / next.days * 100)) + '%';
  document.querySelector('#streak-cushions').textContent = 'Cuscini: ' + streak.cushions + '. Se salti un giorno, un cuscino lo salva da solo. Ne arriva uno ogni ' + CUSHION_EVERY + ' giorni di fila.';
  document.querySelector('#trophies').innerHTML = TROPHIES.map(function (trophy) {
    const isWon = streak.best >= trophy.days;
    return '<li class="trophy' + (isWon ? ' is-won' : '') + '">' + trophySvg(trophy, isWon) + '<strong>' + (isWon ? trophy.name : '???') + '</strong><span>' + dayWord(trophy.days) + '</span></li>';
  }).join('');
  document.querySelector('#trophies-note').textContent = 'Il tuo record è ' + dayWord(streak.best) + '. I trofei restano tuoi anche se il conto riparte.';
}

// Il numerino in alto, vicino al profilo
function renderStreakPill() {
  const current = getStreak().current;
  const pill = document.querySelector('#streak-pill');
  pill.hidden = current < 2;
  pill.innerHTML = iconSvg('pets') + '<b>' + current + '</b>';
  pill.setAttribute('aria-label', current + ' giorni di fila: apri la pagina di Nana');
}
document.querySelector('#streak-pill').addEventListener('click', function () { document.querySelector('[data-section="nana"]').click(); });

// Festa per un trofeo nuovo: una volta sola, e solo per il più alto
function celebrateTrophy() {
  const best = getStreak().best;
  const won = TROPHIES.filter(function (trophy) { return best >= trophy.days; }).pop();
  if (won === undefined || health.nana.shown >= won.days || document.querySelector('dialog[open]') !== null) { return; }
  health.nana.shown = won.days;
  writeJson('care2-health', health);
  const gear = SHOP_ITEMS.find(function (item) { return item.streak === won.days; });
  document.querySelector('#party-art').innerHTML = trophySvg(won, true);
  document.querySelector('#party-title').textContent = won.name + '!';
  document.querySelector('#party-text').textContent = dayWord(won.days) + ' di fila: trofeo nuovo in bacheca e ' + TROPHY_COINS + ' monete.' + (gear ? ' In più, per Nana: ' + gear.name.toLowerCase() + '.' : '');
  document.querySelector('#party-dialog').showModal();
}
document.querySelector('#party-close').addEventListener('click', function () { document.querySelector('#party-dialog').close(); });
document.querySelector('#party-go').addEventListener('click', function () {
  document.querySelector('#party-dialog').close();
  document.querySelector('[data-section="nana"]').click();
  document.querySelector('#trophies-title').scrollIntoView({ block: 'start' });
});

// All'apertura, e quando torna sull'app dopo mezzanotte
function checkVisit() {
  recordVisit();
  renderStreakPill();
  setTimeout(celebrateTrophy, 700);
}
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible') { checkVisit(); }
});
