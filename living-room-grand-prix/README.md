# Living Room Grand Prix

A one-tap runner. He rides left to right along a mountain road; tap the screen (or press Space) to
jump over the rolling faces, traffic cones and hay bales. Hold for a bigger jump. It speeds up as you go.

Play it at https://meglajon.github.io/living-room-grand-prix/

The faces are real people who have agreed to be in it. If anyone changes their mind, swap their
picture in `faces.jpg`.

## What's in here

| File | What it is |
| --- | --- |
| `index.html` | The whole game: page, rules, drawing and sound |
| `rider.webp` | One turn of the pedals, 27 frames, 6 across, 520 × 560 each |
| `faces.jpg` | The ten faces, 5 across, 200 × 200 each |
| `sky.jpg`, `road.jpg`, `g0`–`g11.webp` | Mountains, road and strips of grass |
| `music.mp3`, `over.mp3` | The chase tune (loops every 9.28 s) and the game-over sound |

There is nothing to build. To play it on a computer, run `python -m http.server` in this folder and
open http://localhost:8000.

## Credits

- Mountains and grass: photo by Peter Thomas on Unsplash
- Road surface: Poly Haven (CC0)
- Music: original tune, played with the FluidR3 GM instrument sounds
