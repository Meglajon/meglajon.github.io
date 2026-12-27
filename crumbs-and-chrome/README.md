# Crumbs & Chrome

Tiny cars, enormous dinners. A tabletop racing game for phones and laptops: eleven tracks across the
Christmas dinner table, the kitchen, the bathroom, the bedroom, a cottage and a living room at Christmas.

**Play:** https://meglajon.github.io/crumbs-and-chrome/

## Racing friends

1. Tap **Race friends**, then **Host**.
2. Everyone else points their phone camera at the QR code (or types the four-letter code).
3. Pick the track, laps and game, then tap **Start**.

Up to eight people can race, each on their own phone. The host's phone runs the room, so keep the
game open on it.

There is no database and nothing to pay for. Phones connect straight to each other when the Wi-Fi
allows it, introduced by a free public service ([PeerJS](https://peerjs.com)). Plenty of routers don't
allow it, so after four seconds the game also tries a way round through the internet, using free public
message services (HiveMQ and EMQX). Those are shared services meant for light use: only nicknames, cars
and lap times pass through them. The lobby says "via internet" beside anyone connected that way. Adding
`?via=relay` to the address forces it, which helps when working out what a network is blocking.

If someone drops out, a computer driver takes over their car.

The scoreboard is kept on each phone. Joining a room combines everyone's best times. A single
worldwide scoreboard is the one thing that would need an online database.

## How the code is laid out

Plain JavaScript modules: nothing to install or build. GitHub Pages serves the folder as it is.

| Folder | What is in it |
| --- | --- |
| `js/config.js` | Laps, points, speeds, difficulty, gravity, and how surfaces behave |
| `js/data/` | Cars, colours, pick-ups, scenery sizes, and the tracks (`tracks/`) |
| `js/engine/` | The race itself: road, physics, computer drivers, rules. No graphics, so it can be tested on its own |
| `js/net/` | `room.js`: hosting and joining. `relay.js`: the way round awkward Wi-Fi. `clean.js`: checks everything other phones send |
| `js/render/` | The 3D picture. All models and patterns are made in code: `realism.js` adds grain, worn edges and window light, `lens.js` is the camera glass (soft focus, glow, colour), `art.js` and `textures.js` paint every surface |
| `js/audio/` | Sounds, also made in code. `songs.js` is the set list, `band.js` plays it, `engine.js` is the cars |
| `js/ui/` | Menus, race display, and touch, keyboard and controller input |
| `js/store.js` | Settings and the scoreboard |
| `vendor/`, `fonts/` | three.js, PeerJS, a QR code maker and two fonts (see `vendor/LICENCES.txt`) |

## Changing things

* **A car:** edit `js/data/cars.js`, then run `npm run balance` to see whether it is still a fair race.
* **Online feel:** `INPUT_LAG` and `PLACES_LAG` in `js/config.js`. Controls act a fifteenth of a second late when racing
  friends, which gives the news time to reach the other phones; `js/engine/trail.js` fills in anything still on its way.
* **A track:** edit its file in `js/data/tracks/`. `road` is a loop of `[x, z]` points; add `{ h: 2 }` for a ramp
  or `{ gap: true }` for a jump. Then run `npm run check`, which proves a car can get round.
  `node tools/check-tracks.js plan.html` draws every track from above.

```
npm start          play it at http://localhost:8080
npm test           check the rules
npm run check      check every track
npm run balance    check the cars are evenly matched
```
* **A surface:** change its recipe in `js/render/textures.js` or `art.js`, then run `python3 tools/bake-textures.py`.
  Slow ones are saved in `images/textures` so phones only have to load them.
