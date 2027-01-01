# Pocket Orbit

[Play the arcade](https://beingmartinbmc.github.io/pocket-orbit/) · 26 free browser games, no accounts or ads.

![Starbreak arcade artwork](assets/hero.webp)

## Before a flight

Open a game online, or choose **Play offline → Save all games**. Wait for **Ready offline** next to each game you want. If installing the app, open the installed version while connected and check its saved games there. Some browsers keep separate storage for installed apps.

Switch to airplane mode, close the tab and reopen the arcade in the same browser to check your setup. Games, personal bests and favorites stay on that device. Browser cleanup, storage pressure or a private session can remove local data. Reopening starts a fresh round.

## Acorn Siege and Puffwing

[Acorn Siege](https://beingmartinbmc.github.io/pocket-orbit/#acorn) has eight forts. Drag the sling back and release or tap to aim and fire. Tap a second time for a midair burst. Collapse wooden supports and hit red kegs to clear beetles behind stone. Use the arrow keys to set power and angle, then press Space to fire or burst.

[Puffwing](https://beingmartinbmc.github.io/pocket-orbit/#puffwing) starts on your first flap. Tap, press Space or use the up arrow to fly between temple columns. Get one point per gate and up to five extra points per star by collecting them in succession.

## The ’90s collection

Select **’90s** in the arcade to find 16 original games inspired by the era. All support touch and keyboard controls.

| Game | How to play |
| --- | --- |
| Mecha Clash | Guard, counter and land uppercuts to win three robot duels. |
| Turbo Karts | Time boosts and beat three rivals over two laps. |
| Bubble Cove | Bank shots off walls and clear the reef in 35 shots. |
| Jungle Blitz | Jump barriers and shoot drones on the way to the relay. |
| Six Hit | Chase 24 runs off 12 balls with three wickets. |
| Fuse Frenzy | Bomb crates and escape the blast to outlast three rivals. |
| Gem Drop | Rotate falling gems to connect groups of four. |
| Steel Patrol | Drive a tank through three waves of ambushes. |
| Coil Quest | Use the gates, dodge ruins and eat 25 apples. |
| Street Strikers | Dribble, tackle and shoot. First to three goals wins. |
| Orbit Pinball | Keep the ball in play and light all six stars for a bonus. |
| Cheese Chase | Collect every cheese and ring bells to freeze pursuing cats. |
| Dirt Rivals | Jump rocks and land cleanly in a motocross race. |
| Mine Camp | Flag mines and uncover the 71 safe squares. |
| Sky Snap | Photograph flying ducks with six shots per round. |
| Brick Pulse | Catch power-ups and clear the skyline of bricks. |

## More games

| Game | How to play |
| --- | --- |
| Fruit Bloom | Aim and drop matching fruit to grow a watermelon. |
| Switchback | Switch lanes, collect tokens and finish the coastal race. |
| Foxbound | Find shields in star blocks, stomp slimes and wasps, and reach the flag in three worlds. |
| Sugar Spark | Swap adjacent sweets to trigger cascades in 24 moves. |
| Starbreak | Steer through five waves of aliens and UFOs. |
| Stadium Stars | Choose from 12 track and field events, earn medals and beat your personal records. |
| Ludo | Race four pawns home against the computer or a friend. |
| Chess | Play the computer or pass the board between two players. |

The computer plays locally. Chess searches three half-moves ahead with alpha-beta pruning and a material and position score. It automatically draws on threefold repetition and the 50-move threshold. Ludo ranks legal plays by finishing, capturing, advancing and avoiding danger. A six grants another roll, stars protect pawns and home requires an exact roll.

## Stadium Stars

Choose a sprint, 400 m race, hurdles, relay, long jump, triple jump, high jump, pole vault, javelin, shot put, discus or hammer throw. Tap Run or Power repeatedly to build speed. Use the yellow button for the event action. For throws, aim first and then release close to 45°. Keyboard players can use the left and right arrows for speed, Space for the action and the up arrow for the event menu.

## Sound

Effects start with your first interaction and work offline. The speaker button remembers your mute setting. Web Audio generates the sounds locally, including the car engine, laser fire, stadium effects and board pieces.

## Run locally

The site uses plain JavaScript, Canvas and a service worker. Use Node.js 24 and Python 3 for the following commands.

```sh
npm run build
python3 -m http.server 4178 --bind 127.0.0.1 --directory dist
```

Open [the local arcade](http://127.0.0.1:4178/pocket-orbit/). Rebuild after edits, then close existing arcade tabs so the updated worker can take over.

## Verify

With the server running, use a second terminal.

```sh
npm ci
npx playwright install chromium webkit
npm test
npm run test:offline
npm run test:offline -- --webkit
```

The browser test runs in Chromium and WebKit. It checks audio routing and mute controls, caches one game, reopens it offline, checks an unsaved game, then saves and launches all 26 games with networking disabled. Playwright is a development dependency only.

## Deployment

The CI workflow validates pull requests and deploys the tested build from main to GitHub Pages. The release workflow publishes a ZIP of the tested static site for version tags matching `v*`. Serve that archive over HTTPS or localhost to use offline storage.

DM Sans and Jersey 10 are bundled under their [respective](assets/OFL.txt) [font licenses](assets/OFL-jersey.txt).
