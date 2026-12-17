import { DAY_MS } from './gameConfig.js';
const pad = (n) => String(n).padStart(2, '0');
export function startOfLocalDay(ts) {
    const d = new Date(ts);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
export function nextLocalDay(dayStart) {
    const d = new Date(dayStart);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
}
export function localTimeAt(dayStart, hour) {
    const d = new Date(dayStart);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour).getTime();
}
export function dayKey(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function formatClock(ts) {
    const d = new Date(ts);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function formatDateTime(ts) {
    const d = new Date(ts);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${formatClock(ts)}`;
}
/** Días completos (24 h reales) entre dos marcas de tiempo. */
export function wholeDaysBetween(from, to) {
    return Math.max(0, Math.floor((to - from) / DAY_MS));
}
