import { ITEM_CATALOG } from './gameConfig.js';
export const hasEverObtained = (s, itemId) => s.obtained.some((o) => o.itemId === itemId);
export const itemCount = (s, itemId) => s.inventory[itemId] ?? 0;
/** Añade un objeto. Los únicos no se duplican (salvo `force`, solo modo pruebas). */
export function addItem(s, itemId, source, at, opts = {}) {
    const def = ITEM_CATALOG[itemId];
    if (!def)
        throw new Error(`Objeto desconocido: ${itemId}`);
    if (def.unique && !opts.force && (itemCount(s, itemId) > 0 || hasEverObtained(s, itemId)))
        return s;
    if (def.unique && opts.force && itemCount(s, itemId) > 0)
        return s;
    const entry = { id: `${s.gen}-${s.obtained.length + 1}`, itemId, at, source, ...(opts.chestId ? { chestId: opts.chestId } : {}) };
    return { ...s, inventory: { ...s.inventory, [itemId]: itemCount(s, itemId) + 1 }, obtained: [...s.obtained, entry] };
}
export function consumeItem(s, itemId) {
    const n = itemCount(s, itemId);
    if (n <= 0)
        return null;
    const inventory = { ...s.inventory };
    if (n === 1)
        delete inventory[itemId];
    else
        inventory[itemId] = n - 1;
    return { ...s, inventory };
}
