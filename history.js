import { GAME_CONFIG } from './gameConfig.js';
export function addHistory(state, type, text, at) {
    const id = state.historySeq + 1;
    const history = [...state.history, { id, at, type, text, gen: state.gen }];
    const max = GAME_CONFIG.history.maxEntries;
    return { ...state, history: history.length > max ? history.slice(history.length - max) : history, historySeq: id };
}
