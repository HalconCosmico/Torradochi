(() => {
  'use strict';

  // =========================================================
  // CONFIGURACIÓN. LOS TRES SPRITES SON PNG LOCALES, SIN SVG.
  // =========================================================
  const SAVE_KEY = 'legend-of-the-koi-save-v2';
  const OLD_SAVE_KEY = 'koi-save';
  const DAY_LENGTH_MINUTES = 60;
  const MAX_OFFLINE_MINUTES = 180;
  const $ = (id) => document.getElementById(id);

  const STAGES = [
    {
      key: 'slime', name: 'SLIME', label: 'Slime', emoji: '🟢',
      sprite: 'assets/pets/slime.png', alt: 'Tu mascota, un pequeño slime',
      caption: 'UN PEQUEÑO MISTERIO DEL ESTANQUE',
      personality: 'Curioso',
      description: 'Curioso, dulce y algo pegajoso.',
      request: 'Tu slime está descubriendo el mundo. Cuida sus necesidades para hacerlo crecer.'
    },
    {
      key: 'koi', name: 'PEZ KOI', label: 'Pez koi', emoji: '🐟',
      sprite: 'assets/pets/koi.png', alt: 'Tu mascota, un pez koi',
      caption: 'EL ESPÍRITU QUE NADA CONTRA LA CORRIENTE',
      personality: 'Valiente',
      description: 'Valiente, elegante y perseverante.',
      request: 'Tu koi necesita cuidados y una escama arcoíris para despertar su poder legendario.'
    },
    {
      key: 'dragon', name: 'DRAGÓN', label: 'Dragón', emoji: '🐉',
      sprite: 'assets/pets/dragon.png', alt: 'Tu mascota, un dragón oriental',
      caption: 'GUARDIÁN CELESTIAL DEL ESTANQUE',
      personality: 'Majestuoso',
      description: 'Sabio, leal y lleno de energía.',
      request: '¡Tu dragón ha alcanzado su forma legendaria! Sigue cuidándolo.'
    }
  ];

  // Esta constante faltaba en tu archivo anterior y detenía el arranque.
  const ITEM_INFO = {
    snack: { name: 'Dango', emoji: '🍡', description: 'Recupera hambre.' },
    soap: { name: 'Jabón', emoji: '🫧', description: 'Mejora la higiene.' },
    scale: { name: 'Escama arcoíris', emoji: '🌈', description: 'Desbloquea la evolución final.' },
    pearl: { name: 'Perla', emoji: '🔮', description: 'Un objeto coleccionable.' }
  };

  // =========================================================
  // PARTIDA Y GUARDADO
  // =========================================================
  function timeLabel(timestamp) {
    return new Date(timestamp).toLocaleTimeString('es-ES', {
      hour: '2-digit', minute: '2-digit'
    });
  }

  function createNewState() {
    const now = Date.now();
    return {
      version: 2,
      name: 'MOMO',
      stage: 0,
      xp: 0,
      bond: 0,
      ageMinutes: 0,
      hunger: 86,
      fun: 82,
      hygiene: 92,
      energy: 90,
      health: 100,
      alive: true,
      sleepingUntil: 0,
      inventory: { snack: 3, soap: 2, scale: 0, pearl: 0 },
      chests: 1,
      lastChestDay: 1,
      lastUpdated: now,
      log: [{
        day: 1,
        time: timeLabel(now),
        message: 'MOMO llegó al estanque. ¡Tu aventura comienza!'
      }]
    };
  }

  function safeNumber(value, fallback, min = 0, max = 1000000) {
    const number = Number(value);
    return Number.isFinite(number)
      ? Math.min(max, Math.max(min, number))
      : fallback;
  }

  function normalizeState(raw) {
    const fresh = createNewState();
    const value = { ...fresh, ...(raw || {}) };

    value.name = typeof value.name === 'string' && value.name.trim()
      ? value.name.trim().slice(0, 14)
      : fresh.name;

    value.stage = Math.floor(safeNumber(value.stage, 0, 0, 2));
    value.xp = safeNumber(value.xp, 0, 0, 100000);
    value.bond = safeNumber(value.bond, 0, 0, 100000);
    value.ageMinutes = safeNumber(value.ageMinutes, 0, 0, 10000000);

    for (const key of ['hunger', 'fun', 'hygiene', 'energy', 'health']) {
      value[key] = safeNumber(value[key], fresh[key], 0, 100);
    }

    value.alive = value.alive !== false;
    value.sleepingUntil = safeNumber(value.sleepingUntil, 0, 0, Number.MAX_SAFE_INTEGER);
    value.inventory = { ...fresh.inventory, ...(value.inventory || {}) };

    for (const key of Object.keys(ITEM_INFO)) {
      value.inventory[key] = Math.floor(safeNumber(value.inventory[key], 0, 0, 999));
    }

    value.chests = Math.floor(safeNumber(value.chests, 0, 0, 999));
    value.lastChestDay = Math.floor(safeNumber(value.lastChestDay, 1, 1, 10000000));
    value.lastUpdated = safeNumber(value.lastUpdated, Date.now(), 0, Number.MAX_SAFE_INTEGER);
    value.log = Array.isArray(value.log)
      ? value.log.slice(0, 40).filter(entry => entry && typeof entry.message === 'string')
      : fresh.log;

    return value;
  }

  function migrateOldSave(raw) {
    const old = raw || {};
    return normalizeState({
      name: old.name || 'MOMO',
      stage: old.stage || 0,
      xp: old.xp || 0,
      bond: 35,
      ageMinutes: Math.max(0, ((old.day || 1) - 1) * DAY_LENGTH_MINUTES),
      hunger: old.hunger,
      fun: old.fun,
      hygiene: old.clean,
      energy: 80,
      health: old.health,
      alive: old.alive,
      inventory: {
        snack: old.inventory?.snack ?? 2,
        soap: old.inventory?.soap ?? 1,
        scale: old.inventory?.scale ?? 0,
        pearl: old.inventory?.pearl ?? 0
      },
      chests: 1,
      lastChestDay: old.day || 1,
      lastUpdated: Date.now(),
      log: Array.isArray(old.log) ? old.log.map(entry => ({
        day: entry.day || 1,
        time: entry.time || '—',
        message: entry.msg || entry.message || 'Un recuerdo del estanque.'
      })) : undefined
    });
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) return normalizeState(JSON.parse(saved));

      const oldSaved = localStorage.getItem(OLD_SAVE_KEY);
      if (oldSaved) {
        const migrated = migrateOldSave(JSON.parse(oldSaved));
        localStorage.setItem(SAVE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    } catch (error) {
      console.warn('No se pudo leer la partida guardada. Se iniciará una nueva.', error);
    }
    return createNewState();
  }

  let state = loadState();
  let activeTab = 'inventory';
  let toastId = 0;
  let deathModalShown = false;
  let lastNeedNotice = '';

  function dayNumber() {
    return 1 + Math.floor(state.ageMinutes / DAY_LENGTH_MINUTES);
  }

  function setSaveStatus(status) {
    const indicator = $('saveIndicator');
    if (!indicator) return;
    indicator.classList.toggle('saving', status === 'saving');
    const label = indicator.querySelector('span');
    if (label) {
      label.textContent = status === 'saving'
        ? 'Guardando…'
        : status === 'error'
          ? 'No se pudo guardar'
          : 'Partida guardada';
    }
  }

  function saveState() {
    state.lastUpdated = Date.now();
    setSaveStatus('saving');
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      setSaveStatus('saved');
      return true;
    } catch (error) {
      console.error('Error al guardar la partida:', error);
      setSaveStatus('error');
      return false;
    }
  }

  function addLog(message) {
    state.log.unshift({ day: dayNumber(), time: timeLabel(Date.now()), message });
    state.log = state.log.slice(0, 40);
  }

  function clampStat(key, amount) {
    state[key] = Math.round(Math.max(0, Math.min(100, state[key] + amount)));
  }

  function isSleeping() {
    return state.sleepingUntil > Date.now();
  }

  // =========================================================
  // AVANCE DEL TIEMPO Y NECESIDADES
  // =========================================================
  function checkNewDay(previousDay) {
    const currentDay = dayNumber();
    const daysPassed = currentDay - previousDay;
    if (daysPassed <= 0) return;

    const chestsToAdd = Math.min(daysPassed, 5);
    state.chests = Math.min(99, state.chests + chestsToAdd);
    state.lastChestDay = currentDay;

    addLog(`Comienza el día ${currentDay}. El estanque ha dejado ${chestsToAdd} cofre${chestsToAdd > 1 ? 's' : ''}.`);
    toast(`¡Día ${currentDay}! Has recibido ${chestsToAdd} cofre${chestsToAdd > 1 ? 's' : ''}.`, 'success');
  }

  function applyElapsedTime(now = Date.now()) {
    const previousTimestamp = state.lastUpdated || now;
    const elapsed = Math.max(0, Math.min(MAX_OFFLINE_MINUTES, (now - previousTimestamp) / 60000));
    if (elapsed < 0.02) return;

    const oldDay = dayNumber();
    const sleeping = state.sleepingUntil > now;
    const rate = sleeping ? 0.45 : 1;

    state.ageMinutes += elapsed;
    state.hunger = Math.max(0, state.hunger - elapsed * 0.14 * rate);
    state.fun = Math.max(0, state.fun - elapsed * 0.11 * rate);
    state.hygiene = Math.max(0, state.hygiene - elapsed * 0.075 * rate);

    if (sleeping) {
      state.energy = Math.min(100, state.energy + elapsed);
    } else {
      state.energy = Math.max(0, state.energy - elapsed * 0.07);
    }

    const weakestNeed = Math.min(state.hunger, state.fun, state.hygiene, state.energy);
    if (weakestNeed < 12) {
      state.health = Math.max(0, state.health - elapsed * 0.30);
    } else if (weakestNeed < 25) {
      state.health = Math.max(0, state.health - elapsed * 0.12);
    } else if (state.hunger > 55 && state.hygiene > 55 && state.energy > 25) {
      state.health = Math.min(100, state.health + elapsed * 0.025);
    }

    if (state.sleepingUntil && state.sleepingUntil <= now) {
      state.sleepingUntil = 0;
      addLog(`${state.name} se ha despertado después de descansar.`);
    }

    state.lastUpdated = now;
    checkNewDay(oldDay);
    checkEvolution();
    if (state.health <= 0 && state.alive) endLife();
  }

  // =========================================================
  // MENSAJES Y VENTANAS
  // =========================================================
  function toast(message, type = '') {
    const region = $('toastRegion');
    if (!region) return;
    const element = document.createElement('div');
    element.className = `toast ${type}`.trim();
    element.textContent = message;
    element.dataset.toastId = String(++toastId);
    region.appendChild(element);
    window.setTimeout(() => element.remove(), 3400);
  }

  function openModal(title, message, actions) {
    $('modalTitle').textContent = title;
    $('modalMessage').textContent = message;
    const container = $('modalActions');
    container.replaceChildren();

    for (const action of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = action.label;
      if (!action.primary) button.classList.add('secondary');
      button.addEventListener('click', action.onClick);
      container.appendChild(button);
    }

    $('modalBackdrop').hidden = false;
    container.querySelector('button')?.focus();
  }

  function closeModal() {
    $('modalBackdrop').hidden = true;
  }

  // =========================================================
  // EVOLUCIÓN
  // =========================================================
  function addXp(amount, bondAmount = 0) {
    state.xp += amount;
    state.bond += bondAmount;
    checkEvolution();
  }

  function checkEvolution() {
    if (!state.alive) return;

    if (state.stage === 0 && state.xp >= 100 && state.ageMinutes >= DAY_LENGTH_MINUTES && state.bond >= 30) {
      state.stage = 1;
      state.xp = 0;
      addLog('¡Evolucionó a PEZ KOI! La leyenda comienza a despertar.');
      toast('¡Evolución! Tu slime se ha convertido en un pez koi.', 'success');
      showEvolutionModal(1);
    } else if (state.stage === 1 && state.xp >= 220 && state.inventory.scale > 0) {
      state.stage = 2;
      state.xp = 0;
      state.inventory.scale -= 1;
      addLog('¡La leyenda se cumple! Tu koi ha evolucionado a DRAGÓN.');
      toast('¡Evolución legendaria: DRAGÓN!', 'success');
      showEvolutionModal(2);
    }
  }

  function showEvolutionModal(stageIndex) {
    const stage = STAGES[stageIndex];
    openModal(`¡${stage.label.toUpperCase()}!`, `${stage.emoji} ${stage.description} Tu aventura acaba de alcanzar una nueva etapa.`, [
      { label: '¡Qué maravilla!', primary: true, onClick: closeModal }
    ]);
  }

  // =========================================================
  // ACCIONES DE CUIDADO
  // =========================================================
  function wakePet() {
    if (!isSleeping()) return;
    state.sleepingUntil = 0;
    toast('¡Ya está despierto!', 'success');
  }

  function performAction(action) {
    if (!state.alive) {
      toast('Esta aventura ha terminado. Empieza una nueva partida para continuar.', 'warning');
      return;
    }

    if (action === 'rest') {
      if (isSleeping()) {
        wakePet();
      } else {
        state.sleepingUntil = Date.now() + 20 * 60 * 1000;
        addLog(`${state.name} se ha quedado dormido para recuperar energía.`);
        toast(`${state.name} está descansando. Puedes despertarlo con una caricia.`, 'success');
      }
      render();
      saveState();
      return;
    }

    if (isSleeping() && action !== 'pet') wakePet();

    switch (action) {
      case 'feed':
        if (state.inventory.snack <= 0) {
          toast('No quedan dangos. Abre un cofre para conseguir más.', 'warning');
          return;
        }
        state.inventory.snack -= 1;
        clampStat('hunger', 34);
        clampStat('health', 2);
        addXp(6, 2);
        addLog(`${state.name} disfrutó de un delicioso dango.`);
        toast('¡Ñam! Ha recuperado hambre y un poquito de salud.', 'success');
        break;

      case 'play':
        if (state.energy < 7) {
          toast('Está demasiado cansado para jugar. Déjalo descansar.', 'warning');
          return;
        }
        clampStat('fun', 29);
        clampStat('hunger', -6);
        clampStat('energy', -7);
        addXp(10, 4);
        addLog(`Jugaste con ${state.name}. ¡Lo pasó genial!`);
        toast('¡Qué divertido! Ha ganado experiencia y vínculo.', 'success');
        break;

      case 'clean':
        if (state.inventory.soap <= 0) {
          toast('No quedan jabones. Busca más en los cofres.', 'warning');
          return;
        }
        state.inventory.soap -= 1;
        clampStat('hygiene', 38);
        clampStat('health', 2);
        addXp(5, 1);
        addLog(`Un baño de burbujas dejó a ${state.name} reluciente.`);
        toast('¡Limpito y brillante!', 'success');
        break;

      case 'pet':
        clampStat('fun', 6);
        clampStat('health', 1);
        addXp(3, 5);
        if (isSleeping()) wakePet();
        addLog(`Le diste una caricia a ${state.name}.`);
        toast(`${state.name} se siente querido.`, 'success');
        break;

      case 'chest':
        openChest();
        return;

      default:
        return;
    }

    checkEvolution();
    render();
    saveState();
  }

  // =========================================================
  // COFRES E INVENTARIO
  // =========================================================
  function openChest() {
    if (!state.alive) {
      toast('No puedes abrir cofres en una partida terminada.', 'warning');
      return;
    }
    if (state.chests <= 0) {
      toast('No tienes cofres disponibles. Llegará otro al comenzar un nuevo día.', 'warning');
      return;
    }

    state.chests -= 1;
    const roll = Math.random();
    const item = roll < 0.30 ? 'snack' : roll < 0.52 ? 'soap' : roll < 0.78 ? 'scale' : 'pearl';
    state.inventory[item] += 1;

    const reward = ITEM_INFO[item];
    addLog(`Abriste un cofre y encontraste ${reward.name.toLowerCase()}.`);
    toast(`¡Cofre abierto! Has encontrado ${reward.emoji} ${reward.name}.`, 'success');
    checkEvolution();
    render();
    saveState();
  }

  // =========================================================
  // MUERTE Y NUEVA PARTIDA
  // =========================================================
  function endLife() {
    state.health = 0;
    state.alive = false;
    state.sleepingUntil = 0;
    addLog('La luz de tu espíritu se ha apagado.');
    saveState();
    render();

    if (!deathModalShown) {
      deathModalShown = true;
      openModal('La luz se ha apagado…', `${state.name} ha partido hacia el otro lado del estanque. Puedes comenzar una nueva aventura.`, [
        { label: 'Nueva partida', primary: true, onClick: startNewGame },
        { label: 'Cerrar', onClick: closeModal }
      ]);
    }
  }

  function startNewGame() {
    state = createNewState();
    deathModalShown = false;
    addLog('Una nueva aventura comienza en el estanque.');
    closeModal();
    render();
    saveState();
    toast('¡Una nueva criatura ha llegado!', 'success');
  }

  function requestNewGame() {
    openModal('¿Empezar de nuevo?', 'La partida guardada actual se sustituirá por una nueva aventura. ¿Quieres continuar?', [
      { label: 'Empezar nueva partida', primary: true, onClick: startNewGame },
      { label: 'Seguir jugando', onClick: closeModal }
    ]);
  }

  // =========================================================
  // NOTIFICACIONES DE NECESIDADES
  // =========================================================
  function notifyNeed() {
    if (!state.alive) return;
    const urgent = state.hunger < 20 ? 'hunger'
      : state.fun < 18 ? 'fun'
      : state.hygiene < 18 ? 'hygiene'
      : state.energy < 12 ? 'energy'
      : state.health < 25 ? 'health'
      : '';

    if (urgent && urgent !== lastNeedNotice) {
      const messages = {
        hunger: 'Recordatorio: tu mascota tiene hambre. Dale un dango.',
        fun: 'Recordatorio: tu mascota quiere jugar un rato.',
        hygiene: 'Recordatorio: tu mascota necesita un baño.',
        energy: 'Recordatorio: tu mascota está agotada. Déjala descansar.',
        health: 'Atención: la salud de tu mascota está baja.'
      };
      toast(messages[urgent], 'warning');
    }
    lastNeedNotice = urgent;
  }

  // =========================================================
  // INTERFAZ: ESTADÍSTICAS Y ESCENA
  // =========================================================
  function renderStats() {
    for (const key of ['hunger', 'fun', 'hygiene', 'energy', 'health']) {
      const value = Math.round(state[key]);
      $(`${key}Value`).textContent = `${value}%`;
      $(`${key}Bar`).style.width = `${value}%`;
      $(`${key}Bar`).setAttribute('aria-valuenow', String(value));
    }

    const stage = STAGES[state.stage];
    const threshold = state.stage === 0 ? 100 : state.stage === 1 ? 220 : 300;
    $('xpValue').textContent = `${Math.floor(state.xp)} / ${threshold} XP`;
    $('xpBar').style.width = `${Math.min(100, state.xp / threshold * 100)}%`;
    $('stageChip').textContent = `${stage.name} · NIVEL ${state.stage + 1}`;

    const weakestNeed = Math.min(state.hunger, state.fun, state.hygiene, state.energy, state.health);
    const need = state.hunger < 25 ? 'Tiene hambre. Un dango le devolverá la energía.'
      : state.fun < 25 ? 'Está aburrido. ¡Un rato de juegos le animará!'
      : state.hygiene < 25 ? 'Necesita un baño para volver a brillar.'
      : state.energy < 20 ? 'Está agotado. Déjalo descansar un rato.'
      : state.health < 35 ? 'No se encuentra bien. Atiende sus necesidades cuanto antes.'
      : stage.request;

    $('needMessage').textContent = need;
    $('needMessage').classList.toggle('warning', weakestNeed < 25);
    notifyNeed();

    const progress = state.stage === 0 ? Math.min(100, state.xp)
      : state.stage === 1 ? Math.min(100, state.xp / 220 * 100)
      : Math.min(100, state.xp / 300 * 100);
    $('questProgress').textContent = `${Math.round(progress)}%`;
    $('questTitle').textContent = state.stage === 0 ? 'Despierta el espíritu koi'
      : state.stage === 1 ? 'Alcanza la forma de dragón'
      : 'Protege el estanque';
    $('questDescription').textContent = state.stage === 0
      ? `100 XP · Día 2 · Vínculo 30 (${Math.round(state.bond)}/30)`
      : state.stage === 1
        ? `220 XP y una escama arcoíris (${state.inventory.scale} disponibles)`
        : 'Tu mascota ya ha alcanzado su forma legendaria.';
  }

  function renderScene() {
    const stage = STAGES[state.stage];
    const sprite = $('petSprite');

    // Ruta relativa a index.html: /repositorio/assets/pets/slime.png en GitHub Pages.
    // dataset evita volver a descargar la imagen en cada render.
    if (sprite.dataset.spritePath !== stage.sprite) {
      sprite.dataset.spritePath = stage.sprite;
      sprite.dataset.failed = 'false';
      sprite.alt = stage.alt;
      sprite.src = new URL(stage.sprite, document.baseURI).href;
    }

    sprite.alt = stage.alt;
    sprite.classList.toggle('is-sleeping', isSleeping());
    sprite.classList.toggle('is-hurt', state.health < 30 || !state.alive);

    $('petName').textContent = state.name;
    $('petMood').textContent = sprite.dataset.failed === 'true' ? 'PNG no encontrado'
      : !state.alive ? 'En recuerdo'
      : isSleeping() ? 'Durmiendo'
      : state.health < 30 ? 'Débil'
      : state.fun < 25 ? 'Aburrido'
      : stage.personality;

    $('sceneCaption').textContent = stage.caption;
    $('speechBubble').textContent = !state.alive ? '…'
      : isSleeping() ? 'Zzz…'
      : state.hunger < 25 ? '¿Un dango, por favor?'
      : state.fun < 25 ? '¡Quiero jugar!'
      : state.hygiene < 25 ? '¡Necesito un baño!'
      : state.health < 35 ? 'No me siento muy bien…'
      : state.stage === 0 ? '¡Hola! ¿Me cuidas?'
      : state.stage === 1 ? '¡Mira cómo nado!'
      : '¡Protejo nuestro estanque!';

    $('restLabel').textContent = isSleeping() ? 'Despertar' : 'Descansar';
    $('weatherTag').textContent = isSleeping() ? '☾ Noche tranquila'
      : state.stage === 2 ? '✦ Aura legendaria'
      : '☀ Día tranquilo';
    $('foodCount').textContent = `${state.inventory.snack} dango`;
    $('soapCount').textContent = `${state.inventory.soap} ${state.inventory.soap === 1 ? 'jabón' : 'jabones'}`;
    $('chestCount').textContent = `${state.chests} disponible${state.chests === 1 ? '' : 's'}`;
    $('petWrap').classList.toggle('pet-is-dead', !state.alive);
  }

  // =========================================================
  // PESTAÑAS: INVENTARIO, EVOLUCIÓN E HISTORIAL
  // =========================================================
  function renderInventory() {
    const items = Object.entries(ITEM_INFO).map(([key, info]) => {
      const count = state.inventory[key];
      const action = key === 'snack' ? 'feed' : key === 'soap' ? 'clean' : '';
      const usable = Boolean(action);
      return `
        <div class="inventory-item">
          <span class="inventory-emoji" aria-hidden="true">${info.emoji}</span>
          <strong>${info.name}</strong>
          <small>${count} ${count === 1 ? 'unidad' : 'unidades'}</small>
          ${usable ? `<button type="button" data-action="${action}" ${count <= 0 || !state.alive ? 'disabled' : ''}>Usar</button>` : ''}
        </div>
      `;
    }).join('');

    $('tabContent').innerHTML = `
      <div class="inventory-grid">${items}</div>
      <p class="tab-note">Los cofres guardan dango, jabón, perlas y escamas arcoíris. Las escamas son necesarias para la evolución final.</p>
    `;
  }

  function renderEvolution() {
    const descriptions = [
      'La forma inicial. Necesita 100 XP, llegar al día 2 y crear un vínculo de 30 puntos.',
      'El espíritu koi. Necesita 220 XP y una escama arcoíris para convertirse en dragón.',
      'La forma legendaria. Sigue cuidándolo para mantener su salud y energía.'
    ];

    const steps = STAGES.map((stage, index) => {
      const current = state.stage === index;
      const unlocked = state.stage > index;
      const status = current ? 'FORMA ACTUAL' : unlocked ? 'DESBLOQUEADO' : 'BLOQUEADO';
      return `
        <article class="evolution-step ${current ? 'current' : ''} ${unlocked ? 'unlocked' : ''}">
          <div class="evolution-title"><span>${stage.emoji} ${stage.label}</span><em>${status}</em></div>
          <p>${descriptions[index]}</p>
        </article>
      `;
    }).join('');

    $('tabContent').innerHTML = `
      <div class="evolution-list">${steps}</div>
      <p class="tab-note">Progreso: ${Math.floor(state.xp)} XP · Vínculo: ${Math.floor(state.bond)} · Día ${dayNumber()}.</p>
    `;
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function renderHistory() {
    const entries = state.log.map(entry => `
      <article class="history-entry">
        <time>Día ${entry.day} · ${escapeHtml(entry.time)}</time>
        ${escapeHtml(entry.message)}
      </article>
    `).join('');

    $('tabContent').innerHTML = entries
      ? `<div class="history-list">${entries}</div>`
      : '<div class="empty-history">Todavía no hay acontecimientos. ¡Tu historia empieza ahora!</div>';
  }

  function renderTab() {
    document.querySelectorAll('[data-tab]').forEach(button => {
      const active = button.dataset.tab === activeTab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });

    if (activeTab === 'inventory') renderInventory();
    else if (activeTab === 'evolution') renderEvolution();
    else renderHistory();
  }

  // =========================================================
  // PANEL DE PRUEBAS
  // =========================================================
  function toggleDevPanel() {
    const panel = $('devPanel');
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    document.querySelector('[data-action="toggle-dev"]').setAttribute('aria-expanded', String(willOpen));
  }

  function devAction(action) {
    if (!['revive', 'reset'].includes(action) && !state.alive) {
      toast('Recupera la mascota antes de usar las pruebas.', 'warning');
      return;
    }

    switch (action) {
      case 'stats':
        for (const key of ['hunger', 'fun', 'hygiene', 'energy', 'health']) state[key] = 100;
        toast('Todas las estadísticas están al máximo.', 'success');
        break;

      case 'snack':
        state.inventory.snack += 3;
        toast('Se añadieron 3 dangos.', 'success');
        break;

      case 'soap':
        state.inventory.soap += 3;
        toast('Se añadieron 3 jabones.', 'success');
        break;

      case 'scale':
        state.inventory.scale += 1;
        toast('Has conseguido una escama arcoíris.', 'success');
        checkEvolution();
        break;

      case 'chest':
        state.chests += 2;
        toast('Se añadieron 2 cofres.', 'success');
        break;

      case 'day': {
        const oldDay = dayNumber();
        state.ageMinutes += DAY_LENGTH_MINUTES;
        checkNewDay(oldDay);
        addLog('Has avanzado un día desde el panel de pruebas.');
        toast('Ha pasado un día completo.', 'success');
        checkEvolution();
        break;
      }

      case 'evolve':
        if (state.stage >= 2) {
          toast('Ya está en su forma final.', 'warning');
          break;
        }
        if (state.stage === 1 && state.inventory.scale < 1) state.inventory.scale = 1;
        state.stage += 1;
        state.xp = 0;
        if (state.stage === 2 && state.inventory.scale > 0) state.inventory.scale -= 1;
        addLog(`Evolución de prueba: ${STAGES[state.stage].label}.`);
        showEvolutionModal(state.stage);
        break;

      case 'event': {
        const events = [
          'Una luciérnaga dejó un dango junto al estanque.',
          'Una lluvia suave refrescó el jardín.',
          'Un espíritu antiguo bendijo a tu mascota.',
          'Una carpa viajera compartió una perla brillante.'
        ];
        const message = events[Math.floor(Math.random() * events.length)];
        clampStat('health', 10);
        clampStat('fun', 10);
        state.inventory.snack += 1;
        addLog(message);
        toast(message, 'success');
        break;
      }

      case 'revive':
        state.alive = true;
        state.health = Math.max(45, state.health);
        state.hunger = Math.max(40, state.hunger);
        state.energy = Math.max(40, state.energy);
        deathModalShown = false;
        closeModal();
        addLog('La luz de tu mascota ha vuelto gracias al panel de pruebas.');
        toast('Mascota recuperada.', 'success');
        break;

      case 'reset':
        requestNewGame();
        return;

      default:
        return;
    }

    render();
    saveState();
  }

  // =========================================================
  // RENDER GENERAL Y BOTONES
  // =========================================================
  function render() {
    $('dayLabel').textContent = `DÍA ${dayNumber()} · ${timeLabel(Date.now())}`;
    renderScene();
    renderStats();
    renderTab();

    $('hintText').textContent = state.stage === 0
      ? 'Los espíritus crecen cuando reciben cuidados constantes. Reúne experiencia, fortalece vuestro vínculo y deja que pase el tiempo.'
      : state.stage === 1
        ? 'La leyenda cuenta que el koi que alcanza la cascada puede convertirse en dragón. Busca una escama arcoíris en los cofres.'
        : 'Tu dragón es el guardián del estanque. Mantén sus necesidades equilibradas y escribe una larga historia juntos.';

    document.querySelectorAll('[data-action="feed"]').forEach(button => {
      button.disabled = !state.alive || state.inventory.snack <= 0;
    });
    document.querySelectorAll('[data-action="clean"]').forEach(button => {
      button.disabled = !state.alive || state.inventory.soap <= 0;
    });
    document.querySelectorAll('.action-button').forEach(button => {
      button.disabled = !state.alive;
    });
  }

  function selectTab(tab) {
    if (!['inventory', 'evolution', 'history'].includes(tab)) return;
    activeTab = tab;
    renderTab();
  }

  function handleClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const actionButton = target.closest('[data-action]');
    if (actionButton && !actionButton.disabled) {
      const action = actionButton.dataset.action;
      if (action === 'toggle-dev') toggleDevPanel();
      else if (action === 'new-game') requestNewGame();
      else performAction(action);
      return;
    }

    const testButton = target.closest('[data-dev]');
    if (testButton && !testButton.disabled) {
      devAction(testButton.dataset.dev);
      return;
    }

    const tabButton = target.closest('[data-tab]');
    if (tabButton) selectTab(tabButton.dataset.tab);
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && !$('modalBackdrop').hidden && state.alive) closeModal();

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const tabs = [...document.querySelectorAll('.tab-button')];
      const current = tabs.findIndex(button => button.dataset.tab === activeTab);
      if (current >= 0 && tabs.includes(document.activeElement)) {
        event.preventDefault();
        const next = (current + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
        tabs[next].focus();
        selectTab(tabs[next].dataset.tab);
      }
    }
  }

  // =========================================================
  // CARGA DE PNG E INICIALIZACIÓN
  // =========================================================
  function init() {
    applyElapsedTime(Date.now());
    state = normalizeState(state);

    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKeydown);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        applyElapsedTime(Date.now());
        render();
      }
      saveState();
    });

    window.addEventListener('pagehide', saveState);
    window.addEventListener('beforeunload', saveState);

    // El manejador de error se instala antes de que renderScene asigne el PNG.
    const sprite = $('petSprite');
    sprite.addEventListener('load', () => {
      sprite.dataset.failed = 'false';
      sprite.style.opacity = '1';
      sprite.classList.remove('sprite-load-error');
    });
    sprite.addEventListener('error', () => {
      sprite.dataset.failed = 'true';
      sprite.style.opacity = '0';
      sprite.classList.add('sprite-load-error');
      $('petMood').textContent = 'PNG no encontrado';
      const expected = STAGES[state.stage].sprite;
      const absolute = new URL(expected, document.baseURI).href;
      console.error(`No se pudo cargar el PNG: ${absolute}. Comprueba que existe exactamente ${expected} (incluidas las mayúsculas).`);
      toast(`No encuentro ${expected}. Comprueba la carpeta y el nombre del PNG.`, 'warning');
    });

    render();
    saveState();

    if (!state.alive) {
      deathModalShown = true;
      openModal('La luz se ha apagado…', `${state.name} ha partido hacia el otro lado del estanque. Puedes comenzar una nueva aventura.`, [
        { label: 'Nueva partida', primary: true, onClick: startNewGame },
        { label: 'Cerrar', onClick: closeModal }
      ]);
    }

    window.setInterval(() => {
      applyElapsedTime(Date.now());
      render();
      saveState();
    }, 15000);
  }

  init();
})();
