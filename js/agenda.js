/* === DISEGNO: AGENDA === */
// Crea il riquadro con l'icona del tipo di prodotto
function createIconBox(icon, color) {
  const box = document.createElement('div');
  box.className = 'product__icon product__icon--' + color;

  box.innerHTML = iconSvg(icon);
  return box;
}

// Crea la card di una voce dell'agenda (la spunta c'è solo per oggi)
function createAgendaCard(item, isToday, isDone) {
  const card = document.createElement('li');
  card.className = 'product';
  card.classList.toggle('is-done', isDone);

  // Prodotto di un ciclo: bordo del colore della fase
  if (item.phase) {
    card.classList.add('product--phase', 'phase--' + item.phase.phase.color);
  }

  if (isToday) {
    const label = document.createElement('label');
    label.className = 'check';
    label.innerHTML = `
      <input type="checkbox" class="check__input" aria-label="Segna come fatto">
      <span class="check__circle"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg></span>
    `;

    const checkbox = label.querySelector('.check__input');
    checkbox.checked = isDone;
    checkbox.dataset.itemId = item.id;
    card.appendChild(label);
  }

  card.appendChild(createIconBox(item.type.icon, item.type.color));

  const info = document.createElement('div');
  info.className = 'product__info';

  const name = document.createElement('p');
  name.className = 'product__name';
  name.textContent = item.name;

  const meta = document.createElement('p');
  meta.className = 'product__meta';
  meta.textContent = item.time + ' · ' + item.type.name;
  if (item.phase) {
    meta.textContent = meta.textContent + ' · ' + item.phase.phase.name;
  }
  if (item.lateSince > 0) {
    meta.textContent = meta.textContent + ' · in ritardo da ' + formatDayNumber(item.lateSince);
  }

  info.appendChild(name);
  info.appendChild(meta);

  // Avviso se nello stesso giorno c'è un prodotto che non va usato insieme
  if (item.warnWith.length > 0) {
    const warning = document.createElement('p');
    warning.className = 'product__meta product__meta--warn';
    warning.textContent = 'Meglio non insieme a ' + item.warnWith.join(', ');
    info.appendChild(warning);
  }

  card.appendChild(info);

  return card;
}

// La testata di un giorno futuro: data, cosa c'è di diverso dal solito e le icone dei prodotti
function createDaySummary(offset, date, items) {
  const summary = document.createElement('summary');
  const info = getCyclePhasesForDay(getDayNumber(date))[0];
  const seen = [];
  const all = items.filter(function (item) {
    if (seen.includes(item.productId)) { return false; }
    seen.push(item.productId);
    return true;
  });
  const extra = all.filter(function (item) { return getEffectiveKind(getProductById(item.productId)) !== 'daily'; });
  // Prima le icone delle cose particolari, poi quelle di tutti i giorni
  const icons = extra.concat(all.filter(function (item) { return !extra.includes(item); }));

  summary.innerHTML = '<span class="day-tile"><b></b><i></i></span><span class="day-info"><h3 class="agenda__title"></h3><p class="product__meta"></p><span class="day-icons" aria-hidden="true"></span></span>';
  if (info) { summary.querySelector('.day-tile').classList.add('phase--' + info.phase.color, 'has-phase'); }
  summary.querySelector('b').textContent = date.getDate();
  summary.querySelector('i').textContent = shortDayNames[getWeekdayIndex(date)];
  summary.querySelector('h3').textContent = offset === 1 ? 'Domani' : weekdayNames[date.getDay()];
  summary.querySelector('p').textContent = extra.length === 0 ? 'La routine di sempre' : extra.map(function (item) { return item.name; }).join(', ');
  const box = summary.querySelector('.day-icons');
  icons.slice(0, 6).forEach(function (item) { box.appendChild(createIconBox(item.type.icon, item.type.color)); });
  if (icons.length > 6) { box.insertAdjacentHTML('beforeend', '<em>+' + (icons.length - 6) + '</em>'); }
  return summary;
}

// Una riga da toccare con icona, titolo e spiegazione (al posto dei vecchi link sottolineati)
function createActionRow(action, icon, title, text) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action-row';
  button.dataset.action = action;
  button.innerHTML = '<span class="product__icon product__icon--gold">' + iconSvg(icon) + '</span><span class="action-row__text"><strong></strong><span></span></span>';
  button.querySelector('strong').textContent = title;
  button.querySelector('.action-row__text span').textContent = text;
  return button;
}

// Disegna i prossimi 7 giorni: ogni giorno con solo le cose previste
function renderAgenda(week) {
  // Ricordo quali giorni avevi aperto, per non richiuderli a ogni modifica
  const openDays = Array.from(agendaView.querySelectorAll('details.agenda__day[open]')).map(function (box) { return box.dataset.day; });
  agendaView.innerHTML = '';

  // Prima volta: nessun prodotto, spieghiamo come iniziare
  if (products.length === 0) {
    const welcome = document.createElement('div');
    welcome.className = 'empty-message';
    welcome.innerHTML = `
      <svg class="ico" aria-hidden="true"><use href="#i-spa"/></svg>
      <strong>La tua routine parte da qui</strong>
      Nella scheda Prodotti aggiungi quelli che usi e scelgo io quando usarli. Ti avviso con una notifica all'orario giusto.
    `;
    agendaView.appendChild(welcome);
    return;
  }

  // Scorciatoia per correggere ieri (per esempio se hai fatto la routine dopo mezzanotte)
  const yesterdayButton = isAfterMidnight() ? createActionRow('edit-yesterday', 'edit', 'È passata mezzanotte', 'Hai appena fatto la routine di ieri sera? Segnala qui') : createActionRow('edit-yesterday', 'edit', 'Dimenticato qualcosa ieri?', 'Tocca per segnarlo adesso');
  if (isAfterMidnight()) { agendaView.appendChild(yesterdayButton); }   // a quest'ora sta in cima

  for (let offset = 0; offset < 7; offset++) {
    const date = getDateWithOffset(offset);
    const dateKey = getDateKey(date);
    const items = getItemsForDate(date, week);

    // Oggi si vede tutto; i giorni dopo sono una riga che si apre
    const isClosed = offset > 0 && items.length > 0;
    const section = document.createElement(isClosed ? 'details' : 'div');
    section.className = isClosed ? 'agenda__day agenda__day--next' : 'agenda__day';
    section.dataset.day = dateKey;
    if (isClosed) { section.open = openDays.includes(dateKey); }

    const title = document.createElement('h3');
    title.className = 'agenda__title';
    title.classList.toggle('agenda__title--today', offset === 0);
    title.textContent = getDayLabel(offset, date);
    if (isClosed) {
      const summary = createDaySummary(offset, date, items);
      section.appendChild(summary);
    } else {
      section.appendChild(title);
    }
    if (offset === 0) {
      // Un consiglio solo alla volta, e solo se riguarda oggi
      const tip = checkRoutine().find(function (item) { return item.today && !item.accepted; });
      if (tip !== undefined) { section.appendChild(createTip(tip)); }
    }
    if (!isClosed) { appendPhaseChips(section, getDayNumber(date)); }   // fase del ciclo di quel giorno

    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty-day';
      empty.textContent = 'Niente in programma.';
      section.appendChild(empty);
    } else {
      [['morning', 'light_mode', 'Mattina'], ['evening', 'bedtime', 'Sera']].forEach(function (part) {
        const partItems = items.filter(function (item) { return item.moment === part[0]; });
        if (partItems.length === 0) { return; }
        const heading = document.createElement('h4');
        heading.className = 'moment';
        heading.innerHTML = iconSvg(part[1]) + part[2];
        section.appendChild(heading);
        const list = document.createElement('ul');
        list.className = 'checklist__list';
        partItems.forEach(function (item) {
          list.appendChild(createAgendaCard(item, offset === 0, isItemDone(dateKey, item.id)));
        });
        section.appendChild(list);
      });
    }

    agendaView.appendChild(section);
    if (offset === 0 && !isAfterMidnight()) { agendaView.appendChild(yesterdayButton); }   // subito sotto la giornata di oggi
  }
}

/* === PROGRESSO (solo oggi) === */
// Conta le voci di oggi già fatte e aggiorna contatore, percentuale e barre
function updateProgress(week) {
  const today = new Date();
  const items = getItemsForDate(today, week);
  const dateKey = getDateKey(today);
  let doneCount = 0;

  items.forEach(function (item) {
    if (isItemDone(dateKey, item.id)) {
      doneCount = doneCount + 1;
    }
  });

  const total = items.length;
  let percent = 0;
  if (total > 0) {
    percent = Math.round((doneCount / total) * 100);
  }

  dayNameText.textContent = weekdayNames[today.getDay()] + ' ' + today.getDate() + ' ' + monthNames[today.getMonth()];

  if (total === 0) {
    counterText.textContent = 'Giornata libera';
    percentText.textContent = '–';
  } else {
    counterText.textContent = doneCount + ' / ' + total + ' fatti';
    percentText.textContent = percent + '%';
  }

  renderScene(items.map(function (item) { return isItemDone(dateKey, item.id); }));
}

/* === LA SCENA: finestra, candele e gattino === */
// lights = una voce per ogni candela: true = accesa (cosa fatta)
function renderScene(lights) {
  const total = lights.length;
  const doneCount = lights.filter(Boolean).length;
  const hour = new Date().getHours();
  const isDay = hour >= 7 && hour < 18;
  const heights = [46, 30, 54, 38, 48, 26, 42];
  const waxes = ['var(--wax-3)', 'var(--wax-2)', 'var(--wax-1)'];

  // Se la scena c'è già e le candele sono le stesse, cambio solo quelle accese (così la fiamma si anima)
  const sceneKey = total + '|' + isDay;
  if (scene.dataset.key !== sceneKey) {
    scene.dataset.key = sceneKey;
    const step = Math.min(24, 172 / Math.max(total, 1));
    const width = Math.min(16, step - 4);
    const startX = 184 - (step * total - (step - width)) / 2;
    let candles = '';
    for (let i = 0; i < total; i++) {
      const x = startX + i * step;
      const h = heights[i % heights.length];
      const y = 112 - h;
      const c = x + width / 2;
      candles += '<g class="candle"><circle class="halo" cx="' + c + '" cy="' + (y - 10) + '" r="26" fill="url(#halo)"/>' +
        '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + h + '" rx="' + Math.min(4, width / 3) + '" fill="' + waxes[i % 3] + '"/>' +
        '<path d="M' + x + ' ' + (y + 3) + 'h' + width + 'v5q-' + width * .15 + ' 5-' + width * .3 + ' 0t-' + width * .35 + ' 3t-' + width * .35 + '-4z" fill="#fff" opacity=".28"/>' +
        '<rect x="' + (x + width * .68) + '" y="' + y + '" width="' + width * .32 + '" height="' + h + '" rx="3" fill="#000" opacity=".12"/>' +
        '<path d="M' + c + ' ' + y + 'v-5" stroke="#2a1520" stroke-width="1.6"/>' +
        '<g class="flame"><path d="M' + c + ' ' + (y - 20) + 'c5 7 5.5 10 5.5 12.500a5.500 5.500 0 0 1-11 0c0-2.500 .5-5.500 5.500-12.500z" fill="#ffb13d"/><path d="M' + c + ' ' + (y - 12) + 'c2.500 3.500 2.700 5 2.700 6a2.700 2.700 0 0 1-5.400 0c0-1 .2-2.500 2.700-6z" fill="#fff3b8"/></g></g>';
    }
    scene.innerHTML = '<defs><radialGradient id="halo"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (isDay ? '#8ec9ee' : '#1c1440') + '"/><stop offset="1" stop-color="' + (isDay ? '#fbe6c8' : '#5b3a7e') + '"/></linearGradient><clipPath id="arch"><path d="M20 98V52C20 32 34 22 48 12C62 22 76 32 76 52V98Z"/></clipPath></defs>' +
      '<g clip-path="url(#arch)"><rect x="18" y="8" width="60" height="92" fill="url(#sky)"/>' +
      (isDay ? '<circle cx="56" cy="46" r="10" fill="#fff4c4"/><path d="M18 78q14-12 30-3t30-5v32H18z" fill="#fff" opacity=".55"/>'
             : '<path d="M60 33a12 12 0 1 0 6 19a10 10 0 0 1-6-19z" fill="#f7e7ad"/><g fill="#fff"><circle cx="33" cy="40" r="1.300"/><circle cx="42" cy="70" r="1"/><circle cx="66" cy="74" r="1.300"/><circle cx="30" cy="62" r=".9"/></g>') + '</g>' +
      '<path d="M20 98V52C20 32 34 22 48 12C62 22 76 32 76 52V98Z M48 12V98 M20 58H76" fill="none" stroke="var(--shelf)" stroke-width="4"/>' +
      '<path class="cat-tail" d="M326 108c14 2 20 8 17 19c-1 4-7 4-7 0c1-6-3-8-12-8z" fill="#17121c"/>' +
      '<path d="M284 112c-4-22 2-36 14-41h10c15 6 25 22 24 41z" fill="#17121c"/><path d="M278 54l0-20l13 9h14l13-9v20c0 13-8 21-20 21s-20-8-20-21z" fill="#17121c"/><path d="M282 42v-3l5 4zM314 42v-3l-5 4z" fill="#d9899b"/>' +
      '<g class="cat-face"></g><path d="M296 63h4l-2 2.500z" fill="#d9899b"/><path d="M298 66q-3 4-6 1.500M298 66q3 4 6 1.500" stroke="#a89bb5" stroke-width="1.200" fill="none" stroke-linecap="round"/>' +
      '<path d="M272 58l9 2M272 64l9-1M324 58l-9 2M324 64l-9-1" stroke="#a89bb5" stroke-width="1" stroke-linecap="round"/>' +
      '<rect x="0" y="112" width="360" height="8" fill="var(--shelf)"/><rect x="0" y="120" width="360" height="14" fill="#000" opacity=".16"/><g class="candles">' + candles + '</g><g class="cat-hearts"></g>';
  }
  scene.querySelectorAll('.candle').forEach(function (candle, index) { candle.classList.toggle('lit', lights[index]); });
  // Il gattino dorme finché non inizi, poi apre gli occhi; quando hai finito arrivano i cuoricini
  const awake = doneCount > 0 || total === 0;
  scene.querySelector('.cat-face').innerHTML = awake
    ? '<g fill="#f4c430"><ellipse cx="289" cy="54" rx="5" ry="5.500"/><ellipse cx="307" cy="54" rx="5" ry="5.500"/></g><g fill="#17121c"><ellipse cx="289" cy="54" rx="1.600" ry="4.500"/><ellipse cx="307" cy="54" rx="1.600" ry="4.500"/></g><circle cx="291" cy="52" r="1.100" fill="#fff"/><circle cx="309" cy="52" r="1.100" fill="#fff"/>'
    : '<path d="M284 54q5 4 10 0M302 54q5 4 10 0" stroke="#f4c430" stroke-width="2" fill="none" stroke-linecap="round"/>';
  const heart = function (x, y, k) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + k + ')" d="M0 3C-5-4-13 1-9 8L0 16L9 8C13 1 5-4 0 3Z" fill="var(--accent)"/>'; };
  scene.querySelector('.cat-hearts').innerHTML = total > 0 && doneCount === total ? heart(334, 34, .8) + heart(348, 18, .55) + heart(322, 14, .45) : '';
}

/* === SCHEDE AGENDA / STORICO === */
function handleTabClick(event) {
  const clickedTab = event.currentTarget;
  const view = clickedTab.dataset.view;

  tabButtons.forEach(function (tab) {
    const isActive = tab === clickedTab;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  agendaView.hidden = view !== 'agenda';
  calendarView.hidden = view !== 'calendar';
  historyView.hidden = view !== 'history';
  productsView.hidden = view !== 'products';
}

tabButtons.forEach(function (tab) {
  tab.addEventListener('click', handleTabClick);
});

/* === SPUNTE NELL'AGENDA (solo oggi) === */
// Un solo "ascoltatore" per tutta l'agenda: capisce cosa è cambiato guardando event.target
agendaView.addEventListener('click', function (event) {
  if (event.target.closest('[data-action="edit-yesterday"]') !== null) { openYesterdayEdit(); }
});

function handleAgendaChange(event) {
  const target = event.target;

  if (!target.classList.contains('check__input')) {
    return;
  }
  if (isScreenOld()) { return; }

  const week = planWeek();
  const today = new Date();
  const item = getItemsForDate(today, week).find(function (candidate) {
    return candidate.id === target.dataset.itemId;
  });

  if (item === undefined) {
    return;
  }

  setItemDone(getDateKey(today), item, target.checked);

  // Prodotto "1 volta a settimana": la settimana riparte da oggi, qualunque giorno fosse previsto
  const product = getProductById(item.productId);
  if (getEffectiveKind(product) === 'rolling') {
    applyRollingDone(product, target.checked);
    renderAll();
    return;
  }

  target.closest('.product').classList.toggle('is-done', target.checked);

  updateProgress(week);
  renderHistory();
  renderCalendar();
  updateNextReminder(week);
}

agendaView.addEventListener('change', handleAgendaChange);
