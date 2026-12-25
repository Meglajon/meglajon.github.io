# The last sprout

A Christmas tower survival game in plain JavaScript. There is nothing to install
or build.

## Run it

Browsers will not load the game's separate files by double-clicking, so serve the
folder and open the address it prints:

    npm start

## Where things are

| Folder       | What it holds                                                    |
|--------------|------------------------------------------------------------------|
| `js/config.js` | Every number that shapes the difficulty and feel               |
| `js/data`    | Enemies, upgrades, presents, chapters and carols, as plain lists |
| `js/engine`  | The rules of the game, with no drawing or sound                  |
| `js/render`  | Characters, icons, the snowy garden and effects                  |
| `js/audio`   | The carol player and sound effects                               |
| `js/ui`      | Health bar, screens and controls                                 |
| `js/main.js` | Ties it all together and runs each frame                         |
| `tools`      | A simulator that plays hundreds of runs to check the balance     |

## Common changes

- **Add an upgrade choice:** add an entry to `DILEMMAS` in `js/data/upgrades.js`.
  The figures on the cards are worked out for you.
- **Add an enemy:** add it to `js/data/enemies.js` and draw it in
  `js/render/sprites.js` under the same name.
- **Make it easier or harder:** change `DIRECTOR` and `LEVELS` in `js/config.js`,
  then run `npm run balance` to see how long typical runs last.
