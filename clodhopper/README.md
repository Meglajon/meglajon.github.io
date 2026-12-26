# Clodhopper

A side-on motocross game with its own track editor, in plain JavaScript. There is
nothing to install or build. Made for phones; keyboard and gamepad work too.

Play it at **https://meglajon.github.io/clodhopper/**.

## Sending a track to friends

1. Tap **Build a track**, add pieces, and drag the round handles to size them.
2. Tap **Test** and ride it to the finish once, to prove it can be done.
3. Tap **Share**, then **Send to friends**.

The whole track is inside the link, so friends need no account and nothing to install.

## Adding a track for everyone

In the same Share box, open **Put it on GitHub for everyone**. GitHub opens with the file
filled in. Tap **Commit changes** (you) or **Propose changes** (anyone else). Tracks from
other people wait as pull requests until you accept them. Every `.json` file in the
`tracks` folder shows up in the game's Friends tab.

## Controls

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Gas / brake | Right pads | Up / Down or W / S | Triggers |
| Lean back / forward | Left pads | Left / Right or A / D | Left stick |
| Start again | Round arrow | R | |

## Where things are

| File | What it holds |
|---|---|
| `js/pieces.js` | The shapes you build tracks from |
| `js/track.js` | Turns a layout into ground |
| `js/bike.js` | How the bike moves; `FEEL` at the top has every number |
| `js/editor.js` | The track editor |
| `js/share.js` | Links, codes and GitHub |
| `js/scenery.js`, `js/draw.js` | Settings, bikes and everything painted |
| `data/tracks.js` | The tracks that come with the game |
| `data/pace.json` | The pace rider's rides, made by `npm run pace` |

After changing the bike or a built-in track, run `npm run pace`. A computer rider tries
every track, says whether it can be finished, and records its best ride.
To try the game on your own computer, run `npm start` and open http://localhost:8080.
