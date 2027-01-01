/** Small drawn pictures for the times of day and the weather. */
const picture = (sky: [string, string], things: string): string => `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="96" height="72" fill="url(#s)"/>${things}</svg>`)}`;
const hills = (back: string, front: string): string => `<path d="M0 56Q22 42 48 54T96 48V72H0Z" fill="${back}"/><path d="M0 64Q30 52 60 62T96 58V72H0Z" fill="${front}"/>`;
const cloud = (colour: string, y = 0): string => `<path transform="translate(0 ${y})" d="M24 34a10 10 0 0 1 3-19 14 14 0 0 1 26-3 11 11 0 0 1 18 8 7 7 0 0 1 0 14Z" fill="${colour}"/>`;
const strokes = (all: [number, number][], dx: number, dy: number, colour: string, wide = 2): string => `<path d="${all.map(([x, y]) => `M${x} ${y}l${dx} ${dy}`).join('')}" stroke="${colour}" stroke-width="${wide}" stroke-linecap="round" fill="none"/>`;
const moon = (x: number, y: number): string => `<path d="M${x} ${y - 11}a11 11 0 1 0 9 17 9 9 0 0 1-9-17Z" fill="#f3ecd0"/>`;
const stars = (all: [number, number][]): string => all.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#fff"/>`).join('');
const FLAKES: [number, number][] = [[14, 12], [36, 8], [62, 15], [84, 9], [24, 28], [50, 26], [76, 31], [12, 44], [40, 42], [66, 46], [88, 43]];
const BLOWN: [number, number][] = [[6, 14], [44, 10], [22, 24], [62, 22], [8, 36], [48, 35], [28, 47], [66, 45]];

export const SKY_PICTURES: Record<string, string> = {
  'time:day': picture(['#6fa9dc', '#cfe5f2'], `<circle cx="68" cy="20" r="10" fill="#ffe07a"/>${cloud('#ffffffcc', 6)}${hills('#7fa650', '#5f8a3a')}`),
  'time:evening': picture(['#5b4a86', '#f3a05c'], `<circle cx="48" cy="50" r="13" fill="#ffd27a"/>${hills('#6b4a4c', '#4a3540')}`),
  'time:night': picture(['#0d1636', '#2c3f74'], `${moon(66, 22)}${stars([[14, 14], [30, 26], [42, 10], [84, 40], [22, 40]])}${hills('#1c2a4c', '#131d38')}`),
  'time:turn': picture(['#6fa9dc', '#cfe5f2'], `<path d="M96 0V72H0Z" fill="#16224a"/><circle cx="24" cy="20" r="10" fill="#ffe07a"/>${moon(70, 46)}${stars([[86, 22], [52, 60], [88, 62]])}`),
  'sky:fair': picture(['#5f9fd8', '#d8ebf5'], `<circle cx="48" cy="28" r="12" fill="#ffe07a"/>${strokes([[48, 10], [48, 42]], 0, 4, '#ffe07a', 3)}${strokes([[28, 28], [64, 28]], 4, 0, '#ffe07a', 3)}${hills('#c4b25e', '#a08c42')}`),
  'sky:rain': picture(['#56657a', '#8b9aab'], `${hills('#4d6a45', '#3b5536')}${cloud('#39434f')}${strokes([[30, 39], [42, 39], [54, 39], [66, 39], [36, 51], [48, 51], [60, 51]], -3, 8, '#cfe3f5')}`),
  'sky:snow': picture(['#8d9db3', '#d5deea'], `${hills('#eef3f9', '#ffffff')}${strokes(FLAKES, -7, 3, '#ffffff', 3)}`),
  'sky:sand': picture(['#b98d50', '#e6c791'], `${hills('#c79c5c', '#a97d42')}${strokes(BLOWN, 22, -2, '#fff0cc', 2.5)}`),
};
