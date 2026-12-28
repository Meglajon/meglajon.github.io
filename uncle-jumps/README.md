# Uncle Jumps

A one-tap runner. He rides left to right; tap the screen (or press Space) to jump over the rolling
faces and whatever else is in the road. Hold for a bigger jump. It speeds up as you go.

Play it at https://meglajon.github.io/uncle-jumps/ (it used to be called Living Room Grand Prix, and
the old link still works).

## The places

The scenery changes every 1000 m, in this order, then goes round again: mountains, desert, snow, moon
(lower gravity), city, space station.

To look at one without riding all the way there, add its folder name to the address, for example
https://meglajon.github.io/uncle-jumps/#moon. Those rides don't count towards your best score.

The faces are real people who have agreed to be in it. If anyone changes their mind, swap their
picture in `faces.jpg`.

## What's in here

| File | What it is |
| --- | --- |
| `index.html` | The whole game: page, rules, drawing and sound |
| `rider.webp` | One turn of the pedals, 27 frames, 6 across, 520 × 560 each |
| `faces.jpg` | The ten faces, 5 across, 200 × 200 each |
| `music.mp3`, `over.mp3` | The chase tune (loops every 9.28 s) and the game-over sound |
| `mountains`, `desert`, `snow`, `moon`, `city`, `station` | One folder of pictures for each place |

Each place's folder has `far.jpg` (the backdrop), `road.jpg`, `b0` onwards (strips of ground behind the
road), `f0` onwards (in front of it), `props.webp` (roadside scenery) and `obs.webp` (obstacles). The
list called `SCENES` near the top of the script says how they fit together, so that's the place to
change the order, the obstacles or how big their hit areas are. `SEG` is the length of each place.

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
