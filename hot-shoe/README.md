# Hot Shoe

A light meter for your phone, made to sit on top of a Canon EOS 5D Mark II with the 24-105mm f/4L IS.
Say what you're photographing and it measures the light, then shows every setting to use. Tap a setting
to see which button and dial change it.

Open it at https://meglajon.github.io/hot-shoe/

## Using it

1. Open the page in Chrome on an Android phone and tap **Start the meter**. Allow the camera.
2. Pick the kind of picture, and **Hand-held** or **Tripod**.
3. Tap **Set up camera** and follow the steps. Next time it only shows what has changed.
4. Tap any setting for what to press, why, and to choose something different. The rest follow.

Also:

* The picture shows what the lens would see at that zoom, and only that part is measured.
* Tap the picture to measure one spot, such as a face with light behind it. Tap it again to go back.
* **Hold** freezes the reading.
* **Video** holds the shutter at 1/50 and works out the rest, and tells you when an ND filter would help.
* If the phone is in the way of the top buttons, choose **Back screen** for a way round it.
* The screen turns light in bright sun. The white line in the picture is a spirit level.
* To keep it on the phone, use Chrome's menu and **Add to Home screen**. It then works with no signal.

## Buttons and menus

The second screen covers every button, dial, socket and menu item: what it does, its choices and how to get
to it. **Best settings** lists the menu settings worth changing for the kind of picture you've picked, with a
tick box for each, and the ones to set once and forget. Change the kind of picture at the top and the advice
changes with it.

## Match it to the camera first

Phones differ, so do this once: point both at the same plain wall, open the sliders button at the top right,
and enter the shutter speed the 5D shows. Until then, expect it to be within about a stop. That's an
estimate, not a tested figure.

## How it measures

Chrome on Android lets a page set the camera's shutter and ISO. The app adjusts them until the scene comes
out mid-grey, then works back to the light level. Nothing is recorded or sent anywhere. Browsers that can't
do this (iPhones, for example) can measure from a photo instead, or you can pick the light by eye.

## What's in here

| File | What it is |
| --- | --- |
| `js/shots.js` | The recipe for each kind of picture. Change the numbers here to suit you |
| `js/guide.js` | What to press for each setting |
| `js/menus.js` | Every menu item, its choices and what to use for each kind of picture |
| `js/controls.js` | What every button, switch and socket does |
| `js/guideview.js` | The Buttons and menus screen |
| `js/exposure.js` | The exposure and depth of field sums |
| `js/meter.js` | Reading light from the phone's camera |
| `js/diagrams.js` | The drawings of the camera and lens |
| `js/app.js` | The screen |
| `sw.js` | Keeps a copy on the phone for use without signal |

`node hot-shoe/tests/exposure.test.mjs` checks the sums.

The button steps come from Canon's EOS 5D Mark II and EF 24-105mm f/4L IS USM manuals. The lettering is
Barlow Condensed (Open Font License, in `fonts`). This is a personal project, not made or approved by Canon.
