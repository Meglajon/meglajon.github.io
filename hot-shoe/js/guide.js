/* For every setting: its name, where it lives on an EOS 5D Mark II (or the 24-105mm lens), and how to change it.
   Steps come from Canon's EOS 5D Mark II and EF 24-105mm f/4L IS USM instruction manuals.
   Words in *stars* are names printed on the camera, or the value to set. Each step is { t: text, p: control }. */
const half = { t: "Half-press the *shutter button* to wake the camera up.", p: "shutter" };
const powerUp = { t: "Turn the *power switch* past ON to the top line. That unlocks the big dial.", p: "power" };
const auto = text => ({ auto: true, steps: [half, { t: text, p: "topLcd" }] });
const button = (view, p, name, dialPart, dialName, v) => ({ view, steps: [
  { t: `Press and let go of *${name}*.`, p }, { t: `Turn the *${dialName}* until it shows *${v}*.`, p: dialPart }] });
const main = "mainDial", quick = "dial";

export const SETTINGS = {
  mode: { name: "Shooting mode", short: "Mode", steps: v => ({ view: "top", steps: [
    { t: `Turn the *Mode dial* on the left until *${v}* meets the white mark. If yours has a button in the middle, hold it down while you turn.`, p: "modeDial" }] }) },

  tv: { name: "Shutter speed", short: "Shutter", qc: true, steps: (v, s) =>
    s.mode === "Av" || s.mode === "P" ? { view: "top", ...auto(`The camera picks this one. Check that it shows about *${dialText(v)}*. One step either way is fine.`) }
      : { view: "top", steps: [half, { t: `Turn the *Main dial* until it shows *${dialText(v)}*.`, p: main }] } },

  av: { name: "Aperture", short: "Aperture", qc: true, steps: (v, s) =>
    s.mode === "Tv" || s.mode === "P" ? { view: "top", ...auto(`The camera picks this one. Check that it shows about *${v.slice(2)}*. If it blinks, there isn't enough light.`) }
      : s.mode === "M" ? { view: "back", steps: [powerUp, { t: `Half-press the shutter button, then turn the *Quick Control dial* until it shows *${v.slice(2)}*.`, p: quick }] }
      : { view: "top", steps: [half, { t: `Turn the *Main dial* until it shows *${v.slice(2)}*.`, p: main }] } },

  sv: { name: "ISO speed", short: "ISO", qc: true, steps: v => ({ ...button("top", "iso", "ISO\u00B7flash", main, "Main dial", v),
    note: "It's the third button from the left, above the small screen. Avoid A (auto) in M mode: the camera fixes it at ISO 400 there." }) },

  ec: { name: "Exposure compensation", short: "Exposure comp.", qc: true, steps: (v, s) =>
    s.mode === "M" ? { view: "top", auto: true, steps: [{ t: "Not used in M. It's already worked into the shutter, aperture and ISO shown here.", p: "topLcd" }] }
      : { view: "back", steps: [powerUp, { t: "Half-press the shutter button and let go.", p: null }, { t: `Turn the *Quick Control dial* until the pointer sits at *${v}*. Right is brighter.`, p: quick }],
        note: "Put it back to 0 afterwards. The camera remembers it, even when it's switched off." } },

  fec: { name: "Flash compensation", short: "Flash comp.", qc: true, steps: v => ({ view: "both", steps: [
    { t: "Press and let go of *ISO\u00B7flash*.", p: "iso" }, { t: `Turn the *Quick Control dial* until it shows *${v}*.`, p: quick, view: "back" }],
    note: "This only matters with a Speedlite fitted, and your phone is sitting where it goes." }) },

  af: { name: "AF mode", short: "AF mode", qc: true, steps: (v, s) => s.video ? { view: "both", steps: [
    { t: "Press the *Live View button* so that the picture shows on the back.", p: "liveview", view: "back" }, { t: `Press *AF\u00B7DRIVE*, then turn the *Main dial* to *${v}*.`, p: "afdrive" },
    { t: "Move the frame with the *joystick* and hold *AF-ON* until it turns green.", p: "afon", view: "back" }], note: "Do this before you start filming. Focusing during a clip hunts, and can be heard." } : ({ ...button("top", "afdrive", "AF\u00B7DRIVE", main, "Main dial", camText[v] || v), note: "Second button from the left. The lens switch has to be on AF for this to change." }) },

  point: { name: "AF point", short: "AF point", qc: true, steps: v => ({ view: "back", steps: [
    { t: "Press and let go of the *AF point button*, at the top right under your thumb.", p: "point" },
    v === "Centre" ? { t: "Push the *joystick* straight in. That jumps to the centre point.", p: "stick" }
      : v === "Automatic" ? { t: "Nudge the *joystick* past an outer point until all nine light up.", p: "stick" }
      : { t: `Nudge the *joystick* until the *${v.toLowerCase()}* point lights up in the viewfinder.`, p: "stick" }] }) },

  metering: { name: "Metering mode", short: "Metering", qc: true, steps: v => ({ ...button("top", "metering", "Metering\u00B7WB", main, "Main dial", v), note: "First button on the left, above the small screen." }) },

  drive: { name: "Drive mode", short: "Drive", qc: true, steps: v => ({ view: "both", steps: [
    { t: "Press and let go of *AF\u00B7DRIVE*.", p: "afdrive" }, { t: `Turn the *Quick Control dial* until the small screen shows *${v}*.`, p: quick, view: "back" }],
    note: "Second button from the left, above the small screen." }) },

  wb: { name: "White balance", short: "White bal.", qc: true, steps: v => ({ view: "both", steps: [
    { t: "Press and let go of *Metering\u00B7WB*.", p: "metering" }, { t: `Turn the *Quick Control dial* until it shows *${v}*.`, p: quick, view: "back" }],
    note: "Shooting RAW? You can change this on the computer later with no loss." }) },

  style: { name: "Picture Style", short: "Picture Style", qc: true, steps: v => ({ view: "back", steps: [
    { t: "Press the *Picture Style button*, second one down on the left of the screen.", p: "style" }, { t: `Turn the *Quick Control dial* to *${v}*.`, p: quick }, { t: "Press *SET*.", p: "set" }] }) },

  quality: { name: "Image quality", short: "Quality", qc: true, steps: v => ({ view: "back", steps: [
    { t: "Press *MENU* and go to the first red tab, then *Quality*. Press SET.", p: "menu" },
    { t: v === "RAW" ? "Use the *Main dial* for *RAW* and the *Quick Control dial* to set JPEG to \u2013." : v === "JPEG L" ? "Use the *Main dial* to set RAW to \u2013 and the *Quick Control dial* for *L* (fine)." : "Use the *Main dial* for *RAW* and the *Quick Control dial* for *L* (fine).", p: quick },
    { t: "Press *SET*.", p: "set" }] }) },

  mirror: { name: "Mirror lock-up", short: "Mirror lock-up", steps: v => ({ view: "back", steps: [
    { t: "Press *MENU* and go to the orange *Custom Functions* tab.", p: "menu" },
    { t: "Open *C.Fn III: Autofocus/Drive* with SET, then turn the *Quick Control dial* to number *6*.", p: quick },
    { t: `Press *SET*, choose *${v === "On" ? "1: Enable" : "0: Disable"}*, then press SET again.`, p: "set" }],
    note: v === "On" ? "The first full press lifts the mirror, so the viewfinder goes dark. With the 2 s timer it then takes the picture. If it doesn't, press fully once more." : "Remember to turn it off after tripod work, or your next picture seems not to take." }) },

  lenr: { name: "Long exposure noise reduction", short: "Long exp. NR", steps: v => ({ view: "back", steps: [
    { t: "Press *MENU* and go to the orange *Custom Functions* tab.", p: "menu" },
    { t: "Open *C.Fn II: Image* with SET, then turn the *Quick Control dial* to number *1*.", p: quick },
    { t: `Press *SET*, choose *${{ Off: "0: Off", Auto: "1: Auto", On: "2: On" }[v]}*, then press SET again.`, p: "set" }],
    note: v === "Off" ? "" : "The camera is busy after each long picture, for as long as the picture took. That's normal." }) },

  lensAf: { name: "Lens focus switch", short: "Focus", steps: v => ({ view: "lens", steps: [
    { t: `On the left of the lens, slide the upper switch to *${v}*.`, p: "lensAf" },
    ...(v === "MF" ? [{ t: "Turn the wide *focus ring* at the front to fine-tune.", p: "focus" }] : [])] }) },

  is: { name: "Stabiliser switch", short: "Stabiliser", steps: v => ({ view: "lens", steps: [
    { t: `On the left of the lens, slide the lower *STABILIZER* switch to *${v}*.`, p: "is" }],
    note: v === "ON" ? "Half-press and wait about a second for the view to settle, then shoot." : "Turn it back on when the camera comes off the tripod." }) },

  zoom: { name: "Zoom", short: "Zoom", steps: v => ({ view: "lens", steps: [{ t: `Turn the *zoom ring*, nearest the camera, until *${v.replace(" mm", "")}* meets the mark.`, p: "zoom" }],
    note: "Zoom first, then focus. Zooming afterwards can shift the focus." }) },

  movie: { name: "Live View for movies", short: "Live View", steps: v => ({ view: "back", steps: [
    { t: "Press *MENU*, go to the second yellow tab and open *Live View/Movie func. set.*", p: "menu" },
    { t: `Open *LV func. setting* with SET and choose *${v}*.`, p: "dial" }, { t: v === "Stills only" ? "Choose *Exposure simulation* and press *SET*." : "Then choose *Movie display* and press *SET*.", p: "set" }],
    note: v === "Stills only" ? "The camera can't film like this." : "Without Movie display, the camera ignores your M settings while it films." }) },

  size: { name: "Movie size", short: "Movie size", steps: v => ({ view: "back", steps: [
    { t: "Press *MENU*, go to the second yellow tab and set *Video system* to *PAL*. That gives 25 frames a second.", p: "menu" },
    { t: `Open *Live View/Movie func. set.*, then *Movie rec. size*, and choose *${v.startsWith("1080") ? "1920x1080" : "640x480"}*.`, p: "dial" }, { t: "Press *SET*.", p: "set" }],
    note: "Only 24 and 30 on offer? It's set to NTSC. No 25 at all? The camera needs firmware 2.0.4 or newer." }) },

  sound: { name: "Sound recording", short: "Sound", steps: v => ({ view: "back", steps: [
    { t: "Press *MENU*, go to the second yellow tab and open *Live View/Movie func. set.*", p: "menu" },
    { t: `Open *Sound recording* with SET and choose *${v}*.${v === "Manual" ? " Turn the *Quick Control dial* until loud parts reach about 12." : ""}`, p: "dial" }, { t: "Press *SET*.", p: "set" }],
    note: "The built-in microphone hears your hands and the lens. A plug-in one is a big step up." }) },

  dist: { name: "Subject distance", short: "Distance", steps: () => ({ view: "lens", auto: true, steps: [{ t: "There's nothing to set. Tell the app roughly how far away your subject is and it works out how much will be sharp.", p: "focus" }] }) },
};

/* The camera shows speeds without the "1/", and seconds with a " mark */
export const dialText = v => v.startsWith("1/") ? v.slice(2) : v.replace(/^(\d+)(?:\.(\d))?s$/, (_, a, b) => `${a}"${b || ""}`);
const camText = { "One-Shot": "ONE SHOT", "AI Focus": "AI FOCUS", "AI Servo": "AI SERVO" };

/* The other way in: everything marked qc can be changed on the back screen, which is
   handy when the phone is in the way of the top buttons. */
/* While filming, these take the place of settings that don't apply */
export const VIDEO_SWAP = { metering: "movie", drive: "sound", quality: "size" };

export function backScreenSteps(key, v) {
  const what = SETTINGS[key].name, shown = key === "tv" ? dialText(v) : key === "av" ? v.slice(2) : v;
  return { view: "back", steps: [
    { t: "Push the *joystick* straight in. The settings screen opens on the back.", p: "stick" },
    { t: `Tilt the *joystick* until *${what}* is highlighted.`, p: "screen" },
    { t: key === "ec" ? `Turn the *Main dial* until the pointer sits at *${shown}*.` : key === "quality" ? "Turn the *Main dial* for RAW, or the *Quick Control dial* for JPEG." : `Turn the *Main dial* by the shutter button until it shows *${shown}*.`, p: key === "quality" ? quick : null }] };
}
