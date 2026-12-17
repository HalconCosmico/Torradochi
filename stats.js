import { GAME_CONFIG } from './gameConfig.js';
export const clampStat = (v) => Math.max(0, Math.min(GAME_CONFIG.stats.max, Math.round(v)));
export const fullStats = () => ({ hunger: 100, fun: 100, hygiene: 100 });
export function addToStat(stats, stat, amount) {
    return { ...stats, [stat]: clampStat(stats[stat] + amount) };
}
