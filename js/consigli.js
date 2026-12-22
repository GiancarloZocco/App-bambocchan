/* === CONSIGLI SUI PRODOTTI ===
   Qui c'è tutto quello che l'app sa su cosa sta bene insieme e cosa no.
   Riconosce gli ingredienti dal tipo di prodotto E dal nome (es. "Crema notte al retinolo").
   Per cambiare una regola basta modificare le tabelle qui sotto. Non sono consigli medici:
   se la dermatologa ha detto altro, vale quello che dice lei. */

// Da dove arrivano le informazioni (controllate a dicembre 2026)
const SOURCES = {
  esfoliare: { name: 'American Academy of Dermatology', url: 'https://www.aad.org/public/everyday-care/skin-care-secrets/routine/safely-exfoliate-at-home' },
  ordine: { name: 'American Academy of Dermatology', url: 'https://www.aad.org/public/everyday-care/skin-care-basics/care/apply-skin-care-certain-order' },
  prova: { name: 'American Academy of Dermatology', url: 'https://www.aad.org/public/everyday-care/skin-care-secrets/prevent-skin-problems/test-skin-care-products' },
  sole: { name: 'FDA', url: 'https://www.fda.gov/cosmetics/ingredients/alpha-hydroxy-acids' },
  benzoile: { name: 'British Journal of Dermatology, 1998', url: 'https://pubmed.ncbi.nlm.nih.gov/9990414/' },
  niacinamide: { name: 'Paula\'s Choice', url: 'https://www.paulaschoice.com.au/blogs/expert-skincare-advice/can-niacinamide-and-vitamin-c-be-used-together' },
  dermatologi: { name: 'CNN Underscored, pareri di dermatologi', url: 'https://www.cnn.com/cnn-underscored/beauty/skin-care-mixing' },
  retinolo: { name: 'Patient.info', url: 'https://patient.info/features/skin-conditions/retinol-skincare-benefits-side-effects-and-more' }
};

// Gli ingredienti che contano: types = tipi di prodotto, words = parole da cercare nel nome
const ACTIVES = [
  { id: 'retinoide', label: 'Retinolo e retinoidi', types: ['retinolo'], words: /retin(?!a\b)|adapalen|differin|epiduo|trifaroten|aklief|airol/ },
  { id: 'acidi', label: 'Acidi esfolianti (AHA/BHA)', types: ['acidi'], words: /glicolic|glycolic|lattico|lactic|mandelic|salicil|salicyl|\baha\b|\bbha\b/ },
  { id: 'scrub', label: 'Scrub viso', types: ['esfoliante'], words: /scrub|gommage/ },
  { id: 'argilla', label: 'Maschera all\'argilla', types: ['maschera-argilla'], words: /argilla|\bclay\b/ },
  { id: 'benzoile', label: 'Benzoile perossido', types: ['benzoile'], words: /benzoil|benzoyl|benzac|epiduo|\bduac\b/ },
  { id: 'vitc', label: 'Vitamina C', types: ['siero-vitc'], words: /vit(amina|amin|\.)? ?c\b|ascorb/ },
  { id: 'niacinamide', label: 'Niacinamide', types: ['siero-niacinamide'], words: /niacin/ },
  { id: 'azelaico', label: 'Acido azelaico', types: ['azelaico'], words: /azela|skinoren|finacea/ },
  { id: 'idratanti', label: 'Acido ialuronico e idratanti', types: ['siero-idratante', 'crema-giorno', 'crema-notte', 'maschera-idratante'], words: /ialuronic|hyaluron|ceramid/ },
  { id: 'spf', label: 'Protezione solare', types: ['spf'], words: /\bspf|protezione solare|crema solare/ }
];

// Prodotti che non vanno sul viso: qui gli ingredienti non contano
const NOT_FACE = ['scrub-capelli', 'pennelli', 'asciugamano', 'balsamo-labbra'];

// apart: 'giorno' = in giorni diversi, 'momento' = uno la mattina e uno la sera
const PAIR_RULES = [
  { a: 'retinoide', b: 'acidi', apart: 'giorno', source: 'dermatologi', why: 'Rinnovano tutti e due la pelle: insieme la seccano e la irritano facilmente.' },
  { a: 'retinoide', b: 'scrub', apart: 'giorno', source: 'esfoliare', why: 'Il retinolo rende già la pelle più sensibile: lo scrub nello stesso giorno può peggiorare secchezza e brufoletti.' },
  { a: 'acidi', b: 'scrub', apart: 'giorno', source: 'esfoliare', why: 'Sono due esfoliazioni: insieme sono troppe e la pelle si arrossa.' },
  { a: 'benzoile', b: 'scrub', apart: 'giorno', source: 'esfoliare', why: 'Il benzoile perossido rende già la pelle più sensibile: lo scrub può irritarla.' },
  { a: 'retinoide', b: 'argilla', apart: 'giorno', why: 'L\'argilla asciuga e il retinolo pure: per prudenza meglio in giorni diversi.' },
  { a: 'acidi', b: 'argilla', apart: 'giorno', why: 'Asciugano tutti e due: per prudenza meglio in giorni diversi.' },
  { a: 'scrub', b: 'argilla', apart: 'giorno', why: 'Scrub e argilla insieme possono seccare troppo: per prudenza meglio in giorni diversi.' },
  { a: 'retinoide', b: 'benzoile', apart: 'momento', source: 'benzoile', why: 'Il benzoile perossido può rovinare alcuni retinoidi (non l\'adapalene) e insieme seccano di più. Uno la mattina, uno la sera.' },
  { a: 'benzoile', b: 'acidi', apart: 'momento', why: 'Possono seccare tutti e due: per prudenza meglio uno la mattina e uno la sera.' },
  { a: 'benzoile', b: 'vitc', apart: 'momento', why: 'Il benzoile perossido può consumare la vitamina C prima che lavori. Uno la mattina, uno la sera.' },
  { a: 'retinoide', b: 'vitc', apart: 'momento', source: 'dermatologi', why: 'Insieme possono irritare. Vitamina C la mattina, retinolo la sera, e vanno benissimo.' },
  { a: 'acidi', b: 'vitc', apart: 'momento', source: 'dermatologi', why: 'Su una pelle sensibile insieme possono pizzicare. Vitamina C la mattina, acidi la sera.' }
];

// Le coppie che stanno bene insieme (anche quelle con una brutta fama che non meritano)
const GOOD_PAIRS = [
  { a: 'vitc', b: 'niacinamide', source: 'niacinamide', why: 'Che si annullino a vicenda è un vecchio mito.' },
  { a: 'retinoide', b: 'niacinamide', source: 'retinolo', why: 'La niacinamide accompagna bene il retinolo.' },
  { a: 'retinoide', b: 'idratanti', source: 'retinolo', why: 'Un idratante aiuta la pelle a sopportare meglio il retinolo.' },
  { a: 'acidi', b: 'idratanti', source: 'esfoliare', why: 'Dopo un esfoliante la crema idratante ci vuole proprio.' },
  { a: 'scrub', b: 'idratanti', source: 'esfoliare', why: 'Dopo lo scrub la crema idratante ci vuole proprio.' },
  { a: 'vitc', b: 'spf', source: 'ordine', why: 'Prima la vitamina C, poi la crema, e la protezione solare per ultima.' }
];

// In che ordine si mettono: prima si pulisce, poi i trattamenti, poi la crema, la protezione solare per ultima
const LAYER_ORDER = ['struccante', 'detergente', 'esfoliante', 'maschera-argilla', 'tonico', 'acidi', 'siero-vitc', 'benzoile', 'azelaico', 'retinolo',
  'siero-niacinamide', 'siero-idratante', 'maschera-idratante', 'contorno-occhi', 'crema-giorno', 'crema-notte', 'spf', 'balsamo-labbra'];

function getLayer(typeId) {
  const position = LAYER_ORDER.indexOf(typeId);
  return position === -1 ? LAYER_ORDER.length : position;
}

/* --- Riconoscere gli ingredienti --- */
// Le parole dopo "senza" non contano ("Crema senza retinolo")
function findActivesInText(text) {
  const clean = text.toLowerCase().replace(/senza [^\s,]+/g, ' ');
  return ACTIVES.filter(function (active) { return active.words.test(clean); }).map(function (active) { return active.id; });
}

function getActives(typeId, name) {
  if (NOT_FACE.includes(typeId)) { return []; }
  const fromType = ACTIVES.filter(function (active) { return active.types.includes(typeId); }).map(function (active) { return active.id; });
  return Array.from(new Set(fromType.concat(findActivesInText(name))));
}

function findPair(list, activesA, activesB) {
  return list.filter(function (rule) {
    return (activesA.includes(rule.a) && activesB.includes(rule.b)) || (activesA.includes(rule.b) && activesB.includes(rule.a));
  });
}

// La regola più severa che divide due prodotti (undefined = nessuna)
function getPairRule(first, second) {
  const rules = findPair(PAIR_RULES, getActives(first.type, first.name), getActives(second.type, second.name)).filter(function (rule) {
    // L'adapalene non viene rovinato dal benzoile perossido: spesso li prescrivono insieme
    return !(rule.a === 'retinoide' && rule.b === 'benzoile' && /adapalen|differin|epiduo/i.test(first.name + ' ' + second.name));
  });
  return rules.find(function (rule) { return rule.apart === 'giorno'; }) || rules[0];
}

// Confronta due cose qualsiasi e risponde in parole semplici
function comparePair(first, second) {
  const rule = getPairRule(first, second);
  if (rule !== undefined) {
    return { level: rule.apart, title: rule.apart === 'giorno' ? 'Meglio in giorni diversi' : 'Sì, ma uno la mattina e uno la sera', why: rule.why, source: SOURCES[rule.source] };
  }
  const activesA = getActives(first.type, first.name);
  const activesB = getActives(second.type, second.name);
  const same = ['retinoide', 'acidi', 'scrub', 'benzoile'].find(function (id) { return activesA.includes(id) && activesB.includes(id); });
  if (same !== undefined) {
    return { level: 'giorno', title: 'Ne basta uno', why: 'Fanno lo stesso lavoro: usarli insieme irrita e non dà risultati migliori.', source: SOURCES.esfoliare };
  }
  const good = findPair(GOOD_PAIRS, activesA, activesB)[0];
  if (good !== undefined) { return { level: 'ok', title: 'Sì, stanno bene insieme', why: good.why, source: SOURCES[good.source] }; }
  return { level: 'boh', title: 'Non vedo motivi per separarli', why: 'Tra gli ingredienti che riconosco non c\'è niente in contrasto. Dai comunque un\'occhiata all\'etichetta.' };
}

/* --- Il controllo della routine --- */
// Consigli che hai già letto e accettato con "Va bene così": restano solo su questo telefono
function getAcceptedTips() {
  const saved = readJson('care2-consigli', []);
  return Array.isArray(saved) ? saved : [];
}
function setTipAccepted(key, isAccepted) {
  const others = getAcceptedTips().filter(function (item) { return item !== key; });
  writeJson('care2-consigli', isAccepted ? others.concat(key) : others);
}

function areInSamePhase(idA, idB) {
  return cycles.some(function (cycle) {
    return cycle.phases.some(function (phase) { return phase.productIds.includes(idA) && phase.productIds.includes(idB); });
  });
}

// Guarda i prossimi 7 giorni veri (cicli compresi) e restituisce i consigli, dal più importante
function checkRoutine() {
  const week = planWeek();
  const tips = [];
  const pairs = {};
  const peelDays = [];
  const peelActives = new Set();

  for (let offset = 0; offset < 7; offset++) {
    const items = getItemsForDate(getDateWithOffset(offset), week);
    items.forEach(function (item, index) {
      items.slice(index + 1).forEach(function (other) {
        if (other.productId === item.productId) { return; }
        const first = getProductById(item.productId), second = getProductById(other.productId);
        const rule = getPairRule(first, second);
        if (rule === undefined || (rule.apart === 'momento' && item.moment !== other.moment)) { return; }
        const key = [first.id, second.id].sort().join('+');
        if (pairs[key] === undefined) { pairs[key] = { first: first, second: second, rule: rule, days: [] }; }
        if (!pairs[key].days.includes(offset)) { pairs[key].days.push(offset); }
      });
    });
    const strong = items.reduce(function (all, item) { return all.concat(getActives(item.type.id, item.name)); }, []).filter(function (id) { return ['retinoide', 'acidi', 'scrub'].includes(id); });
    if (strong.length > 0) {
      peelDays.push(offset);
      strong.forEach(function (id) { peelActives.add(id); });
    }
  }

  Object.keys(pairs).forEach(function (key) {
    const pair = pairs[key];
    const first = pair.days[0];
    let text = first === 0 ? 'Oggi sono insieme. ' : 'Capitano insieme ' + (first === 1 ? 'domani' : getDayLabel(first, getDateWithOffset(first)).toLowerCase()) + '. ';
    text += pair.rule.why;
    if (areInSamePhase(pair.first.id, pair.second.id)) { text += ' Li hai messi nella stessa fase del ciclo: se te l\'ha detto la dermatologa, va bene così.'; }
    tips.push({ key: 'coppia:' + key, level: 1, today: first === 0, title: pair.first.name + ' + ' + pair.second.name + ': meglio separarli', text: text, source: SOURCES[pair.rule.source], fix: pair.rule.apart === 'giorno' ? findFreeDay(pair, week) : null });
  });

  // Consigli sulla routine intera
  const actives = products.map(function (product) { return { product: product, ids: getActives(product.type, product.name) }; });
  const has = function (id) { return actives.some(function (item) { return item.ids.includes(id); }); };
  if ((has('acidi') || has('retinoide')) && !has('spf')) {
    tips.push({ key: 'spf', level: 2, today: true, title: 'Manca la protezione solare', source: SOURCES.sole,
      text: 'Con acidi e retinolo la pelle si scotta più facilmente, anche nei giorni dopo. La mattina ci vuole una protezione SPF 30 o più.' });
  }
  if ((has('acidi') || has('retinoide') || has('scrub')) && !has('idratanti')) {
    tips.push({ key: 'crema', level: 2, today: true, title: 'Manca una crema idratante', source: SOURCES.esfoliare,
      text: 'Esfoliare asciuga la pelle: una crema idratante subito dopo la aiuta.' });
  }
  if (peelActives.size >= 2 && peelDays.length >= 5) {
    tips.push({ key: 'troppo', level: 2, today: true, title: 'Tante esfoliazioni questa settimana', source: SOURCES.esfoliare,
      text: peelDays.length + ' giorni su 7 con prodotti che rinnovano la pelle. Se la senti tirare o arrossarsi, lascia qualche sera solo per la crema.' });
  }
  const sun = products.find(function (product) { return product.type === 'spf'; });
  const cream = products.find(function (product) { return product.type === 'crema-giorno'; });
  if (sun && cream && timeToMinutes(sun.times.morning) < timeToMinutes(cream.times.morning)) {
    tips.push({ key: 'ordine-spf', level: 2, today: true, title: 'La protezione solare va per ultima', source: SOURCES.ordine,
      text: 'Ora ti viene ricordata prima della crema. Prima la crema, poi la protezione solare, poi il trucco.' });
  }
  actives.forEach(function (item) {
    const isStrong = item.ids.some(function (id) { return ['retinoide', 'acidi', 'benzoile', 'vitc', 'azelaico'].includes(id); });
    if (isStrong && getTodayNumber() - item.product.createdOn < 8) {
      tips.push({ key: 'nuovo:' + item.product.id, level: 3, today: true, title: item.product.name + ' è nuovo', source: SOURCES.prova,
        text: 'Se non l\'hai mai usato, provalo prima per 7-10 giorni su un pezzetto di pelle, per esempio nella piega del gomito.' });
    }
  });

  const accepted = getAcceptedTips();
  tips.forEach(function (tip) { tip.accepted = accepted.includes(tip.key); });
  return tips.sort(function (a, b) { return a.level - b.level || (b.today ? 1 : 0) - (a.today ? 1 : 0); });
}

// Se uno dei due è "1 volta a settimana" cerco il primo giorno in cui non dà fastidio a nessuno
function findFreeDay(pair, week) {
  const product = [pair.first, pair.second].find(function (item) { return getEffectiveKind(item) === 'rolling'; });
  if (product === undefined) { return null; }
  for (let offset = 1; offset < 7; offset++) {
    const isFree = getItemsForDate(getDateWithOffset(offset), week).every(function (item) {
      const rule = item.productId === product.id ? undefined : getPairRule(product, getProductById(item.productId));
      return rule === undefined || rule.apart !== 'giorno';
    });
    if (isFree) { return { productId: product.id, day: getTodayNumber() + offset, label: 'Sposta ' + product.name + ' a ' + longDayNames[getWeekdayIndex(getDateWithOffset(offset))] }; }
  }
  return null;
}

/* --- Come si vedono --- */
function createTip(tip) {
  const box = document.createElement('details');
  box.className = 'tip';
  box.classList.toggle('is-accepted', tip.accepted);
  box.innerHTML = '<summary>' + iconSvg('lightbulb') + '<span></span></summary><p class="tip__text"></p><div class="tip__foot"></div>';
  box.querySelector('summary span').textContent = tip.title;
  box.querySelector('.tip__text').textContent = tip.text;
  const foot = box.querySelector('.tip__foot');
  if (tip.source) { foot.appendChild(createSourceLink(tip.source)); }
  if (tip.fix && !tip.accepted) {
    const fixButton = document.createElement('button');
    fixButton.type = 'button';
    fixButton.className = 'small-button tip__fix';
    fixButton.dataset.fixProduct = tip.fix.productId;
    fixButton.dataset.fixDay = tip.fix.day;
    fixButton.textContent = tip.fix.label;
    foot.prepend(fixButton);
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'small-button';
  button.dataset.tip = tip.key;
  button.dataset.accept = tip.accepted ? '' : '1';
  button.textContent = tip.accepted ? 'Ricordamelo ancora' : 'Va bene così';
  foot.appendChild(button);
  return box;
}

function createSourceLink(source) {
  const link = document.createElement('a');
  link.className = 'tip__source';
  link.href = source.url;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = 'Fonte: ' + source.name;
  return link;
}

// Nella scheda Prodotti: tutti i consigli, compresi quelli già accettati
function renderTips() {
  const list = document.querySelector('#tips-list');
  const tips = checkRoutine();
  list.innerHTML = '';
  if (products.length === 0) { document.querySelector('#tips-section').hidden = true; return; }
  document.querySelector('#tips-section').hidden = false;
  const open = tips.filter(function (tip) { return !tip.accepted; });
  document.querySelector('#tips-note').textContent = open.length === 0 ? 'Tutto a posto: non vedo niente da separare nei prossimi 7 giorni.'
    : (open.length === 1 ? 'Una cosa da guardare.' : open.length + ' cose da guardare.') + ' Se la dermatologa ti ha detto altro, vale quello che dice lei.';
  tips.forEach(function (tip) { list.appendChild(createTip(tip)); });
  fillPairSelects();
}

document.addEventListener('click', function (event) {
  const fixButton = event.target.closest('[data-fix-product]');
  if (fixButton !== null) {
    getProductById(fixButton.dataset.fixProduct).nextDue = Number(fixButton.dataset.fixDay);
    saveProducts();
    renderAll();
    checkReminders();
    return;
  }
  const button = event.target.closest('[data-tip]');
  if (button === null) { return; }
  setTipAccepted(button.dataset.tip, button.dataset.accept === '1');
  renderAgenda(planWeek());
  renderTips();
});

/* --- "Posso usarli insieme?" --- */
const pairFirst = document.querySelector('#pair-first');
const pairSecond = document.querySelector('#pair-second');
const pairResult = document.querySelector('#pair-result');

function getPairChoices() {
  const mine = products.filter(function (product) { return !['pennelli', 'asciugamano', 'scrub-capelli'].includes(product.type); }).map(function (product) {
    return { value: product.id, label: product.name, thing: { type: product.type, name: product.name } };
  });
  const generic = ACTIVES.map(function (active) { return { value: 'x-' + active.id, label: active.label, thing: { type: active.types[0], name: '' } }; });
  return { mine: mine, generic: generic };
}

function fillPairSelects() {
  const choices = getPairChoices();
  [pairFirst, pairSecond].forEach(function (select, index) {
    const old = select.value;
    select.innerHTML = '';
    [['I miei prodotti', choices.mine], ['Altri ingredienti', choices.generic]].forEach(function (group) {
      if (group[1].length === 0) { return; }
      const box = document.createElement('optgroup');
      box.label = group[0];
      group[1].forEach(function (choice) { box.appendChild(new Option(choice.label, choice.value)); });
      select.appendChild(box);
    });
    if (old !== '' && Array.from(select.options).some(function (option) { return option.value === old; })) { select.value = old; }
    else { select.selectedIndex = Math.min(index, select.options.length - 1); }
  });
  showPairResult();
}

function showPairResult() {
  const all = getPairChoices().mine.concat(getPairChoices().generic);
  const pick = function (select) { return all.find(function (choice) { return choice.value === select.value; }); };
  const first = pick(pairFirst), second = pick(pairSecond);
  pairResult.innerHTML = '';
  if (first === undefined || second === undefined || first.value === second.value) {
    pairResult.dataset.level = '';
    pairResult.textContent = 'Scegli due prodotti diversi.';
    return;
  }
  const answer = comparePair(first.thing, second.thing);
  pairResult.dataset.level = answer.level;
  const title = document.createElement('strong');
  title.textContent = answer.title;
  const text = document.createElement('p');
  text.textContent = answer.why;
  pairResult.append(title, text);
  if (answer.source) { pairResult.appendChild(createSourceLink(answer.source)); }
}
pairFirst.addEventListener('change', showPairResult);
pairSecond.addEventListener('change', showPairResult);
