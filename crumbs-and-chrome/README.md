# Crumbs & Chrome

Tiny cars, enormous dinners. A tabletop racing game for phones and laptops: eight tracks across the
Christmas dinner table, the kitchen, the bathroom and the bedroom.

**Play:** https://meglajon.github.io/crumbs-and-chrome/

## Racing friends

1. Tap **Race friends**, then **Host**.
2. Everyone else points their phone camera at the QR code (or types the four-letter code).
3. Pick the track, laps and game, then tap **Start**.

Up to eight people can race, each on their own phone. The host's phone runs the room, so keep the
game open on it.

There is no database and nothing to pay for. A free public service, [PeerJS](https://peerjs.com),
introduces the phones to each other; the race itself normally goes straight between them. Being on the
same Wi-Fi is the most reliable. If someone drops out, a computer driver takes over their car.

The scoreboard is kept on each phone. Joining a room combines everyone's best times. A single
worldwide scoreboard is the one thing that would need an online database.

## How the code is laid out

Plain JavaScript modules: nothing to install or build. GitHub Pages serves the folder as it is.

| Folder | What is in it |
| --- | --- |
| `js/config.js` | Laps, points, difficulty, gravity, and how surfaces behave |
| `js/data/` | Cars, colours, pick-ups, scenery sizes, and the tracks (`tracks/`) |
| `js/engine/` | The race itself: road, physics, computer drivers, rules. No graphics, so it can be tested on its own |
| `js/net/room.js` | Hosting, joining, and what phones say to each other |
| `js/render/` | The 3D picture. All models and patterns are made in code |
| `js/audio/` | Sound effects and music, also made in code |
| `js/ui/` | Menus, race display, and touch, keyboard and controller input |
| `js/store.js` | Settings and the scoreboard |
| `vendor/`, `fonts/` | three.js, PeerJS, a QR code maker and two fonts (see `vendor/LICENCES.txt`) |

## Changing things

* **A car:** edit `js/data/cars.js`, then run `npm run balance` to see whether it is still a fair race.
* **A track:** edit its file in `js/data/tracks/`. `road` is a loop of `[x, z]` points; add `{ h: 2 }` for a ramp
  or `{ gap: true }` for a jump. Then run `npm run check`, which proves a car can get round.
  `node tools/check-tracks.js plan.html` draws every track from above.

```
npm start          play it at http://localhost:8080
npm test           check the rules
npm run check      check every track
npm run balance    check the cars are evenly matched
```
