/* === IL NEGOZIETTO: tocchi una cosa, la vedi subito addosso a Nana (o nella casetta), poi decidi se comprarla === */
const tryBar = document.querySelector('#nana-try');
const coinSvg = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#e2a62f"/><circle cx="12" cy="12" r="8.500" fill="#f8cd5c"/><g fill="#a56d10"><ellipse cx="12" cy="14.500" rx="3.600" ry="2.900"/><circle cx="7.600" cy="11" r="1.500"/><circle cx="10.300" cy="8.500" r="1.500"/><circle cx="13.700" cy="8.500" r="1.500"/><circle cx="16.400" cy="11" r="1.500"/></g></svg>';
let tryingId = '';   // cosa sta provando senza averla ancora comprata

// Figurine per le cose di Nana; quelle della casetta usano gli stessi disegni della stanza
const SHOP_PICTURES = {
  campanellino: '<path d="M8 20q22 18 44 0" fill="none" stroke="#cc2b52" stroke-width="7" stroke-linecap="round"/><circle cx="30" cy="39" r="11" fill="#f2ba47"/><path d="M19 38h22" stroke="#a56d10" stroke-width="2"/><circle cx="30" cy="44" r="2.500" fill="#5a3a08"/>',
  fiocco: '<path d="M28 30C18 14 6 14 6 22v16c0 8 12 8 22-8zM32 30c10-16 22-16 22-8v16c0 8-12 8-22-8z" fill="#cc2b52"/><circle cx="30" cy="30" r="6.500" fill="#8f1c3a"/>',
  'collare-croce': '<path d="M8 16q22 18 44 0" fill="none" stroke="#4a3866" stroke-width="7" stroke-linecap="round"/><path d="M27 27h6v7h8v6h-8v14h-6V40h-8v-6h8z" fill="#b9b9cf"/>',
  occhiali: '<path d="M4 22h52" stroke="#54476b" stroke-width="5" stroke-linecap="round"/><rect x="6" y="20" width="21" height="19" rx="7" fill="#54476b"/><rect x="33" y="20" width="21" height="19" rx="7" fill="#54476b"/><path d="M13 34l5-10M40 34l5-10" stroke="#9a8db5" stroke-width="3" stroke-linecap="round"/>',
  cappello: '<path d="M16 42L30 12q6-7 15-4-7 2-5 9l5 25z" fill="#4a3866"/><path d="M17 39l2-6h24l2 6z" fill="#cc2b52"/><ellipse cx="30" cy="43" rx="26" ry="6" fill="#4a3866"/><rect x="26" y="32" width="9" height="8" rx="1.500" fill="none" stroke="#f2ba47" stroke-width="2.500"/>',
  ali: '<path d="M28 32C20 14 10 12 3 14q4 8 1 16 7-2 9 6 5-4 9 4 2-5 6-4zM32 32c8-18 18-20 25-18q-4 8-1 16-7-2-9 6-5-4-9 4-2-5-6-4z" fill="#7a4f9e"/>',
  corona: '<path d="M9 44L6 20l12 10 12-17 12 17 12-10-3 24z" fill="#f2ba47"/><path d="M9 44h42v5H9z" fill="#c78b22"/><circle cx="30" cy="12" r="4" fill="#cc2b52"/><circle cx="6" cy="19" r="3.500" fill="#cc2b52"/><circle cx="54" cy="19" r="3.500" fill="#cc2b52"/>',
  cornini: '<path d="M10 42C2 26 8 14 14 10q0 14 12 24zM50 42c8-16 2-28-4-32q0 14-12 24z" fill="#cc2b52"/><path d="M8 44q22-14 44 0" fill="none" stroke="#8f1c3a" stroke-width="5" stroke-linecap="round"/>',
  rose: '<path d="M8 36q22-22 44 0" fill="none" stroke="#4d8a56" stroke-width="5"/><circle cx="10" cy="34" r="8" fill="#8f1c3a"/><circle cx="21" cy="26" r="8.500" fill="#cc2b52"/><circle cx="34" cy="24" r="8.500" fill="#f0dde2"/><circle cx="47" cy="31" r="8.500" fill="#cc2b52"/><g fill="none" stroke="#0004" stroke-width="2"><circle cx="10" cy="34" r="3"/><circle cx="21" cy="26" r="3.500"/><circle cx="34" cy="24" r="3.500"/><circle cx="47" cy="31" r="3.500"/></g>',
  mantello: '<path d="M20 12h20l14 38q-6 4-12 0-6 4-12 0-6 4-12 0-6 4-12 0z" fill="#9c1f43"/><path d="M26 14l-6 36M34 14l6 36" stroke="#5e0f26" stroke-width="2.500"/><circle cx="30" cy="13" r="5" fill="#f2ba47"/>',
  papillon: '<path d="M27 30L8 18v24zM33 30l19-12v24z" fill="#2f2740"/><g fill="#f3eaf7"><circle cx="14" cy="27" r="2"/><circle cx="14" cy="34" r="2"/><circle cx="46" cy="27" r="2"/><circle cx="46" cy="34" r="2"/></g><circle cx="30" cy="30" r="5.500" fill="#cc2b52"/>',
  coniglio: '<path d="M9 48q21-14 42 0" fill="none" stroke="#e9dfe8" stroke-width="5" stroke-linecap="round"/><g fill="#fff"><ellipse cx="21" cy="23" rx="7" ry="19" transform="rotate(-10 21 23)"/><ellipse cx="39" cy="23" rx="7" ry="19" transform="rotate(10 39 23)"/></g><g fill="#f7a9bb"><ellipse cx="21" cy="24" rx="3.500" ry="13" transform="rotate(-10 21 24)"/><ellipse cx="39" cy="24" rx="3.500" ry="13" transform="rotate(10 39 24)"/></g>',
  sciarpa: '<path d="M8 18q22 16 44 0v10q-22 16-44 0z" fill="#3f4f9e"/><path d="M34 28h12l3 26H36z" fill="#4c5fb8"/><g fill="#ffe08a"><path d="M20 24l1.500 3 3 .5-2 2 .5 3-3-1.500-3 1.500.5-3-2-2 3-.5zM42 36l1.500 3 3 .5-2 2 .5 3-3-1.500-3 1.500.5-3-2-2 3-.5z"/></g>',
  aureola: '<ellipse cx="30" cy="30" rx="23" ry="9" fill="none" stroke="#f7cf5e" stroke-width="7"/><ellipse cx="30" cy="28.500" rx="23" ry="8" fill="none" stroke="#fff3c4" stroke-width="2"/>',
  'ali-angelo': '<path d="M28 34Q20 10 3 12q0 8 6 11-3 6 5 9-1 6 7 7 1 5 7 5zM32 34q8-24 25-22 0 8-6 11 3 6-5 9 1 6-7 7-1 5-7 5z" fill="#fff" stroke="#cbbbd6" stroke-width="1.500"/>',
  diadema: '<path d="M6 18q24 18 48 0" fill="none" stroke="#b9b9cf" stroke-width="4" stroke-linecap="round" stroke-dasharray=".1 6"/><path d="M30 20l11 13-11 17-11-17z" fill="#b9b9cf"/><path d="M30 25l7 8-7 11-7-11z" fill="#cc2b52"/><path d="M30 25l-7 8h7z" fill="#f07c96"/>',
  stelle: '<g fill="#f7cf5e"><path d="M30 4l3 6.500 7 .8-5.200 4.800 1.400 7L30 19.600 23.800 23l1.400-7L20 11.300l7-.8zM11 28l2.300 5 5.500.6-4.100 3.700 1.100 5.400-4.800-2.700-4.800 2.700 1.100-5.400L3.200 33.600l5.500-.6zM49 28l2.300 5 5.500.6-4.100 3.700 1.100 5.400-4.800-2.700-4.800 2.700 1.100-5.400-4.100-3.700 5.500-.6z"/></g><path d="M22 48l1.500 3 3.500.5-2.500 2.300.6 3.400-3.100-1.700-3.100 1.700.6-3.400L17 51.500l3.500-.5zM38 48l1.500 3 3.500.5-2.500 2.300.6 3.400-3.100-1.700-3.100 1.700.6-3.400-2.500-2.300 3.500-.5z" fill="#fff0bd"/>',
  gomitolo: '<circle cx="30" cy="30" r="21" fill="#d6456c"/><path d="M12 22c12-7 26-5 36 5M10 32c13-5 26-2 34 10M17 44C20 30 30 17 43 14" fill="none" stroke="#8f2144" stroke-width="3" stroke-linecap="round"/>'
};
// Riquadro della stanza da inquadrare per ogni decorazione
const DECOR_VIEW = { tappeto: '40 300 280 126', viola: '54 60 252 280', mattoni: '54 60 252 280', ragnatela: '236 172 70 84', edera: '44 148 76 192', libri: '62 298 60 42', fantasmino: '286 208 52 54', candele: '12 270 84 84', zucca: '248 278 76 76', lucine: '110 44 140 140', luna: '252 54 90 90', pipistrelli: '26 52 86 76', tetto: '95 14 170 150' };

function getShopPicture(id) {
  return SHOP_PICTURES[id] ? '<svg viewBox="0 0 60 60" aria-hidden="true">' + SHOP_PICTURES[id] + '</svg>' : '<svg viewBox="' + DECOR_VIEW[id] + '" aria-hidden="true">' + DECOR[id] + '</svg>';
}

// Disegna la casetta e veste Nana con quello che ha (più quello che sta provando)
function dressUp(cat) {
  const active = getActiveWith(tryingId);
  const order = ['luna', 'pipistrelli', 'viola', 'mattoni', 'edera', 'ragnatela', 'tetto', 'lucine', 'fantasmino', 'tappeto', 'libri', 'candele', 'zucca'];
  const isReal = cat ? cat.o.vera === 1 : getNanaStyle() === 'vera';   // la realistica ha la sua stanza 3D: niente disegni piatti
  document.querySelector('#nana-room').classList.toggle('is-real', isReal);
  if (cat && cat.scena) { cat.scena.vesti(active); }
  document.querySelector('#nana-decor').innerHTML = isReal ? '' : order.filter(function (id) { return active.includes(id); }).map(function (id) { return '<g>' + DECOR[id] + '</g>'; }).join('');
  document.querySelector('#nana-yarn').hidden = !active.includes('gomitolo');
  if (cat) { cat.vesti(active.filter(function (id) { return DECOR[id] === undefined && id !== 'gomitolo'; })); }
}

function renderCoins() {
  const coins = getCoins();
  const box = document.querySelector('#nana-coins');
  box.innerHTML = coinSvg + '<b>' + coins + '</b>';
  box.setAttribute('aria-label', coins + ' monete');
}

// Cosa può ancora guadagnare oggi
function renderBonuses() {
  const key = getDateKey(new Date());
  document.querySelector('#nana-bonuses').innerHTML = BONUSES.map(function (bonus) {
    const state = bonus.check(key);
    if (state.total === 0) { return ''; }
    const isDone = state.done >= state.total;
    return '<li class="bonus' + (isDone ? ' is-done' : '') + '"><span class="bonus__check">' + (isDone ? iconSvg('check') : '') + '</span><span>' + bonus.name + (state.total > 1 && !isDone ? ' <em>' + state.done + '/' + state.total + '</em>' : '') + '</span><b>+' + bonus.coins + ' ' + coinSvg + '</b></li>';
  }).join('');
  const days = Object.keys(health.nana.days).length % 7;
  document.querySelector('#nana-bonuses').insertAdjacentHTML('beforeend', '<li class="bonus"><span class="bonus__check"></span><span>Ogni 7 giorni in cui segni qualcosa, anche non di fila <em>' + days + '/7</em></span><b>+' + WEEK_GIFT + ' ' + coinSvg + '</b></li>');
}

function renderShop() {
  const coins = getCoins();
  renderCoins();
  renderBonuses();
  ['nana', 'casa', 'costanza'].forEach(function (place) {
    document.querySelector('#shop-' + place).innerHTML = SHOP_ITEMS.filter(function (item) { return place === 'costanza' ? item.streak : item.place === place && !item.streak; }).map(function (item) {
      const isOwned = isItemOwned(item), isActive = health.nana.active.includes(item.id);
      const label = isOwned ? (isActive ? (place === 'casa' ? 'In casa' : 'Addosso') : 'Nel cassetto') : (item.streak ? item.streak + ' giorni' : coinSvg + item.price);
      return '<button type="button" class="shop__item' + (isOwned ? ' is-owned' : '') + (isActive ? ' is-active' : '') + (tryingId === item.id ? ' is-trying' : '') + (!isOwned && (item.streak || coins < item.price) ? ' is-far' : '') + '" data-shop="' + item.id + '" aria-pressed="' + (isActive || tryingId === item.id) + '">' +
        getShopPicture(item.id) + '<strong>' + item.name + '</strong><span>' + label + '</span></button>';
    }).join('');
  });
  const item = SHOP_ITEMS.find(function (candidate) { return candidate.id === tryingId; });
  tryBar.hidden = item === undefined;
  if (item !== undefined) {
    const missing = item.price - coins;
    if (item.streak) {
      tryBar.innerHTML = '<p><strong>' + item.name + '</strong><span>Si sblocca con ' + item.streak + ' giorni di fila. Ora sei a ' + getStreak().current + '.</span></p><button type="button" class="small-button" data-try="no">Ho visto</button>';
      return;
    }
    tryBar.innerHTML = '<p><strong>' + item.name + '</strong><span>' + (missing > 0 ? (missing === 1 ? 'Ti manca 1 moneta' : 'Ti mancano ' + missing + ' monete') + ', intanto guarda come sta' : 'Ti piace?') + '</span></p>' +
      '<button type="button" class="small-button" data-try="no">Lascia stare</button>' + (missing > 0 ? '' : '<button type="button" class="small-button try-buy" data-try="si">Prendi ' + coinSvg + item.price + '</button>');
  }
}
