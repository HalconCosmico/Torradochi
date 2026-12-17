import { GAME_CONFIG, STATE_VERSION } from './gameConfig.js';
import { addHistory } from './history.js';
import { fullStats } from './stats.js';
export function createPet(name, now) {
    return {
        name, phase: 'slime', alive: true, createdAt: now, phaseStartedAt: now, evolutions: [],
        stats: fullStats(), requests: [], lastGeneratedAt: now, lastUpdate: now, diedAt: null, deathCause: null,
    };
}
export function createInitialState(now, name = GAME_CONFIG.defaults.petName) {
    const state = {
        version: STATE_VERSION, gen: 1, pet: createPet(name, now), inventory: {}, chests: [], obtained: [],
        actionsTowardChest: 0, chestSeq: 0, history: [], historySeq: 0, pastGames: [],
        settings: { ...GAME_CONFIG.defaults.settings }, clockOffsetMs: 0,
    };
    return addHistory(state, 'created', `${name} ha nacido como slime`, now);
}
