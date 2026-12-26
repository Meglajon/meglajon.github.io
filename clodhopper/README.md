# Clodhopper

A side-on motocross game with its own track editor, in plain JavaScript. There is
nothing to install or build. Made for phones; keyboard and gamepad work too.

Play it at **https://meglajon.github.io/clodhopper/**.

## Sending a track to friends

1. Tap **Build a track**. Tap **Draw** and draw the ground with your finger, or add pieces and
   drag the round handles to size them. You can mix both.
2. Tap **Robot test** if you want to know whether it can be done. Then tap **Test** and ride it
   to the finish yourself.
3. Tap **Share**, then **Send to friends**.

The whole track, and a recording of your ride, are inside the link. Friends race your ghost
with no account and nothing to install, and can send their time back the same way. Times
friends send you are kept in a small league table for each track.

Times come from the player's own phone, so they are for fun: a determined cheat could fake one.

## Boost, stars and bikes

- Land a flip for half a tank of boost, or land cleanly from a big jump for a little.
- Stars are extra targets. Add one to any piece in the editor and set its height.
- **Upside down** hangs a stretch of track from the ceiling. The bike rolls over at the rainbow
  gate and rides it wheels-up. Any piece can be turned over, and you can draw on the ceiling too.
- **Loop** needs a run-up. Tyres are bouncy. The Sweets scenery has lollipops to collect.
- Medals unlock the Flea 125 (2 medals) and the Bullock 450 (5 medals).
- **Surprise me** in the editor makes up a track to start from.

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
| Boost | Boost | Shift | Right bumper or X |
| Start again | Round arrow | R | |

## Where things are

| File | What it holds |
|---|---|
| `js/pieces.js` | The shapes you build tracks from |
| `js/track.js` | Turns a layout into ground |
| `js/sketch.js` | Turns a line drawn with a finger into ground |
| `js/bike.js` | How the bikes move; `FEEL` and `BIKES` at the top have every number |
| `js/engine.js`, `js/sound.js` | The engine, its gears, and every other sound |
| `js/autopilot.js` | The robot rider |
| `js/editor.js` | The track editor |
| `js/share.js` | Links, codes and GitHub |
| `js/scenery.js`, `js/draw.js` | Settings, bikes and everything painted |
| `data/tracks.js` | The tracks that come with the game |
| `data/pace.json` | The pace rider's rides, made by `npm run pace` |

After changing the bike or a built-in track, run `npm run pace`. A computer rider tries
every track, says whether it can be finished, and records its best ride.
Before putting any change online, run `npm run stamp` so phones fetch the new files together.
To try the game on your own computer, run `npm start` and open http://localhost:8080.
