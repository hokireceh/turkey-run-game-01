// Gobble Dash — shared tuning numbers and stage definitions.
// One place for every magic number the world, the renderer and the
// screenshot scenes agree on, so a balance tweak never drifts apart.

export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 462;
export const GOAL_METRES = 1500;
export const PX_PER_METRE = 40;

export const TURKEY = {
  x: 168,
  width: 62,
  height: 58,
  slideHeight: 30,
  jumpVelocity: -845,
  gravity: 2450,
  dashSpeed: 620,
  dashTime: 0.22,
  dashCooldown: 1.6,
};

export const FARMER = {
  catchGap: 34,
  stumbleGain: 58,
  hideLoss: 78,
  featherLoss: 120,
  driftBack: 7,
  startX: 8,
};

export const RULES = {
  lives: 3,
  invulnerableSeconds: 2.2,
  featherSeconds: 5,
  hideSeconds: 1.4,
  cornScore: 50,
  pieScore: 120,
  hideScore: 25,
  metreScore: 1,
  baseSpeed: 265,
  speedPerMetre: 0.16,
  maxSpeed: 540,
};

// The escape runs through three places; each stage changes the palette,
// the scenery and what the farm throws at the turkey.
export const STAGES = [
  {
    name: 'FARMYARD',
    fromMetre: 0,
    skyTop: '#f7b733',
    skyBottom: '#fceabb',
    sun: '#fff3b0',
    hill: '#7fae4c',
    hillFar: '#a8c686',
    ground: '#c98f4e',
    groundDark: '#a96f35',
    obstacleGap: [300, 460],
    table: [
      { kind: 'fence', weight: 30 },
      { kind: 'pumpkin', weight: 26 },
      { kind: 'bale', weight: 20 },
      { kind: 'haystack', weight: 12 },
      { kind: 'knife', weight: 12 },
    ],
  },
  {
    name: 'CORNFIELD',
    fromMetre: 500,
    skyTop: '#e2603a',
    skyBottom: '#f9c46b',
    sun: '#ffd166',
    hill: '#5d8a3c',
    hillFar: '#8aa864',
    ground: '#b57a3a',
    groundDark: '#8f5d28',
    obstacleGap: [270, 420],
    table: [
      { kind: 'fence', weight: 24 },
      { kind: 'pumpkin', weight: 22 },
      { kind: 'bale', weight: 24 },
      { kind: 'haystack', weight: 10 },
      { kind: 'knife', weight: 20 },
    ],
  },
  {
    name: 'KITCHEN',
    fromMetre: 1000,
    skyTop: '#3d348b',
    skyBottom: '#7a5c9e',
    sun: '#f4e1c1',
    hill: '#4a3b63',
    hillFar: '#5d4a7a',
    ground: '#8a5a3b',
    groundDark: '#6b4229',
    obstacleGap: [240, 380],
    table: [
      { kind: 'oven', weight: 30 },
      { kind: 'knife', weight: 30 },
      { kind: 'bale', weight: 16 },
      { kind: 'fence', weight: 14 },
      { kind: 'haystack', weight: 10 },
    ],
  },
];

// Obstacle shapes: height is what a jump must clear; width is the hitbox.
export const OBSTACLES = {
  fence: { width: 26, height: 54, score: 10 },
  pumpkin: { width: 44, height: 34, score: 10 },
  bale: { width: 52, height: 48, score: 15 },
  haystack: { width: 86, height: 92, score: 0 },
  oven: { width: 74, height: 96, score: 25 },
  knife: { width: 30, height: 66, score: 25 },
};

export const PICKUPS = {
  corn: { width: 30, height: 40 },
  pie: { width: 34, height: 28 },
  feather: { width: 34, height: 34 },
};

export function stageFor(metres) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (metres >= candidate.fromMetre) stage = candidate;
  }
  return stage;
}

export function speedFor(metres) {
  return Math.min(RULES.maxSpeed, RULES.baseSpeed + metres * RULES.speedPerMetre);
}
