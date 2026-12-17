// Peticiones y penalizaciones calculadas SIEMPRE con marcas de tiempo (nunca con temporizadores).
import { GAME_CONFIG, HOUR_MS, DAY_MS } from './gameConfig.js';
import { dayKey, localTimeAt, nextLocalDay, startOfLocalDay } from './time.js';
/** Peticiones nuevas cuyo horario cae en (lastGeneratedAt, now]. Idempotente gracias al id. */
export function generateRequests(pet, now) {
    const out = [];
    if (!pet.alive || now <= pet.lastGeneratedAt)
        return out;
    const known = new Set(pet.requests.map((r) => r.id));
    const rules = GAME_CONFIG.phases[pet.phase].needs;
    for (let day = startOfLocalDay(pet.lastGeneratedAt); day <= now; day = nextLocalDay(day)) {
        for (const rule of rules) {
            for (const hour of rule.hours) {
                const at = localTimeAt(day, hour);
                if (at <= pet.lastGeneratedAt || at > now)
                    continue;
                const id = `${pet.phase}:${dayKey(day)}:${rule.kind}:${hour}`;
                if (known.has(id))
                    continue;
                out.push({
                    id, kind: rule.kind, stat: rule.stat, issuedAt: at, deadlineAt: at + rule.deadlineHours * HOUR_MS,
                    status: 'pending', actionsDone: 0, actionsRequired: rule.actionsRequired,
                    penaltyHours: 0, penaltyPoints: 0, fulfilledAt: null,
                });
            }
        }
    }
    return out.sort((a, b) => a.issuedAt - b.issuedAt);
}
/**
 * Aplica -5 por cada hora completa que una petición lleva pendiente (hasta su hora límite).
 * `penaltyHours` guarda lo ya cobrado, así que repetirlo con el mismo `now` no cambia nada.
 * Los eventos se procesan en orden cronológico para fijar con precisión la hora y causa de la muerte.
 */
export function applyPenalties(pet, now) {
    if (!pet.alive)
        return { pet, missed: [], death: null };
    const reqs = pet.requests.map((r) => ({ ...r }));
    const events = [];
    reqs.forEach((r, i) => {
        if (r.status !== 'pending')
            return;
        const maxK = Math.floor((r.deadlineAt - r.issuedAt) / HOUR_MS);
        for (let k = r.penaltyHours + 1; k <= maxK; k++) {
            const t = r.issuedAt + k * HOUR_MS;
            if (t > now)
                break;
            events.push({ t, i, k });
        }
    });
    events.sort((a, b) => a.t - b.t || a.i - b.i);
    const stats = { ...pet.stats };
    let death = null;
    for (const ev of events) {
        const r = reqs[ev.i];
        const before = stats[r.stat];
        const after = Math.max(0, before - GAME_CONFIG.stats.penaltyPerHour);
        stats[r.stat] = after;
        r.penaltyHours = ev.k;
        r.penaltyPoints += before - after;
        if (after <= 0) {
            death = { at: ev.t, cause: r.stat };
            break;
        }
    }
    const missed = [];
    let finalReqs = reqs;
    if (death) {
        const d = death;
        finalReqs = reqs
            .filter((r) => r.issuedAt <= d.at)
            .map((r) => (r.status === 'pending' ? { ...r, status: 'cancelled' } : r));
    }
    else {
        for (const r of reqs) {
            if (r.status === 'pending' && r.deadlineAt <= now) {
                r.status = 'missed';
                missed.push(r);
            }
        }
    }
    return {
        pet: { ...pet, stats, requests: finalReqs, alive: !death, diedAt: death ? death.at : null, deathCause: death ? death.cause : null },
        missed, death,
    };
}
export const pendingRequests = (pet, kind) => pet.requests.filter((r) => r.status === 'pending' && (!kind || r.kind === kind)).sort((a, b) => a.issuedAt - b.issuedAt);
export function pruneRequests(pet, now) {
    const limit = now - GAME_CONFIG.requests.retentionDays * DAY_MS;
    return { ...pet, requests: pet.requests.filter((r) => r.status === 'pending' || r.issuedAt >= limit) };
}
