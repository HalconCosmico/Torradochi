import { GAME_CONFIG, PHASE_ORDER } from './gameConfig.js';
import { addHistory } from './history.js';
import { consumeItem, itemCount } from './inventory.js';
import { ITEM_CATALOG } from './gameConfig.js';
import { wholeDaysBetween } from './time.js';
export const daysInPhase = (s, now) => wholeDaysBetween(s.pet.phaseStartedAt, now);
export const daysAlive = (s, now) => wholeDaysBetween(s.pet.createdAt, s.pet.alive ? now : s.pet.diedAt ?? now);
export function evolutionStatus(s, now) {
    const rule = GAME_CONFIG.evolutions.find((e) => e.from === s.pet.phase);
    if (!rule)
        return null; // fase final
    const days = daysInPhase(s, now);
    const hasItem = itemCount(s, rule.requiredItem) > 0;
    return { from: rule.from, to: rule.to, requiredDays: rule.requiredDays, days, requiredItem: rule.requiredItem, hasItem,
        ready: s.pet.alive && days >= rule.requiredDays && hasItem };
}
/** Consume el objeto, cambia de fase y reinicia el contador de días de fase. */
export function applyEvolution(s, now) {
    if (!s.pet.alive)
        return { ok: false, state: s, reason: 'dead' };
    const st = evolutionStatus(s, now);
    if (!st)
        return { ok: false, state: s, reason: 'max_phase' };
    if (!st.ready)
        return { ok: false, state: s, reason: 'not_ready' };
    const consumed = consumeItem(s, st.requiredItem);
    if (!consumed)
        return { ok: false, state: s, reason: 'not_ready' };
    const pet = {
        ...consumed.pet, phase: st.to, phaseStartedAt: now, lastGeneratedAt: now,
        evolutions: [...consumed.pet.evolutions, { from: st.from, to: st.to, at: now }],
        requests: consumed.pet.requests.map((r) => (r.status === 'pending' ? { ...r, status: 'cancelled' } : r)),
    };
    const next = addHistory({ ...consumed, pet }, 'evolution', `${pet.name} evolucionó: ${GAME_CONFIG.phases[st.from].label} → ${GAME_CONFIG.phases[st.to].label} (usó ${ITEM_CATALOG[st.requiredItem].name})`, now);
    return { ok: true, state: next, from: st.from, to: st.to };
}
export const nextPhase = (p) => PHASE_ORDER[PHASE_ORDER.indexOf(p) + 1] ?? null;
