/* === PRODOTTI E TIPI === */
function getType(typeId) {
  const found = productTypes.find(function (type) {
    return type.id === typeId;
  });
  if (found === undefined) {
    return productTypes[productTypes.length - 1]; // se non lo trova usa "Al bisogno"
  }
  return found;
}

function getProductById(id) {
  return products.find(function (product) {
    return product.id === id;
  });
}

// Crea un prodotto nuovo. createdOn e createdMin servono a non mostrare nell'agenda
// cose "già passate" (per esempio il tonico della mattina, se lo aggiungi di sera).
// firstDay è il primo giorno scelto da te per i prodotti "1 volta a settimana"
function createProduct(typeId, name, freq, firstDay) {
  const now = new Date();
  idCounter = idCounter + 1;

  let nextDue = getDayNumber(now);
  if (firstDay !== undefined) {
    nextDue = firstDay;
  }

  return {
    id: 'p' + Date.now() + 'x' + idCounter,
    type: typeId,
    name: name,
    freq: freq,
    times: { morning: DEFAULT_TIMES.morning, evening: DEFAULT_TIMES.evening },
    createdOn: getDayNumber(now),
    createdMin: now.getHours() * 60 + now.getMinutes(),
    nextDue: nextDue,   // prossimo giorno previsto (per i prodotti "1 volta a settimana")
    lastDone: null      // ultimo giorno in cui l'hai segnato come fatto
  };
}

// Prossimo giorno previsto di un prodotto "1 volta a settimana"
function getNextDue(product) {
  if (product.nextDue === undefined) {
    return product.createdOn;
  }
  return product.nextDue;
}

// I prodotti "1 volta a settimana" in ritardo si mettono in fila: due prodotti che non vanno usati
// nello stesso giorno non tornano fuori insieme, e lasciano il posto a quelli già previsti.
// Restituisce { id del prodotto: tra quanti giorni tocca a lui } contando da baseDay
function getLateQueue(baseDay, week) {
  const accepted = getAcceptedTips();
  const clash = function (a, b) {
    const rule = getPairRule({ type: a.type, name: a.name }, { type: b.type, name: b.name });
    return rule !== undefined && rule.apart === 'giorno' && !accepted.includes('coppia:' + [a.id, b.id].sort().join('+'));
  };
  const rolling = products.filter(function (product) { return getEffectiveKind(product) === 'rolling'; });
  const isLate = function (product) { return getNextDue(product) < baseDay && product.lastDone !== baseDay; };
  const queue = {};
  const placed = [];
  rolling.filter(isLate).sort(function (a, b) { return getNextDue(a) - getNextDue(b); }).forEach(function (product) {
    let chosen = 0;
    for (let offset = 0; offset < 7; offset++) {
      const day = baseDay + offset;
      const others = placed.filter(function (item) { return item.offset === offset; }).map(function (item) { return item.product; })
        .concat(rolling.filter(function (other) { return !isLate(other) && (getNextDue(other) === day || other.lastDone === day); }))
        .concat(products.filter(function (other) {
          const kind = getEffectiveKind(other);
          if (kind === 'weekly') { return week[getWeekdayIndexFromDayNumber(day)].includes(other.id); }
          return kind === 'cycle' && getCyclePhasesForDay(day).some(function (info) { return info.phase.productIds.includes(other.id); });
        }));
      if (!others.some(function (other) { return clash(product, other); })) { chosen = offset; break; }
    }
    placed.push({ product: product, offset: chosen });
    queue[product.id] = chosen;
  });
  return queue;
}

// Il prodotto "1 volta a settimana" è in programma in questo giorno?
function isRollingDueOn(product, dayNumber, todayNumber, week) {
  const nextDue = getNextDue(product);

  // Promemoria preparati in anticipo: se non lo segni resta da fare anche il giorno dopo
  if (waitAhead && dayNumber > todayNumber) {
    return nextDue === dayNumber || (nextDue < dayNumber && getLateQueue(dayNumber, week)[product.id] === 0);
  }
  if (dayNumber >= todayNumber && nextDue < todayNumber && product.lastDone !== todayNumber) {
    const first = todayNumber + getLateQueue(todayNumber, week)[product.id];
    return dayNumber >= first && (dayNumber - first) % 7 === 0;
  }

  if (dayNumber === todayNumber) {
    // Oggi: è in programma, in ritardo oppure l'hai appena segnato
    return nextDue <= todayNumber || product.lastDone === todayNumber;
  }
  if (dayNumber < todayNumber) {
    return false;
  }
  return dayNumber >= nextDue && (dayNumber - nextDue) % 7 === 0;
}

// Un prodotto uscito da un ciclo torna "1 volta a settimana": riparto dall'ultima volta che l'hai segnato
function refreshRollingFromLog() {
  const today = getTodayNumber();
  products.forEach(function (product) {
    if (getEffectiveKind(product) !== 'rolling' || getNextDue(product) >= today) { return; }
    for (let day = today; day > getNextDue(product) - 7 && day > today - 60; day--) {
      const isUsed = (doneLog[getDateKeyFromDayNumber(day)] || []).some(function (entry) { return entry.itemId.startsWith(product.id + '_'); });
      if (isUsed) { product.lastDone = day; product.nextDue = day + 7; return; }
    }
  });
}

// Segna (o toglie) il "fatto di oggi" per un prodotto "1 volta a settimana":
// la prossima volta diventa tra 7 giorni da oggi, qualunque giorno fosse previsto
// doneDay (facoltativo) = il giorno da segnare; se manca è oggi. Serve anche per correggere i giorni passati
function applyRollingDone(product, isDone, doneDay) {
  const todayNumber = doneDay === undefined ? getTodayNumber() : doneDay;

  if (isDone) {
    // Se hai già segnato un giorno più recente, la settimana riparte da quello: non la sposto indietro
    if (product.lastDone !== null && product.lastDone !== undefined && product.lastDone > todayNumber) {
      return;
    }
    // ricordo i valori di prima, per poter annullare (solo alla prima spunta del giorno)
    if (product.lastDone !== todayNumber) {
      product.prevNextDue = getNextDue(product);
      product.prevLastDone = product.lastDone;
    }
    product.lastDone = todayNumber;
    product.nextDue = todayNumber + 7;
  } else if (product.lastDone === todayNumber) {
    // Se nello stesso giorno resta un'altra spunta (mattina o sera), il giorno vale ancora come fatto
    const stillDone = (doneLog[getDateKeyFromDayNumber(todayNumber)] || []).some(function (entry) {
      return entry.itemId.startsWith(product.id + '_');
    });
    if (stillDone) { return; }
    if (product.prevNextDue === undefined) {
      product.nextDue = todayNumber;
    } else {
      product.nextDue = product.prevNextDue;
    }
    if (product.prevLastDone === undefined) {
      product.lastDone = null;
    } else {
      product.lastDone = product.prevLastDone;
    }
  }

  saveProducts();
}

function hasNeed(needs) {
  return needs.some(function (need) {
    return profile.needs.includes(need);
  });
}

// Come viene usato il prodotto:
// 'daily' = ogni giorno
// 'rolling' = 1 volta a settimana: il giorno lo scegli tu e la settimana riparte da quando lo segni
// 'weekly' = 2-3 volte a settimana: i giorni li sceglie l'app
// 'asNeeded' = quando capita
// 'cycle' = fa parte di un ciclo a fasi: si usa solo nei giorni delle fasi in cui è inserito
function getEffectiveKind(product) {
  const type = getType(product.type);

  if (type.freq === 'asNeeded') { return 'asNeeded'; }
  if (isProductInCycle(product.id)) { return 'cycle'; }
  if (type.fixedDays) { return 'rolling'; }
  if (product.freq === 'daily') { return 'daily'; }
  if (product.freq === '1' || product.freq === '2' || product.freq === '3') {
    if (getTimesPerWeek(product) === 1) { return 'rolling'; }
    return 'weekly';
  }
  if (type.freq === 'daily') { return 'daily'; }
  if (getTimesPerWeek(product) === 1) { return 'rolling'; }
  return 'weekly';
}

// Quante volte a settimana va usato (di più se il profilo ha certi bisogni)
function getTimesPerWeek(product) {
  const type = getType(product.type);

  if (type.fixedDays) {
    return 1;
  }
  if (product.freq === '1' || product.freq === '2' || product.freq === '3') {
    return Number(product.freq);
  }
  if (type.boost && hasNeed(type.boost.needs)) {
    return type.boost.perWeek;
  }
  return type.perWeek;
}

// I giorni in cui l'app vorrebbe metterlo (se non ci sono conflitti)
function getPreferredDays(product) {
  const type = getType(product.type);

  if (product.freq === '1' || product.freq === '2' || product.freq === '3' || type.preferred === undefined) {
    return genericPatterns[getTimesPerWeek(product)];
  }
  if (type.boost && hasNeed(type.boost.needs)) {
    return type.boost.preferred;
  }
  return type.preferred;
}

// I momenti della giornata in cui si usa: mattina, sera o entrambi
function getMoments(type) {
  if (type.when === 'both') { return ['morning', 'evening']; }
  if (type.when === 'asNeeded') { return []; }
  return [type.when];
}

/* === PIANIFICAZIONE AUTOMATICA === */
// Due tipi sono in conflitto se uno dei due dice di non usarlo insieme all'altro
function typesConflict(typeA, typeB) {
  return typeA.avoid.includes(typeB.id) || typeB.avoid.includes(typeA.id);
}

// Costruisce il piano della settimana: per ogni giorno, i prodotti "settimanali" da usare.
// Parte dai giorni preferiti e, se ci sono conflitti, prova a spostarli di qualche giorno.
function planWeek() {
  const week = [[], [], [], [], [], [], []];

  // I prodotti "1 volta a settimana" hanno il giorno scelto da te: li segno per primi,
  // così gli altri prodotti li evitano se non vanno usati insieme
  // (quelli in ritardo no: cercano loro un giorno libero, se no gli altri si sposterebbero ogni giorno)
  products.forEach(function (product) {
    if (getEffectiveKind(product) === 'rolling' && getNextDue(product) >= getTodayNumber()) {
      week[getWeekdayIndexFromDayNumber(getNextDue(product))].push(product.id);
    }
  });

  const weeklyProducts = products.filter(function (product) {
    return getEffectiveKind(product) === 'weekly';
  });

  // Prima i prodotti con più incompatibilità, così trovano posto più facilmente
  weeklyProducts.sort(function (a, b) {
    return getType(b.type).avoid.length - getType(a.type).avoid.length;
  });

  weeklyProducts.forEach(function (product) {
    const type = getType(product.type);
    let days = [];

    if (getEffectiveKind(product) === 'weekly') {
      const preferred = getPreferredDays(product);
      let bestOffset = 0;
      let bestScore = 100000;

      for (let offset = 0; offset < 7; offset++) {
        let score = offset; // meglio restare vicino ai giorni preferiti

        preferred.forEach(function (day) {
          const dayIndex = (day + offset) % 7;
          score = score + week[dayIndex].length; // meglio i giorni più liberi

          week[dayIndex].forEach(function (otherId) {
            const otherType = getType(getProductById(otherId).type);
            if (typesConflict(type, otherType)) {
              score = score + 100; // un conflitto pesa tantissimo
            }
          });
        });

        if (score < bestScore) {
          bestScore = score;
          bestOffset = offset;
        }
      }

      days = preferred.map(function (day) {
        return (day + bestOffset) % 7;
      });
    }

    days.forEach(function (dayIndex) {
      week[dayIndex].push(product.id);
    });
  });

  return week;
}

// Tutte le voci previste in una data (un prodotto "mattina e sera" diventa due voci)
function getItemsForDate(date, week) {
  const weekdayIndex = getWeekdayIndex(date);
  const dayNumber = getDayNumber(date);
  const todayNumber = getTodayNumber();
  const items = [];

  products.forEach(function (product) {
    const kind = getEffectiveKind(product);
    const type = getType(product.type);

    if (kind === 'asNeeded') {
      return; // "quando capita" non entra nell'agenda
    }
    if (dayNumber < product.createdOn) {
      return; // il prodotto non esisteva ancora in quel giorno
    }
    if (kind === 'weekly' && !week[weekdayIndex].includes(product.id)) {
      return; // oggi non è un giorno di questo prodotto
    }

    // Giorni del ciclo mestruale: qualche prodotto riposa (js/mestruo.js), ma quello già segnato resta
    if (isRestingForPeriod(product, dayNumber) && !getMoments(type).some(function (moment) { return isItemDone(getDateKey(date), product.id + '_' + moment); })) {
      return;
    }

    // Prodotto in un ciclo: c'è solo se in questo giorno è attiva una fase che lo contiene
    let phaseInfo = null;
    if (kind === 'cycle') {
      phaseInfo = getCyclePhasesForDay(dayNumber).find(function (info) {
        return info.phase.productIds.includes(product.id);
      });
      if (phaseInfo === undefined) {
        return;
      }
    }

    // "1 volta a settimana": conta il giorno scelto da te e l'ultima volta che lo hai segnato
    let lateSince = 0;
    if (kind === 'rolling') {
      if (!isRollingDueOn(product, dayNumber, todayNumber, week)) {
        return;
      }
      if (dayNumber === todayNumber && getNextDue(product) < todayNumber && getPeriodOn(getNextDue(product)) === undefined) {
        lateSince = getNextDue(product); // è in ritardo: lo mostro finché non lo segni
      }
    }

    getMoments(type).forEach(function (moment) {
      const time = product.times[moment];

      // Se lo hai aggiunto oggi, salta gli orari già passati al momento dell'aggiunta
      // (non vale per i prodotti "1 volta a settimana": il primo giorno lo hai scelto tu)
      if (kind !== 'rolling' && dayNumber === product.createdOn && timeToMinutes(time) < product.createdMin) {
        return;
      }

      items.push({
        id: product.id + '_' + moment,
        productId: product.id,
        name: product.name,
        type: type,
        moment: moment,
        time: time,
        lateSince: lateSince,
        warnWith: [],
        phase: phaseInfo   // la fase del ciclo (null se il prodotto non è in un ciclo)
      });
    });
  });

  // Segna le voci che non vanno usate insieme nello stesso giorno
  const accepted = getAcceptedTips();   // coppie per cui hai già detto "va bene così"
  items.forEach(function (item) {
    items.forEach(function (other) {
      if (other.productId === item.productId) { return; }
      const rule = getPairRule({ type: item.type.id, name: item.name }, { type: other.type.id, name: other.name });
      if (rule !== undefined && (rule.apart === 'giorno' || item.moment === other.moment) && !item.warnWith.includes(other.name) && !accepted.includes('coppia:' + [item.productId, other.productId].sort().join('+'))) {
        item.warnWith.push(other.name);
      }
    });
  });

  items.sort(sortByTime);
  return items;
}

function sortByTime(a, b) {
  if (a.time < b.time) { return -1; }
  if (a.time > b.time) { return 1; }
  // Stesso orario: nell'ordine in cui si mettono sul viso (la protezione solare per ultima)
  return a.type && b.type ? getLayer(a.type.id) - getLayer(b.type.id) : 0;
}

/* === TESTI DESCRITTIVI === */
function momentText(type) {
  if (type.when === 'both') { return 'mattina e sera'; }
  if (type.when === 'morning') { return 'mattina'; }
  return 'sera';
}

// Elenco di giorni in italiano: "lunedì, mercoledì e venerdì"
function dayNamesText(days) {
  const names = days.map(function (day) {
    return longDayNames[day];
  });

  if (names.length === 1) { return names[0]; }
  return names.slice(0, names.length - 1).join(', ') + ' e ' + names[names.length - 1];
}

// Come verrà organizzato un prodotto (suggerimento nella finestra "Nuovo prodotto")
function describePlan(product) {
  const type = getType(product.type);
  const kind = getEffectiveKind(product);

  if (kind === 'asNeeded') {
    return 'Quando capita: non ti mando promemoria.';
  }
  if (kind === 'daily') {
    return 'Ogni giorno, ' + momentText(type) + '.';
  }
  if (kind === 'rolling') {
    return '1 volta a settimana, ' + momentText(type) + '. Scegli tu il primo giorno: poi te lo ricordo ogni 7 giorni da quando lo segni.';
  }

  const times = getTimesPerWeek(product);
  let timesText = times + ' volte a settimana';
  if (times === 1) {
    timesText = '1 volta a settimana';
  }
  return timesText + ', di solito ' + dayNamesText(getPreferredDays(product)) + ', ' + momentText(type) + '.';
}

// Descrizione nell'elenco "I miei prodotti", con i giorni reali della settimana
function describeSchedule(product, week) {
  const type = getType(product.type);
  const kind = getEffectiveKind(product);

  if (kind === 'asNeeded') {
    return 'Quando capita';
  }
  if (kind === 'daily') {
    return 'Ogni giorno, ' + momentText(type);
  }
  if (kind === 'cycle') {
    return 'Nel ciclo ' + getProductCycleText(product.id) + ', ' + momentText(type);
  }
  if (kind === 'rolling') {
    const nextDue = getNextDue(product);

    if (nextDue < getTodayNumber()) {
      const wait = product.lastDone === getTodayNumber() ? 0 : getLateQueue(getTodayNumber(), week)[product.id];
      if (wait > 0) { return 'In ritardo da ' + formatDayNumber(nextDue) + ', tocca a lui ' + formatDayNumber(getTodayNumber() + wait) + ': prima c\'è qualcosa che non va usato insieme'; }
      return 'In ritardo da ' + formatDayNumber(nextDue) + ': te lo ricordo finché non lo segni';
    }
    return 'Prossima volta ' + formatDayNumber(nextDue) + ', poi ogni 7 giorni';
  }

  const days = [];
  week.forEach(function (ids, index) {
    if (ids.includes(product.id)) {
      days.push(shortDayNames[index]);
    }
  });
  return days.join(' · ') + ', ' + momentText(type);
}

/* === CRONOLOGIA: COSA HAI FATTO === */
function isItemDone(dateKey, itemId) {
  const entries = doneLog[dateKey];

  if (entries === undefined) {
    return false;
  }
  return entries.some(function (entry) {
    return entry.itemId === itemId;
  });
}

// Aggiunge o toglie una voce dalla cronologia del giorno
function setItemDone(dateKey, item, isDone) {
  let entries = doneLog[dateKey];

  if (entries === undefined) {
    entries = [];
  }

  // Prima toglie la voce (se c'è), poi la rimette se è fatta
  entries = entries.filter(function (entry) {
    return entry.itemId !== item.id;
  });

  if (isDone) {
    entries.push({
      itemId: item.id,
      name: item.name,
      typeName: item.type.name,
      icon: item.type.icon,
      color: item.type.color,
      time: item.time
    });
  }

  doneLog[dateKey] = entries;
  saveLog();
}
