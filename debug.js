// Modo de pruebas: operaciones de administración sobre el estado (la UI las llama desde el panel).
import { DAY_MS, HOUR_MS, ITEM_CATALOG, GAME_CONFIG } from './gameConfig.js';
import { grantChest, openChest } from './chests.js';
import { addHistory } from './history.js';
import { addItem } from './inventory.js';
import { clampStat, fullStats } from './stats.js';
import { createInitialState } from './state.js';
import { advanceTime } from './timeEngine.js';
const cancelPending = (s) => ({
    ...s, pet: { ...s.pet, requests: s.pet.requests.map((r) => (r.status === 'pending' ? { ...r, status: 'cancelled' } : r)) },
});
export function debugSetPhase(s, phase, now) {
    const c = cancelPending(s);
    const next = { ...c, pet: { ...c.pet, phase, phaseStartedAt: now, lastGeneratedAt: now, lastUpdate: Math.max(c.pet.lastUpdate, now) } };
    return addHistory(next, 'debug', `[Pruebas] Fase cambiada a ${GAME_CONFIG.phases[phase].label}`, now);
}
/** Retrasa las fechas de creación y de fase: simula días jugados sin cobrar penalizaciones. */
export function debugAddDays(s, days, now) {
    const shift = days * DAY_MS;
    const next = { ...s, pet: { ...s.pet, createdAt: s.pet.createdAt - shift, phaseStartedAt: s.pet.phaseStartedAt - shift } };
    return addHistory(next, 'debug', `[Pruebas] +${days} día(s) de juego`, now);
}
/** Adelanta el reloj del juego `hours` horas y calcula todo lo pendiente (como si la app hubiera estado cerrada). */
export function debugSimulateHours(s, hours, now) {
    const shifted = { ...s, clockOffsetMs: s.clockOffsetMs + hours * HOUR_MS };
    const target = now + hours * HOUR_MS;
    return addHistory(advanceTime(shifted, target), 'debug', `[Pruebas] Simuladas ${hours} hora(s)`, target);
}
export function debugGiveItem(s, itemId, now) {
    const next = addItem(s, itemId, 'debug', now, { force: true });
    return addHistory(next, 'debug', `[Pruebas] Objeto añadido: ${ITEM_CATALOG[itemId].name}`, now);
}
export function debugOpenFreeChest(s, now, rng) {
    const g = grantChest(s, now);
    const id = g.chests[g.chests.length - 1].id;
    const res = openChest(g, id, now, rng);
    return { state: res.state, rewards: res.ok ? res.rewards : [] };
}
export function debugFillStats(s, now) {
    return addHistory({ ...s, pet: { ...s.pet, stats: fullStats() } }, 'debug', '[Pruebas] Estadísticas al 100', now);
}
export function debugSetStat(s, stat, value, now) {
    const v = clampStat(value);
    let next = { ...s, pet: { ...s.pet, stats: { ...s.pet.stats, [stat]: v } } };
    if (v <= 0 && next.pet.alive)
        next = debugKill(next, now, stat);
    return addHistory(next, 'debug', `[Pruebas] ${stat} = ${v}`, now);
}
export function debugKill(s, now, cause = 'debug') {
    const c = cancelPending(s);
    const next = { ...c, pet: { ...c.pet, alive: false, diedAt: now, deathCause: cause } };
    return addHistory(next, 'death', `${s.pet.name} ha muerto${cause === 'debug' ? ' (forzado desde pruebas)' : ''}`, now);
}
export function debugRevive(s, now) {
    const c = cancelPending(s);
    const next = { ...c, pet: { ...c.pet, alive: true, diedAt: null, deathCause: null, stats: fullStats(), lastGeneratedAt: now, lastUpdate: now } };
    return addHistory(next, 'revive', `${s.pet.name} ha revivido`, now);
}
/** Borra todo (también el historial) conservando los ajustes. */
export function debugFullReset(s, now) {
    return { ...createInitialState(now, s.pet.name), settings: s.settings };
}
