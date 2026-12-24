/* === CICLO MESTRUALE ===
   Una pagina a parte per i giorni delle mestruazioni. Regola numero uno: poca fatica.
   Un tocco per dire che è arrivato, un tocco per dire quanta voglia hai, e la routine si accorcia da sola.
   I dati stanno in health.period, con il resto della salute. All'assistente della chat non viene detto niente.
   Forma: { starts: [{ day, days }], length, mode, choices: [{ id, level }] }
   (choices è un elenco e non un oggetto: nel cloud gli oggetti si mescolano con quelli vecchi) */

const PERIOD_MODES = [
  { id: 'minimo', name: 'Zero voglia', text: 'Solo le cose che contano', done: 'Solo il minimo. Il resto può aspettare.' },
  { id: 'dolce', name: 'Così così', text: 'Routine dolce, senza quelli in pausa', done: 'Routine dolce: qualche prodotto lo lascio riposare.' },
  { id: 'solito', name: 'Come al solito', text: 'La tua routine completa', done: 'Routine completa, come tutti gli altri giorni.' }
];
const PERIOD_LEVELS = [
  { id: 'sempre', name: 'Sempre' },
  { id: 'voglia', name: 'Se ho voglia' },
  { id: 'pausa', name: 'In pausa' }
];
const PERIOD_ESSENTIALS = ['detergente', 'crema-giorno', 'crema-notte', 'spf'];
// Le cure per la pelle non le tolgo mai io
const PERIOD_MEDICINES = /adapalen|differin|epiduo|trifaroten|aklief|airol|tretinoin|skinoren|finacea|benzac|\bduac\b/i;
const PERIOD_WHY = {
  scrub: 'Sfrega la pelle, che ora può essere più sensibile.',
  acidi: 'Esfolia: sulla pelle sensibile può pizzicare.',
  retinoide: 'Può seccare e irritare di più.',
  argilla: 'Asciuga, e in questi giorni la pelle può essere già secca.'
};

const periodSection = document.querySelector('#period-section');
const periodEntry = document.querySelector('#period-entry');

/* --- Dati --- */
function normalizePeriod(saved) {
  const source = saved !== null && typeof saved === 'object' ? saved : {};
  const days = function (value) { return Math.min(14, Math.max(1, Math.round(Number(value) || 7))); };
  return {
    starts: (Array.isArray(source.starts) ? source.starts : []).filter(function (item) { return item && Number(item.day) > 0; })
      .map(function (item) { return { day: Number(item.day), days: days(item.days) }; })
      .sort(function (a, b) { return a.day - b.day; }).slice(-36),
    length: days(source.length),
    mode: PERIOD_MODES.some(function (mode) { return mode.id === source.mode; }) ? source.mode : 'dolce',
    choices: (Array.isArray(source.choices) ? source.choices : []).filter(function (item) {
      return item && PERIOD_LEVELS.some(function (level) { return level.id === item.level; });
    }).map(function (item) { return { id: String(item.id), level: item.level }; })
  };
}

function getPeriod() {
  if (!health.period) { health.period = normalizePeriod(null); }
  return health.period;
}

// Il ciclo in corso in un certo giorno (undefined = nessuno)
function getPeriodOn(dayNumber) {
  return getPeriod().starts.find(function (item) { return dayNumber >= item.day && dayNumber < item.day + item.days; });
}

// Quanto conta un prodotto in questi giorni, e perché
function getPeriodChoice(product) {
  const actives = getActives(product.type, product.name);
  const strong = ['scrub', 'acidi', 'retinoide', 'argilla'].find(function (id) { return actives.includes(id); });
  let level = PERIOD_ESSENTIALS.includes(product.type) ? 'sempre' : 'voglia';
  let why = '';
  if (PERIOD_MEDICINES.test(product.name) || ['benzoile', 'azelaico'].includes(product.type)) {
    level = 'sempre';
    why = 'Se è una cura della dermatologa, continua come ti ha detto lei.';
  } else if (strong !== undefined && isProductInCycle(product.id)) {
    level = 'voglia';
    why = 'È in ' + getProductCycleText(product.id) + ': se l\'ha deciso la dermatologa, continua così.';
  } else if (strong !== undefined) {
    level = 'pausa';
    why = PERIOD_WHY[strong];
  }
  const mine = getPeriod().choices.find(function (item) { return item.id === product.id; });
  return { level: mine === undefined ? level : mine.level, why: why };
}

// true = in quel giorno il prodotto sparisce dalla routine e dai promemoria (vedi getItemsForDate in piano.js)
function isRestingForPeriod(product, dayNumber) {
  if (dayNumber < getTodayNumber() || getPeriodOn(dayNumber) === undefined) { return false; }
  const mode = getPeriod().mode;
  if (mode === 'solito') { return false; }
  const level = getPeriodChoice(product).level;
  return level === 'pausa' || (mode === 'minimo' && level !== 'sempre');
}

function startPeriod(dayNumber) {
  const period = getPeriod();
  // Se avevi già segnato un inizio lì vicino lo sostituisco: è una correzione
  period.starts = period.starts.filter(function (item) { return Math.abs(item.day - dayNumber) > 10; });
  period.starts.push({ day: dayNumber, days: period.length });
  period.starts.sort(function (a, b) { return a.day - b.day; });
  period.mode = 'dolce';
}

// Il ciclo che è appena scaduto da solo (negli ultimi 3 giorni): può darsi che non sia finito davvero
function getJustEndedPeriod() {
  const today = getTodayNumber();
  return getPeriod().starts.find(function (item) { return item.day + item.days <= today && item.day + item.days > today - 3 && today - item.day < 14; });
}

// Ogni quanti giorni arriva di solito (null = non lo so ancora)
function getPeriodRhythm() {
  const starts = getPeriod().starts;
  const gaps = [];
  for (let index = 1; index < starts.length; index++) {
    const gap = starts[index].day - starts[index - 1].day;
    if (gap >= 15 && gap <= 60) { gaps.push(gap); }
  }
  const last = gaps.slice(-6);
  if (last.length === 0) { return null; }
  return Math.round(last.reduce(function (sum, gap) { return sum + gap; }, 0) / last.length);
}

/* --- Disegni (solo testi fissi, quindi innerHTML è sicuro) --- */
const PERIOD_DROP = '<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 2C8 9 3 13.500 3 19a9 9 0 0 0 18 0c0-5.500-5-10-9-17z"/></svg>';

function periodCat() {
  return `<svg class="period-cat" viewBox="0 0 200 120" aria-hidden="true">
    <path d="M168 12a18 18 0 1 0 13 28A15 15 0 0 1 168 12z" fill="#f7e7ad"/><g fill="#f7e7ad"><circle cx="24" cy="22" r="2"/><circle cx="104" cy="12" r="1.700"/><circle cx="138" cy="30" r="1.400"/><circle cx="52" cy="10" r="1.200"/></g>
    <ellipse cx="100" cy="106" rx="90" ry="12" fill="var(--wax-2)"/><ellipse cx="100" cy="101" rx="82" ry="11" fill="var(--accent)"/>
    <g class="quiet-cat"><path d="M70 100C62 66 92 50 122 52c30 3 48 24 45 48z" fill="#241b2d"/><path d="M162 98c14-2 18-14 9-19" stroke="#241b2d" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M26 58l5-22 16 12h18l16-12 5 22c3 22-10 38-30 38S23 80 26 58z" fill="#17121c"/><path d="M34 51l2-8 7 6zM78 51l-2-8-7 6z" fill="#d9899b"/>
    <path d="M36 70q7 6 14 0M62 70q7 6 14 0" stroke="#cbb8da" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M53.500 77h5L56 80z" fill="#d9899b"/><path d="M56 80q-4 5-8 2M56 80q4 5 8 2" stroke="#cbb8da" stroke-width="1.600" fill="none" stroke-linecap="round"/></g>
    <g transform="rotate(-9 116 82)"><rect x="110" y="50" width="12" height="11" rx="3" fill="#8d1f42"/><rect x="92" y="58" width="48" height="44" rx="13" fill="#e2557f"/><path d="M102 68v24M130 68v24" stroke="#fff" stroke-width="2.500" opacity=".28" stroke-linecap="round"/><path d="M116 90c-13-9-10-19-4-18 2 0 4 2 4 4 0-2 2-4 4-4 6-1 9 9-4 18z" fill="#fff"/></g>
    <path d="M90 92c7-4 14-3 18 1" stroke="#17121c" stroke-width="9" fill="none" stroke-linecap="round"/>
  </svg>`;
}

/* --- Il pulsante nella Routine --- */
function renderPeriodEntry() {
  const today = getTodayNumber();
  const now = getPeriodOn(today);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'period-entry';
  button.classList.toggle('is-on', now !== undefined);
  button.innerHTML = '<span class="period-entry__drop">' + PERIOD_DROP + '</span><span class="period-entry__text"><strong>Ciclo mestruale</strong><span></span></span><span class="period-entry__go" aria-hidden="true">›</span>';
  button.querySelector('.period-entry__text span').textContent = now === undefined ? 'Tocca quando ti arriva'
    : 'Giorno ' + (today - now.day + 1) + ' · ' + PERIOD_MODES.find(function (mode) { return mode.id === getPeriod().mode; }).name;
  button.addEventListener('click', function () { showSection('period'); window.scrollTo(0, 0); });
  periodEntry.replaceChildren(button);
}

/* --- La pagina --- */
function periodElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) { element.textContent = text; }
  return element;
}
function periodButton(action, text, className) {
  const button = periodElement('button', className || 'dialog__button', text);
  button.type = 'button';
  button.dataset.period = action;
  return button;
}
function periodFold(key, title, wasOpen) {
  const box = periodElement('details', 'period-fold');
  box.dataset.fold = key;
  box.open = wasOpen.includes(key);
  box.appendChild(periodElement('summary', '', title));
  return box;
}

function renderPeriod() {
  renderPeriodEntry();
  const wasOpen = Array.from(periodSection.querySelectorAll('details[open]')).map(function (box) { return box.dataset.fold; });
  const today = getTodayNumber();
  const now = getPeriodOn(today);
  const page = document.createDocumentFragment();

  page.appendChild(periodButton('back', '‹ Routine', 'period-back'));
  const hero = periodElement('div', 'period-hero');
  hero.innerHTML = periodCat();
  hero.appendChild(periodElement('h2', 'period-hero__title', now === undefined ? 'Ciclo mestruale' : 'Giorno ' + (today - now.day + 1)));
  if (now !== undefined) {
    hero.appendChild(periodElement('p', 'period-hero__text', PERIOD_MODES.find(function (mode) { return mode.id === getPeriod().mode; }).done));
    const week = periodElement('div', 'period-drops');
    week.setAttribute('aria-hidden', 'true');
    for (let day = now.day; day < now.day + now.days; day++) {
      const drop = periodElement('span', 'period-drop' + (day <= today ? ' is-full' : '') + (day === today ? ' is-today' : ''));
      drop.innerHTML = PERIOD_DROP;
      drop.appendChild(periodElement('em', '', shortDayNames[getWeekdayIndexFromDayNumber(day)]));
      week.appendChild(drop);
    }
    hero.appendChild(week);
  } else {
    hero.appendChild(periodElement('p', 'period-hero__text', 'Quando ti arriva toccalo qui: ti preparo una routine più corta e più delicata.'));
  }
  page.appendChild(hero);

  if (now === undefined) { renderPeriodStart(page, wasOpen); } else { renderPeriodDay(page, today); }
  page.appendChild(createPeriodChoices(wasOpen));
  page.appendChild(createPeriodInfo(wasOpen));
  if (now !== undefined) {
    const end = periodElement('div', 'period-end');
    end.appendChild(periodButton('end', 'È finito'));
    end.appendChild(periodButton('undo', 'Ho sbagliato, annulla', 'period-link'));
    page.appendChild(end);
  }
  periodSection.replaceChildren(page);
}

// Non è in corso: un pulsante grande e basta
function renderPeriodStart(page, wasOpen) {
  if (getJustEndedPeriod() !== undefined) { page.appendChild(periodButton('continue', 'Non è ancora finito', 'dialog__button period-big')); }
  page.appendChild(periodButton('today', 'È arrivato oggi', 'dialog__button dialog__button--primary period-big'));
  page.appendChild(periodButton('yesterday', 'È arrivato ieri', 'dialog__button period-big'));
  const other = periodFold('altro', 'Un altro giorno', wasOpen);
  const input = periodElement('input', 'field__input');
  input.type = 'date';
  input.id = 'period-date';
  input.max = dayNumberToInputValue(getTodayNumber());
  input.setAttribute('aria-label', 'Primo giorno del ciclo mestruale');
  other.append(input, periodButton('date', 'Segna questo giorno', 'small-button'));
  page.appendChild(other);

  const starts = getPeriod().starts;
  if (starts.length > 0) {
    const last = starts[starts.length - 1].day;
    const rhythm = getPeriodRhythm();
    let text = 'L\'ultima volta è arrivato ' + formatDayNumber(last) + '.';
    if (rhythm !== null) {
      text += ' Di solito arriva ogni ' + rhythm + ' giorni.';
      if (last + rhythm >= getTodayNumber()) { text += ' Il prossimo verso ' + formatDayNumber(last + rhythm) + ': è solo una stima.'; }
    }
    page.appendChild(periodElement('p', 'period-note', text));
  }
}

// È in corso: come stai, e le poche cose di oggi
function renderPeriodDay(page, today) {
  const period = getPeriod();
  page.appendChild(periodElement('h3', 'period-title', 'Quanta voglia hai oggi?'));
  const modes = periodElement('div', 'period-modes');
  PERIOD_MODES.forEach(function (mode, index) {
    const button = periodButton('mode', undefined, 'period-mode');
    button.dataset.mode = mode.id;
    button.setAttribute('aria-pressed', mode.id === period.mode ? 'true' : 'false');
    const drops = periodElement('span', 'period-mode__level');
    drops.setAttribute('aria-hidden', 'true');
    for (let count = 0; count < 3; count++) { drops.appendChild(periodElement('i', count <= index ? 'is-on' : '')); }
    const text = periodElement('span', 'period-mode__text');
    text.append(periodElement('strong', '', mode.name), periodElement('span', '', mode.text));
    button.append(drops, text);
    modes.appendChild(button);
  });
  page.appendChild(modes);

  const date = new Date();
  const dateKey = getDateKey(date);
  const items = getItemsForDate(date, planWeek());
  page.appendChild(periodElement('h3', 'period-title', items.length === 0 ? 'Oggi non devi fare niente' : 'Oggi basta questo'));
  [['morning', 'light_mode', 'Mattina', 'Mattina fatta'], ['evening', 'bedtime', 'Sera', 'Sera fatta']].forEach(function (part) {
    const partItems = items.filter(function (item) { return item.moment === part[0]; });
    if (partItems.length === 0) { return; }
    const missing = partItems.filter(function (item) { return !isItemDone(dateKey, item.id); });
    const head = periodElement('div', 'period-part');
    const heading = periodElement('h4', 'moment');
    heading.innerHTML = iconSvg(part[1]) + part[2];
    head.appendChild(heading);
    if (missing.length > 0) {
      const all = periodButton('all', part[3], 'small-button');
      all.dataset.moment = part[0];
      head.appendChild(all);
    }
    const list = periodElement('ul', 'checklist__list');
    partItems.forEach(function (item) { list.appendChild(createAgendaCard(item, true, isItemDone(dateKey, item.id))); });
    page.append(head, list);
  });

  const resting = products.filter(function (product) {
    return getEffectiveKind(product) !== 'asNeeded' && isRestingForPeriod(product, today) &&
      !items.some(function (item) { return item.productId === product.id; });   // già segnato oggi: non riposa
  });
  if (resting.length > 0) {
    const box = periodElement('div', 'period-rest');
    box.appendChild(periodElement('strong', '', 'In pausa per ora'));
    box.appendChild(periodElement('p', '', resting.map(function (product) { return product.name; }).join(', ') + '. Non te li ricordo: tornano da soli quando il ciclo finisce.'));
    page.appendChild(box);
  }
}

// Decidi tu, prodotto per prodotto, e quanto dura
function createPeriodChoices(wasOpen) {
  const box = periodFold('scelte', 'Scegli tu cosa usare', wasOpen);
  const length = periodElement('div', 'period-length');
  const days = (getPeriodOn(getTodayNumber()) || { days: getPeriod().length }).days;
  const text = periodElement('p', '', 'Dura ' + days + (days === 1 ? ' giorno' : ' giorni'));
  const minus = periodButton('shorter', '−', 'period-step'), plus = periodButton('longer', '+', 'period-step');
  minus.setAttribute('aria-label', 'Un giorno in meno');
  plus.setAttribute('aria-label', 'Un giorno in più');
  length.append(minus, text, plus);
  box.appendChild(length);

  const mine = products.filter(function (product) { return getEffectiveKind(product) !== 'asNeeded'; });
  box.appendChild(periodElement('p', 'period-note', mine.length === 0 ? 'Quando aggiungi i tuoi prodotti, qui scegli quali tenere in questi giorni.'
    : 'Ho già scelto io, ma puoi cambiare. Me lo ricordo anche per i prossimi mesi.'));
  mine.forEach(function (product) {
    const choice = getPeriodChoice(product);
    const row = periodElement('div', 'period-choice');
    row.appendChild(periodElement('strong', '', product.name));
    if (choice.why !== '') { row.appendChild(periodElement('p', '', choice.why)); }
    const group = periodElement('div', 'period-levels');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', product.name);
    PERIOD_LEVELS.forEach(function (level) {
      const button = periodButton('level', level.name, '');
      button.dataset.product = product.id;
      button.dataset.level = level.id;
      button.setAttribute('aria-pressed', level.id === choice.level ? 'true' : 'false');
      group.appendChild(button);
    });
    row.appendChild(group);
    box.appendChild(row);
  });
  return box;
}

// Informazioni controllate a dicembre 2026
function createPeriodInfo(wasOpen) {
  const box = periodFold('info', 'Cosa evitare e perché', wasOpen);
  [
    ['Scrub, acidi, retinolo e argilla', 'Nei primi giorni la pelle tende a essere più secca, quindi per prudenza metto in pausa quello che secca o irrita. Non succede a tutte: in un sondaggio su 20.000 donne la pelle sensibile era diffusa allo stesso modo in ogni fase del ciclo. Se la tua sta bene, usali pure.',
      [{ name: 'studio del 2005 su PubMed', url: 'https://pubmed.ncbi.nlm.nih.gov/16258697/' }, { name: 'studio su 20.000 donne', url: 'https://www.fortunejournals.com/articles/an-international-study-on-sensitive-skin-across-continents-in-over-20000-women-geographic-and-agerelated-differences-menstrual-reg.html' }]],
    ['Brufoletti', 'Sono comuni in questi giorni. Detergente delicato e niente sfregamenti: strofinare irrita ancora di più.', [{ name: 'Cleveland Clinic', url: 'https://health.clevelandclinic.org/period-acne' }]],
    ['Prodotti intimi profumati', 'Meglio evitarli, assorbenti compresi. L\'assorbente interno va cambiato ogni 4-8 ore, mai oltre le 8.', [{ name: 'CDC', url: 'https://www.cdc.gov/hygiene/personal-hygiene/menstrual.html' }]],
    ['Quando sentire il medico', 'Se il dolore è molto forte o insolito, oppure se il flusso è più abbondante o dura più del solito.', [{ name: 'CDC', url: 'https://www.cdc.gov/hygiene/personal-hygiene/menstrual.html' }]]
  ].forEach(function (entry) {
    const item = periodElement('div', 'period-info');
    item.append(periodElement('strong', '', entry[0]), periodElement('p', '', entry[1]));
    entry[2].forEach(function (source) { item.appendChild(createSourceLink(source)); });
    box.appendChild(item);
  });
  return box;
}

/* --- Tocchi --- */
function savePeriod() {
  saveHealth();
  renderAll();
  checkReminders();
}

periodSection.addEventListener('click', function (event) {
  const button = event.target.closest('[data-period]');
  if (button === null || isScreenOld()) { return; }
  const action = button.dataset.period;
  const period = getPeriod();
  const today = getTodayNumber();
  const now = getPeriodOn(today);

  if (action === 'back') { showSection('beauty'); window.scrollTo(0, 0); return; }
  if (action === 'today' || action === 'yesterday') { startPeriod(action === 'today' ? today : today - 1); window.scrollTo(0, 0); }
  if (action === 'date') {
    const value = document.querySelector('#period-date').value;
    if (value === '' || inputValueToDayNumber(value) > today) { return; }
    startPeriod(inputValueToDayNumber(value));
    window.scrollTo(0, 0);
  }
  if (action === 'continue') { const last = getJustEndedPeriod(); last.days = today - last.day + 1; window.scrollTo(0, 0); }
  if (action === 'mode') { period.mode = button.dataset.mode; }
  if (action === 'level') {
    period.choices = period.choices.filter(function (item) { return item.id !== button.dataset.product; });
    period.choices.push({ id: button.dataset.product, level: button.dataset.level });
  }
  if (action === 'shorter' || action === 'longer') {
    const least = now === undefined ? 1 : today - now.day + 1;
    const days = Math.min(14, Math.max(least, (now === undefined ? period.length : now.days) + (action === 'longer' ? 1 : -1)));
    if (now !== undefined) { now.days = days; }
    period.length = days;
  }
  // "È finito": da oggi si torna alla routine normale (se è arrivato oggi stesso lo tolgo)
  if (action === 'end' && now !== undefined) {
    if (now.day === today) { period.starts = period.starts.filter(function (item) { return item !== now; }); }
    else { now.days = today - now.day; }
    window.scrollTo(0, 0);
  }
  if (action === 'undo') { period.starts = period.starts.filter(function (item) { return item !== now; }); window.scrollTo(0, 0); }
  if (action === 'all') {
    const date = new Date();
    getItemsForDate(date, planWeek()).filter(function (item) {
      return item.moment === button.dataset.moment && !isItemDone(getDateKey(date), item.id);
    }).forEach(function (item) {
      setItemDone(getDateKey(date), item, true);
      const product = getProductById(item.productId);
      if (getEffectiveKind(product) === 'rolling') { applyRollingDone(product, true); }
    });
  }
  savePeriod();
});

periodSection.addEventListener('change', function (event) {
  if (!event.target.classList.contains('check__input')) { return; }
  handleAgendaChange(event);
  renderAll();
});
