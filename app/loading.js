// Stands in the page itself, so that there is something to see long before the game has come.
{
  /** Where the paintings come from: see PICTURES.md. */
  const PAINTINGS = {
    titel: ['cole-departure', 'Thomas Cole, Der Aufbruch, 1837', 'Thomas Cole, The Departure, 1837'],
    abend: ['cole-return', 'Thomas Cole, Die Rückkehr, 1837', 'Thomas Cole, The Return, 1837'],
    dorf: ['teniers', 'David Teniers, Dorffest, um 1648', 'David Teniers, Village Festival, about 1648'],
    winter: ['avercamp', 'Hendrick Avercamp, Winterlandschaft, um 1608', 'Hendrick Avercamp, Winter Landscape, about 1608'],
    wikinger: ['dahl', 'Johan Christian Dahl, Am Lysterfjord, 1848', 'Johan Christian Dahl, By the Lysterfjord, 1848'],
    savanne: ['gerome-lion', 'Jean-Léon Gérôme, Löwe auf der Lauer, um 1885', 'Jean-Léon Gérôme, Lion on the Watch, about 1885'],
    oase: ['gerome-oasis', 'Jean-Léon Gérôme, Aufbruch aus der Oase, um 1885', 'Jean-Léon Gérôme, Leaving the Oasis, about 1885'],
    sturm: ['turner', 'William Turner, Der Brand des Parlaments, 1835', 'William Turner, The Burning of the Houses of Parliament, 1835'],
    nacht: ['heade', 'Martin Johnson Heade, Point Judith, 1868'],
    schlacht: ['steuben', 'Charles de Steuben, Schlacht bei Poitiers, um 1835', 'Charles de Steuben, Battle of Poitiers, about 1835'],
    berge: ['courbet', 'Gustave Courbet, Die Dents du Midi, 1877', 'Gustave Courbet, The Dents du Midi, 1877'],
    wasser: ['ruysdael', 'Salomon van Ruysdael, Schloss am Fluss, 1644', 'Salomon van Ruysdael, Castle by the River, 1644'],
  };
  const stored = {};
  try { for (const key of ['rts.sides', 'rts.season', 'rts.map', 'rts.daytime']) stored[key] = localStorage.getItem(key); } catch { /* private mode */ }
  const message = document.getElementById('message');
  let titled = false;
  // a scene of the demonstration: the page around it shows the paintings
  let staged = false;
  try { staged = window.parent !== window && !!window.parent.stage; } catch { /* in somebody else's page */ }
  try {
    const again = performance.getEntriesByType('navigation').some((n) => n.type === 'reload');
    titled = !staged && isTitle(location, (key) => sessionStorage.getItem(key), again);
  } catch { /* straight into the game */ }
  message.toggleAttribute('data-titled', titled);
  let english = false;
  try { english = localStorage.getItem('rts.language') === 'en'; } catch { /* German */ }
  if (english) message.firstElementChild.textContent = 'Loading …';
  const [file, painter, inEnglish] = PAINTINGS[titled ? 'titel' : pictureFor(location.search, stored)];
  const picture = new Image();
  // only once it is whole, not line by line
  picture.onload = () => {
    message.style.setProperty('--picture', `url("${picture.src}")`);
    message.classList.add('pictured');
    if (message.isConnected) message.append(Object.assign(document.createElement('small'), { textContent: (english && inEnglish) || painter }));
  };
  if (staged) message.hidden = true;
  else picture.src = `${message.dataset.pictures}load-${file}.webp`;
}

/** The main menu comes first for whoever opens the plain address, but not on the way from one game to the next. */
function isTitle({ search, hash }, kept, again) {
  if ((search && !isScene(search)) || hash || kept('rts.load') !== null || kept('rts.openMaps') !== null || kept('rts.begin') !== null) return false;
  return kept('rts.visit') === null || again || !!search;
  /** A link into the demonstration, which opens over the main menu. */
  function isScene(address) { return /[?&]demo=\d/.test(address) && !/[?&]still\b/.test(address); }
}

/** Which one fits the game that comes: the same rules as in the game, but short. */
function pictureFor(search, stored) {
  const asked = new URLSearchParams(search);
  const of = (name, key) => asked.get(name) ?? stored[key] ?? '';
  const [mode, map] = [asked.get('mode'), of('map', 'rts.map')];
  if (mode === 'siege' || mode === 'storm') return 'sturm';
  const land = map === 'drawn' ? (asked.get('plan') ?? '')[1] : '';
  if (map === 'savanna' || (land && 'def'.includes(land))) return 'savanne';
  if (map === 'oasis' || (land && 'abc'.includes(land))) return 'oase';
  if (['vikings', 'saxons', 'picts', 'irish'].includes(of('own', 'rts.sides').split('|')[0])) return 'wikinger';
  if (of('season', 'rts.season') === 'winter') return 'winter';
  if (of('time', 'rts.daytime') === 'night') return 'nacht';
  if (asked.has('year') || asked.has('campaign')) return 'schlacht';
  if (of('time', 'rts.daytime') === 'evening') return 'abend';
  if (map === 'pass') return 'berge';
  return ['river', 'strait', 'islands'].includes(map) ? 'wasser' : 'dorf';
}
