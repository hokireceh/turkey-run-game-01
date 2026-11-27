// Gobble Dash — the game world: the turkey's run, the farmer chasing it,
// the obstacles and pickups the farm throws out, and the rules that end
// a run caught or escaped. Everything here is pure state plus a fixed
// step, so the live game and the screenshot scenes simulate identically.

import {
  VIEW, GROUND_Y, GOAL_METRES, PX_PER_METRE, TURKEY, FARMER, RULES,
  OBSTACLES, PICKUPS, stageFor, speedFor,
} from './config.js';
import { makeRandom, pickWeighted, range } from './random.js';
import { ACTION_JUMP, ACTION_SLIDE, ACTION_DASH } from './input.js';

export const EVENT_OVER = 1;

const STEP = 1 / 60;

function makeTurkey() {
  return {
    y: GROUND_Y - TURKEY.height,
    vy: 0,
    grounded: true,
    sliding: false,
    slideTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerable: 0,
    featherTimer: 0,
    hiddenTimer: 0,
    runPhase: 0,
  };
}

export class World {
  constructor() {
    this.state = null;
    this.events = [];
    this.reset(1);
  }

  reset(seed = 1) {
    this.random = makeRandom(seed);
    this.state = {
      seed,
      time: 0,
      distance: 0,
      score: 0,
      lives: RULES.lives,
      speed: RULES.baseSpeed,
      farmerX: FARMER.startX,
      turkey: makeTurkey(),
      obstacles: [],
      pickups: [],
      particles: [],
      spawnTimer: 1.1,
      pickupTimer: 2.2,
      featherTimer: 14,
      over: null,
      overReason: '',
      banner: '',
      bannerTimer: 0,
      corn: 0,
      smashed: 0,
      hides: 0,
      best: 0,
    };
    this.events = [];
    this.announce('FARMYARD');
  }

  announce(name) {
    const state = this.state;
    state.banner = name;
    state.bannerTimer = 2.4;
  }

  // Jump the run forward for screenshot scenes: same stage and speed as
  // a real run at this distance, with a clear road ahead.
  skipTo(metres) {
    const state = this.state;
    state.distance = metres;
    state.score = Math.floor(metres) * RULES.metreScore;
    state.speed = speedFor(metres);
    state.obstacles = [];
    state.pickups = [];
    state.spawnTimer = 0.4;
    this.announce(stageFor(metres).name);
  }

  burst(x, y, count, color, speed = 160) {
    const state = this.state;
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: range(this.random, -speed, speed),
        vy: range(this.random, -speed * 1.4, -20),
        life: range(this.random, 0.4, 0.9),
        maxLife: 0.9,
        color,
        size: range(this.random, 3, 7),
      });
    }
  }

  spawnObstacle() {
    const state = this.state;
    const stage = stageFor(state.distance);
    const kind = pickWeighted(this.random, stage.table);
    const shape = OBSTACLES[kind];
    const x = VIEW.width + range(this.random, 20, 90);
    if (kind === 'knife') {
      const targetX = x + range(this.random, -40, 120);
      state.obstacles.push({
        kind, x: targetX, y: -90, width: shape.width, height: shape.height,
        state: 'warning', timer: 0.75, fallSpeed: 980, passed: false, scored: false,
      });
      return;
    }
    state.obstacles.push({
      kind, x, y: GROUND_Y - shape.height, width: shape.width, height: shape.height,
      state: 'solid', timer: 0, passed: false, scored: false,
    });
  }

  spawnPickupLine() {
    const state = this.state;
    const roll = this.random();
    const kind = roll < 0.72 ? 'corn' : roll < 0.9 ? 'pie' : 'feather';
    const shape = PICKUPS[kind];
    const baseX = VIEW.width + 60;
    const high = this.random() < 0.45;
    const y = high ? GROUND_Y - 150 : GROUND_Y - shape.height - 6;
    const count = kind === 'corn' ? 3 : 1;
    for (let i = 0; i < count; i += 1) {
      state.pickups.push({
        kind, x: baseX + i * 46, y, width: shape.width, height: shape.height, taken: false,
      });
    }
  }

  turkeyBox() {
    const state = this.state;
    const turkey = state.turkey;
    const height = turkey.sliding ? TURKEY.slideHeight : TURKEY.height;
    return {
      x: TURKEY.x + 8,
      y: turkey.y + (TURKEY.height - height),
      width: TURKEY.width - 14,
      height,
    };
  }

  overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  stumble(obstacle) {
    const state = this.state;
    const turkey = state.turkey;
    state.farmerX = Math.min(TURKEY.x - FARMER.catchGap + 1, state.farmerX + FARMER.stumbleGain);
    turkey.invulnerable = 1.3;
    turkey.vy = -260;
    turkey.grounded = false;
    this.burst(TURKEY.x + 30, turkey.y + 20, 14, '#ffffff', 200);
    this.burst(TURKEY.x + 30, turkey.y + 20, 8, '#8d5a2b', 160);
    this.events.push('thud');
    this.events.push('gobble');
    if (obstacle) {
      obstacle.passed = true;
      obstacle.state = 'gone';
    }
  }

  smash(obstacle) {
    const state = this.state;
    state.smashed += 1;
    state.score += OBSTACLES[obstacle.kind].score;
    const color = obstacle.kind === 'oven' ? '#5a5a5a' : obstacle.kind === 'pumpkin' ? '#e07b39' : '#c9a227';
    this.burst(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, 16, color, 240);
    this.events.push('thud');
    obstacle.state = 'gone';
  }

  loseLife() {
    const state = this.state;
    const turkey = state.turkey;
    state.lives -= 1;
    state.farmerX = FARMER.startX;
    turkey.invulnerable = RULES.invulnerableSeconds;
    this.burst(TURKEY.x + 30, turkey.y + 20, 20, '#ffffff', 240);
    this.events.push('caught-life');
    if (state.lives <= 0) {
      state.over = 'caught';
      state.overReason = 'The farmer caught you — Thanksgiving dinner after all.';
      this.events.push('caught');
    }
  }

  hideInHaystack(obstacle) {
    const state = this.state;
    const turkey = state.turkey;
    turkey.hiddenTimer = RULES.hideSeconds;
    turkey.invulnerable = Math.max(turkey.invulnerable, RULES.hideSeconds);
    state.farmerX = Math.max(FARMER.startX, state.farmerX - FARMER.hideLoss);
    state.hides += 1;
    state.score += RULES.hideScore;
    obstacle.state = 'gone';
    this.events.push('hide');
  }

  step(dt, actions, slideHeld) {
    const state = this.state;
    if (state.over) return 0;
    const turkey = state.turkey;
    state.time += dt;

    for (const action of actions) {
      if (action === ACTION_JUMP && turkey.grounded && turkey.hiddenTimer <= 0) {
        turkey.vy = TURKEY.jumpVelocity;
        turkey.grounded = false;
        turkey.sliding = false;
        this.events.push('jump');
      } else if (action === ACTION_DASH && turkey.dashCooldown <= 0 && turkey.hiddenTimer <= 0) {
        turkey.dashTimer = TURKEY.dashTime;
        turkey.dashCooldown = TURKEY.dashCooldown;
        this.events.push('dash');
      }
    }
    if (actionIsSlide(actions) || slideHeld) {
      if (turkey.grounded && turkey.hiddenTimer <= 0) {
        turkey.sliding = true;
        turkey.slideTimer = 0.12;
      }
    }

    // Vertical motion.
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - TURKEY.height) {
      turkey.y = GROUND_Y - TURKEY.height;
      turkey.vy = 0;
      turkey.grounded = true;
    }
    if (turkey.slideTimer > 0) {
      turkey.slideTimer -= dt;
      if (turkey.slideTimer <= 0 && !slideHeld) turkey.sliding = false;
    } else if (!slideHeld) {
      turkey.sliding = false;
    }
    if (turkey.dashTimer > 0) turkey.dashTimer -= dt;
    if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.featherTimer > 0) turkey.featherTimer -= dt;
    if (turkey.hiddenTimer > 0) turkey.hiddenTimer -= dt;

    // Speed, distance and score.
    const dashing = turkey.dashTimer > 0;
    state.speed = dashing ? TURKEY.dashSpeed : speedFor(state.distance);
    const metres = (state.speed * dt) / PX_PER_METRE;
    state.distance += metres;
    state.score += metres * RULES.metreScore;
    turkey.runPhase += dt * (dashing ? 26 : 14);

    const stage = stageFor(state.distance);
    if (state.banner === '' || stage.name !== this.lastStage) {
      if (stage.name !== this.lastStage) this.announce(stage.name);
    }
    this.lastStage = stage.name;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;

    // The farmer: drifts back while the turkey runs clean, lunges forward
    // on every stumble, and ends the run when he reaches the turkey.
    state.farmerX = Math.max(FARMER.startX, state.farmerX - FARMER.driftBack * dt);
    if (turkey.hiddenTimer > 0) state.farmerX = Math.max(FARMER.startX, state.farmerX - 26 * dt);
    if (state.farmerX >= TURKEY.x - FARMER.catchGap) this.loseLife();

    // Spawning.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      this.spawnObstacle();
      const gap = stage.obstacleGap;
      state.spawnTimer = range(this.random, gap[0], gap[1]) / state.speed;
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      this.spawnPickupLine();
      state.pickupTimer = range(this.random, 2.4, 4.2);
    }
    state.featherTimer -= dt;
    if (state.featherTimer <= 0) {
      state.pickups.push({
        kind: 'feather', x: VIEW.width + 80, y: GROUND_Y - 170,
        width: PICKUPS.feather.width, height: PICKUPS.feather.height, taken: false,
      });
      state.featherTimer = range(this.random, 16, 24);
    }

    // Move and resolve obstacles.
    const box = this.turkeyBox();
    for (const obstacle of state.obstacles) {
      obstacle.x -= state.speed * dt;
      if (obstacle.kind === 'knife') {
        if (obstacle.state === 'warning') {
          obstacle.timer -= dt;
          if (obstacle.timer <= 0) {
            obstacle.state = 'falling';
            this.events.push('knife');
          }
        } else if (obstacle.state === 'falling') {
          obstacle.y += obstacle.fallSpeed * dt;
          if (obstacle.y >= GROUND_Y - obstacle.height) {
            obstacle.y = GROUND_Y - obstacle.height;
            obstacle.state = 'stuck';
            obstacle.timer = 1.4;
            this.burst(obstacle.x + 15, GROUND_Y, 8, '#d8d8d8', 120);
          }
        } else if (obstacle.state === 'stuck') {
          obstacle.timer -= dt;
          if (obstacle.timer <= 0) obstacle.state = 'gone';
        }
      }
      if (obstacle.state === 'gone' || obstacle.x + obstacle.width < -80) {
        obstacle.state = 'gone';
        continue;
      }
      if (!obstacle.passed && obstacle.x + obstacle.width < TURKEY.x) {
        obstacle.passed = true;
        if (obstacle.kind !== 'haystack') state.score += OBSTACLES[obstacle.kind].score;
      }
      if (turkey.hiddenTimer > 0 || turkey.invulnerable > 0) continue;
      const hitBox = {
        x: obstacle.x + 4, y: obstacle.y + 4,
        width: obstacle.width - 8, height: obstacle.height - 4,
      };
      if (obstacle.kind === 'knife' && obstacle.state === 'warning') continue;
      if (!this.overlaps(box, hitBox)) continue;
      if (obstacle.kind === 'haystack' && turkey.sliding) {
        this.hideInHaystack(obstacle);
      } else if (turkey.featherTimer > 0 || dashing) {
        this.smash(obstacle);
      } else {
        this.stumble(obstacle);
      }
      if (state.over) return EVENT_OVER;
    }
    state.obstacles = state.obstacles.filter((o) => o.state !== 'gone');

    // Pickups.
    for (const pickup of state.pickups) {
      pickup.x -= state.speed * dt;
      if (pickup.taken || pickup.x + pickup.width < -40) {
        pickup.taken = true;
        continue;
      }
      if (turkey.hiddenTimer > 0) continue;
      const pickupBox = { x: pickup.x, y: pickup.y, width: pickup.width, height: pickup.height };
      if (this.overlaps(box, pickupBox)) {
        pickup.taken = true;
        if (pickup.kind === 'corn') {
          state.corn += 1;
          state.score += RULES.cornScore;
          this.events.push('corn');
          this.burst(pickup.x + 15, pickup.y + 10, 6, '#ffd23e', 120);
        } else if (pickup.kind === 'pie') {
          state.score += RULES.pieScore;
          this.events.push('pie');
          this.burst(pickup.x + 15, pickup.y + 10, 8, '#e07b39', 120);
        } else {
          turkey.featherTimer = RULES.featherSeconds;
          state.farmerX = Math.max(FARMER.startX, state.farmerX - FARMER.featherLoss);
          this.events.push('feather');
          this.burst(pickup.x + 15, pickup.y + 10, 10, '#fff3b0', 140);
        }
      }
    }
    state.pickups = state.pickups.filter((p) => !p.taken);

    // Dust while running and particles.
    if (turkey.grounded && this.random() < dt * 14) {
      state.particles.push({
        x: TURKEY.x + 6, y: GROUND_Y - 2,
        vx: range(this.random, -70, -20), vy: range(this.random, -50, -10),
        life: 0.4, maxLife: 0.4, color: '#d9c1a3', size: range(this.random, 2, 4),
      });
    }
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    // Freedom: reach the forest at the end of the kitchen.
    if (state.distance >= GOAL_METRES) {
      state.over = 'escaped';
      state.overReason = 'You outran the farmer, the oven and the carving knife — free in the forest!';
      this.events.push('escaped');
      return EVENT_OVER;
    }
    return 0;
  }
}

function actionIsSlide(actions) {
  return actions.includes(ACTION_SLIDE);
}

export { STEP };
