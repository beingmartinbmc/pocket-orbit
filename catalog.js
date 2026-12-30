const games = [
  { id: 'meet', name: 'Stadium Stars', genre: 'Sports', type: 'Track & field',
    intro: 'Race the clock, leap over hurdles and launch a javelin in 12 stadium events.',
    help: 'Tap Run or Power repeatedly, or alternate ← →. Use the yellow button or Space to jump, pass or aim. For throws, press again near 45°. Tap Events or press ↑ to switch events.' },
  { id: 'hop', name: 'Foxbound', genre: 'Action', type: 'Platformer · 3 worlds',
    intro: 'Leap across floating islands and chase gold above the clouds.',
    help: 'Move with ← → and jump with ↑ or Space. Hit star blocks from below for a shield, stomp enemies and reach the flag in all three worlds.', live: true },
  { id: 'bloom', name: 'Fruit Bloom', genre: 'Puzzle', type: 'Fruit merge',
    intro: 'Drop, bounce and merge your way to a giant watermelon.',
    help: 'Drag and release to drop fruit, or aim with ← → and press Space. Merge matching fruits. Keep the pile below the dotted line.' },
  { id: 'switchback', name: 'Switchback', genre: 'Racing', type: 'Racing',
    intro: 'Weave through traffic on a sunset sprint to the coast.',
    help: 'Tap to switch lanes or use ← →. Pass cars and collect gold tokens. Reach 3,000 m without crashing.', live: true },
  { id: 'sugar', name: 'Sugar Spark', genre: 'Puzzle', type: 'Match 3',
    help: 'Swap adjacent sweets by tapping two or swiping. Line up three or more to score. Reach 1,500 points in 24 moves. Cascades multiply your score.' },
  { id: 'starbreak', name: 'Starbreak', genre: 'Action', type: 'Space shooter',
    intro: 'Blast through alien waves and dodge enemy fire in this retro space shooter.',
    help: 'Drag to steer or use the arrow keys. Your ship fires automatically. Dodge plasma and survive five waves with three shields.', live: true },
  { id: 'ludo', name: 'Ludo', genre: 'Board', type: '1–2 players',
    help: 'Red starts. Roll a six to leave base and roll again. Tap a highlighted pawn or use arrows and Enter. Capture on unmarked squares. Bring all four home by exact roll.' },
  { id: 'chess', name: 'Chess', genre: 'Board', type: '1–2 players',
    help: 'White starts. Tap a piece and a marked square, or use arrows and Enter. To castle, move your king two squares. Checkmate wins.' }
]
const cachePrefix = 'pocket-orbit:' + new URL('./', location.href).pathname + ':'
const cacheName = cachePrefix + '2'
const gameFile = id => './games/' + id + '.js'
const shell = [
  './index.html', './style.css', './catalog.js', './app.js', './audio.js', './engine.js', './games/stadium.js',
  './manifest.webmanifest', './assets/orbit.svg', './assets/icon-192.png',
  './assets/icon-512.png', './assets/hero.webp', './assets/jersey-10.woff2',
  './assets/dm-sans-latin.woff2', ...games.map(game => './assets/' + game.id + '.webp')
]
