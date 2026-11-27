// Gobble Dash — a tiny seeded random generator (mulberry32) so the world,
// the autopilot screenshots and any replay all agree on the same sequence.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickWeighted(random, table) {
  let total = 0;
  for (const entry of table) total += entry.weight;
  let roll = random() * total;
  for (const entry of table) {
    roll -= entry.weight;
    if (roll <= 0) return entry.kind;
  }
  return table[table.length - 1].kind;
}

export function range(random, min, max) {
  return min + random() * (max - min);
}

export function choice(random, list) {
  return list[Math.floor(random() * list.length)];
}
