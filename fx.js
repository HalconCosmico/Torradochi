export const FX_SPRITES = {
    heart: { palette: { R: '#ff5d8f' }, grid: ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'] },
    bubble: { palette: { C: '#8fe3ff', W: '#ffffff' }, grid: ['.CCCC.', 'C.WW.C', 'C.W..C', 'C....C', 'C....C', '.CCCC.'] },
    food: { palette: { G: '#3fae67', R: '#e8413c', W: '#ffd1d1' }, grid: ['..G...', '.RRRR.', 'RWRRRR', 'RRRRRR', '.RRRR.', '..RR..'] },
    ball: { palette: { O: '#7a4a00', Y: '#ffd04a', W: '#ffffff' }, grid: ['..OOO..', '.OYYYO.', 'OYWYYYO', 'OYYYYYO', 'OYYYYYO', '.OYYYO.', '..OOO..'] },
    star: { palette: { Y: '#ffe36b' }, grid: ['..Y..', '..Y..', 'YYYYY', '.YYY.', '.Y.Y.'] },
    zzz: { palette: { Z: '#ffffff' }, grid: ['ZZZZZ', '...Z.', '..Z..', '.Z...', 'ZZZZZ'] },
};
/** Icono de cada tipo de petición (para los indicadores sobre la mascota). */
export const NEED_FX = { eat: 'food', play: 'ball', clean: 'bubble', special: 'star' };
