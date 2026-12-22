/* === NANA: la sua pagina e i promemoria === */
// Usa i dati che l'app ha già (prodotti fatti, acqua, terapie) senza cambiarli.
// Di suo salva solo 'care2-nana' su questo telefono: croccantini dati oggi e prodotti già ricordati.
(function () {
  const section = document.querySelector('#nana-section');
  let roomCanvas = document.querySelector('#nana-canvas');
  let sceneCanvas = document.querySelector('#nana-scene');
  const statusText = document.querySelector('#nana-status');
  const bowl = document.querySelector('#nana-bowl');
  const feedButton = document.querySelector('#nana-feed');
  const waterButton = document.querySelector('#nana-water');
  const room = document.querySelector('#nana-room');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let roomCat = null;
  let popCat = null;

  // Il 3D pesa un po': carico solo i file della Nana che serve, e solo la prima volta
  const FILES = {
    cartone: ['nana-motore', 'nana-mesh', 'nana-accessori'],
    vera: ['nana-vera', 'nana-vera-mesh', 'nana-accessori', 'nana-stanza']
  };
  const loaded = {};
  function loadScript(name) {
    if (loaded[name] === undefined) {
      loaded[name] = new Promise(function (resolve, reject) {
        const script = document.createElement('script');
        script.src = 'js/' + name + '.js?v=11';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      }).catch(function (error) { delete loaded[name]; throw error; });
    }
    return loaded[name];
  }
  function load3D(style) {
    return FILES[style].reduce(function (previous, name) {
      return previous.then(function () { return loadScript(name); });
    }, Promise.resolve()).then(function () { window.vestiNana(style === 'vera' ? window.NanaVera : window.Nana3D); });
  }

  // Luci diverse per il tema scuro, altrimenti una gatta nera sparisce
  function light(cat, isRoom) {
    if (cat.o.vera) {
      const theme = document.documentElement.dataset.theme;
      cat.scena.tema(theme);
      Object.assign(cat.o, theme === 'gotico' ? { rim: [2.0, 1.0, 1.7], amb: [.72, .58, .80], ombra: [.03, .01, .05], esp: 1.85 } : { rim: [.95, .62, .86], amb: [.62, .55, .62], ombra: [.20, .08, .16], esp: 1.55 });
      return;
    }
    const dark = !isRoom && document.documentElement.dataset.theme === 'gotico';
    Object.assign(cat.o, dark
      // Sulle schede scure serve un contorno chiaro; nella sua stanza lo sfondo è già chiaro
      ? { ombraT: [0, 0, 0], contorno: [.50, .38, .56], bordo: [.42, .33, .48], base: [.175, .145, .200], scuro: [.115, .090, .135], luce: [.255, .215, .290] }
      : { ombraT: [.15, .06, .12], contorno: [.050, .035, .060], bordo: [.33, .26, .37], base: [.150, .125, .172], scuro: [.095, .075, .112], luce: [.235, .200, .265] });
  }

  /* --- Croccantini: uno per ogni cosa fatta oggi --- */
  function readState() {
    const today = getDateKey(new Date());
    const saved = readJson('care2-nana', {}) || {};
    return saved.day === today ? { day: today, fed: Number(saved.fed) || 0, seen: Array.isArray(saved.seen) ? saved.seen : [] } : { day: today, fed: 0, seen: [] };
  }
  function countTreats() {
    const today = getDateKey(new Date());
    const routine = getItemsForDate(new Date(), planWeek()).filter(function (item) { return isItemDone(today, item.id); }).length;
    const doses = getHealthItemsForDay(getTodayNumber()).filter(function (item) { return isDoseTaken(today, item.key); }).length;
    const water = Math.min(getWaterCount(today), health.waterGoal);
    return Math.max(0, routine + doses + water - readState().fed);
  }
  const fish = '<path d="M2 6C5 1 12 1 15 6l5-4v9l-5-4C12 12 5 12 2 6z"/>';
  function drawBowl() {
    const treats = countTreats();
    const spots = [[30, 20], [48, 18], [66, 20], [39, 11], [57, 11], [21, 25], [76, 25], [48, 4]];
    bowl.querySelector('.nana-treats').innerHTML = spots.slice(0, treats).map(function (spot, index) {
      return '<g transform="translate(' + (spot[0] - 10) + ' ' + spot[1] + ') rotate(' + (index * 47 % 50 - 25) + ' 10 6)">' + fish + '</g>';
    }).join('');
    bowl.setAttribute('aria-label', 'Ciotola: ' + (treats === 1 ? '1 croccantino' : treats + ' croccantini'));
    feedButton.disabled = treats === 0;
    feedButton.textContent = treats === 0 ? 'Ciotola vuota' : 'Dalle un croccantino (' + treats + ')';
    const drunk = Math.min(getWaterCount(getDateKey(new Date())), health.waterGoal);
    if (roomCat !== null && roomCat.scena) { roomCat.scena.meta = drunk / health.waterGoal; }   // l'acqua dentro la goccia
    waterButton.disabled = drunk >= health.waterGoal;
    waterButton.textContent = waterButton.disabled ? 'Acqua di oggi finita, brava!' : 'Ho bevuto un bicchiere (' + drunk + '/' + health.waterGoal + ')';
  }
  let statusTimer = 0;
  function say(text) {
    statusText.textContent = text;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(restingText, 2600);
  }
  function restingText() {
    statusText.textContent = countTreats() > 0 ? 'Trascinale un croccantino o falle una carezza' : 'Ogni cosa che segni riempie la ciotola';
  }

  function heart(parent, x, y) {
    parent.insertAdjacentHTML('beforeend', '<svg class="nana-heart" viewBox="0 0 24 24" aria-hidden="true" style="left:' + x + 'px;top:' + y + 'px;--x:' + Math.round(Math.random() * 50 - 25) + 'px"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z"/></svg>');
    const added = parent.lastElementChild;
    setTimeout(function () { added.remove(); }, 1300);
  }

  /* --- La goccia di vetro (solo con la Nana realistica): goccia, cuore, luna, stella --- */
  const SHAPES = ['Una goccia: si riempie con l\'acqua che bevi', 'Un cuore, tutto per te', 'Una luna', 'Una stella'];
  let morphTimer = 0;
  // Senza numero passa alla forma dopo; con il numero la mostra un attimo e poi torna goccia
  function morph(shape) {
    if (roomCat === null || !roomCat.scena) { return; }
    clearTimeout(morphTimer);
    const now = roomCat.scena.cambia(shape);
    if (shape === undefined) { say(SHAPES[now]); }
    else if (shape !== 0) { morphTimer = setTimeout(function () { if (roomCat !== null && roomCat.scena) { roomCat.scena.cambia(0); } }, 5000); }
  }

  /* --- La pagina --- */
  function place(event) {
    const box = room.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  }
  function mouth() {
    const head = roomCat.testa();
    return [head.x, head.y + head.r * .38, head.r];
  }
  let eating = 0;   // croccantini in volo: contano come già presi
  function flyTreat(element, fromX, fromY) {
    const target = mouth();
    roomCat.guarda(fromX, fromY);
    eating = eating + 1;
    const move = element.animate([
      { transform: 'translate(' + fromX + 'px,' + fromY + 'px) scale(1.3)' },
      { transform: 'translate(' + (fromX + target[0]) / 2 + 'px,' + (Math.min(fromY, target[1]) - 45) + 'px) scale(1.3) rotate(140deg)', offset: .5 },
      { transform: 'translate(' + target[0] + 'px,' + target[1] + 'px) scale(.4) rotate(260deg)' }
    ], { duration: calm ? 60 : 520, easing: 'ease-in' });
    move.onfinish = function () {
      element.remove();
      eating = eating - 1;
      const state = readState();
      state.fed = state.fed + 1;
      writeJson('care2-nana', state);
      roomCat.st.tx = 0;
      roomCat.st.ty = 0;
      roomCat.boccone();
      heart(room, target[0], target[1] - 40);
      morph(3);
      drawBowl();
      say('Gnam!');
      markNana('fed');
      renderShop();
    };
  }
  function newTreat(x, y) {
    room.insertAdjacentHTML('beforeend', '<svg class="nana-flying" viewBox="0 0 22 12" aria-hidden="true">' + fish + '</svg>');
    const element = room.lastElementChild;
    element.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(1.3)';
    return element;
  }
  function bowlSpot() {
    const a = bowl.getBoundingClientRect(), b = room.getBoundingClientRect();
    return [a.left - b.left + a.width / 2, a.top - b.top + 14];
  }
  function feed() {
    if (roomCat === null || countTreats() - eating <= 0) { return; }
    const spot = bowlSpot();
    flyTreat(newTreat(spot[0], spot[1]), spot[0], spot[1]);
  }

  let drag = null;
  bowl.addEventListener('pointerdown', function (event) {
    if (roomCat === null || countTreats() - eating <= 0) { return; }
    const spot = place(event);
    bowl.setPointerCapture(event.pointerId);
    drag = { element: newTreat(spot[0], spot[1]), x: spot[0], y: spot[1], startX: spot[0], startY: spot[1] };
  });
  bowl.addEventListener('pointermove', function (event) {
    if (drag === null) { return; }
    const spot = place(event);
    drag.x = spot[0];
    drag.y = spot[1];
    drag.element.style.transform = 'translate(' + spot[0] + 'px,' + (spot[1] - 18) + 'px) scale(1.5)';
    roomCat.guarda(spot[0], spot[1] - 18);
  });
  function dropTreat(event) {
    if (drag === null) { return; }
    const target = mouth();
    const moved = Math.hypot(drag.x - drag.startX, drag.y - drag.startY);
    const near = Math.hypot(drag.x - target[0], drag.y - target[1]) < target[2] * 2.2;
    if (event.type !== 'pointercancel' && (moved < 12 || near)) {
      flyTreat(drag.element, drag.x, drag.y - 18);
    } else {
      drag.element.remove();   // lasciato lontano: torna nella ciotola
      roomCat.st.tx = 0;
      roomCat.st.ty = 0;
    }
    drag = null;
  }
  bowl.addEventListener('pointerup', dropTreat);
  bowl.addEventListener('pointercancel', dropTreat);
  bowl.addEventListener('click', function (event) { if (event.detail === 0) { feed(); } });   // da tastiera
  feedButton.addEventListener('click', feed);
  waterButton.addEventListener('click', function () {
    const today = getDateKey(new Date());
    changeWater(today, 1);   // lo stesso conteggio della scheda Salute
    saveHealth();
    renderHealth();
    drawBowl();
    renderShop();
    morph(0);
    say(getWaterCount(today) < health.waterGoal ? 'Un bicchiere per te, un croccantino per Nana' : 'Tutta l\'acqua di oggi: monete in più!');
  });

  /* --- Il negozietto --- */
  document.addEventListener('click', function (event) {
    const card = event.target.closest('[data-shop]');
    const answer = event.target.closest('[data-try]');
    if (card !== null) {
      const id = card.dataset.shop;
      if (isItemOwned(SHOP_ITEMS.find(function (item) { return item.id === id; }))) {
        tryingId = '';
        setItemActive(id, !health.nana.active.includes(id));
      } else {
        tryingId = tryingId === id ? '' : id;
      }
      dressUp(roomCat);
      renderShop();
      // Salgo a farle vedere come sta
      if (tryingId !== '' || health.nana.active.includes(id)) { room.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); }
    }
    if (answer !== null) {
      const id = tryingId;
      tryingId = '';
      if (answer.dataset.try === 'si' && buyItem(id)) {
        morph(3);
        say('Preso! Nana è contentissima');
        if (roomCat !== null) {
          const head = roomCat.testa();
          roomCat.st.fusaT = 1;
          setTimeout(function () { roomCat.st.fusaT = 0; }, 1500);
          [0, 200, 400, 600].forEach(function (time) { setTimeout(function () { heart(room, head.x + Math.random() * 90 - 45, head.y - 30); }, time); });
        }
      }
      dressUp(roomCat);
      renderShop();
    }
  });

  /* --- Il gomitolo: rotola, lei lo segue e gli dà la zampata --- */
  const yarn = document.querySelector('#nana-yarn');
  yarn.addEventListener('click', function () {
    if (roomCat === null || yarn.getAnimations().length > 0) { return; }
    const width = room.clientWidth, height = room.clientHeight;
    const path = [[0, 0, 0], [width * .22, -height * .30, 300], [width * .40, -6, 520], [width * .30, -height * .12, 760], [width * .16, 0, 980], [0, 0, 1260]];
    yarn.animate(path.map(function (step) { return { transform: 'translate(' + step[0] + 'px,' + step[1] + 'px) rotate(' + step[0] * 3 + 'deg)', offset: step[2] / 1260 }; }), { duration: calm ? 300 : 2400, easing: 'linear' });
    const start = yarn.offsetLeft + 28, floor = yarn.offsetTop + 28;
    path.forEach(function (step) { setTimeout(function () { roomCat.guarda(start + step[0], floor + step[1]); }, calm ? 0 : step[2] * 1.9); });
    setTimeout(function () { roomCat.colpetti(); }, 750);
    setTimeout(function () { roomCat.st.tx = 0; roomCat.st.ty = 0; }, 2900);
  });

  // Carezze: solo sulla testa, così il resto della pagina scorre normalmente
  let petting = false;
  let lastHeart = 0;
  function lookBack() { setTimeout(function () { if (roomCat !== null && !petting && drag === null) { roomCat.st.tx = 0; roomCat.st.ty = 0; } }, 1800); }
  function pet(event) {
    if (roomCat === null) { return; }
    const spot = place(event), head = roomCat.testa(), now = Date.now();
    if (event.type === 'pointerdown') {
      if (roomCat.scena) {
        const drop = roomCat.scena.goccia();
        if (Math.hypot(spot[0] - drop.x, spot[1] - drop.y) < Math.max(30, drop.r * 1.3)) { roomCat.guarda(spot[0], spot[1]); morph(); lookBack(); return; }
      }
      if (Math.hypot(spot[0] - head.x, spot[1] - head.y) > head.r * 1.5) {
        roomCat.guarda(spot[0], spot[1]);
        if (roomCat.scena && !calm) { roomCat.scena.onda(spot[0], spot[1]); }   // cerchi nell'acqua
        lookBack();
        return;
      }
      petting = true;
      roomCat.st.side = spot[0] < head.x ? -1 : 1;
      roomCat.st.fusaT = 1;
      say('Prrr…');
      markNana('pet');
      morph(1);
      renderShop();
    }
    if (petting && now - lastHeart > 260) {
      lastHeart = now;
      heart(room, spot[0], spot[1] - 20);
      if (navigator.vibrate) { navigator.vibrate(10); }
    }
  }
  function endPet() {
    if (roomCat === null) { return; }
    petting = false;
    roomCat.st.fusaT = 0;
    setTimeout(function () { if (!petting && drag === null) { roomCat.st.tx = 0; roomCat.st.ty = 0; } }, 1500);
  }
  function listen() {
    roomCanvas.addEventListener('pointerdown', pet);
    roomCanvas.addEventListener('pointermove', pet);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (name) { roomCanvas.addEventListener(name, endPet); });
  }
  listen();

  // Cambio di Nana: butto la vecchia e libero la memoria del telefono
  let roomStyle = '';
  function dropCat() {
    if (roomCat === null) { return; }
    const old = roomCat;
    roomCat = null;
    old.ferma();
    if (old.scena) { old.scena.libera(); }
    const lose = old.gl.getExtension('WEBGL_lose_context');
    if (lose) { lose.loseContext(); }
    [roomCanvas, sceneCanvas] = [roomCanvas, sceneCanvas].map(function (canvas) { const fresh = canvas.cloneNode(false); canvas.replaceWith(fresh); return fresh; });
    listen();
  }
  function makeCat(style) {
    sceneCanvas.hidden = style !== 'vera';
    const cat = style === 'vera'
      ? new window.NanaVera(roomCanvas, window.VERA_MESH, { dist: 5.3, centro: .87 })
      : new window.Nana3D(roomCanvas, window.NANA_MESH, { dist: 4.0, centro: .66 });
    if (cat.ko) { throw new Error('niente 3D'); }
    cat.st.yaw = .22;
    if (style === 'vera') {
      cat.st.pitch = .035;
      new window.NanaStanza(sceneCanvas, cat);
      cat.scena.calma = calm;
    }
    return cat;
  }

  let noReal = false;   // true = questo telefono non regge la realistica: uso la cartone
  function openRoom() {
    leave();
    tryingId = '';
    drawBowl();
    restingText();
    dressUp(roomCat);
    renderShop();
    renderStreak();
    const style = noReal ? 'cartone' : getNanaStyle();
    if (roomStyle !== style) { dropCat(); }
    load3D(style).then(function () {
      if (section.hidden || (!noReal && style !== getNanaStyle())) { return; }
      if (roomCat === null) {
        try { roomCat = makeCat(style); roomStyle = style; }
        catch (error) {
          if (style !== 'vera') { throw error; }
          console.warn(error);
          noReal = true;
          [roomCanvas, sceneCanvas] = [roomCanvas, sceneCanvas].map(function (canvas) { const fresh = canvas.cloneNode(false); canvas.replaceWith(fresh); return fresh; });
          listen();
          openRoom();
          return;
        }
      }
      light(roomCat, true);
      dressUp(roomCat);
      drawBowl();
      roomCat.ferma();
      roomCat.via();
    }).catch(function (error) { console.warn(error); statusText.textContent = error && error.message === 'niente 3D' ? 'Questo telefono non riesce a mostrare Nana in 3D. Tutto il resto funziona.' : 'Nana non riesce a comparire: riprova con internet acceso.'; });
  }
  document.addEventListener('profilo', function () { if (!section.hidden) { openRoom(); } });
  document.addEventListener('sezione', function (event) {
    if (event.detail === 'nana') { openRoom(); } else if (roomCat !== null) { roomCat.ferma(); }
    if (event.detail !== 'beauty') { leave(); }
  });

  /* --- Il promemoria: salta fuori e tocca il prodotto dimenticato --- */
  let pop = null;
  function findForgotten() {
    const now = new Date(), today = getDateKey(now), seen = readState().seen;
    const minutes = now.getHours() * 60 + now.getMinutes();
    const missing = getItemsForDate(now, planWeek()).filter(function (item) {
      return !isItemDone(today, item.id) && timeToMinutes(item.time) <= minutes && !seen.includes(item.id);
    });
    // Il più recente è quello che ha più senso ricordare adesso
    return missing.sort(function (a, b) { return timeToMinutes(b.time) - timeToMinutes(a.time); })[0];
  }
  function canAppear() {
    return pop === null && document.visibilityState === 'visible' && document.querySelector('#beauty-section').hidden === false &&
      agendaView.hidden === false && document.querySelector('dialog[open]') === null;
  }
  function appear(item) {
    if (!canAppear() || item === undefined) { return; }
    load3D('cartone').then(function () {
      const box = Array.from(agendaView.querySelectorAll('.check__input')).find(function (input) { return input.dataset.itemId === item.id; });
      if (!canAppear() || box === undefined || box.checked) { return; }
      const card = box.closest('.product'), circle = card.querySelector('.check__circle');
      const state = readState();
      state.seen.push(item.id);   // una volta sola al giorno per ogni prodotto
      writeJson('care2-nana', state);
      card.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });

      const app = document.querySelector('.app');
      app.insertAdjacentHTML('beforeend', '<div class="nana-pop"><p class="nana-bubble" role="status"></p><button type="button" class="nana-jump" aria-label="Fai una carezza a Nana e mandala via"><canvas></canvas></button></div>');
      pop = { root: app.lastElementChild, card: card, timers: [] };
      pop.root.querySelector('.nana-bubble').textContent = item.name + '?';
      const a = app.getBoundingClientRect(), c = circle.getBoundingClientRect();
      pop.root.style.left = (c.left + c.width / 2 - a.left - 126) + 'px';
      pop.root.style.top = (c.top + c.height / 2 - a.top - 124) + 'px';
      try {
        popCat = new window.Nana3D(pop.root.querySelector('canvas'), window.NANA_MESH, { dist: 3.0, centro: .46 });
      } catch (error) { popCat = null; }
      if (popCat === null || popCat.ko) { popCat = null; pop.root.remove(); pop = null; return; }
      light(popCat);
      popCat.vesti(getActiveWith('').filter(function (id) { return DECOR[id] === undefined && id !== 'gomitolo'; }));
      popCat.st.yaw = -.95;
      popCat.st.earT = .5;
      popCat.via();
      const wait = function (time, action) { pop.timers.push(setTimeout(action, time)); };
      const start = calm ? 100 : 650;
      wait(calm ? 0 : 350, function () { pop.root.classList.add(calm ? 'is-here' : 'is-jumping'); });
      const tap = function () {
        popCat.colpetti();
        [0, 480, 960].forEach(function (time) { wait(time + 330, function () { card.classList.remove('is-tapped'); void card.offsetWidth; card.classList.add('is-tapped'); if (navigator.vibrate) { navigator.vibrate(12); } }); });
      };
      wait(start + 550, tap);
      wait(start + 1900, function () { popCat.st.tx = -.75; popCat.st.ty = .1; });   // ti guarda
      wait(start + 4300, function () { popCat.st.tx = 0; tap(); });
      wait(start + 9000, leave);
    }).catch(function () {});   // senza 3D l'app funziona uguale
  }
  function leave() {
    if (pop === null) { return; }
    const old = pop, cat = popCat;
    pop = null;
    popCat = null;
    old.timers.forEach(clearTimeout);
    old.card.classList.remove('is-tapped');
    old.root.classList.add('is-leaving');
    setTimeout(function () {
      cat.ferma();
      const lose = cat.gl.getExtension('WEBGL_lose_context');
      if (lose) { lose.loseContext(); }   // libera la memoria del telefono
      old.root.remove();
    }, 420);
  }
  function thank() {
    if (pop === null) { return; }
    pop.timers.forEach(clearTimeout);
    pop.timers = [];
    popCat.st.tx = -.6;
    popCat.st.fusaT = 1;
    pop.root.querySelector('.nana-bubble').textContent = 'Prrr…';
    [0, 250, 500].forEach(function (time) { setTimeout(function () { if (pop !== null) { heart(pop.root, 80, 40); } }, time); });
    pop.timers.push(setTimeout(leave, 1500));
  }
  document.addEventListener('click', function (event) {
    if (event.target.closest('.nana-jump') !== null) { thank(); }
    else if (event.target.closest('.tab') !== null) { leave(); }
  });
  agendaView.addEventListener('change', function () { if (pop !== null) { markNana('heed'); } thank(); });

  function remind() { appear(findForgotten()); }
  setTimeout(remind, 1600);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { setTimeout(remind, 1200); if (!section.hidden && roomCat !== null) { roomCat.ferma(); roomCat.via(); } }
    else { leave(); if (roomCat !== null) { roomCat.ferma(); } }
  });
  window.nanaApp = { appear: appear, leave: leave, get cat() { return roomCat; }, get popCat() { return popCat; } };
  if (!section.hidden) { openRoom(); }
})();
