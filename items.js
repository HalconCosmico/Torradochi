const E = '..........';
export const ITEM_SPRITES = {
    banda: {
        palette: { R: '#e8413c', W: '#ff9d98', D: '#a02522' },
        grid: [E, E, '.RRRRRRRR.', 'RWWRRRRRRR', 'RRRRRRRRRR', 'DDDDDDDDDD', '......RR..', '.....RRR..', '....RR.RR.', E],
    },
    alas: {
        palette: { T: '#3fc1c9', W: '#ffffff' },
        grid: [E, 'TT......TT', 'TWT....TWT', 'TWWT..TWWT', 'TWWWTTWWWT', '.TWWWWWWT.', '..TTWWTT..', '....TT....', E, E],
    },
    perla: {
        palette: { O: '#7a6a8a', W: '#ffffff', P: '#e9defa' },
        grid: [E, '...OOOO...', '..OWWPPO..', '.OWWPPPPO.', '.OWPPPPPO.', '.OPPPPPPO.', '..OPPPPO..', '...OOOO...', E, E],
    },
    escama: {
        palette: { O: '#1f6d73', S: '#3fc1c9', L: '#b5f3f6' },
        grid: [E, '...OOOO...', '..OSSSSO..', '.OSLLSSSO.', '.OSLSSSSO.', '.OSSSSSSO.', '..OSSSSO..', '...OOOO...', E, E],
    },
    estrella: {
        palette: { Y: '#ffd93b' },
        grid: ['....YY....', '....YY....', 'YYYYYYYYYY', '.YYYYYYYY.', '..YYYYYY..', '..YYYYYY..', '.YYY..YYY.', '.YY....YY.', E, E],
    },
};
export const CHEST_SPRITES = {
    closed: {
        palette: { O: '#3b2314', B: '#a8663a', L: '#d9915a', D: '#7d4524', Y: '#ffd93b' },
        grid: ['............', '.OOOOOOOOOO.', 'OBBBBBBBBBBO', 'OBLLLLLLLLBO', 'OOOOOYYOOOOO', 'ODDDDYYDDDDO', 'ODDDDYYDDDDO', 'ODDDDDDDDDDO', 'OOOOOOOOOOOO', '............'],
    },
    open: {
        palette: { O: '#3b2314', B: '#a8663a', L: '#d9915a', D: '#7d4524', Y: '#ffd93b' },
        grid: ['.OOOOOOOOOO.', 'OBBBBBBBBBBO', 'OBLLLLLLLLBO', 'OOOOOOOOOOOO', '.O........O.', 'OYYYYYYYYYYO', 'ODDDDDDDDDDO', 'ODDDDDDDDDDO', 'OOOOOOOOOOOO', '............'],
    },
};
