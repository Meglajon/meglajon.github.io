/**
 * Presents land in pairs during a level. Taking one makes the other vanish.
 * `seconds` is how long the effect lasts; instant presents leave it out.
 */
export const GIFT_TYPES = {
  mulledWine: { name: 'Mulled wine', effect: 'Fire twice as fast', icon: 'mug', seconds: 7 },
  brandyButter: { name: 'Brandy butter', effect: 'Shots explode', icon: 'flame', seconds: 7 },
  coldSnap: { name: 'Cold snap', effect: 'Slow everyone', icon: 'snowflake', seconds: 5.5 },
  hotChocolate: { name: 'Hot chocolate', effect: 'Heal the tower', icon: 'heart', heal: 24 },
  tinselWard: { name: 'Tinsel ward', effect: 'Block two hits', icon: 'shield', wards: 2 },
  partyCracker: { name: 'Party cracker', effect: 'Hurt everyone', icon: 'cracker', damage: 4.5 },
};
