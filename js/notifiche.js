/* === NOTIFICHE === */
// Mostra una notifica (passa dal service worker, così funziona anche su telefono)
// Il "tag" evita le notifiche doppie: stessa voce = una sola notifica
function showNotification(title, body, tag) {
  const options = { body: body, icon: 'icon-192.png', badge: 'icon-192.png' };
  if (tag !== undefined) { options.tag = tag; }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then(function (registration) {
      registration.showNotification(title, options);
    });
  } else {
    new Notification(title, options);
  }
}

// Aggiorna testo e stato del pulsante in base al permesso del browser
function updateNotifyButton() {
  notifyButton.hidden = 'Notification' in window && Notification.permission === 'granted';
  if (!('Notification' in window)) {
    notifyButton.textContent = 'Notifiche non supportate';
    notifyButton.disabled = true;
  } else if (Notification.permission === 'denied') {
    notifyButton.textContent = 'Bloccate: sbloccale dal lucchetto';
    notifyButton.disabled = true;
  }
}

// Al clic chiede il permesso al browser e manda una notifica di prova
function handleNotifyClick() {
  Notification.requestPermission().then(function (result) {
    updateNotifyButton();
    window.dispatchEvent(new Event('notify-granted'));
    if (result === 'granted') {
      showNotification('Bambocchan Care', 'Notifiche attivate! Ti avviserò all\'ora dei tuoi prodotti.');
    }
  });
}

notifyButton.addEventListener('click', handleNotifyClick);

// Ricorda le notifiche già inviate oggi, anche se ricarichi la pagina
function saveSent() {
  writeJson('care2-sent', { day: getDateKey(new Date()), ids: sentNotifications });
}

function loadSent() {
  const saved = readJson('care2-sent', { day: '', ids: [] });

  if (saved.day === getDateKey(new Date())) {
    sentNotifications = saved.ids;
  } else {
    sentNotifications = [];
  }
}

// Controlla se è l'ora di avvisare per qualche voce di oggi non ancora fatta
function checkReminders() {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return; // senza permesso non facciamo niente
  }

  const now = new Date();
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const dateKey = getDateKey(now);

  getItemsForDate(now, planWeek()).forEach(function (item) {
    const minutesLate = minutesNow - timeToMinutes(item.time);

    // Avvisiamo nei 2 minuti dopo l'orario (il browser a volte rallenta i timer)
    const isTimeToNotify = minutesLate >= 0 && minutesLate <= 2;
    const alreadySent = sentNotifications.includes(item.id);

    if (isTimeToNotify && !isItemDone(dateKey, item.id) && !alreadySent) {
      showNotification('È ora della tua routine ✨', item.name + ' (' + item.time + ')', item.id + '_' + dateKey);
      sentNotifications.push(item.id);
      saveSent();
    }
  });

  // Salute: stessi promemoria che prepara il cloud, mostrati qui se l'app è aperta
  const nowMs = Date.now();
  collectHealthReminders(nowMs - 2 * 60000).forEach(function (reminder) {
    if (reminder.at > nowMs || sentNotifications.includes(reminder.tag)) {
      return;
    }
    showNotification(reminder.title, reminder.body, reminder.tag);
    sentNotifications.push(reminder.tag);
    saveSent();
  });
}

// Riquadro in basso: il prossimo promemoria dei prossimi giorni
function updateNextReminder(week) {
  const now = new Date();
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  let text = 'Aggiungi un prodotto per ricevere i promemoria';
  let bestAt = Infinity;   // quando scatta il promemoria mostrato (serve a scegliere il più vicino)

  if (products.length > 0 || hasHealthData()) {
    text = 'Nessun promemoria nei prossimi giorni';
  }

  for (let offset = 0; offset < 7; offset++) {
    const date = getDateWithOffset(offset);
    const dateKey = getDateKey(date);

    const nextItem = getItemsForDate(date, week).find(function (item) {
      if (offset === 0) {
        // Oggi: solo le voci non ancora fatte e non ancora passate
        return !isItemDone(dateKey, item.id) && timeToMinutes(item.time) >= minutesNow;
      }
      return true;
    });

    if (nextItem !== undefined) {
      let dayText = weekdayNames[date.getDay()];
      if (offset === 0) { dayText = 'Oggi'; }
      if (offset === 1) { dayText = 'Domani'; }

      text = dayText + ' ore ' + nextItem.time + ' - ' + nextItem.name;
      bestAt = makeTimestamp(getTodayNumber() + offset, timeToMinutes(nextItem.time));
      break;
    }
  }

  // Salute: se una terapia o un appuntamento scatta prima, mostro quello
  collectHealthReminders(Date.now()).forEach(function (reminder) {
    if ((reminder.kind !== 'dose' && reminder.kind !== 'appointment') || reminder.at >= bestAt) {
      return;
    }

    const reminderDate = new Date(reminder.at);
    const diff = getDayNumber(reminderDate) - getTodayNumber();
    let dayText = weekdayNames[reminderDate.getDay()];
    if (diff === 0) { dayText = 'Oggi'; }
    if (diff === 1) { dayText = 'Domani'; }

    text = dayText + ' ore ' + minutesToTime(reminderDate.getHours() * 60 + reminderDate.getMinutes()) + ' - ' + reminder.label;
    bestAt = reminder.at;
  });

  nextReminderText.textContent = text;
}

// Ogni 20 secondi: controlla gli orari (e cambia giorno se è passata la mezzanotte)
function tick() {
  if (getDateKey(new Date()) !== renderedDayKey) {
    const yesterday = getTodayNumber() - 1;
    if (calendarSelected === yesterday && !calendarEditing) { calendarSelected = getTodayNumber(); }
    if (healthSelected === yesterday && !healthEditing) { healthSelected = getTodayNumber(); }
    loadSent();
    renderAll();
    checkVisit();
  }
  checkReminders();
  updateNextReminder(planWeek());
  updateSweetMessage();   // col passare delle ore una terapia può risultare "indietro"
}

// Riaprendo l'app dal giorno prima si vedrebbe ancora ieri per qualche secondo: aggiorno subito
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { tick(); } });

// true = sullo schermo c'è ancora il giorno prima: aggiorno, e quel tocco non conta
function isScreenOld() {
  if (getDateKey(new Date()) === renderedDayKey) { return false; }
  tick();
  return true;
}

// Dopo mezzanotte (fino alle 4) le cose segnate valgono già per il giorno nuovo: lo ricordo
function isAfterMidnight() { return new Date().getHours() < 4; }

// Legge profilo, prodotti e storico dalla memoria del dispositivo
function loadSavedData() {
  const savedProfile = readJson('care2-profile', {}) || {};
  profile = {
    needs: Array.isArray(savedProfile.needs) ? savedProfile.needs : [],
    theme: savedProfile.theme || 'rosa',
    avatar: savedProfile.avatar || '',
    photo: savedProfile.photo || ''
  };
  products = (readJson('care2-products', []) || []).filter(function (product) { return product && product.id; });
  products.forEach(function (product) {
    product.times = Object.assign({}, DEFAULT_TIMES, product.times);   // orari sempre presenti
  });
  doneLog = readJson('care2-log', {}) || {};
  health = normalizeHealth(readJson('care2-health', {}) || {});
  cycles = normalizeCycles(readJson('care2-cycles', []));
  refreshCycleAnchors();
}
