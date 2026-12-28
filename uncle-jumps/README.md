# Uncle Jumps

He rides left to right, and you keep him in one piece. Reaching 10,000 m is meant to be hard.

| To do this | On a phone | On a keyboard |
| --- | --- | --- |
| Jump (hold to go higher) | Tap | Space or up arrow |
| Backflip | Slide left while in the air | Left arrow |
| Frontflip | Slide right while in the air | Right arrow |
| Duck, or drop quickly from a jump | Drag down | Down arrow |

Land with the wheels down. Every three flips earn a spare wheel (up to two), and each one saves him
from one crash. There is no gravity on the space station: hold to float up, drag down to sink.

Play it at https://meglajon.github.io/uncle-jumps/ (it used to be called Living Room Grand Prix, and
the old link still works).

## The places

The scenery changes every 1000 m, in this order, then goes round again: mountains, desert, snow, moon
(lower gravity), city, space station (no gravity for most of it).

To look at one without riding all the way there, add its folder name to the address, for example
https://meglajon.github.io/uncle-jumps/#moon. Those rides don't count towards your best score.

The faces are real people who have agreed to be in it. If anyone changes their mind, swap their
picture in `faces.jpg`.

## What's in here

| File | What it is |
| --- | --- |
| `index.html` | The whole game: page, rules, drawing and sound |
| `rider.webp` | One turn of the pedals, 27 frames, 6 across, 520 × 560 each |
| `duck.webp` | The ducking pose, the same size as one rider frame |
| `high.webp` | Things to duck under, 10 across: bridges, ski lift, birds, fighter ship, laser |
| `faces.jpg` | The ten faces, 5 across, 200 × 200 each |
| `music.mp3`, `over.mp3` | The chase tune (loops every 9.28 s) and the game-over sound |
| `mountains`, `desert`, `snow`, `moon`, `city`, `station` | One folder of pictures for each place |

Each place's folder has `far.jpg` (the backdrop), `road.jpg`, `b0` onwards (strips of ground behind the
road), `f0` onwards (in front of it), `props.webp` (roadside scenery) and `obs.webp` (obstacles). The
list called `SCENES` near the top of the script says how they fit together, so that's the place to
change the order, the obstacles or how big their hit areas are. `SEG` is the length of each place.

## Making it easier or harder

It's all in one line near the top of the script, called `HARD`. Each pair of numbers is the value at
the start and the value by 9000 m:

- `top`: how much speed he gains. Bigger is faster.
- `snap`: how quick the jumps are. Bigger means tighter timing.
- `gap` and `luck`: seconds between obstacles, and the random extra. Smaller is harder.
- `high`, `pair`, `hop`: how often you get things to duck, two faces together, and bouncing faces.

There is nothing to build. To play it on a computer, run `python -m http.server` in this folder and
open http://localhost:8000.

## Credits

- Mountains and grass: photo by Peter Thomas on Unsplash
- Desert: photo by Jared Evans on Unsplash
- Snow: photo by Benjamin Voros on Unsplash
- Moon surface and the nebula behind the space station: NASA
- Earth: texture from the three.js examples
- City sky: "Sunset by the Pier", from the elementary OS wallpapers
- Road surface: Poly Haven (CC0)
- City, space station, roadside scenery and obstacles: drawn for this game
- Music: original tune, played with the FluidR3 GM instrument sounds
