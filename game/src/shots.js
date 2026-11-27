// Gobble Dash — the screenshot scenes behind ?shot=start|play|kitchen|end|escape.
// Each scene plays the real rules forward from a fresh seeded world with a
// small autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame. Nothing here is shown to the
// player; it only stages the four pictures the entry hands in.

import { TURKEY } from './config.js';
import { ACTION_JUMP, ACTION_DASH, ACTION_SLIDE } from './input.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { STEP } from './world.js';

const SAMPLE_SECONDS = 1 / 60;

/** The next solid obstacle ahead of the turkey, if any. */
function nextObstacle(state) {
  let best = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.state === 'gone') continue;
    if (obstacle.x + obstacle.width < TURKEY.x) continue;
    if (best === null || obstacle.x < best.x) best = obstacle;
  }
  return best;
}

/**
 * A careful player: jump over what is coming, dash under a falling knife,
 * and slide into a haystack when the farmer is breathing down its neck.
 */
function autopilot(state) {
  const turkey = state.turkey;
  const obstacle = nextObstacle(state);
  if (!obstacle) return [];
  const gap = obstacle.x - (TURKEY.x + TURKEY.width);
  if (obstacle.kind === 'knife') {
    if (obstacle.state === 'warning' && obstacle.timer < 0.45) {
      const under = obstacle.x < TURKEY.x + TURKEY.width + 10 && obstacle.x + obstacle.width > TURKEY.x - 10;
      if (under && turkey.dashCooldown <= 0) return [ACTION_DASH];
      if (under && turkey.grounded) return [ACTION_JUMP];
    }
    return [];
  }
  if (obstacle.kind === 'haystack') {
    if (gap < 90 && gap > -20 && state.farmerX > 70 && turkey.grounded) return [ACTION_SLIDE];
    if (gap < 0 && turkey.grounded) return [ACTION_JUMP];
    return [];
  }
  if (gap < 240 && gap > -10 && turkey.grounded) return [ACTION_JUMP];
  return [];
}

function simulate(world, seconds, pilot, seed) {
  world.reset(seed);
  const steps = Math.floor(seconds / SAMPLE_SECONDS);
  for (let i = 0; i < steps; i += 1) {
    const actions = pilot ? pilot(world.state) : [];
    const slideHeld = actions.includes(ACTION_SLIDE);
    if (world.step(STEP, actions, slideHeld) !== 0) break;
    if (world.state.over) break;
  }
  return world.state;
}

// A frozen frame must not catch the turkey mid-blink: clear the short
// invulnerability flash (and any hide) before the picture is taken.
function settle(state) {
  state.turkey.invulnerable = 0;
  state.turkey.hiddenTimer = 0;
}

// Keep stepping (at most a few more seconds) until the frame shows at
// least two obstacles ahead of the turkey, so a play shot never looks empty.
function enrich(world, maxSeconds) {
  const extra = Math.floor(maxSeconds / SAMPLE_SECONDS);
  for (let i = 0; i < extra; i += 1) {
    const visible = world.state.obstacles.filter((o) => o.state !== 'gone' && o.x > 150 && o.x < 940).length;
    if (visible >= 2) break;
    const actions = autopilot(world.state);
    if (world.step(STEP, actions, actions.includes(ACTION_SLIDE)) !== 0) break;
    if (world.state.over) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any unknown name stages the title screen.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    const state = simulate(world, 20, autopilot, 7);
    enrich(world, 6);
    settle(world.state);
    state.best = Math.floor(state.score);
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, time: 2.5 };
  }
  if (name === 'kitchen') {
    world.reset(11);
    world.skipTo(1150);
    const steps = Math.floor(9 / SAMPLE_SECONDS);
    for (let i = 0; i < steps; i += 1) {
      const actions = autopilot(world.state);
      if (world.step(STEP, actions, actions.includes(ACTION_SLIDE)) !== 0) break;
      if (world.state.over) break;
    }
    enrich(world, 6);
    settle(world.state);
    const state = world.state;
    state.best = Math.floor(state.score);
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, time: 2.5 };
  }
  if (name === 'end') {
    const state = simulate(world, 120, null, 3);
    state.best = Math.max(Math.floor(state.score), 1250);
    return { screen: SCREEN_OVER, time: 2.5 };
  }
  if (name === 'escape') {
    world.reset(5);
    world.skipTo(1470);
    const steps = Math.floor(12 / SAMPLE_SECONDS);
    for (let i = 0; i < steps; i += 1) {
      const actions = autopilot(world.state);
      if (world.step(STEP, actions, actions.includes(ACTION_SLIDE)) !== 0) break;
      if (world.state.over) break;
    }
    const state = world.state;
    settle(state);
    state.best = Math.floor(state.score);
    return { screen: state.over === 'escaped' ? SCREEN_WIN : SCREEN_PLAY, time: 2.5 };
  }
  world.reset(1);
  return { screen: SCREEN_TITLE, time: 2.5 };
}
