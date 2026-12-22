/* === CHAT CON L'ASSISTENTE (solo skincare) === */
// Indirizzo del Worker di Cloudflare (lo stesso delle notifiche), senza "/" finale
const CHAT_URL = 'https://bambocchan-notifiche.giancarlo-zocco00.workers.dev';

const chatDialog = document.querySelector('#chat-dialog');
const chatForm = document.querySelector('#chat-form');
const chatLog = document.querySelector('#chat-log');
const chatInput = document.querySelector('#chat-input');
const chatSend = document.querySelector('#chat-send');
let chatMessages = [];      // la conversazione ({role: 'user' | 'model', text})
let chatBusy = false;

function addChatBubble(kind, text) {
  const bubble = document.createElement('p');
  bubble.className = 'chat-bubble chat-bubble--' + kind;
  bubble.textContent = text;

  // Le risposte di Axton hanno i loro ritratti accanto
  if (kind === 'bot') {
    const line = document.createElement('div');
    line.className = 'chat-line';
    // Axton e Nana insieme
    const avatar = document.createElement('span');
    avatar.className = 'chat-duo';
    avatar.innerHTML = '<img src="axton-chat.webp" alt=""><img src="nana-chat.webp" alt="">';
    line.appendChild(avatar);
    line.appendChild(bubble);
    chatLog.appendChild(line);
  } else {
    chatLog.appendChild(bubble);
  }
  chatLog.scrollTop = chatLog.scrollHeight;
}

// Riassunto della SOLA skincare che viene mandato all'assistente (la Salute non c'entra mai)
function buildChatContext() {
  const now = new Date();
  const week = planWeek();
  const dateKey = getDateKey(now);
  const doneIds = (doneLog[dateKey] || []).map(function (entry) { return entry.itemId; });
  const lines = [];

  lines.push('Data: ' + dayNumberToInputValue(getTodayNumber()));
  lines.push('Adesso: ' + now.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }) +
    ', ore ' + now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }));

  lines.push('Cosa è previsto OGGI (id | nome | quando | stato):');
  const items = getItemsForDate(now, week);
  if (items.length === 0) { lines.push('- niente in programma'); }
  items.forEach(function (item) {
    let text = '- ' + item.id + ' | ' + item.name + ' | ' + item.time;
    if (item.phase) { text += ' | fase ' + item.phase.phase.name; }
    text += ' | ' + (doneIds.includes(item.id) ? 'FATTO' : 'DA FARE');
    if (item.lateSince > 0) { text += ' (in ritardo)'; }
    lines.push(text);
  });

  // I prossimi giorni (solo da leggere): così può dire quando tocca a un prodotto non previsto oggi
  for (let offset = 1; offset <= 3; offset++) {
    const nextDate = getDateWithOffset(offset);
    const names = getItemsForDate(nextDate, week).map(function (item) { return item.name + ' (' + item.time + ')'; });
    lines.push('Tra ' + offset + (offset === 1 ? ' giorno' : ' giorni') + ' (' + getDayLabel(offset, nextDate) + '): ' +
      (names.length > 0 ? names.join(', ') : 'niente in programma'));
  }

  const phases = getCyclePhasesForDay(getTodayNumber());
  if (phases.length > 0) {
    lines.push('Cicli: ' + phases.map(function (info) {
      return info.cycle.name + ' = ' + info.phase.name + ', giorno ' + info.dayInPhase + ' di ' + info.total;
    }).join('; '));
  }

  lines.push('Tutti i prodotti (id | nome | tipo | quando):');
  products.forEach(function (product) {
    lines.push('- ' + product.id + ' | ' + product.name + ' | ' + getType(product.type).name + ' | ' + describeSchedule(product, week) + (getEffectiveKind(product) === 'rolling' ? ' | si può spostare di giorno' : ''));
  });

  // Quello che l'app ha già controllato: Axton lo spiega, non lo inventa
  lines.push('Ordine giusto sul viso: ' + products.slice().filter(function (product) { return !NOT_FACE.includes(product.type); })
    .sort(function (a, b) { return getLayer(a.type) - getLayer(b.type); }).map(function (product) { return product.name; }).join(' > '));
  const pairs = [];
  products.forEach(function (first, index) {
    products.slice(index + 1).forEach(function (second) {
      const rule = getPairRule(first, second);
      if (rule !== undefined) { pairs.push('- ' + first.name + ' + ' + second.name + ': ' + (rule.apart === 'giorno' ? 'in GIORNI diversi' : 'uno la MATTINA e uno la SERA') + '. ' + rule.why); }
    });
  });
  lines.push('Prodotti suoi da tenere separati:');
  lines.push(pairs.length === 0 ? '- nessuno' : pairs.slice(0, 15).join('\n'));
  lines.push('Consigli dell\'app in questo momento:');
  const tips = checkRoutine();
  lines.push(tips.length === 0 ? '- nessuno, è tutto a posto' : tips.slice(0, 6).map(function (tip) { return '- ' + tip.title + ': ' + tip.text + (tip.accepted ? ' (lei ha già detto che va bene così)' : ''); }).join('\n'));
  return hidePrivateNames(lines.join('\n'));
}

// Spostare un giorno o un orario cambia la routine: Axton propone, decide lei con un tocco
function proposeAction(action) {
  const product = getProductById(action.productId);
  if (product === undefined) { return; }
  let text = '', done = '', run = null;
  if (action.type === 'move') {
    const today = getTodayNumber();
    if (getEffectiveKind(product) !== 'rolling' || !(action.day >= today && action.day <= today + 30)) { return; }
    text = 'Sposta ' + product.name + ' a ' + formatDayNumber(action.day);
    done = 'Fatto: ' + product.name + ' ora è ' + formatDayNumber(action.day);
    run = function () { product.nextDue = action.day; };
  } else {
    if (!getMoments(getType(product.type)).includes(action.moment) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(action.time)) { return; }
    text = 'Sposta ' + product.name + ' alle ' + action.time;
    done = 'Fatto: ' + product.name + ' ora è alle ' + action.time;
    run = function () { product.times[action.moment] = action.time; };
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'chat-action';
  button.textContent = text;
  button.addEventListener('click', function () {
    run();
    saveProducts();
    renderAll();
    checkReminders();
    button.disabled = true;
    button.textContent = done;
  });
  chatLog.appendChild(button);
  chatLog.scrollTop = chatLog.scrollHeight;
}

// Esegue le azioni chieste dall'assistente (solo voci previste oggi, controllate qui nell'app)
function applyChatActions(actions) {
  const notes = [];
  const today = new Date();
  const todayItems = getItemsForDate(today, planWeek());

  actions.forEach(function (action) {
    if (action.type === 'move' || action.type === 'time') { proposeAction(action); return; }
    const item = todayItems.find(function (candidate) { return candidate.id === action.itemId; });
    if (item === undefined) { return; }

    setItemDone(getDateKey(today), item, action.done);
    const product = getProductById(item.productId);
    if (getEffectiveKind(product) === 'rolling') { applyRollingDone(product, action.done); }
    notes.push((action.done ? 'Segnato come fatto: ' : 'Spunta tolta: ') + item.name);
  });

  if (notes.length > 0) {
    renderAll();
    updateNextReminder(planWeek());
  }
  return notes;
}

// La conversazione di oggi resta anche se chiudi l'app (solo su questo telefono)
function saveChat() {
  writeJson('care2-chat', { day: getDateKey(new Date()), messages: chatMessages.slice(-20) });
}
function loadChat() {
  const saved = readJson('care2-chat', null);
  if (saved === null || saved.day !== getDateKey(new Date()) || !Array.isArray(saved.messages)) { return; }
  chatMessages = saved.messages.filter(function (message) { return message && typeof message.text === 'string'; });
  chatMessages.forEach(function (message) { addChatBubble(message.role === 'model' ? 'bot' : 'me', message.text); });
}

// Mostra una risposta, da qualunque parte arrivi
function showAnswer(reply, actions, isLocal) {
  const before = chatLog.lastElementChild;
  const notes = applyChatActions(actions);
  const text = reply || (notes.length > 0 ? 'Fatto!' : 'Non ho capito, puoi ripeterlo?');
  chatMessages.push(isLocal ? { role: 'model', text: text, local: true } : { role: 'model', text: text });
  addChatBubble('bot', text);
  // I pulsanti da confermare stanno sotto la risposta
  Array.from(chatLog.querySelectorAll('.chat-action')).filter(function (button) { return !button.disabled && before.compareDocumentPosition(button) === Node.DOCUMENT_POSITION_FOLLOWING; }).forEach(function (button) { chatLog.appendChild(button); });
  notes.forEach(function (note) { addChatBubble('note', note); });
  chatLog.scrollTop = chatLog.scrollHeight;
  saveChat();
}

// Solo i messaggi che possono uscire: quelli riservati e le loro risposte restano qui (js/riservato.js)
function getSendableMessages() {
  return chatMessages.filter(function (message) {
    return !message.local && !(message.role === 'user' && getPrivateReply(message.text) !== null);
  }).slice(-12).map(function (message) { return { role: message.role, text: message.text }; });
}

// Chiede al server di Axton. Restituisce { reply, actions } oppure { problem }
async function askServer() {
  let token = null;
  try {
    token = window.appBridge.getIdToken ? await window.appBridge.getIdToken() : null;
    if (!token) { return { problem: 'Per parlare con Axton devi prima accedere con il tuo account (dal profilo).' }; }
    const response = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ messages: getSendableMessages(), context: buildChatContext() })
    });
    const data = await response.json().catch(function () { return {}; });
    if (!response.ok) { return { problem: data.error || 'Qualcosa è andato storto.' }; }
    return { reply: data.reply, actions: data.actions || [] };
  } catch (error) {
    return { problem: 'Manca la connessione internet.' };
  }
}

async function sendChatMessage(text, isReady) {
  if (chatBusy) { return; }

  // Cose personali, pelle che sta male e domande pronte: risponde l'app, a Gemini non arriva niente
  const privateReply = getPrivateReply(text);
  const own = privateReply !== null ? { reply: privateReply, actions: [] }
    : (isReady || SKIN_ALARM.test(plainText(text)) ? answerQuickly(text) : null);
  if (own !== null) {
    chatMessages.push({ role: 'user', text: text, local: true });
    addChatBubble('me', text);
    showAnswer(own.reply, own.actions, true);
    drawChatHints();
    return;
  }

  chatBusy = true;
  chatSend.disabled = true;
  chatMessages.push({ role: 'user', text: text });
  addChatBubble('me', text);
  addChatBubble('note', '...');
  const waiting = chatLog.lastElementChild;

  let answer = await askServer();
  waiting.remove();
  if (answer.problem) {
    // Il server non c'è: se la domanda è semplice risponde l'app da sola
    const quick = answerQuickly(text);
    if (quick !== null) {
      answer = quick;
    } else {
      chatMessages.pop();   // il messaggio non ha avuto risposta: non resta nella conversazione
      chatInput.value = text;
      addChatBubble('note', answer.problem);
    }
  }
  if (!answer.problem) { showAnswer(answer.reply, answer.actions); }

  chatBusy = false;
  chatSend.disabled = false;
  drawChatHints();
}

// Domande pronte da toccare, diverse a seconda di com'è messa la giornata
function drawChatHints() {
  const box = document.querySelector('#chat-hints');
  const today = new Date();
  const missing = getItemsForDate(today, planWeek()).filter(function (item) { return !isItemDone(getDateKey(today), item.id); });
  const hints = [];
  if (missing.length > 0) { hints.push('Cosa mi manca oggi?'); }
  hints.push(today.getHours() < 15 ? 'In che ordine li metto la mattina?' : 'In che ordine li metto stasera?');
  if (products.length > 0) { hints.push('Hai consigli sulla mia routine?'); }
  hints.push('Posso usare vitamina C e niacinamide insieme?');
  box.innerHTML = '';
  hints.forEach(function (hint) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = hint;
    button.addEventListener('click', function () { sendChatMessage(hint, true); });
    box.appendChild(button);
  });
}

document.querySelector('#chat-open-button').addEventListener('click', function () {
  if (chatLog.children.length === 0) { loadChat(); }
  drawChatHints();
  if (chatLog.children.length === 0) {
    addChatBubble('bot', 'salve, cucciola! Sono il tuo Axton. Chiedimi pure della tua routine, per esempio "cosa mi manca oggi?".');
  }
  chatDialog.showModal();
  chatInput.focus();
});
document.querySelector('#chat-close').addEventListener('click', function () { chatDialog.close(); });
chatForm.addEventListener('submit', function (event) {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (text === '' || chatBusy) { return; }
  chatInput.value = '';
  sendChatMessage(text);
});
