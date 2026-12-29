/* What each kind of picture needs. Change the numbers here to suit the way you like to shoot.
     av / avMin     aperture to aim for, and the widest it may open to (12 = f/4, 15 = f/5.6, 18 = f/8, 21 = f/11)
     freeze         slowest shutter that stops the subject moving (21 = 1/125, 30 = 1/1000, -15 = 30 s, no limit)
     soft / hard    ISO it is happy with, then ISO it will go to if it has to (9 = 800, 12 = 1600, 15 = 3200, 18 = 6400)
   "tripod" holds only what changes when the camera is on one. */
export const SHOTS = [
  { id: "portrait", name: "Portrait", mode: "Av", av: 12, avMin: 12, freeze: 21, soft: 9, hard: 18, focal: 85, dist: 2,
    af: "One-Shot", point: "Centre", drive: "Single", style: "Portrait",
    why: { av: "Wide open blurs the background and keeps the eyes sharp.", tv: "1/125 or faster stops small movements of the head.",
      zoom: "70 to 105 mm is kind to faces. Wide angles stretch noses.", point: "The centre point is the most accurate one. Put it on the nearer eye, half-press, then recompose." },
    tips: ["Focus on the eye nearer to you.", "Move them away from the background for more blur."] },

  { id: "group", name: "Group", mode: "Av", av: 18, avMin: 15, freeze: 21, soft: 9, hard: 18, focal: 35, dist: 3.5,
    af: "One-Shot", point: "Centre", drive: "Continuous", style: "Portrait",
    tripod: { drive: "10 s timer" },
    why: { av: "f/8 keeps the front and back rows sharp together.", tv: "Somebody is always moving. 1/125 deals with it.",
      drive: "Hold the button for three or four frames, so that one has everybody's eyes open.", driveT: "Ten seconds gets you into the picture too.",
      zoom: "35 to 50 mm. Any wider and the people at the ends stretch.", point: "Focus on a face in the front row. With more than two rows, use the second." },
    tips: ["Two rows? Focus on the front one.", "Take several. Somebody will blink."] },

  { id: "landscape", name: "Landscape", mode: "Av", av: 18, avMin: 15, freeze: -15, soft: 9, hard: 15, focal: 24, dist: 3,
    af: "One-Shot", point: "Centre", drive: "Single", style: "Landscape",
    tripod: { av: 21, drive: "2 s timer", lensAf: "MF", mirror: true },
    why: { av: "f/8 to f/11 gives front-to-back sharpness. Past f/16 the whole picture starts to soften.", tv: "The view isn't moving, so the shutter only has to beat your hands.",
      zoom: "24 mm takes in the most. Zoom in to pick out hills or a building.", point: "Focus about a third of the way into the scene, then recompose.",
      drive: "One careful picture at a time.", driveT: "The timer lets the shake from your finger die away.",
      lensAfT: "Autofocus first, then slide to MF so that it stays put. Live View at 10x is the best check." },
    tips: ["Use the level line to keep the horizon straight.", "Bright sky? Tap it to see how many stops brighter it is."] },

  { id: "wildlife", name: "Wildlife", mode: "Av", av: 12, avMin: 12, freeze: 30, soft: 12, hard: 18, focal: 105, dist: 8,
    af: "AI Servo", point: "Centre", drive: "Continuous", style: "Standard", quality: "RAW",
    why: { av: "Wide open lets in the most light, which buys you shutter speed.", tv: "1/1000 stops wings and running legs. Still animals are fine at 1/250.",
      af: "AI Servo keeps refocusing while you half-press, so it follows the animal.", zoom: "Go to 105 mm, then get as close as the animal is happy with.",
      drive: "About four frames a second while you hold the button.", point: "The centre point is much the quickest at following movement." },
    tips: ["Keep half-pressing. It only tracks while you do.", "Get down to the animal's eye level."] },

  { id: "action", name: "Action", mode: "Tv", av: 15, avMin: 12, freeze: 30, soft: 12, hard: 18, openFirst: true, focal: 70, dist: 8,
    af: "AI Servo", point: "Centre", drive: "Continuous", style: "Standard", quality: "RAW",
    why: { av: "The camera picks this. It opens up as the light drops.", tv: "1/1000 freezes sport, children and dogs.",
      af: "AI Servo keeps refocusing as they come towards you.", zoom: "Leave some space in front of whatever is moving.",
      drive: "Short bursts at the best moment.", point: "Keep the centre point on them and crop later." },
    tips: ["Want a blurred background? Try 1/60, follow them round, and turn STABILIZER off.", "Start half-pressing before the action arrives."] },

  { id: "closeup", name: "Close-up", mode: "Av", av: 18, avMin: 15, freeze: 22, soft: 9, hard: 15, focal: 105, dist: 0.5,
    af: "One-Shot", point: "Centre", drive: "Single", style: "Standard",
    tripod: { av: 21, freeze: -15, drive: "2 s timer", lensAf: "MF", mirror: true },
    why: { av: "Very little is in focus this close, so f/8 to f/11 helps.", tv: "Tiny movements look huge up close. Keep it above 1/160 by hand.",
      zoom: "105 mm gives the biggest picture. This lens focuses down to 45 cm.", point: "Put it on the part that matters most: a flower's centre or an insect's eye.",
      driveT: "The timer lets the shake from your finger die away.", lensAfT: "On MF, focus by moving the camera slightly back and forth, using Live View at 10x." },
    tips: ["Closer than 45 cm and it can't focus.", "Shade the subject from harsh sun with your body."] },

  { id: "night", name: "Night", mode: "Av", av: 12, avMin: 12, freeze: 15, soft: 15, hard: 18, focal: 24, dist: 8, comp: -3,
    af: "One-Shot", point: "Centre", drive: "Single", style: "Standard",
    tripod: { mode: "M", av: 18, freeze: -15, soft: 0, hard: 9, drive: "2 s timer", lensAf: "MF", mirror: true },
    why: { av: "Wide open by hand. On a tripod f/8 is sharper and turns street lamps into stars.", tv: "On a tripod, seconds are fine and blur the traffic into trails.",
      ec: "A meter tries to turn night into day. One stop less keeps it looking like night.", zoom: "Wide is easier to hold still.",
      point: "Aim at a bright edge, like a lit window. The centre point copes best in the dark.", driveT: "The timer lets the shake from your finger die away.",
      lensAfT: "Focus on a distant light, then slide to MF so that it stays put." },
    tips: ["Just after sunset beats full darkness.", "On a tripod, cover the eyepiece so that stray light stays out."] },

  { id: "everyday", name: "Everyday", mode: "Av", av: 15, avMin: 12, freeze: 21, soft: 9, hard: 18, focal: 50, dist: 3,
    af: "One-Shot", point: "Centre", drive: "Single", style: "Standard",
    why: { av: "f/5.6 is sharp and forgiving if your focus is slightly out.", tv: "1/125 copes with people walking about.",
      zoom: "50 mm looks about the way your eyes see it.", point: "Half-press on the subject, then recompose." },
    tips: ["Not sure what's coming? Leave the camera like this."] },

  /* fixTv holds the shutter still (17 = 1/50) and lets the aperture and ISO follow the light */
  { id: "video", name: "Video", video: true, mode: "M", av: 15, avMin: 12, freeze: 17, fixTv: 17, soft: 9, hard: 18, focal: 35, dist: 3,
    af: "Live mode", point: "Centre", drive: "Single", style: "Standard", movie: "Stills+movie", size: "1080, 25 fps", sound: "Auto",
    tripod: { sound: "Manual", lensAf: "MF" },
    why: { mode: "M stops the brightness jumping about while you film.", av: "f/5.6 blurs the background a little and forgives small focus errors.",
      tv: "Twice the frame rate looks natural: 1/50 for 25 frames a second. Faster looks jerky.", sv: "In M, ISO is what fine-tunes the brightness. Avoid Auto, because it can shift while you film.",
      wb: "Pick one and keep it. Auto can change colour halfway through a clip.", style: "Good straight from the camera. Use Neutral if you'll adjust the colours afterwards.",
      af: "Focus first, then film. Live mode is accurate but slow.", zoom: "35 to 50 mm hides wobble best. Set it before you start.",
      lensAfT: "Focus with AF-ON, then slide to MF so that it can't hunt while you film.", is: "Smooths hand-held shots.", soundT: "Steadier for talking or music. Loud parts should reach about 12 on the meter." },
    tips: ["Hold each shot for at least 10 seconds.", "Press SET to start, and again to stop."] },
];

/* What can be chosen for each setting, in the camera's own order */
export const OPTIONS = {
  mode: ["P", "Tv", "Av", "M"],
  af: ["One-Shot", "AI Focus", "AI Servo"],
  point: ["Centre", "Upper", "Lower", "Left", "Right", "Automatic"],
  metering: ["Evaluative", "Partial", "Spot", "Centre-weighted"],
  drive: ["Single", "Continuous", "10 s timer", "2 s timer"],
  wb: ["Auto", "Daylight", "Shade", "Cloudy", "Tungsten", "Fluorescent", "Flash"],
  style: ["Standard", "Portrait", "Landscape", "Neutral", "Faithful", "Monochrome"],
  quality: ["RAW", "RAW + L", "JPEG L"],
  mirror: ["Off", "On"],
  lenr: ["Off", "Auto", "On"],
  lensAf: ["AF", "MF"],
  is: ["ON", "OFF"],
  movie: ["Stills+movie", "Stills only"],
  size: ["1080, 25 fps", "480, 25 fps"],
  sound: ["Auto", "Manual", "Disable"],
  liveAf: ["Live mode", "Face mode", "Quick mode"],
};

/* Light by eye, for when the phone's camera can't be used */
export const LIGHTS = [
  ["Bright sun", 15], ["Hazy sun", 14], ["Bright cloud", 13], ["Overcast", 12], ["Open shade", 11], ["Sunset", 9.5],
  ["Sports hall", 8], ["Shop or office", 7], ["Living room, evening", 5], ["Candles", 3.5], ["Lit street, night", 3],
];
