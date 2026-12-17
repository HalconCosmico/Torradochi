import { ACTION_LABEL, STAT_LABEL } from './gameConfig.js';
import { addHistory } from './history.js';
import { applyPenalties, generateRequests, pruneRequests } from './needs.js';
/** Pone al día el juego hasta `now`: genera peticiones y cobra penalizaciones. Idempotente. */
export function advanceTime(state, now) {
    const pet = state.pet;
    if (!pet.alive || now <= pet.lastUpdate)
        return state;
    const created = generateRequests(pet, now);
    const withReqs = { ...pet, requests: [...pet.requests, ...created], lastGeneratedAt: now };
    const res = applyPenalties(withReqs, now);
    let next = { ...state, pet: pruneRequests({ ...res.pet, lastUpdate: now }, now) };
    for (const r of res.missed) {
        next = addHistory(next, 'missed', `Petición sin atender: ${ACTION_LABEL[r.kind]} (−${r.penaltyPoints} ${STAT_LABEL[r.stat]})`, r.deadlineAt);
    }
    if (res.death) {
        const why = res.death.cause === 'debug' ? '' : `: ${STAT_LABEL[res.death.cause]} llegó a 0`;
        next = addHistory(next, 'death', `${pet.name} ha muerto${why}`, res.death.at);
    }
    return next;
}
