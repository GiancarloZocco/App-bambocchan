/* === DISEGNO: I MIEI PRODOTTI === */
let openProductId = '';   // il prodotto che stai modificando (uno alla volta)

function renderProductList(week) {
  myProductsList.innerHTML = '';

  if (products.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-message';
    empty.textContent = 'Nessun prodotto per ora. Tocca "+ Aggiungi prodotto" per iniziare!';
    myProductsList.appendChild(empty);
    return;
  }

  products.forEach(function (product) {
    const type = getType(product.type);

    const item = document.createElement('li');
    item.className = 'product';
    item.dataset.id = product.id;
    const isOpen = openProductId === product.id;
    item.classList.toggle('is-open', isOpen);

    item.appendChild(createIconBox(type.icon, type.color));

    const info = document.createElement('div');
    info.className = 'product__info';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'product__name name-input';
    nameInput.maxLength = 40;
    nameInput.value = product.name;
    nameInput.readOnly = !isOpen;
    if (!isOpen) { nameInput.tabIndex = -1; }
    nameInput.setAttribute('aria-label', 'Nome del prodotto');

    const meta = document.createElement('p');
    meta.className = 'product__meta';
    meta.textContent = (type.name.toLowerCase() === product.name.toLowerCase() ? '' : type.name + ' · ') + describeSchedule(product, week);

    info.appendChild(nameInput);
    info.appendChild(meta);

    // Orari dei promemoria (uno per momento della giornata)
    const moments = getMoments(type);
    if (moments.length > 0) {
      const times = document.createElement('div');
      times.className = 'times';

      moments.forEach(function (moment) {
        const label = document.createElement('label');
        label.appendChild(document.createTextNode(moment === 'morning' ? 'Mattina' : 'Sera'));

        const timeInput = document.createElement('input');
        timeInput.type = 'time';
        timeInput.className = 'time-input';
        timeInput.value = product.times[moment];
        timeInput.dataset.moment = moment;
        timeInput.setAttribute('aria-label', 'Orario ' + (moment === 'morning' ? 'della mattina' : 'della sera'));

        label.appendChild(timeInput);
        times.appendChild(label);
      });

      info.appendChild(times);
    }

    // Prodotti "1 volta a settimana": scegli tu il giorno della prossima volta
    if (getEffectiveKind(product) === 'rolling') {
      const rolling = document.createElement('div');
      rolling.className = 'times';

      const dateLabel = document.createElement('label');
      dateLabel.appendChild(document.createTextNode('Prossima volta'));

      const dateInput = document.createElement('input');
      dateInput.type = 'date';
      dateInput.className = 'next-input';
      dateInput.value = dayNumberToInputValue(getNextDue(product));
      dateInput.min = dayNumberToInputValue(getTodayNumber());
      dateInput.setAttribute('aria-label', 'Giorno della prossima volta');
      dateLabel.appendChild(dateInput);
      rolling.appendChild(dateLabel);

      const doneButton = document.createElement('button');
      doneButton.className = 'done-today-button';
      doneButton.type = 'button';
      if (product.lastDone === getTodayNumber()) {
        doneButton.textContent = 'Segnato oggi';
        doneButton.disabled = true;
      } else {
        doneButton.textContent = 'L\'ho fatto oggi';
      }
      rolling.appendChild(doneButton);

      info.appendChild(rolling);
    }

    item.appendChild(info);

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'icon-button edit-button';
    editButton.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    editButton.setAttribute('aria-label', (isOpen ? 'Chiudi ' : 'Modifica ') + product.name);
    editButton.innerHTML = iconSvg(isOpen ? 'check' : 'edit');
    item.appendChild(editButton);

    const deleteButton = document.createElement('button');
    deleteButton.className = 'delete-button';
    deleteButton.setAttribute('aria-label', 'Elimina prodotto');
    deleteButton.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-delete"/></svg>';
    item.appendChild(deleteButton);

    myProductsList.appendChild(item);
  });
}

// Ridisegna tutto
function renderAll() {
  const week = planWeek();

  renderedDayKey = getDateKey(new Date());
  renderAgenda(week);
  renderHistory();
  renderCalendar();
  renderCycleList();
  renderProductList(week);
  renderTips();
  updateProgress(week);
  renderHealth();
  renderPeriod();   // ciclo mestruale (js/mestruo.js)
  updateNextReminder(week);
}

/* === REGOLE DELL'APP === */
// Mette la prima lettera maiuscola ("mattina e sera" -> "Mattina e sera")
function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Nome di un bisogno a partire dal suo id ("grassa" -> "Pelle grassa")
function getNeedLabel(needId) {
  const found = needsOptions.find(function (need) {
    return need.id === needId;
  });
  return found.label.toLowerCase();
}

// Crea una riga di testo dentro la scheda di un tipo
function createRuleLine(text, extraClass) {
  const line = document.createElement('p');
  line.className = 'rules__line ' + extraClass;
  line.textContent = text;
  return line;
}

// Crea la scheda di un tipo di prodotto: quando, ogni quanto e con cosa non va usato
function createRuleItem(type) {
  const item = document.createElement('div');
  item.className = 'rules__item';

  const name = document.createElement('p');
  name.className = 'rules__name';
  name.textContent = type.name;
  item.appendChild(name);

  if (type.freq === 'asNeeded') {
    item.appendChild(createRuleLine('Nessun promemoria: lo usi quando serve.', ''));
    return item;
  }

  if (type.fixedDays) {
    item.appendChild(createRuleLine(capitalize(momentText(type)) + ', 1 volta a settimana: scegli tu il giorno.', ''));
    return item;
  }

  if (type.freq === 'daily') {
    item.appendChild(createRuleLine(capitalize(momentText(type)) + ', ogni giorno.', ''));
  } else {
    if (type.perWeek === 1) {
      item.appendChild(createRuleLine(capitalize(momentText(type)) + ', 1 volta a settimana: scegli tu il giorno.', ''));
    } else {
      item.appendChild(createRuleLine(capitalize(momentText(type)) + ', ' + type.perWeek + ' volte a settimana (di solito ' + dayNamesText(type.preferred) + ').', ''));
    }

    if (type.boost) {
      const needsText = type.boost.needs.map(getNeedLabel).join(' o ');
      item.appendChild(createRuleLine('Se hai ' + needsText + ': ' + type.boost.perWeek + ' volte (di solito ' + dayNamesText(type.boost.preferred) + ').', ''));
    }
  }

  if (type.avoid.length > 0) {
    const avoidNames = type.avoid.map(function (typeId) {
      return getType(typeId).name;
    });
    item.appendChild(createRuleLine('Non nello stesso giorno con: ' + avoidNames.join(', ') + '.', 'rules__line--avoid'));
  }

  return item;
}

// Disegna l'elenco completo, diviso in gruppi, partendo dai dati dei tipi di prodotto
function renderRules() {
  rulesBody.innerHTML = '';

  const note = document.createElement('p');
  note.className = 'rules__note';
  note.textContent = 'Sono regole generali pensate per questa app, non un consiglio dermatologico. Per retinolo e acidi controlla sempre l\'etichetta del tuo prodotto. Per i prodotti da 1 volta a settimana scegli tu il primo giorno e la settimana riparte da quando li segni. Per gli altri i giorni sono quelli di partenza: se due prodotti non vanno insieme, ne sposto uno.';
  rulesBody.appendChild(note);

  const groups = [
    { title: 'Ogni giorno', test: function (type) { return type.freq === 'daily'; } },
    { title: '1 volta a settimana (scegli tu il giorno)', test: function (type) { return type.fixedDays !== undefined || type.perWeek === 1; } },
    { title: '2 o più volte a settimana (scelgo io i giorni)', test: function (type) { return type.freq === 'weekly' && type.perWeek > 1; } },
    { title: 'Quando capita', test: function (type) { return type.freq === 'asNeeded'; } }
  ];

  groups.forEach(function (group) {
    const title = document.createElement('h3');
    title.className = 'rules__group';
    title.textContent = group.title;
    rulesBody.appendChild(title);

    productTypes.filter(group.test).forEach(function (type) {
      rulesBody.appendChild(createRuleItem(type));
    });
  });
}

/* === I MIEI PRODOTTI: RINOMINA, ORARI, ELIMINA === */
function handleProductListChange(event) {
  const target = event.target;
  const card = target.closest('.product');

  if (card === null || card.dataset.id === undefined) {
    return;
  }

  const product = getProductById(card.dataset.id);

  if (target.classList.contains('name-input')) {
    // Nome: se lo lasci vuoto rimette quello di prima
    const newNameValue = target.value.trim();

    if (newNameValue === '') {
      target.value = product.name;
      return;
    }

    product.name = newNameValue;
    saveProducts();
    const week = planWeek();
    renderCalendar();
    renderCycleList();
    renderAgenda(week);
    renderTips();
    updateNextReminder(week);
  } else if (target.classList.contains('time-input')) {
    // Orario: se lo lasci vuoto rimette quello di prima
    const moment = target.dataset.moment;

    if (target.value === '') {
      target.value = product.times[moment];
      return;
    }

    product.times[moment] = target.value;
    saveProducts();

    // Permette un nuovo avviso con la nuova ora
    sentNotifications = sentNotifications.filter(function (id) {
      return id !== product.id + '_' + moment;
    });
    saveSent();

    const week = planWeek();
    renderCalendar();
    renderCycleList();
    renderAgenda(week);
    renderTips();
    updateProgress(week);
    updateNextReminder(week);
    checkReminders();
  } else if (target.classList.contains('next-input')) {
    // Giorno della prossima volta: se è vuoto rimette quello di prima, se è passato usa oggi
    if (target.value === '') {
      target.value = dayNumberToInputValue(getNextDue(product));
      return;
    }

    product.nextDue = Math.max(inputValueToDayNumber(target.value), getTodayNumber());
    saveProducts();
    renderAll();
    checkReminders();
  }
}

// "L'ho fatto oggi": segna il prodotto come fatto oggi (anche se non era previsto) e riparte da oggi
function markDoneToday(product) {
  const type = getType(product.type);
  if (product.lastDone === getTodayNumber()) {
    return; // già segnato oggi
  }
  getMoments(type).forEach(function (moment) {
    setItemDone(getDateKey(new Date()), {
      id: product.id + '_' + moment,
      name: product.name,
      type: type,
      time: product.times[moment]
    }, true);
  });

applyRollingDone(product, true);
  renderAll();
}

// Ripristina il pulsante elimina com'era (cestino)
function resetDeleteButtons() {
  armedDeleteId = '';

  myProductsList.querySelectorAll('.delete-button').forEach(function (button) {
    button.classList.remove('is-armed');
    button.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-delete"/></svg>';
  });
}

// Elimina in due passaggi: il primo tocco chiede "Elimina?", il secondo elimina davvero
function handleProductListClick(event) {
  const doneButton = event.target.closest('.done-today-button');
  const deleteButton = event.target.closest('.delete-button');

  const editButton = event.target.closest('.edit-button');
  if (editButton !== null) {
    const id = editButton.closest('.product').dataset.id;
    openProductId = openProductId === id ? '' : id;
    renderProductList(planWeek());
    return;
  }

  if (doneButton !== null) {
    markDoneToday(getProductById(doneButton.closest('.product').dataset.id));
    return;
  }

  if (deleteButton === null) {
    return;
  }

  const productId = deleteButton.closest('.product').dataset.id;

  if (armedDeleteId === productId) {
    // Secondo tocco: elimina il prodotto (filter crea una nuova lista senza di lui)
    products = products.filter(function (item) {
      return item.id !== productId;
    });
    saveProducts();
    removeProductFromCycles(productId);   // se era in un ciclo, lo toglie anche da lì
    armedDeleteId = '';
    renderAll();
    return;
  }

  // Primo tocco: il pulsante diventa "Elimina?" per 3 secondi
  resetDeleteButtons();
  armedDeleteId = productId;
  deleteButton.classList.add('is-armed');
  deleteButton.textContent = 'Elimina?';

  setTimeout(function () {
    if (armedDeleteId === productId) {
      resetDeleteButtons();
    }
  }, 3000);
}

myProductsList.addEventListener('change', handleProductListChange);
myProductsList.addEventListener('click', handleProductListClick);

/* === NUOVO PRODOTTO === */
// Riempie il menu dei tipi di prodotto
function fillTypeSelect() {
  productTypes.forEach(function (type) {
    const option = document.createElement('option');
    option.value = type.id;
    option.textContent = type.name;
    newType.appendChild(option);
  });
}

// Riempie il menu del primo giorno: oggi e i 6 giorni successivi
function fillFirstDaySelect() {
  newFirst.innerHTML = '';

  for (let offset = 0; offset < 7; offset++) {
    const dayNumber = getTodayNumber() + offset;
    const option = document.createElement('option');
    option.value = String(dayNumber);

    let text = capitalize(formatDayNumber(dayNumber));
    if (offset === 0) { text = 'Oggi · ' + text; }
    if (offset === 1) { text = 'Domani · ' + text; }

    option.textContent = text;
    newFirst.appendChild(option);
  }
}

// Aggiorna il suggerimento e blocca la scelta della frequenza dove non serve
function updateNewHint() {
  const type = getType(newType.value);
  const lockedFreq = type.fixedDays !== undefined || type.freq === 'asNeeded';

  newFreq.disabled = lockedFreq;
  if (lockedFreq) {
    newFreq.value = 'auto';
  }

  const preview = { type: type.id, freq: newFreq.value };
  const isRolling = getEffectiveKind(preview) === 'rolling';

  // Il primo giorno si sceglie solo per i prodotti "1 volta a settimana"
  newFirstField.hidden = !isRolling;

  let hint = describePlan(preview);

  // Se nel giorno scelto c'è già un prodotto che non va usato insieme, ti avviso
  if (isRolling) {
    const chosenDate = getDateWithOffset(Number(newFirst.value) - getTodayNumber());
    const conflictNames = getItemsForDate(chosenDate, planWeek())
      .filter(function (item) {
        return typesConflict(type, item.type);
      })
      .map(function (item) {
        return item.name;
      });

    if (conflictNames.length > 0) {
      hint = hint + ' Attenzione: quel giorno hai già ' + conflictNames.join(', ') + ', che non va usato insieme.';
    }
  }

  // Con che cosa andrà d'accordo? Lo dico subito, guardando tipo e nome
  const clashes = products.map(function (product) {
    return { product: product, rule: getPairRule({ type: type.id, name: newName.value }, product) };
  }).filter(function (item) {
    // "Uno la mattina e uno la sera" non serve dirlo se è già così
    return item.rule !== undefined && (item.rule.apart === 'giorno' || getMoments(type).some(function (moment) { return getMoments(getType(item.product.type)).includes(moment); }));
  });
  newWarning.hidden = clashes.length === 0;
  newWarning.textContent = clashes.map(function (item) {
    return 'Con ' + item.product.name + ': ' + (item.rule.apart === 'giorno' ? 'in giorni diversi' : 'uno la mattina e uno la sera') + '.';
  }).join(' ') + (type.freq === 'weekly' ? ' I giorni li sistemo io dove posso.' : '');

  newHint.textContent = hint;
}

function openAddDialog() {
  addForm.reset();
  fillFirstDaySelect();
  updateNewHint();
  addDialog.showModal();
  newName.focus();
}

function handleAddSubmit(event) {
  event.preventDefault(); // evita che la pagina si ricarichi

  const name = newName.value.trim();
  if (name === '') {
    return; // niente prodotto senza nome
  }

  // Il primo giorno vale solo per i prodotti "1 volta a settimana"
  let firstDay;
  if (!newFirstField.hidden) {
    firstDay = Number(newFirst.value);
  }

  products.push(createProduct(newType.value, name, newFreq.value, firstDay));
  saveProducts();
  renderAll();
  checkReminders();
  addDialog.close();
}

newType.addEventListener('change', updateNewHint);
newName.addEventListener('input', updateNewHint);
newFreq.addEventListener('change', updateNewHint);
newFirst.addEventListener('change', updateNewHint);
addButton.addEventListener('click', openAddDialog);
addForm.addEventListener('submit', handleAddSubmit);
addCancel.addEventListener('click', function () {
  addDialog.close();
});
