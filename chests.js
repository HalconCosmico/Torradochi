import { GAME_CONFIG, ITEM_CATALOG } from './gameConfig.js';
import { addHistory } from './history.js';
import { addItem, hasEverObtained } from './inventory.js';
export function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
export function grantChest(s, now) {
    const seq = s.chestSeq + 1;
    return { ...s, chestSeq: seq, chests: [...s.chests, { id: `chest-${s.gen}-${seq}`, earnedAt: now, openedAt: null, rewards: [] }] };
}
export function evolutionItemForPhase(s) {
    return GAME_CONFIG.evolutions.find((e) => e.from === s.pet.phase)?.requiredItem ?? null;
}
export function rollLoot(s, rng) {
    const cfg = GAME_CONFIG.chests;
    const out = [];
    const evo = evolutionItemForPhase(s);
    if (cfg.guaranteedEvolutionItem && evo && !hasEverObtained(s, evo))
        out.push(evo);
    const total = cfg.lootTable.reduce((acc, l) => acc + l.weight, 0);
    for (let i = 0; i < cfg.randomRolls; i++) {
        let r = rng() * total;
        for (const l of cfg.lootTable) {
            r -= l.weight;
            if (r < 0) {
                out.push(l.itemId);
                break;
            }
        }
    }
    return out;
}
/** Un cofre solo se abre una vez: se marca como abierto en la misma operación que entrega los objetos. */
export function openChest(s, chestId, now, rng) {
    const chest = s.chests.find((c) => c.id === chestId);
    if (!chest)
        return { ok: false, state: s, reason: 'not_found' };
    if (chest.openedAt !== null)
        return { ok: false, state: s, reason: 'already_opened' };
    const rewards = rollLoot(s, rng);
    let next = { ...s, chests: s.chests.map((c) => (c.id === chestId ? { ...c, openedAt: now, rewards } : c)) };
    for (const itemId of rewards)
        next = addItem(next, itemId, 'chest', now, { chestId });
    next = addHistory(next, 'chest', `Cofre abierto: ${rewards.map((r) => ITEM_CATALOG[r].name).join(', ')}`, now);
    return { ok: true, state: next, rewards };
}
