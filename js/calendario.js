/* === DISEGNO: CALENDARIO === */
// Giorno scelto (numero di giorni) e primo giorno del mese mostrato
let calendarSelected = getTodayNumber();
let calendarMonthStart = getTodayNumber();
let calendarEditing = false;   // true = stai correggendo un giorno passato

// Tutte le voci che si possono segnare in un giorno passato (anche quelle che non erano in programma)
function getAllItemsForDay(dayNumber) {
  const items = [];

  products.forEach(function (product) {
    if (dayNumber < product.createdOn) {
      return; // il prodotto non esisteva ancora in quel giorno
    }
    const type = getType(product.type);

    getMoments(type).forEach(function (moment) {
      items.push({
        id: product.id + '_' + moment,
        productId: product.id,
        name: product.name,
        type: type,
        moment: moment,
        time: product.times[moment],
        lateSince: 0,
        warnWith: []
      });
    });
  });

  return items.sort(sortByTime);
}

// Pulsante piccolo con un'azione (usato per "Modifica" e "Finito")
function createActionButton(text, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'small-button small-button--spaced';
  button.dataset.action = action;
  button.textContent = text;
  return button;
}

// Giorno passato in modifica: tutte le voci con la spunta, per aggiungere o togliere
function renderCalendarEditList() {
  const dateKey = getDateKeyFromDayNumber(calendarSelected);
  const items = getAllItemsForDay(calendarSelected);

  const hint = document.createElement('p');
  hint.className = 'group-note';
  hint.textContent = 'Tocca il cerchio per segnare (o togliere) quello che hai fatto in questo giorno.';
  calendarDetail.appendChild(hint);

  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-day';
    empty.textContent = 'Non c\'erano prodotti in questo giorno.';
    calendarDetail.appendChild(empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'checklist__list';
  items.forEach(function (item) {
    list.appendChild(createAgendaCard(item, true, isItemDone(dateKey, item.id)));
  });
  calendarDetail.appendChild(list);
}

// Voci da mostrare in un giorno: nel passato quello che hai segnato, da oggi in poi quello previsto
function getCalendarEntries(dayNumber, week) {
  const todayNumber = getTodayNumber();
  const date = dayNumberToDate(dayNumber);
  date.setTime(date.getTime() + date.getTimezoneOffset() * 60000); // stessa data nel fuso locale
  const dateKey = getDateKey(date);

  if (dayNumber < todayNumber) {
    return (doneLog[dateKey] || []).slice().sort(sortByTime);
  }
  return getItemsForDate(date, week);
}

function renderCalendar() {
  const week = planWeek();
  const todayNumber = getTodayNumber();

  // Primo giorno del mese mostrato (uso UTC come nel resto dei numeri-giorno)
  const first = dayNumberToDate(calendarMonthStart);
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth();
  const firstNumber = Math.floor(Date.UTC(year, month, 1) / 86400000);
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const startOffset = getWeekdayIndexFromDayNumber(firstNumber); // 0 = lunedì

  calendarMonth.textContent = monthNames[month] + ' ' + year;
  calendarGrid.innerHTML = '';

  shortDayNames.forEach(function (name) {
    const head = document.createElement('div');
    head.className = 'calendar__dow';
    head.textContent = name;
    calendarGrid.appendChild(head);
  });

  for (let i = 0; i < startOffset; i++) {
    const empty = document.createElement('div');
    empty.className = 'calendar__day calendar__day--empty';
    calendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dayNumber = firstNumber + day - 1;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar__day';
    button.dataset.day = String(dayNumber);
    button.classList.toggle('calendar__day--today', dayNumber === todayNumber);
    button.classList.toggle('calendar__day--selected', dayNumber === calendarSelected);

    const number = document.createElement('span');
    number.textContent = String(day);
    const dot = document.createElement('span');
    dot.className = 'calendar__dot';
    if (getCalendarEntries(dayNumber, week).length === 0) {
      dot.classList.add('calendar__dot--none');
    }
    // Se il giorno è in una fase di un ciclo, il puntino ha il colore della fase (anche nei giorni di pausa)
    const phaseInfos = getCyclePhasesForDay(dayNumber);
    if (phaseInfos.length > 0) {
      dot.classList.add('phase--' + phaseInfos[0].phase.color);
    }

    button.appendChild(number);
    button.appendChild(dot);
    calendarGrid.appendChild(button);
  }

  renderCalendarDetail(week);
}

// Elenco in chiaro del giorno scelto
function renderCalendarDetail(week) {
  const todayNumber = getTodayNumber();
  const entries = getCalendarEntries(calendarSelected, week);

  calendarDetail.innerHTML = '';

  const title = document.createElement('h3');
  title.className = 'agenda__title';
  title.classList.toggle('agenda__title--today', calendarSelected === todayNumber);
  title.textContent = capitalize(formatDayNumber(calendarSelected));
  if (calendarSelected === todayNumber) { title.textContent = 'Oggi · ' + title.textContent; }
  calendarDetail.appendChild(title);
  appendPhaseChips(calendarDetail, calendarSelected);   // fase del ciclo di quel giorno

  // Giorno passato: puoi correggerlo (per esempio se hai fatto la routine dopo mezzanotte)
  if (calendarSelected < todayNumber) {
    calendarDetail.appendChild(createActionButton(calendarEditing ? 'Finito' : 'Modifica', 'toggle-edit'));
    if (calendarEditing) {
      renderCalendarEditList();
      return;
    }
  }

  if (entries.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-day';
    empty.textContent = calendarSelected < todayNumber ? 'Non hai segnato nulla in questo giorno.' : 'Niente in programma.';
    calendarDetail.appendChild(empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'checklist__list';

  entries.forEach(function (entry) {
    if (calendarSelected < todayNumber) {
      // Giorno passato: cosa hai segnato come fatto
      const card = document.createElement('li');
      card.className = 'product is-done';
      card.appendChild(createIconBox(entry.icon, entry.color));
      const info = document.createElement('div');
      info.className = 'product__info';
      const name = document.createElement('p');
      name.className = 'product__name';
      name.textContent = entry.name;
      const meta = document.createElement('p');
      meta.className = 'product__meta';
      meta.textContent = entry.time + ' · ' + entry.typeName;
      info.appendChild(name);
      info.appendChild(meta);
      card.appendChild(info);
      list.appendChild(card);
    } else {
      // Oggi o futuro: solo da leggere (le spunte si fanno nell'Agenda)
      const date = getDateWithOffset(calendarSelected - todayNumber);
      list.appendChild(createAgendaCard(entry, false, isItemDone(getDateKey(date), entry.id)));
    }
  });
  calendarDetail.appendChild(list);
}

function handleCalendarClick(event) {
  const dayButton = event.target.closest('.calendar__day[data-day]');
  if (dayButton === null) { return; }
  calendarSelected = Number(dayButton.dataset.day);
  calendarEditing = false;
  renderCalendar();
}

// "Modifica" / "Finito" nel dettaglio del giorno
function handleCalendarDetailClick(event) {
  if (event.target.closest('[data-action="toggle-edit"]') === null) { return; }
  calendarEditing = !calendarEditing;
  renderCalendar();
}

// Spunta in un giorno passato: aggiorna la cronologia di quel giorno
function handleCalendarDetailChange(event) {
  const target = event.target;
  if (!target.classList.contains('check__input')) { return; }

  const item = getAllItemsForDay(calendarSelected).find(function (candidate) {
    return candidate.id === target.dataset.itemId;
  });
  if (item === undefined) { return; }

  setItemDone(getDateKeyFromDayNumber(calendarSelected), item, target.checked);

  // Prodotto "1 volta a settimana": la settimana riparte dal giorno che hai corretto
  const product = getProductById(item.productId);
  if (getEffectiveKind(product) === 'rolling') {
    applyRollingDone(product, target.checked, calendarSelected);
  }
  renderAll();
}

// Dall'Agenda: salta alla correzione di ieri (utile se hai fatto la routine dopo mezzanotte)
function openYesterdayEdit() {
  calendarSelected = getTodayNumber() - 1;
  calendarMonthStart = calendarSelected;
  calendarEditing = true;
  renderCalendar();
  document.querySelector('#tab-calendar').click();
}

// Cambia mese: porta il "mese mostrato" al primo del mese precedente/successivo
function moveCalendarMonth(step) {
  const first = dayNumberToDate(calendarMonthStart);
  calendarMonthStart = Math.floor(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + step, 1) / 86400000);
  renderCalendar();
}

calendarGrid.addEventListener('click', handleCalendarClick);
calendarDetail.addEventListener('click', handleCalendarDetailClick);
calendarDetail.addEventListener('change', handleCalendarDetailChange);
document.querySelector('#calendar-prev').addEventListener('click', function () { moveCalendarMonth(-1); });
document.querySelector('#calendar-next').addEventListener('click', function () { moveCalendarMonth(1); });

/* === DISEGNO: STORICO === */
// Mostra gli ultimi 14 giorni in cui hai segnato qualcosa come fatto
function renderHistory() {
  historyView.innerHTML = '';
  let foundSomething = false;

  for (let offset = 0; offset >= -13; offset--) {
    const date = getDateWithOffset(offset);
    const entries = doneLog[getDateKey(date)];

    if (entries === undefined || entries.length === 0) {
      continue; // niente di fatto in quel giorno
    }

    foundSomething = true;

    const section = document.createElement('div');
    section.className = 'agenda__day';

    const title = document.createElement('h3');
    title.className = 'agenda__title';
    title.textContent = getDayLabel(offset, date);
    section.appendChild(title);

    const list = document.createElement('ul');
    list.className = 'checklist__list';

    const sorted = entries.slice().sort(sortByTime);
    sorted.forEach(function (entry) {
      const card = document.createElement('li');
      card.className = 'product is-done';
      card.appendChild(createIconBox(entry.icon, entry.color));

      const info = document.createElement('div');
      info.className = 'product__info';

      const name = document.createElement('p');
      name.className = 'product__name';
      name.textContent = entry.name;

      const meta = document.createElement('p');
      meta.className = 'product__meta';
      meta.textContent = entry.time + ' · ' + entry.typeName;

      info.appendChild(name);
      info.appendChild(meta);
      card.appendChild(info);

      card.insertAdjacentHTML('beforeend', iconSvg('check_circle', 'product__done-mark'));

      list.appendChild(card);
    });

    section.appendChild(list);
    historyView.appendChild(section);
  }

  if (!foundSomething) {
    const empty = document.createElement('div');
    empty.className = 'empty-message';
    empty.textContent = 'Qui vedrai quello che hai già fatto. Spunta le voci di oggi nell\'agenda per iniziare.';
    historyView.appendChild(empty);
  }
}
