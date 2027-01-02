# Pocket Orbit

[Play the arcade](https://beingmartinbmc.github.io/pocket-orbit/) · 31 free browser games, no accounts or ads.

![Starbreak arcade artwork](assets/hero.webp)

## Before a flight

Open a game online, or choose **Play offline → Save all games**. Wait for **Ready offline** next to each game you want. If installing the app, open the installed version while connected and check its saved games there. Some browsers keep separate storage for installed apps.

Switch to airplane mode, close the tab and reopen the arcade in the same browser to check your setup. Games, personal bests and favorites stay on that device. Browser cleanup, storage pressure or a private session can remove local data. Reopening starts a fresh round.

## Swipe runners

[Metro Dash](https://beingmartinbmc.github.io/pocket-orbit/#metro) takes place on three elevated train tracks. Swipe sideways to switch lanes, up to jump and down to roll or dive. Follow the coin trails to shields and magnets.

[Relic Rush](https://beingmartinbmc.github.io/pocket-orbit/#relic) sends you across broken bridges and around jungle bends. Swipe up to jump, down to slide and sideways to turn. At forks, turn left for a missing heart or right for five gems.

Both games also work with the arrow keys.

## Chinese games

Choose **Chinese** in the arcade to find these three games. Both board games support a local computer opponent and two players sharing a screen.

- [Chinese Chess · 象棋](https://beingmartinbmc.github.io/pocket-orbit/#xiangqi) uses [Xiangqi piece movement](https://www.xiangqi.com/help/pieces-and-moves). Select a piece to see its legal moves. This version simplifies repetition by drawing on the third occurrence of a position.
- [Five in a Row · 五子棋](https://beingmartinbmc.github.io/pocket-orbit/#gomoku) uses a 15×15 board. Place stones on the intersections and line up five or more in any direction to win.
- [Tile Connect · 连连看](https://beingmartinbmc.github.io/pocket-orbit/#connect) lets you link identical tiles with up to two turns, including paths around the board. Tap Hint to reveal a pair. Later boards shift tiles after each match.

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
| Six Hit | Swipe sideways to drive, up to loft and down to block. Win a two-over chase to unlock the next match. Tap Mode for unlimited nets practice. |
| Fuse Frenzy | Bomb crates and escape the blast to outlast three rivals. |
| Gem Drop | Rotate falling gems to connect groups of four. Clear 72 gems to open the next vault. |
| Steel Patrol | Drive a tank through three waves of ambushes. |
| Coil Quest | Use the gates, dodge ruins and eat 25 apples. |
| Street Strikers | Dribble, tackle and shoot. First to three goals wins. |
| Orbit Pinball | Keep the ball in play and light all six stars for a bonus. |
| Cheese Chase | Collect every cheese and ring bells to freeze pursuing cats. |
| Dirt Rivals | Jump rocks and land cleanly in a motocross race. |
| Mine Camp | Flag mines and uncover the 71 safe squares. |
| Sky Snap | Photograph flying ducks with six shots per round. |
| Brick Pulse | Catch power-ups and clear each grid to earn an extra ball and advance. |

## More games

| Game | How to play |
| --- | --- |
| Fruit Bloom | Drag and release to drop fruit. Tap the preview to swap once per drop. Chain merges and keep playing after each watermelon harvest. |
| Switchback | Switch lanes, collect tokens and pass checkpoints every 3 km. |
| Foxbound | Find shields in star blocks, stomp slimes and wasps, and reach the flag in three worlds. |
| Sugar Spark | Swap the two center powers to start a combo. Match four to make a stripe, a T or L for a wrapped blast, or five in a line for a rainbow. Beat each target in 24 moves. |
| Starbreak | Fly through endless alien waves and recover a shield every five waves. |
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

The browser test runs in Chromium and WebKit. It checks audio routing and mute controls, caches one game, reopens it offline, checks an unsaved game, then saves and launches all 31 games with networking disabled. Playwright is a development dependency only.

## Deployment

The CI workflow validates pull requests and deploys the tested build from main to GitHub Pages. The release workflow publishes a ZIP of the tested static site for version tags matching `v*`. Serve that archive over HTTPS or localhost to use offline storage.

DM Sans and Jersey 10 are bundled under their [respective](assets/OFL.txt) [font licenses](assets/OFL-jersey.txt).
