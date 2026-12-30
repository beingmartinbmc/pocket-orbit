# Pocket Orbit

[Play the arcade](https://beingmartinbmc.github.io/pocket-orbit/) · Eight free browser games, no accounts or ads.

![Starbreak arcade artwork](assets/hero.webp)

## Before a flight

Open a game online, or choose **Play offline → Save all games**. Wait for **Ready offline** next to each game you want. If installing the app, open the installed version while connected and check its saved games there. Some browsers keep separate storage for installed apps.

Switch to airplane mode, close the tab and reopen the arcade in the same browser to check your setup. Games, personal bests and favorites stay on that device. Browser cleanup, storage pressure or a private session can remove local data. Reopening starts a fresh round.

| Game | How to play |
| --- | --- |
| Fruit Bloom | Aim and drop matching fruit to grow a watermelon. |
| Switchback | Switch lanes, collect tokens and finish the coastal race. |
| Foxbound | Leap between islands, bounce on slimes and reach the flag. |
| Sugar Spark | Swap adjacent sweets to trigger cascades in 24 moves. |
| Starbreak | Steer through five waves of aliens and UFOs. |
| Neon Rush | Dodge trains, jump barriers and slide under gates. |
| Ludo | Race four pawns home against the computer or a friend. |
| Chess | Play the computer or pass the board between two players. |

The computer plays locally. Chess searches three half-moves ahead with alpha-beta pruning and a material and position score. It automatically draws on threefold repetition and the 50-move threshold. Ludo ranks legal plays by finishing, capturing, advancing and avoiding danger. A six grants another roll, stars protect pawns and home requires an exact roll.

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
npx playwright install chromium
npm test
npm run test:offline
```

The browser test caches one game, reopens it offline, checks an unsaved game, then saves and launches all eight with networking disabled. Playwright is a development dependency only.

## Deployment

The CI workflow validates pull requests and deploys the tested build from main to GitHub Pages. The release workflow publishes a ZIP of the tested static site for version tags matching `v*`. Serve that archive over HTTPS or localhost to use offline storage.

DM Sans and Jersey 10 are bundled under their [respective](assets/OFL.txt) [font licenses](assets/OFL-jersey.txt).
