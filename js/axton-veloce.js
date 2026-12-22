/* === AXTON, RISPOSTE VELOCI ===
   Le domande semplici sulla routine l'app le sa già: qui si trovano le risposte che
   funzionano anche senza internet o quando il server di Axton non risponde. */

// Toglie accenti e maiuscole, così "Siero" e "siero" sono uguali
function plainText(text) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9%+ ]/g, ' ').replace(/ +/g, ' ').trim();
}

const SKIN_ALARM = /brucia|bruciore|gonfi|prurito|prude|irritat|sfogo|arrossat|reazione|bolle/;
const COMMON_WORDS = ['viso', 'crema', 'siero', 'maschera', 'acido', 'prodotto', 'giorno', 'notte', 'sera', 'mattina', 'della', 'delicato', 'delicata', 'dopo', 'prima', 'oggi', 'domani', 'pelle', 'ogni', 'posso', 'usare', 'mettere', 'insieme'];

// I prodotti nominati in una frase: prima il nome intero, poi le parole che lo distinguono
function findProductsInText(text) {
  const clean = ' ' + plainText(text) + ' ';
  const scored = products.map(function (product) {
    const name = plainText(product.name);
    if (name !== '' && clean.includes(' ' + name + ' ')) { return { product: product, score: 100 }; }
    const words = name.split(' ').filter(function (word) { return word.length > 3; });
    const special = words.filter(function (word) { return !COMMON_WORDS.includes(word) && clean.includes(' ' + word); }).length;
    const all = words.length > 0 && words.every(function (word) { return clean.includes(' ' + word); });
    return { product: product, score: all ? 50 : special };
  }).filter(function (item) { return item.score > 0; });
  return scored.sort(function (a, b) { return b.score - a.score; }).map(function (item) { return item.product; });
}

// Prodotti suoi più ingredienti generici ("posso usare il retinolo con la mia crema?")
function findThingsInText(text) {
  const mine = findProductsInText(text).map(function (product) { return { type: product.type, name: product.name, label: product.name }; });
  const known = mine.reduce(function (all, thing) { return all.concat(getActives(thing.type, thing.name)); }, []);
  const words = text.toLowerCase() + ' ' + plainText(text);
  const extra = findActivesInText(words + (/\bacid[oi] esfoliant|\bacidi\b|esfoliante chimico/.test(words) ? ' aha' : '')).filter(function (id) { return !known.includes(id); }).map(function (id) {
    const active = ACTIVES.find(function (item) { return item.id === id; });
    return { type: active.types[0], name: '', label: active.label };
  });
  return mine.concat(extra);
}

// La prossima volta che un prodotto è in programma (nei prossimi 14 giorni)
function findNextDay(productId) {
  const week = planWeek();
  const todayKey = getDateKey(new Date());
  for (let offset = 0; offset < 14; offset++) {
    const date = getDateWithOffset(offset);
    const item = getItemsForDate(date, week).find(function (candidate) {
      return candidate.productId === productId && !(offset === 0 && isItemDone(todayKey, candidate.id));
    });
    if (item !== undefined) { return { offset: offset, date: date, item: item }; }
  }
  return null;
}

function dayWords(offset, date) {
  if (offset === 0) { return 'oggi'; }
  if (offset === 1) { return 'domani'; }
  return longDayNames[getWeekdayIndex(date)] + ' ' + date.getDate();
}

// Restituisce { reply, actions } oppure null se la domanda non è tra quelle semplici
function answerQuickly(text) {
  const clean = plainText(text);
  const items = getItemsForDate(new Date(), planWeek());
  const todayKey = getDateKey(new Date());
  const missing = items.filter(function (item) { return !isItemDone(todayKey, item.id); });
  const named = findProductsInText(text);

  // Prima di tutto la pelle che sta male
  if (SKIN_ALARM.test(clean)) {
    return { reply: 'Sciacqua il viso con acqua tiepida e per adesso lascia stare il prodotto che ti ha dato fastidio e quelli più forti. Se non passa, senti la dermatologa. Se si gonfiano labbra o viso, o fai fatica a respirare, chiama subito il 112.', actions: [] };
  }

  const isMoving = /\bspost/.test(clean);
  if (/insieme|mescol|abbin|d accordo|combin|sovrappo|\bcon\b.*\b(posso|si puo|va bene)|\b(posso|si puo|va bene)\b.*\bcon\b/.test(clean) && !isMoving) {
    const things = findThingsInText(text);
    if (things.length >= 2) {
      const answer = comparePair(things[0], things[1]);
      return { reply: things[0].label + ' e ' + things[1].label + ': ' + answer.title.charAt(0).toLowerCase() + answer.title.slice(1) + '. ' + answer.why, actions: [] };
    }
  }

  if (isMoving && named.length > 0) {
    const product = named[0];
    let day = null;
    for (let offset = 0; offset < 7 && day === null; offset++) {
      const date = getDateWithOffset(offset);
      if (clean.includes(plainText(longDayNames[getWeekdayIndex(date)])) || (offset === 0 && /\boggi\b/.test(clean)) || (offset === 1 && /\bdomani\b/.test(clean))) { day = getDayNumber(date); }
    }
    if (getEffectiveKind(product) !== 'rolling') { return { reply: product.name + ' non ha un giorno fisso da spostare: lo organizzo io, oppure segue il tuo ciclo.', actions: [] }; }
    if (day !== null) { return { reply: 'Certo. Confermi?', actions: [{ type: 'move', productId: product.id, day: day }] }; }
    return { reply: 'A che giorno lo sposto? Scrivimi per esempio "sposta ' + product.name + ' a venerdì".', actions: [] };
  }

  if (/\b(ho (gia )?(fatto|messo|usato)|segna|fatto)\b/.test(clean) && !/\bnon\b/.test(clean) && named.length > 0) {
    const strong = named.filter(function (product) { return missing.some(function (item) { return item.productId === product.id; }); });
    const now = new Date().getHours();
    const actions = strong.slice(0, 3).map(function (product) {
      const mine = missing.filter(function (item) { return item.productId === product.id; });
      return { itemId: (mine.find(function (item) { return item.moment === (now < 15 ? 'morning' : 'evening'); }) || mine[0]).id, done: true };
    });
    if (actions.length > 0) { return { reply: 'Segnato, brava!', actions: actions }; }
  }

  if (/quando|che giorno|tocca/.test(clean) && named.length > 0) {
    const next = findNextDay(named[0].id);
    return { reply: next === null ? named[0].name + ' non è in programma nelle prossime due settimane.' : named[0].name + ': ' + dayWords(next.offset, next.date) + ' alle ' + next.item.time + '.', actions: [] };
  }

  if (/ordine|per prim|sequenza|come (li|le) metto/.test(clean)) {
    const evening = /\bsera\b/.test(clean) || (!/mattina/.test(clean) && new Date().getHours() >= 15);
    const list = items.filter(function (item) { return item.moment === (evening ? 'evening' : 'morning'); }).sort(function (a, b) { return getLayer(a.type.id) - getLayer(b.type.id); });
    if (list.length > 0) { return { reply: (evening ? 'Stasera' : 'La mattina') + ' in quest\'ordine:\n' + list.map(function (item, index) { return (index + 1) + '. ' + item.name; }).join('\n'), actions: [] }; }
  }

  if (/consigl|controll|sistemare|va bene la mia|migliorare/.test(clean)) {
    const tips = checkRoutine().filter(function (tip) { return !tip.accepted; });
    return { reply: tips.length === 0 ? 'Ho guardato i prossimi 7 giorni: è tutto a posto.' : tips.slice(0, 2).map(function (tip) { return tip.title + '. ' + tip.text; }).join('\n\n'), actions: [] };
  }

  if (/manca|resta|da fare|oggi/.test(clean)) {
    return { reply: missing.length === 0 ? 'Oggi hai fatto tutto. Brava!' : 'Ti manca:\n' + missing.map(function (item) { return item.time + ' ' + item.name; }).join('\n'), actions: [] };
  }
  return null;
}
