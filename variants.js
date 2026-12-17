const at = (g, r, c) => g[r]?.[c];
const set = (g, r, c, ch) => { if (g[r] && g[r][c] !== undefined)
    g[r][c] = ch; };
const toMatrix = (g) => g.map((row) => row.split(''));
const toGrid = (m) => m.map((row) => row.join(''));
/** Ojos cerrados: la fila superior de cada ojo (2x2) se rellena con el color del cuerpo. */
export function closeEyes(grid, bodyChar = 'B') {
    const m = toMatrix(grid);
    grid.forEach((row, r) => row.split('').forEach((ch, c) => {
        if (ch === 'E' && at(grid, r + 1, c) === 'E')
            set(m, r, c, bodyChar);
    }));
    return toGrid(m);
}
/** Boca abierta: cada pixel de boca crece una fila hacia abajo. */
export function openMouth(grid) {
    const m = toMatrix(grid);
    grid.forEach((row, r) => row.split('').forEach((ch, c) => {
        const below = at(grid, r + 1, c);
        if (ch === 'M' && below && below !== '.')
            set(m, r + 1, c, 'M');
    }));
    return toGrid(m);
}
export const silhouette = (palette, color = '#ffffff') => Object.fromEntries(Object.keys(palette).map((k) => [k, color]));
export function grayscale(palette) {
    return Object.fromEntries(Object.entries(palette).map(([k, hex]) => {
        const n = parseInt(hex.slice(1), 16);
        const y = Math.round(0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255));
        const g = Math.round(y * 0.8 + 40).toString(16).padStart(2, '0');
        return [k, `#${g}${g}${g}`];
    }));
}
