// random.js — a small seeded generator (mulberry32) so a screenshot scene
// staged from a seed always builds the same field, and so the game can be
// replayed exactly from its seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max] from the generator. */
export function rangeInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** A float in [min, max) from the generator. */
export function rangeFloat(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one entry of an array with the generator. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
