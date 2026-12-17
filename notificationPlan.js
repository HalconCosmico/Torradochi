// Calcula (sin tocar Expo) qué avisos programar: uno por horario de petición futuro, agrupados.
import { GAME_CONFIG, HOUR_MS } from './gameConfig.js';
import { localTimeAt, nextLocalDay, startOfLocalDay } from './time.js';
const PHRASE = {
    eat: 'tiene hambre', play: 'quiere jugar', clean: 'necesita un baño', special: 'espera su interacción especial',
};
export function planNotifications(state, now) {
    const { pet } = state;
    if (!pet.alive || !state.settings.notifications)
        return [];
    const { horizonHours, maxScheduled } = GAME_CONFIG.notifications;
    const end = now + horizonHours * HOUR_MS;
    const byTime = new Map();
    for (let day = startOfLocalDay(now); day <= end; day = nextLocalDay(day)) {
        for (const rule of GAME_CONFIG.phases[pet.phase].needs) {
            for (const h of rule.hours) {
                const at = localTimeAt(day, h);
                if (at > now && at <= end)
                    byTime.set(at, [...(byTime.get(at) ?? []), rule.kind]);
            }
        }
    }
    return [...byTime.entries()].sort((a, b) => a[0] - b[0]).slice(0, maxScheduled).map(([at, kinds]) => ({
        at, kinds, title: pet.name, body: `${pet.name} ${kinds.map((k) => PHRASE[k]).join(' y ')}`,
    }));
}
