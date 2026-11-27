// Gobble Dash — the entry point: owns the canvas, the screen state machine
// (title, play, pause, caught, escaped), the fixed-step loop and the wiring
// between input, world, renderer and sound. The world does the rules;
// this file only decides which screen is showing and when a run restarts.

import { VIEW } from './config.js';
import { SoundBoard } from './audio.js';
import { Input, ACTION_START, ACTION_RESTART, ACTION_PAUSE, ACTION_MUTE, ACTION_JUMP } from './input.js';
import { World, STEP } from './world.js';
import { draw, buttonAt, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'gobble-dash-best';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const sound = new SoundBoard();
const world = new World();
const input = new Input(canvas, () => sound.unlock());

let screen = SCREEN_TITLE;
let time = 0;
let lastFrame = performance.now();
let accumulator = 0;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  best = 0;
}
world.state.best = best;

function saveBest() {
  const score = Math.floor(world.state.score);
  if (score > best) {
    best = score;
    world.state.best = best;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Private browsing or storage off: the best score just does not persist.
    }
  }
}

function startRun() {
  const seed = (Math.random() * 0x7fffffff) | 0;
  world.reset(seed);
  world.state.best = best;
  screen = SCREEN_PLAY;
  sound.gobble();
  setStatus('Run! Jump the fences, dodge the knives, outrun the farmer.');
}

function endRun() {
  saveBest();
  setStatus(world.state.over === 'escaped'
    ? `Escaped! You scored ${Math.floor(world.state.score)}.`
    : `Caught! You scored ${Math.floor(world.state.score)}. Press R to run again.`);
}

function setStatus(message) {
  if (statusLine) statusLine.textContent = message;
}

function playEvents() {
  for (const event of world.events) {
    if (event === 'jump') sound.jump();
    else if (event === 'dash') sound.dash();
    else if (event === 'corn') sound.corn();
    else if (event === 'pie') sound.pie();
    else if (event === 'feather') sound.feather();
    else if (event === 'hide') sound.hide();
    else if (event === 'thud') sound.thud();
    else if (event === 'knife') sound.knife();
    else if (event === 'gobble') sound.gobble();
    else if (event === 'caught') sound.caught();
    else if (event === 'escaped') sound.escaped();
    else if (event === 'caught-life') sound.thud();
  }
  world.events = [];
}

function handleActions(actions) {
  for (const action of actions) {
    if (action === ACTION_MUTE) {
      const muted = sound.toggleMute();
      setStatus(muted ? 'Sound muted.' : 'Sound on.');
      continue;
    }
    if (screen === SCREEN_TITLE) {
      if (action === ACTION_START || action === ACTION_JUMP) startRun();
    } else if (screen === SCREEN_PLAY) {
      if (action === ACTION_PAUSE) {
        screen = SCREEN_PAUSE;
        setStatus('Paused.');
      }
    } else if (screen === SCREEN_PAUSE) {
      if (action === ACTION_PAUSE || action === ACTION_START) {
        screen = SCREEN_PLAY;
        setStatus('Run!');
      }
    } else if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
      if (action === ACTION_RESTART || action === ACTION_START) startRun();
    }
  }
}

function handleClick(point) {
  if (!point) return;
  const button = buttonAt(screen, point);
  if (button === 'start' || button === 'restart') {
    sound.click();
    startRun();
  }
}

// A screenshot scene (?shot=start|play|kitchen|end|escape) renders one
// fixed frame of the real game and never starts the loop.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  draw(ctx, world.state, screen, staged.time, false);
  document.title = `Gobble Dash — ${shotName}`;
} else {
  setStatus('Gobble Dash. Press Enter or click Start Run to play.');
  const frame = (now) => {
    const dt = Math.min(1 / 30, (now - lastFrame) / 1000);
    lastFrame = now;
    time += dt;
    const click = input.takeClick();
    handleClick(click);
    const actions = input.drain();
    handleActions(actions);
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const stepActions = input.drain();
        // Pause / mute keys pressed mid-run still apply.
        handleActions(stepActions.filter((a) => a === ACTION_PAUSE || a === ACTION_MUTE));
        if (screen !== SCREEN_PLAY) break;
        world.step(STEP, stepActions, input.isSliding());
        playEvents();
        if (world.state.over) {
          screen = world.state.over === 'escaped' ? SCREEN_WIN : SCREEN_OVER;
          endRun();
          playEvents();
          break;
        }
      }
    } else {
      // Menus swallow stray jump keys so a click never leaks into a run.
      input.drain();
      accumulator = 0;
    }
    draw(ctx, world.state, screen, time, sound.muted);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
