// Pick-ups. `front` and `back` are how likely each one is for the leader and for
// whoever is last; everyone in between gets a blend.
export const ITEMS = {
  fizz:   { name: 'Fizz',   text: 'A burst of speed',                   front: 1, back: 6 },
  jam:    { name: 'Jam',    text: 'Dropped behind you. Very sticky.',   front: 5, back: 1 },
  cork:   { name: 'Cork',   text: 'Pops off up the road and spins out whoever it hits', front: 1, back: 5 },
  bubble: { name: 'Bubble', text: 'Shrugs off the next thing that hits you', front: 4, back: 2 },
};
export const ITEM_IDS = Object.keys(ITEMS);

export const JAM = { radius: 1.5, life: 25, arm: 0.5 };
export const CORK = { speed: 40, life: 2.4, radius: 1.35 };
export const FIZZ_TIME = 1.25;
export const BUBBLE_TIME = 9;
export const PICKUP_RETURN = 5;

export function chooseItem(random, place, count) {
  const back = count > 1 ? (place - 1) / (count - 1) : 0.5;
  const weights = ITEM_IDS.map(id => ITEMS[id].front * (1 - back) + ITEMS[id].back * back);
  let pick = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) if ((pick -= weights[i]) <= 0) return ITEM_IDS[i];
  return ITEM_IDS[0];
}
