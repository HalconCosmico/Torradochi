import { closeEyes, grayscale, openMouth, silhouette } from './variants.js';
export const PET_SPRITES = {
    slime: {
        palette: { O: '#1f4d3a', L: '#c9f7d4', B: '#6fdc8c', D: '#3fae67', E: '#1b1b2f', R: '#ff9eb5', M: '#1b1b2f' },
        grid: [
            '................',
            '................',
            '................',
            '................',
            '......OOOO......',
            '....OOLLBBOO....',
            '...OLLBBBBBBO...',
            '..OLBBBBBBBBBO..',
            '..OBBBBBBBBBBO..',
            '.OBBEEBBBBEEBBO.',
            '.OBBEEBBBBEEBBO.',
            '.ORRBBBMMBBBRRO.',
            '.ODBBBBBBBBBBDO.',
            '..ODDDDDDDDDDO..',
            '...OOOOOOOOOO...',
            '................',
        ],
    },
    koi: {
        palette: { O: '#7a2a1d', B: '#ff8a3d', L: '#ffe3c2', R: '#e03b2f', F: '#ffc08a', E: '#1b1b2f', M: '#7a2a1d' },
        grid: [
            '................',
            '................',
            '................',
            '........OOO.....',
            '......OFFFFOO...',
            '....OOBBBBBBOO..',
            'OO.OBBBRRRBBBBO.',
            'OFOBBBRRRBBEEBBO',
            'OFFOBBBRRBBEEBBO',
            'OFFOLLLLLLLBBMMO',
            'OFOLLLLLLLLLLOO.',
            'OO.OLLLLLLLOO...',
            '....OOOOOOOO....',
            '................',
            '................',
            '................',
        ],
    },
    dragon: {
        palette: { O: '#2a1f4d', B: '#f0603a', L: '#ffd36b', D: '#b8321a', F: '#3fc1c9', Y: '#fff0a8', E: '#1b1b2f', R: '#ff9eb5', M: '#1b1b2f' },
        grid: [
            '...YY......YY...',
            '...YO.OOOO.OY...',
            '....OOBBBBOO....',
            '...OBBBBBBBBO...',
            '..OBBEEBBEEBBO..',
            '..OBBEEBBEEBBO..',
            '.FOBRRBMMBRRBOF.',
            'FFOBBBBBBBBBBOFF',
            'FFFOBLLLLLLBOFFF',
            '.FFOBLLLLLLBOFF.',
            '..FOBLLLLLLBOF..',
            '...OBBLLLLBBO...',
            '...ODBBBBBBDO...',
            '..OBBBO..OBBBO..',
            '..OOOOO..OOOOO..',
            '................',
        ],
    },
};
/** Fotograma de una animación. `frame` aumenta cada ~500 ms. */
export function petFrame(phase, anim, frame) {
    const base = PET_SPRITES[phase];
    switch (anim) {
        case 'idle': return frame % 6 === 5 ? { ...base, grid: closeEyes(base.grid) } : base; // parpadeo
        case 'eat': return frame % 2 === 0 ? { ...base, grid: openMouth(base.grid) } : base;
        case 'play': return frame % 2 === 0 ? { ...base, grid: closeEyes(base.grid) } : base; // carita feliz
        case 'sleep': return { ...base, grid: closeEyes(base.grid) };
        case 'attention': return base;
        case 'evolve': return { ...base, palette: silhouette(base.palette) };
        case 'dead': return { grid: closeEyes(base.grid), palette: grayscale(base.palette) };
    }
}
