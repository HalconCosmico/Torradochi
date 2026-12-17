// Fachada que usa la interfaz. Cada operación pone antes el juego al día con `advanceTime`.
import { ACTION_LABEL, GAME_CONFIG, STAT_LABEL } from './gameConfig.js';
import { grantChest, openChest, mulberry32 } from './chests.js';
import { applyEvolution } from './evolution.js';
import { addHistory } from './history.js';
import { pendingRequests } from './needs.js';
import { addToStat } from './stats.js';
import { createPet } from './state.js';
import { advanceTime } from './timeEngine.js';
export { advanceTime, openChest, mulberry32 };
export function doAction(state, kind, now) {
    let s = advanceTime(state, now);
    if (!s.pet.alive)
        return { state: s, result: { ok: false, reason: 'dead' } };
    const req = pendingRequests(s.pet, kind)[0];
    // Sin petición pendiente no se puede repetir la acción: no hay efecto ni recompensa.
    if (!req)
        return { state: s, result: { ok: false, reason: 'no_request' } };
    const done = req.actionsDone + 1;
    const fulfilled = done >= req.actionsRequired;
    const before = s.pet.stats[req.stat];
    const stats = fulfilled ? addToStat(s.pet.stats, req.stat, GAME_CONFIG.stats.rewardPerAction) : s.pet.stats;
    const gained = stats[req.stat] - before;
    const requests = s.pet.requests.map((r) => r.id === req.id ? { ...r, actionsDone: done, status: fulfilled ? 'done' : r.status, fulfilledAt: fulfilled ? now : null } : r);
    s = { ...s, pet: { ...s.pet, stats, requests } };
    s = addHistory(s, 'action', `${ACTION_LABEL[kind]}: ${STAT_LABEL[req.stat]} +${gained}`, now);
    let chestEarned = false;
    if (fulfilled) {
        const count = s.actionsTowardChest + 1;
        if (count >= GAME_CONFIG.chests.actionsPerChest) {
            s = grantChest({ ...s, actionsTowardChest: 0 }, now);
            s = addHistory(s, 'chest', '¡Has ganado un cofre!', now);
            chestEarned = true;
        }
        else
            s = { ...s, actionsTowardChest: count };
    }
    return { state: s, result: { ok: true, kind, stat: req.stat, gained, chestEarned } };
}
export function doEvolve(state, now) {
    return applyEvolution(advanceTime(state, now), now);
}
export function doOpenChest(state, chestId, now, rng = Math.random) {
    return openChest(advanceTime(state, now), chestId, now, rng);
}
/** Nueva partida: conserva el historial y archiva la partida anterior. */
export function restartGame(state, now, name) {
    const p = state.pet;
    const petName = name ?? p.name;
    const base = {
        ...state, gen: state.gen + 1, pet: createPet(petName, now), inventory: {}, chests: [], obtained: [],
        actionsTowardChest: 0, chestSeq: 0,
        pastGames: [...state.pastGames, { gen: state.gen, name: p.name, createdAt: p.createdAt, endedAt: p.diedAt ?? now, finalPhase: p.phase, deathCause: p.deathCause }],
    };
    return addHistory(base, 'created', `${petName} ha nacido como slime (partida ${base.gen})`, now);
}
