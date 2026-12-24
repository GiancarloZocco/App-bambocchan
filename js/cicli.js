/* === CICLI A FASI === */
// Un ciclo è una sequenza di fasi che si ripete da sola, per esempio:
// 5 giorni di esfoliazione, 2 di riparazione, 3 di pausa, poi si ricomincia.
// Il ciclo ASPETTA: un giorno conta solo se hai segnato almeno un prodotto della fase.
// Le fasi senza prodotti (per esempio la pausa) vanno avanti da sole.
// Forma: { id, name, startDay, anchor, phases: [{ id, name, days, color, productIds: [] }] }
// anchor = { day, pos }: "il giorno day il ciclo era alla posizione pos" (0 = primo giorno). Può mancare.
const phaseColors = [
  { id: 'rose', name: 'Rosa' },
  { id: 'gold', name: 'Oro' },
  { id: 'green', name: 'Verde' },
  { id: 'blue', name: 'Azzurro' },
  { id: 'purple', name: 'Viola' },
  { id: 'gray', name: 'Grigio' }
];

const cycleDialog = document.querySelector('#cycle-dialog');
const cycleForm = document.querySelector('#cycle-form');
const cycleTitle = document.querySelector('#cycle-title');
const cycleName = document.querySelector('#cycle-name');
const cycleStart = document.querySelector('#cycle-start');
const cyclePhases = document.querySelector('#cycle-phases');
const cycleHint = document.querySelector('#cycle-hint');
const cycleDelete = document.querySelector('#cycle-delete');
let editingCycleId = '';
const CYCLES_WAIT_FROM = Math.floor(Date.UTC(2026, 11, 23) / 86400000);   // prima di questo giorno vale il solo calendario, com'era
let waitAhead = false;   // true solo mentre preparo i promemoria (vedi ponte.js)
let draftPhases = [];   // le fasi mostrate nella finestra mentre si modificano

function saveCycles() { writeJson('care2-cycles', cycles); touchSaved(); }

// Rende "pulito" quello che arriva dal telefono o dal cloud
function normalizeCycles(saved) {
  if (!Array.isArray(saved)) { return []; }
  const result = [];
  saved.forEach(function (cycle) {
    if (!cycle || !Array.isArray(cycle.phases) || cycle.phases.length === 0) { return; }
    const clean = {
      id: String(cycle.id),
      name: String(cycle.name || 'Ciclo'),
      startDay: Number(cycle.startDay) || getTodayNumber(),
      phases: cycle.phases.map(function (phase, index) {
        return {
          id: String(phase.id || 'f' + index),
          name: String(phase.name || 'Fase'),
          days: Math.min(60, Math.max(1, Math.round(Number(phase.days) || 1))),
          color: phaseColors.some(function (c) { return c.id === phase.color; }) ? phase.color : 'rose',
          productIds: Array.isArray(phase.productIds) ? phase.productIds.map(String) : []
        };
      })
    };
    if (cycle.anchor && Number(cycle.anchor.day) > 0 && Number(cycle.anchor.pos) >= 0) {
      clean.anchor = { day: Number(cycle.anchor.day), pos: Number(cycle.anchor.pos) % getCycleLength(clean) };
    }
    result.push(clean);
  });
  return result;
}

function getCycleLength(cycle) {
  return cycle.phases.reduce(function (sum, phase) { return sum + phase.days; }, 0);
}

// La fase che sta alla posizione "position" del ciclo
function getPhaseAt(cycle, position) {
  let left = position;
  return cycle.phases.find(function (phase) {
    if (left < phase.days) { return true; }
    left = left - phase.days;
    return false;
  });
}

// Quel giorno il ciclo può andare avanti? Sì se la fase non ha prodotti da usare o se ne hai segnato almeno uno
function isCycleDayDone(cycle, position, dayNumber) {
  const mine = products.filter(function (product) { return getPhaseAt(cycle, position).productIds.includes(product.id); });
  if (mine.length === 0) { return true; }
  const entries = doneLog[getDateKeyFromDayNumber(dayNumber)] || [];
  if (entries.some(function (entry) { return mine.some(function (product) { return entry.itemId === product.id + '_morning' || entry.itemId === product.id + '_evening'; }); })) { return true; }
  if (dayNumber < getTodayNumber() || waitAhead) { return false; }
  // Da oggi in poi immagino che lo farai, tranne quando il prodotto riposa per il ciclo mestruale
  return mine.some(function (product) { return !isRestingForPeriod(product, dayNumber); });
}

// Il punto da cui contare
function getCycleAnchor(cycle) {
  if (cycle.anchor) { return cycle.anchor; }
  const day = Math.max(cycle.startDay, CYCLES_WAIT_FROM);
  return { day: day, pos: (day - cycle.startDay) % getCycleLength(cycle) };
}

// A che giorno del ciclo sei (0 = il primo), -1 se non è ancora iniziato
function getCyclePosition(cycle, dayNumber) {
  if (dayNumber < cycle.startDay) { return -1; }
  const length = getCycleLength(cycle);
  const anchor = getCycleAnchor(cycle);
  if (dayNumber <= anchor.day) { return (((anchor.pos - (anchor.day - dayNumber)) % length) + length) % length; }
  let position = anchor.pos;
  for (let day = anchor.day; day < dayNumber; day++) {
    if (isCycleDayDone(cycle, position, day)) { position = (position + 1) % length; }
  }
  return position;
}

// Nel cloud restano 60 giorni di storico: ogni tanto porto avanti il punto da cui contare
function refreshCycleAnchors() {
  const today = getTodayNumber();
  cycles.forEach(function (cycle) {
    if (today - getCycleAnchor(cycle).day > 50) { cycle.anchor = { day: today - 40, pos: getCyclePosition(cycle, today - 40) }; }
  });
}

// true = ieri il ciclo ha aspettato
function hasCycleWaited(cycle) {
  const today = getTodayNumber();
  return today - 1 >= getCycleAnchor(cycle).day && getCyclePosition(cycle, today) === getCyclePosition(cycle, today - 1) && getCycleLength(cycle) > 1;
}

// In quale fase è il ciclo in un certo giorno? (null se non è ancora iniziato)
function getCyclePhaseOn(cycle, dayNumber) {
  let position = getCyclePosition(cycle, dayNumber);
  if (position < 0) { return null; }
  for (let index = 0; index < cycle.phases.length; index++) {
    const phase = cycle.phases[index];
    if (position < phase.days) {
      return { cycle: cycle, phase: phase, dayInPhase: position + 1, total: phase.days };
    }
    position = position - phase.days;
  }
  return null;
}

// Le fasi attive in un giorno (una per ogni ciclo già iniziato)
function getCyclePhasesForDay(dayNumber) {
  const result = [];
  cycles.forEach(function (cycle) {
    const info = getCyclePhaseOn(cycle, dayNumber);
    if (info !== null) { result.push(info); }
  });
  return result;
}

function isProductInCycle(productId) {
  return cycles.some(function (cycle) {
    return cycle.phases.some(function (phase) { return phase.productIds.includes(productId); });
  });
}

// Per la descrizione di un prodotto: "Ciclo X (fase A, fase B)"
function getProductCycleText(productId) {
  const parts = [];
  cycles.forEach(function (cycle) {
    const names = cycle.phases.filter(function (phase) {
      return phase.productIds.includes(productId);
    }).map(function (phase) { return phase.name; });
    if (names.length > 0) { parts.push(cycle.name + ' (' + names.join(', ') + ')'); }
  });
  return parts.join(' + ');
}

function removeProductFromCycles(productId) {
  let changed = false;
  cycles.forEach(function (cycle) {
    cycle.phases.forEach(function (phase) {
      if (phase.productIds.includes(productId)) {
        phase.productIds = phase.productIds.filter(function (id) { return id !== productId; });
        changed = true;
      }
    });
  });
  if (changed) { saveCycles(); }
}

// Aggiunge sotto il titolo di un giorno i "chip" colorati con la fase del ciclo
function appendPhaseChips(parent, dayNumber) {
  const infos = getCyclePhasesForDay(dayNumber);
  if (infos.length === 0) { return; }
  const row = document.createElement('div');
  row.className = 'phase-row';
  infos.forEach(function (info) {
    const chip = document.createElement('span');
    chip.className = 'phase-chip phase--' + info.phase.color;
    chip.textContent = info.phase.name + ' · giorno ' + info.dayInPhase + ' di ' + info.total;
    row.appendChild(chip);
  });
  parent.appendChild(row);
}

/* --- Elenco "I miei cicli" --- */
function renderCycleList() {
  myCyclesList.innerHTML = '';

  if (cycles.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-message';
    empty.textContent = 'Nessun ciclo. Servono per alternare fasi, per esempio esfoliazione, riparazione e pausa.';
    myCyclesList.appendChild(empty);
    return;
  }

  const todayNumber = getTodayNumber();
  cycles.forEach(function (cycle) {
    const item = document.createElement('li');
    item.className = 'product';
    item.style.flexWrap = 'wrap';

    const info = document.createElement('div');
    info.className = 'product__info';
    info.style.flexBasis = '100%';
    const name = document.createElement('p');
    name.className = 'product__name';
    name.textContent = cycle.name;
    info.appendChild(name);

    const chips = document.createElement('div');
    chips.className = 'phase-row';
    cycle.phases.forEach(function (phase) {
      const chip = document.createElement('span');
      chip.className = 'phase-chip phase--' + phase.color;
      chip.textContent = phase.name + ' · ' + phase.days + (phase.days === 1 ? ' giorno' : ' giorni');
      chips.appendChild(chip);
    });
    info.appendChild(chips);

    const today = getCyclePhaseOn(cycle, todayNumber);
    const length = getCycleLength(cycle);
    if (length <= 40) {
      const position = getCyclePosition(cycle, todayNumber);
      const track = document.createElement('div');
      track.className = 'cycle-track';
      track.setAttribute('aria-hidden', 'true');
      let dayIndex = 0;
      cycle.phases.forEach(function (phase) {
        for (let i = 0; i < phase.days; i++) {
          const mark = document.createElement('i');
          mark.className = 'phase--' + phase.color + (dayIndex === position ? ' is-today' : dayIndex < position ? ' is-past' : '');
          track.appendChild(mark);
          dayIndex = dayIndex + 1;
        }
      });
      info.appendChild(track);
    }
    const meta = document.createElement('p');
    meta.className = 'product__meta';
    if (today === null) {
      meta.textContent = 'Inizia il ' + dayNumberToDate(cycle.startDay).getUTCDate() + '/' + (dayNumberToDate(cycle.startDay).getUTCMonth() + 1);
    } else {
      meta.textContent = 'Oggi: ' + today.phase.name + ', giorno ' + today.dayInPhase + ' di ' + today.total;
    }
    info.appendChild(meta);
    if (today !== null && hasCycleWaited(cycle)) {
      const waited = document.createElement('p');
      waited.className = 'product__meta';
      waited.textContent = 'Ieri non hai segnato niente di questa fase, quindi il ciclo ti ha aspettato.';
      info.appendChild(waited);
    }
    item.appendChild(info);

    // Se hai fatto la fase ma ti sei scordata di segnarla (o il contrario) lo sistemi qui
    if (today !== null) {
      [['-1', '‹ Giorno prima'], ['1', 'Giorno dopo ›']].forEach(function (step) {
        const move = document.createElement('button');
        move.type = 'button';
        move.className = 'small-button';
        move.dataset.moveCycle = cycle.id;
        move.dataset.step = step[0];
        move.textContent = step[1];
        item.appendChild(move);
      });
    }

    const restart = document.createElement('button');
    restart.type = 'button';
    restart.className = 'small-button';
    restart.dataset.restartCycle = cycle.id;
    restart.textContent = 'Ricomincia da oggi';
    item.appendChild(restart);

    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'small-button';
    edit.dataset.editCycle = cycle.id;
    edit.textContent = 'Modifica';
    item.appendChild(edit);

    myCyclesList.appendChild(item);
  });
}

function refreshAfterCycleChange() {
  refreshRollingFromLog();
  writeJson('care2-products', products);
  saveCycles();
  renderAll();
  checkReminders();
}

myCyclesList.addEventListener('click', function (event) {
  const editButton = event.target.closest('[data-edit-cycle]');
  if (editButton) { openCycleDialog(editButton.dataset.editCycle); return; }
  const restartButton = event.target.closest('[data-restart-cycle]');
  if (restartButton) {
    const cycle = cycles.find(function (c) { return c.id === restartButton.dataset.restartCycle; });
    if (cycle) { cycle.startDay = getTodayNumber(); delete cycle.anchor; refreshAfterCycleChange(); }
  }
  const moveButton = event.target.closest('[data-move-cycle]');
  if (moveButton) {
    const cycle = cycles.find(function (c) { return c.id === moveButton.dataset.moveCycle; });
    if (cycle) {
      const length = getCycleLength(cycle), today = getTodayNumber();
      cycle.anchor = { day: today, pos: (getCyclePosition(cycle, today) + Number(moveButton.dataset.step) + length) % length };
      refreshAfterCycleChange();
    }
  }
});
addCycleButton.addEventListener('click', function () { openCycleDialog(''); });

/* --- Finestra del ciclo --- */
function createDraftPhase(name, days, color) {
  idCounter = idCounter + 1;
  return { id: 'f' + Date.now() + 'x' + idCounter, name: name, days: days, color: color, productIds: [] };
}

function openCycleDialog(cycleId) {
  const cycle = cycles.find(function (c) { return c.id === cycleId; });

  editingCycleId = cycle === undefined ? '' : cycle.id;
  cycleTitle.textContent = cycle === undefined ? 'Nuovo ciclo' : 'Modifica ciclo';
  cycleHint.textContent = 'Scrivi quello che ti ha indicato la dermatologa. I prodotti scelti in una fase si usano solo nei giorni di quella fase. Se un giorno non segni niente, il ciclo ti aspetta.';
  resetDeleteButton(cycleDelete);
  cycleDelete.hidden = cycle === undefined;

  if (cycle === undefined) {
    cycleName.value = '';
    cycleStart.value = dayNumberToInputValue(getTodayNumber());
    draftPhases = [
      createDraftPhase('Esfoliazione', 5, 'rose'),
      createDraftPhase('Riparazione', 2, 'green'),
      createDraftPhase('Pausa', 3, 'gray')
    ];
  } else {
    cycleName.value = cycle.name;
    cycleStart.value = dayNumberToInputValue(cycle.startDay);
    draftPhases = cycle.phases.map(function (phase) {
      return Object.assign({}, phase, { productIds: phase.productIds.slice() });
    });
  }

  renderDraftPhases();
  cycleDialog.showModal();
  cycleName.focus();
}

function renderDraftPhases() {
  cyclePhases.innerHTML = '';
  // Solo i prodotti "normali": quelli "quando capita" non hanno un giorno fisso
  const choosable = products.filter(function (product) {
    return getType(product.type).freq !== 'asNeeded';
  });

  draftPhases.forEach(function (phase, index) {
    const box = document.createElement('div');
    box.className = 'phase-edit phase--' + phase.color;
    box.dataset.index = String(index);

    const top = document.createElement('div');
    top.className = 'phase-edit__top';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'field__input';
    nameInput.maxLength = 30;
    nameInput.value = phase.name;
    nameInput.dataset.field = 'name';
    nameInput.setAttribute('aria-label', 'Nome della fase');
    top.appendChild(nameInput);

    const daysInput = document.createElement('input');
    daysInput.type = 'number';
    daysInput.className = 'field__input phase-days-input';
    daysInput.min = '1';
    daysInput.max = '60';
    daysInput.value = String(phase.days);
    daysInput.dataset.field = 'days';
    daysInput.setAttribute('aria-label', 'Quanti giorni dura la fase');
    top.appendChild(daysInput);

    const unit = document.createElement('span');
    unit.className = 'phase-edit__unit';
    unit.textContent = 'giorni';
    top.appendChild(unit);
    box.appendChild(top);

    const swatches = document.createElement('div');
    swatches.className = 'phase-swatches';
    phaseColors.forEach(function (color) {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = 'phase-swatch phase--' + color.id;
      swatch.classList.toggle('is-selected', color.id === phase.color);
      swatch.dataset.color = color.id;
      swatch.setAttribute('aria-label', 'Colore ' + color.name);
      swatches.appendChild(swatch);
    });
    box.appendChild(swatches);

    if (choosable.length === 0) {
      const none = document.createElement('p');
      none.className = 'product__meta';
      none.textContent = 'Aggiungi prima dei prodotti, poi potrai sceglierli qui.';
      box.appendChild(none);
    }
    choosable.forEach(function (product) {
      const label = document.createElement('label');
      label.className = 'pick';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.dataset.productId = product.id;
      checkbox.checked = phase.productIds.includes(product.id);
      label.appendChild(checkbox);
      label.appendChild(document.createTextNode(product.name));
      box.appendChild(label);
    });

    const tools = document.createElement('div');
    tools.className = 'phase-edit__tools';
    tools.appendChild(createActionButton('↑', 'phase-up'));
    tools.appendChild(createActionButton('↓', 'phase-down'));
    tools.appendChild(createActionButton('Togli fase', 'phase-remove'));
    box.appendChild(tools);

    cyclePhases.appendChild(box);
  });
}

// Quello che è scritto nella finestra torna nelle fasi "bozza"
function readPhaseInputs() {
  cyclePhases.querySelectorAll('.phase-edit').forEach(function (box) {
    const phase = draftPhases[Number(box.dataset.index)];
    phase.name = box.querySelector('[data-field=name]').value;
    phase.days = Math.min(60, Math.max(1, Math.round(Number(box.querySelector('[data-field=days]').value) || 1)));
    phase.productIds = [];
    box.querySelectorAll('input[type=checkbox]').forEach(function (checkbox) {
      if (checkbox.checked) { phase.productIds.push(checkbox.dataset.productId); }
    });
  });
}

cyclePhases.addEventListener('click', function (event) {
  const box = event.target.closest('.phase-edit');
  if (!box) { return; }
  const index = Number(box.dataset.index);
  const swatch = event.target.closest('[data-color]');
  const action = event.target.closest('[data-action]');
  if (!swatch && !action) { return; }

  readPhaseInputs();
  if (swatch) {
    draftPhases[index].color = swatch.dataset.color;
  } else if (action.dataset.action === 'phase-remove') {
    if (draftPhases.length > 1) { draftPhases.splice(index, 1); }
  } else if (action.dataset.action === 'phase-up' && index > 0) {
    draftPhases.splice(index - 1, 0, draftPhases.splice(index, 1)[0]);
  } else if (action.dataset.action === 'phase-down' && index < draftPhases.length - 1) {
    draftPhases.splice(index + 1, 0, draftPhases.splice(index, 1)[0]);
  }
  renderDraftPhases();
});

document.querySelector('#cycle-add-phase').addEventListener('click', function () {
  readPhaseInputs();
  if (draftPhases.length < 8) {
    draftPhases.push(createDraftPhase('Nuova fase', 3, 'blue'));
    renderDraftPhases();
  }
});

cycleForm.addEventListener('submit', function (event) {
  event.preventDefault();
  readPhaseInputs();

  const name = cycleName.value.trim();
  if (name === '' || cycleStart.value === '') { return; }
  draftPhases.forEach(function (phase) {
    phase.name = phase.name.trim() === '' ? 'Fase' : phase.name.trim();
  });

  const values = {
    name: name,
    startDay: inputValueToDayNumber(cycleStart.value),
    phases: draftPhases.map(function (phase) { return Object.assign({}, phase); })
  };

  const existing = cycles.find(function (c) { return c.id === editingCycleId; });
  const today = getTodayNumber();
  let anchor;
  // Data d'inizio cambiata (o ciclo nuovo) nel passato: oggi sei dove dice il calendario
  if (values.startDay < today) { anchor = { day: today, pos: (today - values.startDay) % getCycleLength(values) }; }
  if (existing !== undefined) {
    // Stessa data d'inizio: resti alla fase e al giorno in cui eri
    const before = getCyclePhaseOn(existing, today);
    const index = before === null ? -1 : values.phases.findIndex(function (phase) { return phase.id === before.phase.id; });
    if (values.startDay === existing.startDay && index >= 0) {
      const daysBefore = values.phases.slice(0, index).reduce(function (sum, phase) { return sum + phase.days; }, 0);
      anchor = { day: today, pos: daysBefore + Math.min(before.dayInPhase, values.phases[index].days) - 1 };
    }
    delete existing.anchor;
    Object.assign(existing, values, anchor === undefined ? {} : { anchor: anchor });
  } else {
    idCounter = idCounter + 1;
    cycles.push(Object.assign({ id: 'c' + Date.now() + 'x' + idCounter }, values, anchor === undefined ? {} : { anchor: anchor }));
  }

  cycleDialog.close();
  refreshAfterCycleChange();
});

// Elimina in due passaggi: il primo tocco chiede conferma
cycleDelete.addEventListener('click', function () {
  if (!cycleDelete.classList.contains('is-armed')) {
    cycleDelete.classList.add('is-armed');
    cycleDelete.textContent = 'Confermi? Tocca ancora';
    return;
  }
  cycles = cycles.filter(function (c) { return c.id !== editingCycleId; });
  cycleDialog.close();
  refreshAfterCycleChange();
});
document.querySelector('#cycle-cancel').addEventListener('click', function () { cycleDialog.close(); });
