import { ACTION_LABEL, GAME_CONFIG, ITEM_CATALOG, STAT_LABEL } from './gameConfig.js';
import { advanceTime, doAction, doEvolve, doOpenChest, restartGame } from './game.js';
import { mulberry32 } from './chests.js';
import * as dbg from './debug.js';
import { daysAlive, daysInPhase, evolutionStatus } from './evolution.js';
import { hasEverObtained } from './inventory.js';
import { pendingRequests } from './needs.js';
import { planNotifications } from './notificationPlan.js';
import { hydrateState, serializeState } from './persistence.js';
import { formatClock, formatDateTime } from './time.js';
import { FX_SPRITES, NEED_FX } from './fx.js';
import { CHEST_SPRITES, ITEM_SPRITES } from './items.js';
import { PET_SPRITES, petFrame } from './pets.js';

const $ = (s) => document.querySelector(s);
const KEY = 'legend-of-the-koi:v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICON = { eat: '🍎', play: '🎾', clean: '🫧', special: '✨' };
const FXK = { eat: 'food', play: 'ball', clean: 'bubble', special: 'heart' };
const HIST = { created: '🥚', action: '💚', missed: '⏰', evolution: '🌟', chest: '📦', death: '💀', revive: '✨', debug: '🛠' };
const STARS = [[8, 6], [24, 14], [60, 5], [76, 12], [40, 22], [90, 8], [14, 28]];

let state, lastSig = '', lastScreen = null, screen = null, event = null, evSeq = 0, showNeeds = false;
let opening = null, shown = null, dbgDays = 1, dbgHours = 3, dbgRewards = '', frame = 0, evoFx = null, prevPending = new Set();

const gameNow = () => Date.now() + state.clockOffsetMs;

/* ---------- Sonidos retro (WebAudio, sin archivos) ---------- */
let actx;
const SFX = {
  eat: [[523, .08], [659, .08], [784, .12]], play: [[659, .07], [784, .07], [988, .07], [784, .1]],
  clean: [[880, .06], [1175, .06], [1568, .1]], special: [[523, .1], [784, .1], [1046, .2]],
  chest: [[392, .1], [523, .1], [659, .1], [1046, .25]], no: [[200, .12], [150, .18]],
  evolve: [[262, .15], [330, .15], [392, .15], [523, .15], [659, .15], [784, .3], [1046, .4]],
};
function beep(notes) {
  if (!state.settings.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    let t = actx.currentTime;
    for (const [f, d] of notes) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d); t += d;
    }
  } catch { /* sin audio */ }
}

/* ---------- Sprites como SVG ---------- */
function svg(sp, { w, dim } = {}) {
  const rects = [];
  sp.grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || !sp.palette[ch]) { x++; continue; }
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) run++;
      rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${dim ? '#000' : sp.palette[ch]}"${dim ? ' opacity=".35"' : ''}/>`);
      x += run;
    }
  });
  const style = w ? ` style="width:${w}px;height:auto"` : '';
  return `<svg viewBox="0 0 ${sp.grid[0].length} ${sp.grid.length}" shape-rendering="crispEdges"${style}>${rects.join('')}</svg>`;
}

/* ---------- Estado, guardado y avisos ---------- */
const signature = (s) => `${s.pet.alive}|${JSON.stringify(s.pet.stats)}|${s.pet.requests.map((r) => r.id + r.status + r.penaltyHours).join(',')}|${new Date(gameNow()).getHours()}`;
const save = () => { try { localStorage.setItem(KEY, serializeState(state)); } catch { /* sin espacio */ } };

function commit(next, force) {
  state = next;
  const sig = signature(next);
  if (force || sig !== lastSig) { lastSig = sig; save(); notifyNew(); render(); }
}
function mutate(fn) {
  const n = gameNow();
  commit(fn(advanceTime(state, n), n), true);
}
function notifyNew() {
  const ids = new Set(pendingRequests(state.pet).map((r) => r.id));
  const fresh = pendingRequests(state.pet).filter((r) => !prevPending.has(r.id));
  prevPending = ids;
  if (!fresh.length || !state.settings.notifications || !document.hidden) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const body = `${state.pet.name} te necesita: ${fresh.map((r) => ACTION_LABEL[r.kind]).join(', ')}`;
  navigator.serviceWorker?.ready.then((reg) => reg.showNotification(state.pet.name, { body, icon: 'icon-192.png' }))
    .catch(() => new Notification(state.pet.name, { body }));
}
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { el.hidden = true; }, 1800);
}

/* ---------- Pantalla principal ---------- */
function petAnim() {
  const p = state.pet;
  if (!p.alive) return 'dead';
  const n = gameNow();
  if (event && n - event.at < 1800) return { eat: 'eat', play: 'play', clean: 'attention', special: 'attention' }[event.type];
  const h = new Date(n).getHours();
  return (h >= 23 || h < 6) && pendingRequests(p).length === 0 ? 'sleep' : 'idle';
}
const petSprite = (phase, a) => (a === 'evolve' ? petFrame(phase, frame % 2 ? 'idle' : 'evolve', 0) : petFrame(phase, a, frame >> 1));

function fxHtml(kind, anim) {
  if (anim === 'sleep') return `<span class="fx" style="margin-left:30px">${svg(FX_SPRITES.zzz, { w: 22 })}</span>`;
  if (!kind) return '';
  const dir = kind === 'food' ? 'down' : '';
  return [[-70, 0, 20], [-10, .43, 28], [45, .86, 20]].map(([x, d, w]) =>
    `<span class="fx ${dir}" style="margin-left:${x}px;animation-delay:${d}s">${svg(FX_SPRITES[kind], { w })}</span>`).join('');
}

function stat(k, v, color) {
  const blocks = Math.ceil(v / 10), low = v <= 30;
  const bar = Array.from({ length: 10 }, (_, i) => `<i style="${i < blocks ? `background:${low ? '#ff5d6c' : color}` : ''}"></i>`).join('');
  return `<div class="stat"><span class="l">${STAT_LABEL[k]}</span><div class="bar">${bar}</div><span class="v">${v}</span></div>`;
}
const COLORS = { hunger: '#ff8a3d', fun: '#ffd93b', hygiene: '#5fd0ff' };

function homeHtml() {
  const p = state.pet, n = gameNow(), cfg = GAME_CONFIG.phases[p.phase], pend = pendingRequests(p), evo = evolutionStatus(state, n);
  const unopened = state.chests.filter((c) => c.openedAt === null).length;
  const bg = p.phase === 'dragon' ? STARS.map(([x, y]) => `<span class="star" style="left:${x}%;top:${y}%"></span>`).join('')
    : '<span class="cloud" style="left:8%;top:5%"></span><span class="cloud" style="right:18%;top:13%"></span>';
  const head = `<div class="top"><div class="name">${esc(p.name)}</div><div class="sub">${cfg.label} · ${daysAlive(state, n)} días de vida</div></div>`;
  const nav = `<div class="nav">${[['inventory', '🎒', 'Objetos', ''], ['chests', '📦', 'Cofres', unopened || ''], ['evolution', '🧬', 'Evolución', evo && evo.ready ? '!' : ''], ['history', '📜', 'Historial', ''], ['settings', '⚙️', 'Ajustes', '']]
    .map(([v, ic, l, b]) => `<button class="btn c-nav" data-a="screen" data-v="${v}"><span class="ic">${ic}</span>${l}${b ? `<span class="badge">${b}</span>` : ''}</button>`).join('')}</div>`;
  let main;
  if (p.alive) {
    const anim = petAnim();
    const reacting = event && n - event.at < 1800;
    const needs = showNeeds ? `<div class="needs"><b>¿Qué necesita ${esc(p.name)}?</b><br>${pend.length === 0
      ? `Está tranquilo.${(() => { const nx = planNotifications({ ...state, settings: { ...state.settings, notifications: true } }, n)[0]; return nx ? ` Próxima petición a las ${formatClock(nx.at)}.` : ''; })()}`
      : pend.map((r) => `• ${ACTION_LABEL[r.kind]} (${STAT_LABEL[r.stat]}) — límite ${formatClock(r.deadlineAt)} · −${r.penaltyPoints} pts`).join('<br>')}</div>` : '';
    const stats = [...new Set(cfg.needs.map((x) => x.stat))].map((k) => stat(k, p.stats[k], COLORS[k])).join('');
    const btns = cfg.needs.map((x) => {
      const c = pend.filter((r) => r.kind === x.kind).length;
      return `<button class="btn c-${x.kind}" data-a="act" data-v="${x.kind}" ${c ? '' : 'disabled'}><span class="ic">${ICON[x.kind]}</span>${ACTION_LABEL[x.kind]}${c ? `<span class="badge">${c}</span>` : ''}</button>`;
    }).join('');
    main = `<div class="petarea" data-a="needs">
        <div class="bubbles">${pend.map((r) => `<div class="bubble">${svg(FX_SPRITES[NEED_FX[r.kind]], { w: 28 })}</div>`).join('')}</div>
        <div class="pet pet-${anim}"><div id="pet-sprite">${svg(petSprite(p.phase, anim))}</div>${fxHtml(reacting ? event.fx : null, anim)}</div>
      </div>
      <div class="panel">${needs}${stats}<div class="row">${btns}</div>
        ${evo && evo.ready ? '<div class="row"><button class="btn sm c-play" data-a="evolve">🌟 ¡EVOLUCIONAR!</button></div>' : ''}</div>`;
  } else {
    const why = p.deathCause && p.deathCause !== 'debug' ? `Murió porque ${STAT_LABEL[p.deathCause]} llegó a 0.` : 'Murió (forzado desde el modo pruebas).';
    main = `<div class="death"><div class="pet pet-dead" id="pet-dead">${svg(petFrame(p.phase, 'dead', 0))}</div>
      <div class="card"><h2>${esc(p.name)} ya no está con nosotros</h2><p>${why}</p>${p.diedAt ? `<p>${formatDateTime(p.diedAt)}</p>` : ''}<p>Tu historial se conserva.</p>
      <div class="row" style="width:100%"><button class="btn sm c-nav" data-a="screen" data-v="history">Historial</button><button class="btn sm" data-a="restart">Nueva partida</button></div></div></div>`;
  }
  return `<div class="home phase-${p.phase}"><div class="ground"></div>${bg}${head}${main}${nav}</div>`;
}

/* ---------- Pantallas secundarias ---------- */
const card = (t, body) => `<div class="card"><h2>${t}</h2>${body}</div>`;
const frameHtml = (title, body) => `<div class="sheet-in"><div class="sheet-h"><button data-a="close">◀ Volver</button><h1>${title}</h1><span style="width:80px"></span></div><div class="sheet-body">${body}</div></div>`;
const sw = (label, key) => `<div class="sw"><span>${label}</span><button class="${state.settings[key] ? 'on' : ''}" data-a="toggle" data-v="${key}" aria-label="${label}"></button></div>`;
const stepper = (label, val, dec, inc) => `<div class="stepper"><button class="btn sm c-nav" data-a="${dec}">−</button><span>${val} ${label}</span><button class="btn sm c-nav" data-a="${inc}">+</button></div>`;

function sheetHtml() {
  const n = gameNow(), s = state;
  if (screen === 'inventory') {
    const cells = Object.values(ITEM_CATALOG).map((d) => {
      const c = s.inventory[d.id] ?? 0, seen = hasEverObtained(s, d.id);
      return `<div class="cell">${svg(ITEM_SPRITES[d.id], { dim: !seen })}<b>${seen ? d.name : '???'}</b><span class="dim">${c > 0 ? 'x' + c : seen ? 'usado' : 'bloqueado'}</span></div>`;
    }).join('');
    const log = s.obtained.length ? [...s.obtained].reverse().map((o) => `<p>${formatDateTime(o.at)} · ${ITEM_CATALOG[o.itemId].name} (${o.source === 'chest' ? 'cofre' : 'pruebas'})</p>`).join('') : '<p class="dim">Aún no has conseguido ningún objeto. ¡Abre cofres!</p>';
    return frameHtml('Inventario', card('Objetos', `<div class="grid">${cells}</div><p class="dim">Los objetos especiales se guardan hasta que los uses para evolucionar.</p>`) + card('Registro de objetos obtenidos', log));
  }
  if (screen === 'chests') {
    const need = GAME_CONFIG.chests.actionsPerChest;
    const un = s.chests.filter((c) => c.openedAt === null), op = s.chests.filter((c) => c.openedAt !== null);
    const list = un.length ? un.map((c) => `<div class="chest"><div class="${opening === c.id ? 'shake' : ''}">${svg(CHEST_SPRITES.closed)}</div><div style="flex:1"><p>Ganado ${formatDateTime(c.earnedAt)}</p><button class="btn sm" data-a="openChest" data-v="${c.id}" ${opening ? 'disabled' : ''}>Abrir</button></div></div>`).join('') : '<p class="dim">No tienes cofres. ¡Cuida a tu mascota!</p>';
    const rw = shown ? `<div class="reward">${svg(CHEST_SPRITES.open)}<h2>¡Recompensas!</h2><div class="grid" style="justify-content:center">${shown.map((id) => `<div style="text-align:center">${svg(ITEM_SPRITES[id], { w: 56 })}<p>${ITEM_CATALOG[id].name}</p></div>`).join('')}</div></div>` : '';
    const done = op.length ? [...op].reverse().map((c) => `<p>${formatDateTime(c.openedAt)} · ${c.rewards.map((r) => ITEM_CATALOG[r].name).join(', ')}</p>`).join('') : '<p class="dim">Todavía no has abierto ninguno.</p>';
    return frameHtml('Cofres', card('Próximo cofre', `<p>Cumple ${need} peticiones para ganar un cofre (${s.actionsTowardChest}/${need}).</p>`) + card(`Sin abrir (${un.length})`, list + rw) + card(`Cofres abiertos (${op.length})`, done));
  }
  if (screen === 'evolution') {
    const st = evolutionStatus(s, n), days = daysInPhase(s, n);
    const hist = s.pet.evolutions.length ? s.pet.evolutions.map((e) => `<p>${formatDateTime(e.at)} · ${GAME_CONFIG.phases[e.from].label} → ${GAME_CONFIG.phases[e.to].label}</p>`).join('') : '<p class="dim">Todavía ninguna.</p>';
    const next = st ? card(`${GAME_CONFIG.phases[st.from].label} → ${GAME_CONFIG.phases[st.to].label}`,
      `<div style="display:flex;justify-content:space-around;align-items:center">${svg(PET_SPRITES[st.from], { w: 80 })}<span>➜</span>${svg(PET_SPRITES[st.to], { w: 80, dim: !st.ready })}</div>
       <p>${days >= st.requiredDays ? '✅' : '⬜'} Días en esta fase: ${Math.min(days, st.requiredDays)}/${st.requiredDays}</p>
       <p>${st.hasItem ? '✅' : '⬜'} Objeto: ${ITEM_CATALOG[st.requiredItem].name} ${st.hasItem ? '(en el inventario)' : '(consíguelo en un cofre)'}</p>
       <button class="btn sm" data-a="evolve" ${st.ready ? '' : 'disabled'}>${st.ready ? '¡Evolucionar!' : 'Aún no cumple los requisitos'}</button>`)
      : card('Fase final', '<p>Tu mascota ya es un dragón. No hay más evoluciones.</p>');
    return frameHtml('Evolución', next + card('Evoluciones logradas', hist));
  }
  if (screen === 'history') {
    const past = s.pastGames.length ? card('Partidas anteriores', s.pastGames.map((g) => `<p>#${g.gen} ${esc(g.name)}: llegó a ${GAME_CONFIG.phases[g.finalPhase].label} · ${formatDateTime(g.createdAt)} → ${formatDateTime(g.endedAt)}</p>`).join('')) : '';
    return frameHtml('Historial', past + card(`Partida actual (#${s.gen})`, [...s.history].reverse().map((h) => `<p>${HIST[h.type]} ${formatDateTime(h.at)} — ${esc(h.text)}</p>`).join('')));
  }
  if (screen === 'settings') {
    return frameHtml('Ajustes',
      card('Mascota', `<input type="text" id="name-input" maxlength="16" value="${esc(s.pet.name)}"><button class="btn sm" data-a="rename">Cambiar nombre</button>`) +
      card('Sonido', sw('Efectos retro', 'sound') + '<p class="dim">Sonidos de 8 bits generados al momento, sin archivos de audio.</p>') +
      card('Avisos', sw('Notificaciones', 'notifications') + '<p class="dim">En la web solo se avisa mientras la app esté abierta o en segundo plano; el navegador no permite avisos programados con la app cerrada.</p>') +
      card('Desarrollo', sw('Modo de pruebas (botón 🛠)', 'devMode')));
  }
  if (screen === 'debug') {
    const b = (label, a, v = '', cls = 'c-nav') => `<button class="btn sm ${cls}" data-a="${a}" data-v="${v}">${label}</button>`;
    const stats = Object.keys(STAT_LABEL).map((k) => `<div class="stepper">${b('−10', 'dstat', k + ':-10')}<span>${STAT_LABEL[k]} ${s.pet.stats[k]}</span>${b('+10', 'dstat', k + ':10')}</div>`).join('');
    return frameHtml('🛠 Modo de pruebas',
      card('Estado actual', `<p>${esc(s.pet.name)} · fase ${s.pet.phase} · ${s.pet.alive ? 'vivo' : 'muerto'}</p><p class="dim">Reloj del juego adelantado ${Math.round(s.clockOffsetMs / 3600000)} h</p>`) +
      card('1-3 · Cambiar de fase', `<div class="row">${b('Slime', 'dphase', 'slime')}${b('Koi', 'dphase', 'koi')}${b('Dragón', 'dphase', 'dragon')}</div>`) +
      card('4 · Añadir días de juego', stepper('día(s)', dbgDays, 'dDaysDec', 'dDaysInc') + b(`Añadir ${dbgDays} día(s)`, 'dAddDays', '', '')) +
      card('5 · Simular paso de horas', stepper('hora(s)', dbgHours, 'dHoursDec', 'dHoursInc') + b(`Simular ${dbgHours} hora(s)`, 'dSim', '', '')) +
      card('6-7 · Objetos y 8 · Cofres', `<div class="row">${b('+ Banda', 'dgive', 'banda', '')}${b('+ Alas', 'dgive', 'alas', '')}</div>${b('Abrir cofre gratis', 'dchest', '', '')}${dbgRewards ? `<p>Obtenido: ${dbgRewards}</p>` : ''}`) +
      card('9-10 · Estadísticas', b('Todas al 100', 'dfill', '', '') + stats) +
      card('11-12 · Muerte', `<div class="row">${b('Forzar muerte', 'dkill', '', 'c-bad')}${b('Revivir', 'drevive', '', 'c-good')}</div>`) +
      card('13 · Reiniciar partida', b('Reiniciar completamente', 'dreset', '', 'c-bad')));
  }
  return '';
}

/* ---------- Render ---------- */
function render() {
  $('#app').innerHTML = homeHtml();
  $('#debug-fab').hidden = !state.settings.devMode;
  const sh = $('#sheet');
  if (!screen) { sh.hidden = true; sh.innerHTML = ''; lastScreen = null; return; }
  const top = screen === lastScreen ? (sh.querySelector('.sheet-body')?.scrollTop ?? 0) : 0;
  sh.hidden = false; sh.innerHTML = sheetHtml();
  const body = sh.querySelector('.sheet-body');
  if (body) body.scrollTop = top;
  lastScreen = screen;
}

/* ---------- Transformación ---------- */
function paintEvoSprite() {
  const el = $('#evo-sprite');
  if (!el || !evoFx) return;
  const reveal = evoFx.stage === 'reveal';
  el.innerHTML = svg(petSprite(reveal ? evoFx.to : evoFx.from, reveal ? 'attention' : 'evolve'));
}
function startEvo(from, to) {
  const final = to === 'dragon', el = $('#evo');
  evoFx = { from, to, stage: 'charge' };
  el.className = 'phase-' + (final ? 'dragon' : to);
  el.hidden = false;
  el.innerHTML = '<div class="flash"></div><div class="t" id="evo-t">¡Algo está pasando…!</div><div class="pet pet-evolve" id="evo-pet"><div id="evo-sprite"></div></div><div id="evo-btn"></div>';
  paintEvoSprite();
  beep(SFX.evolve);
  const charge = final ? 3800 : 2400;
  setTimeout(() => { const f = el.querySelector('.flash'); if (final) f.classList.add('long'); f.classList.add('go'); evoFx.stage = 'flash'; }, charge);
  setTimeout(() => {
    evoFx.stage = 'reveal';
    const name = esc(state.pet.name);
    $('#evo-t').textContent = final ? `¡${state.pet.name} remontó la cascada\ny se convirtió en DRAGÓN!` : `¡${state.pet.name} se transformó\nen ${GAME_CONFIG.phases[to].label}!`;
    $('#evo-pet').className = 'pet pet-attention';
    $('#evo-pet').insertAdjacentHTML('beforeend', fxHtml('star'));
    $('#evo-btn').innerHTML = `<button class="btn c-play" data-a="evoClose">Continuar</button>`;
    void name; paintEvoSprite();
  }, charge + 450);
}

/* ---------- Acciones ---------- */
const A = {
  act(k) {
    const { state: s, result } = doAction(state, k, gameNow());
    if (result.ok) {
      event = { id: ++evSeq, type: k, at: gameNow(), fx: FXK[k] };
      setTimeout(() => { event = null; render(); }, 1850);
      beep(SFX[k]);
      if (result.chestEarned) toast('¡Has ganado un cofre!');
    } else { toast('Ahora no necesita eso'); beep(SFX.no); }
    commit(s, true);
  },
  needs() { showNeeds = !showNeeds; render(); },
  screen(v) { screen = v; render(); },
  close() { screen = null; shown = null; render(); },
  evolve() {
    const r = doEvolve(state, gameNow());
    if (!r.ok) { toast('Aún no cumple los requisitos'); return; }
    commit(r.state, true);
    startEvo(r.from, r.to);
  },
  evoClose() { $('#evo').hidden = true; $('#evo').innerHTML = ''; evoFx = null; },
  restart() { event = null; commit(restartGame(state, gameNow()), true); },
  openChest(id) {
    if (opening) return;
    opening = id; shown = null; render();
    setTimeout(() => {
      const r = doOpenChest(state, id, gameNow(), Math.random);
      opening = null;
      if (r.ok) { shown = r.rewards; beep(SFX.chest); commit(r.state, true); } else render();
    }, 750);
  },
  toggle(k) {
    const on = !state.settings[k];
    commit({ ...state, settings: { ...state.settings, [k]: on } }, true);
    if (k === 'notifications' && on && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  },
  rename() {
    const name = $('#name-input').value.trim().slice(0, 16);
    if (name) { commit({ ...state, pet: { ...state.pet, name } }, true); toast('Nombre cambiado'); }
  },
  // Modo de pruebas
  dphase: (v) => mutate((g, n) => dbg.debugSetPhase(g, v, n)),
  dDaysDec() { dbgDays = Math.max(1, dbgDays - 1); render(); }, dDaysInc() { dbgDays++; render(); },
  dHoursDec() { dbgHours = Math.max(1, dbgHours - 1); render(); }, dHoursInc() { dbgHours++; render(); },
  dAddDays: () => mutate((g, n) => dbg.debugAddDays(g, dbgDays, n)),
  dSim: () => mutate((g, n) => dbg.debugSimulateHours(g, dbgHours, n)),
  dgive: (v) => mutate((g, n) => dbg.debugGiveItem(g, v, n)),
  dchest: () => mutate((g, n) => { const r = dbg.debugOpenFreeChest(g, n, mulberry32(Date.now())); dbgRewards = r.rewards.map((id) => ITEM_CATALOG[id].name).join(', '); return r.state; }),
  dfill: () => mutate((g, n) => dbg.debugFillStats(g, n)),
  dstat(v) { const [k, d] = v.split(':'); mutate((g, n) => dbg.debugSetStat(g, k, g.pet.stats[k] + Number(d), n)); },
  dkill: () => mutate((g, n) => dbg.debugKill(g, n)),
  drevive: () => mutate((g, n) => dbg.debugRevive(g, n)),
  dreset() { if (confirm('Se borrará todo, incluido el historial. ¿Reiniciar?')) mutate((g, n) => dbg.debugFullReset(g, n)); },
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled || !A[el.dataset.a]) return;
  A[el.dataset.a](el.dataset.v);
});

/* ---------- Arranque ---------- */
let raw = null;
try { raw = localStorage.getItem(KEY); } catch { /* modo privado */ }
state = advanceTime(hydrateState(raw, Date.now()), Date.now()); // la app pudo estar cerrada horas: se cobran aquí
commit(state, true);
setInterval(() => commit(advanceTime(state, gameNow()), false), 1000);
setInterval(() => {
  frame++;
  const a = petAnim(), el = $('#pet-sprite');
  if (el && state.pet.alive) el.innerHTML = svg(petSprite(state.pet.phase, a));
  paintEvoSprite();
}, 250);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else commit(advanceTime(state, gameNow()), false); });
window.addEventListener('pagehide', save);
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__koi = { get state() { return state; } }; // útil para depurar desde la consola
