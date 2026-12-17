import { STATE_VERSION } from './gameConfig.js';
import { createInitialState } from './state.js';
export const serializeState = (s) => JSON.stringify(s);
/** Recupera un estado guardado. Rellena campos nuevos para que actualizar la app no reinicie el progreso. */
export function hydrateState(raw, now) {
    if (!raw)
        return createInitialState(now);
    try {
        const p = JSON.parse(raw);
        if (!p || typeof p !== 'object' || !p.pet)
            return createInitialState(now);
        const base = createInitialState(now);
        return { ...base, ...p, pet: { ...base.pet, ...p.pet }, settings: { ...base.settings, ...p.settings }, version: STATE_VERSION };
    }
    catch {
        return createInitialState(now);
    }
}
