export const HOUR_MS = 3600000;
export const DAY_MS = 24 * HOUR_MS;
export const STATE_VERSION = 1;
export const GAME_CONFIG = {
    stats: { max: 100, initial: 100, penaltyPerHour: 5, rewardPerAction: 40 },
    phases: {
        slime: {
            label: 'Slime',
            needs: [
                { kind: 'eat', stat: 'hunger', hours: [8, 18], deadlineHours: 8, actionsRequired: 1 },
                { kind: 'play', stat: 'fun', hours: [16], deadlineHours: 8, actionsRequired: 1 },
                { kind: 'clean', stat: 'hygiene', hours: [10, 20], deadlineHours: 8, actionsRequired: 1 },
            ],
        },
        koi: {
            label: 'Pez koi',
            needs: [
                { kind: 'eat', stat: 'hunger', hours: [8, 18], deadlineHours: 8, actionsRequired: 1 },
                { kind: 'play', stat: 'fun', hours: [11, 15, 19], deadlineHours: 4, actionsRequired: 1 },
                { kind: 'clean', stat: 'hygiene', hours: [12], deadlineHours: 8, actionsRequired: 1 },
            ],
        },
        dragon: {
            label: 'Dragón',
            needs: [
                // La estadística que recupera la interacción especial es configurable (`stat`).
                { kind: 'special', stat: 'fun', hours: [9], deadlineHours: 18, actionsRequired: 1 },
            ],
        },
    },
    evolutions: [
        { from: 'slime', to: 'koi', requiredDays: 5, requiredItem: 'banda' },
        { from: 'koi', to: 'dragon', requiredDays: 10, requiredItem: 'alas' },
    ],
    chests: {
        actionsPerChest: 3, // cada N peticiones cumplidas se gana un cofre
        randomRolls: 2, // objetos aleatorios por cofre
        guaranteedEvolutionItem: true, // el 1.er cofre de cada fase incluye su objeto de evolución si no se tiene
        lootTable: [
            { itemId: 'perla', weight: 50 },
            { itemId: 'escama', weight: 35 },
            { itemId: 'estrella', weight: 15 },
        ],
    },
    history: { maxEntries: 500 },
    requests: { retentionDays: 7 },
    defaults: {
        petName: 'Koi',
        settings: { sound: true, music: false, notifications: true, devMode: true },
    },
    notifications: { horizonHours: 36, maxScheduled: 12 },
};
// Catálogo ampliable: añadir un objeto = añadir una entrada aquí + su sprite en sprites/items.ts
export const ITEM_CATALOG = {
    banda: { id: 'banda', name: 'Banda', description: 'Necesaria para que el slime evolucione a pez koi.', rarity: 'special', unique: true },
    alas: { id: 'alas', name: 'Alas', description: 'Necesarias para que el koi remonte la cascada y sea dragón.', rarity: 'special', unique: true },
    perla: { id: 'perla', name: 'Perla', description: 'Brilla con la luz del estanque.', rarity: 'common', unique: false },
    escama: { id: 'escama', name: 'Escama', description: 'Una escama que reluce.', rarity: 'common', unique: false },
    estrella: { id: 'estrella', name: 'Estrella', description: 'Cayó de la cascada celeste.', rarity: 'rare', unique: false },
};
export const STAT_LABEL = { hunger: 'Hambre', fun: 'Diversión', hygiene: 'Higiene' };
export const ACTION_LABEL = { eat: 'Comer', play: 'Jugar', clean: 'Limpiar', special: 'Interacción especial' };
export const PHASE_ORDER = ['slime', 'koi', 'dragon'];
