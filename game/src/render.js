// Gobble Dash — every pixel the player sees, drawn on one 2D canvas with
// plain shapes: the turkey, the farmer, the three stages, the obstacles,
// the pickups, the HUD and the title / pause / end screens. No images
// ship with the game, so nothing can fail to load.

import { VIEW, GROUND_Y, GOAL_METRES, TURKEY, FARMER, stageFor } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export const BUTTONS = {
  start: { x: 380, y: 400, w: 200, h: 56 },
  restart: { x: 380, y: 408, w: 200, h: 56 },
  again: { x: 380, y: 408, w: 200, h: 56 },
};

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

export function buttonAt(screen, point) {
  if (screen === SCREEN_TITLE && inside(point, BUTTONS.start)) return 'start';
  if (screen === SCREEN_OVER && inside(point, BUTTONS.restart)) return 'restart';
  if (screen === SCREEN_WIN && inside(point, BUTTONS.again)) return 'restart';
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, font = 'Trebuchet MS, sans-serif', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

// ---------------------------------------------------------------- scenery

function drawSky(ctx, stage, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, stage.skyTop);
  gradient.addColorStop(0.62, stage.skyBottom);
  gradient.addColorStop(0.621, stage.hillFar);
  gradient.addColorStop(1, stage.ground);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun.
  ellipse(ctx, 820, 84, 34, 34, stage.sun);
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((time * 12 + i * 340) % 1100) - 70;
    const cy = 56 + i * 34;
    ellipse(ctx, cx, cy, 42, 15, 'rgba(255,255,255,0.85)');
    ellipse(ctx, cx + 30, cy + 5, 32, 12, 'rgba(255,255,255,0.85)');
  }
}

function drawHills(ctx, stage, distance) {
  ctx.fillStyle = stage.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 66);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, GROUND_Y - 66 - Math.sin((x + distance * 0.4) * 0.006) * 26);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = stage.hill;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 26);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, GROUND_Y - 26 - Math.sin((x + distance * 0.9) * 0.008 + 2) * 14);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawBarn(ctx, x, y) {
  ctx.fillStyle = '#a93226';
  ctx.fillRect(x, y, 150, 96);
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x + 75, y - 52);
  ctx.lineTo(x + 158, y);
  ctx.closePath();
  ctx.fillStyle = '#7b241c';
  ctx.fill();
  ctx.fillStyle = '#f4e1c1';
  ctx.fillRect(x + 55, y + 34, 40, 62);
  ctx.strokeStyle = '#f4e1c1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 55, y + 34);
  ctx.lineTo(x + 95, y + 96);
  ctx.moveTo(x + 95, y + 34);
  ctx.lineTo(x + 55, y + 96);
  ctx.stroke();
  ctx.fillStyle = '#f4e1c1';
  ctx.beginPath();
  ctx.arc(x + 75, y - 18, 12, 0, Math.PI * 2);
  ctx.fill();
}

function drawCornfield(ctx, stage, distance) {
  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 73 - distance * 1.4) % 1050 + 1050) % 1050 - 45;
    const h = 92 + (i % 3) * 14;
    ctx.strokeStyle = '#4e7a2e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y - 8);
    ctx.lineTo(x + 6, GROUND_Y - h);
    ctx.stroke();
    ctx.fillStyle = '#e8b93b';
    ellipse(ctx, x + 10, GROUND_Y - h + 22, 7, 16, '#e8b93b');
    ctx.fillStyle = '#6a9a3f';
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y - 40);
    ctx.lineTo(x - 22, GROUND_Y - 62);
    ctx.lineTo(x, GROUND_Y - 70);
    ctx.closePath();
    ctx.fill();
  }
}

function drawKitchenWall(ctx, stage) {
  ctx.fillStyle = '#6b4a8a';
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  for (let y = 0; y < GROUND_Y; y += 46) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }
  for (let x = 0; x < VIEW.width; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
  }
  // A window onto the night farmyard, and a hanging pan or two.
  ctx.fillStyle = '#2c2140';
  roundRect(ctx, 660, 60, 190, 130, 10);
  ctx.fill();
  ctx.fillStyle = '#f4e1c1';
  ctx.beginPath();
  ctx.arc(790, 108, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2140';
  ctx.fillRect(742, 118, 96, 6);
  ctx.fillRect(784, 64, 6, 122);
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(120, 130, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(120, 96);
  ctx.lineTo(120, 66);
  ctx.stroke();
  // The big oven looming at the back of the kitchen.
  ctx.fillStyle = '#3a3a3a';
  roundRect(ctx, 330, 210, 220, 190, 12);
  ctx.fill();
  ctx.fillStyle = '#ff9d00';
  roundRect(ctx, 360, 250, 160, 90, 8);
  ctx.fill();
  ctx.fillStyle = '#7a2d12';
  roundRect(ctx, 380, 275, 120, 44, 6);
  ctx.fill();
  text(ctx, 'HOT!', 440, 306, 22, '#ffd166', 'Trebuchet MS, sans-serif', 'center');
}

function drawGround(ctx, stage, distance) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = stage.groundDark;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 8);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i += 1) {
    const x = ((i * 97 - distance * 2.2) % 1100 + 1100) % 1100 - 70;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 22);
    ctx.lineTo(x + 26, GROUND_Y + 22);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- actors

function drawTurkey(ctx, turkey, invulnerable, feather, time) {
  const x = TURKEY.x + TURKEY.width / 2;
  const y = turkey.y + TURKEY.height;
  const sliding = turkey.sliding;
  const blink = invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  if (feather > 0) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time * 8);
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y - 34, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const legSwing = turkey.grounded ? Math.sin(turkey.runPhase) * 10 : 6;
  // Legs.
  ctx.strokeStyle = '#e07b39';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 8);
  ctx.lineTo(x - 12 + legSwing, y + 2);
  ctx.moveTo(x + 8, y - 8);
  ctx.lineTo(x + 12 - legSwing, y + 2);
  ctx.stroke();
  // Tail feathers, fanned behind.
  const tailColors = ['#c96f2e', '#a8542a', '#e09a3e', '#8d5a2b', '#d98a3d'];
  for (let i = 0; i < 5; i += 1) {
    const angle = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(x - 22, y - (sliding ? 14 : 30));
    ctx.rotate(angle);
    ellipse(ctx, -16, 0, 20, 8, tailColors[i]);
    ctx.restore();
  }
  // Body.
  if (sliding) {
    ellipse(ctx, x, y - 14, 36, 16, '#8d5a2b');
    ellipse(ctx, x + 24, y - 18, 14, 11, '#6b3f1d');
  } else {
    ellipse(ctx, x, y - 30, 30, 28, '#8d5a2b');
    ellipse(ctx, x - 6, y - 28, 16, 18, '#a86a35');
  }
  // Wing.
  ctx.save();
  ctx.translate(x - 4, y - (sliding ? 16 : 32));
  ctx.rotate(turkey.grounded ? Math.sin(turkey.runPhase) * 0.35 - 0.3 : -0.9);
  ellipse(ctx, -8, 0, 18, 9, '#6b3f1d');
  ctx.restore();
  // Head, beak, wattle, eye.
  const hx = x + (sliding ? 34 : 24);
  const hy = y - (sliding ? 26 : 52);
  ellipse(ctx, hx, hy, 13, 12, '#8d5a2b');
  ctx.fillStyle = '#ff9d00';
  ctx.beginPath();
  ctx.moveTo(hx + 10, hy - 2);
  ctx.lineTo(hx + 24, hy + 3);
  ctx.lineTo(hx + 10, hy + 7);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, hx + 12, hy + 10, 4, 7, '#d43d2a');
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(hx + 4, hy - 4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHayTuft(ctx, x, y) {
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(x - 34, y);
  ctx.quadraticCurveTo(x - 30, y - 44, x, y - 48);
  ctx.quadraticCurveTo(x + 30, y - 44, x + 34, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b57f22';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 12, y - 6);
    ctx.lineTo(x + i * 14, y - 34);
    ctx.stroke();
  }
}

function drawFarmer(ctx, farmerX, time, close) {
  const x = farmerX + 30;
  const y = GROUND_Y;
  const swing = Math.sin(time * 14) * 8;
  ctx.save();
  // Legs pumping.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 44);
  ctx.lineTo(x - 12 + swing, y);
  ctx.moveTo(x + 6, y - 44);
  ctx.lineTo(x + 12 - swing, y);
  ctx.stroke();
  // Overalls and shirt.
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 16, y - 84, 32, 26);
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(x - 16, y - 62, 32, 22);
  ctx.fillRect(x - 14, y - 44, 10, 12);
  ctx.fillRect(x + 4, y - 44, 10, 12);
  // Arm reaching forward with a pitchfork.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 76);
  ctx.lineTo(x + 34, y - 62 + swing * 0.4);
  ctx.stroke();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 26, y - 96);
  ctx.lineTo(x + 44, y - 40);
  ctx.stroke();
  ctx.strokeStyle = '#d8d8d8';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 44 + i * 6, y - 40);
    ctx.lineTo(x + 48 + i * 6, y - 56);
    ctx.stroke();
  }
  // Head, hat, moustache, angry brows.
  ellipse(ctx, x, y - 96, 14, 14, '#f0c08a');
  ctx.fillStyle = '#e8c832';
  ctx.beginPath();
  ctx.ellipse(x, y - 106, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 12, y - 124, 24, 16);
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(x - 8, y - 98, 16, 4);
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 102);
  ctx.lineTo(x - 2, y - 100);
  ctx.moveTo(x + 8, y - 102);
  ctx.lineTo(x + 2, y - 100);
  ctx.stroke();
  if (close) {
    text(ctx, '!', x + 26, y - 128, 30, '#d43d2a', 'Trebuchet MS, sans-serif', 'center');
    ellipse(ctx, x - 16, y - 112, 3, 4, '#7ec8e3');
  }
  ctx.restore();
}

// ---------------------------------------------------------------- obstacles

function drawFence(ctx, o) {
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(o.x, o.y + 8, o.width, o.height - 8);
  ctx.fillStyle = '#a86a35';
  ctx.fillRect(o.x - 4, o.y, o.width + 8, 10);
  ctx.fillRect(o.x - 4, o.y + 26, o.width + 8, 8);
  ctx.fillStyle = '#f4e1c1';
  ctx.beginPath();
  ctx.arc(o.x + o.width / 2, o.y + 4, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawPumpkin(ctx, o, time) {
  const cx = o.x + o.width / 2;
  const cy = o.y + o.height / 2 + 4;
  ellipse(ctx, cx, cy, 22, 17, '#e07b39');
  ellipse(ctx, cx, cy, 13, 17, '#c85f1e');
  ctx.fillStyle = '#4e7a2e';
  ctx.fillRect(cx - 3, cy - 22, 6, 10);
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(cx - 7, cy - 3, 2.5, 0, Math.PI * 2);
  ctx.arc(cx + 7, cy - 3, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  void time;
}

function drawBale(ctx, o) {
  const cx = o.x + o.width / 2;
  const cy = o.y + o.height / 2;
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b57f22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.stroke();
}

function drawHaystack(ctx, o) {
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(o.x, o.y + o.height);
  ctx.quadraticCurveTo(o.x + 6, o.y + 8, o.x + o.width / 2, o.y);
  ctx.quadraticCurveTo(o.x + o.width - 6, o.y + 8, o.x + o.width, o.y + o.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b57f22';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const x = o.x + 12 + i * 15;
    ctx.beginPath();
    ctx.moveTo(x, o.y + o.height - 4);
    ctx.lineTo(x + 4, o.y + 22);
    ctx.stroke();
  }
  if (o.x > 30) text(ctx, 'HIDE!', o.x + o.width / 2, o.y - 10, 13, '#fff3b0', 'Trebuchet MS, sans-serif', 'center');
}

function drawOven(ctx, o, time) {
  ctx.fillStyle = '#4a4a4a';
  roundRect(ctx, o.x, o.y, o.width, o.height, 8);
  ctx.fill();
  ctx.fillStyle = '#ff9d00';
  roundRect(ctx, o.x + 10, o.y + 14, o.width - 20, 40, 6);
  ctx.fill();
  ctx.fillStyle = '#7a2d12';
  roundRect(ctx, o.x + 14, o.y + 60, o.width - 28, 26, 4);
  ctx.fill();
  const flicker = 0.7 + 0.3 * Math.sin(time * 9 + o.x);
  ctx.fillStyle = `rgba(255, ${Math.floor(157 * flicker)}, 0, 0.85)`;
  ctx.beginPath();
  ctx.moveTo(o.x + 20, o.y + 50);
  ctx.quadraticCurveTo(o.x + 30, o.y + 22, o.x + 40, o.y + 50);
  ctx.quadraticCurveTo(o.x + 50, o.y + 26, o.x + 58, o.y + 50);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'OVEN', o.x + o.width / 2, o.y - 8, 12, '#ffd166', 'Trebuchet MS, sans-serif', 'center');
}

function drawKnife(ctx, o, time) {
  if (o.state === 'warning') {
    const pulse = 0.5 + 0.4 * Math.sin(time * 14);
    ctx.fillStyle = `rgba(212, 61, 42, ${pulse})`;
    ctx.beginPath();
    ctx.ellipse(o.x + 15, GROUND_Y + 4, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '!', o.x + 15, o.y + 120, 26, '#d43d2a', 'Trebuchet MS, sans-serif', 'center');
    return;
  }
  ctx.save();
  ctx.translate(o.x + 15, o.y + o.height / 2);
  ctx.fillStyle = '#d8d8d8';
  ctx.beginPath();
  ctx.moveTo(-6, -33);
  ctx.lineTo(6, -33);
  ctx.lineTo(2, 18);
  ctx.lineTo(-2, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(-7, 18, 14, 14);
  ctx.restore();
  if (o.state === 'stuck') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(o.x + 15, GROUND_Y + 3, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPickup(ctx, p, time) {
  const bob = Math.sin(time * 4 + p.x * 0.05) * 3;
  const y = p.y + bob;
  if (p.kind === 'corn') {
    ellipse(ctx, p.x + 15, y + 20, 10, 18, '#ffd23e');
    ctx.strokeStyle = '#e8a91c';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(p.x + 15 + i * 5, y + 6);
      ctx.lineTo(p.x + 15 + i * 5, y + 34);
      ctx.stroke();
    }
    ctx.fillStyle = '#4e7a2e';
    ctx.beginPath();
    ctx.moveTo(p.x + 15, y + 2);
    ctx.lineTo(p.x + 6, y - 8);
    ctx.lineTo(p.x + 24, y - 8);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'pie') {
    ctx.fillStyle = '#e07b39';
    ctx.beginPath();
    ctx.moveTo(p.x + 2, y + 24);
    ctx.lineTo(p.x + 32, y + 24);
    ctx.lineTo(p.x + 17, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4e1c1';
    ctx.beginPath();
    ctx.arc(p.x + 17, y + 8, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const glow = 0.5 + 0.4 * Math.sin(time * 6);
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x + 17, y + 17, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.ellipse(p.x + 17, y + 17, 6, 14, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8c832';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + 17, y + 6);
    ctx.lineTo(p.x + 17, y + 28);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- HUD

function drawFeatherIcon(ctx, x, y, filled) {
  ctx.fillStyle = filled ? '#fff3b0' : 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y, 5, 11, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = filled ? '#e8c832' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 9);
  ctx.lineTo(x, y + 10);
  ctx.stroke();
}

function drawHud(ctx, state) {
  const stage = stageFor(state.distance);
  // Top bar.
  ctx.fillStyle = 'rgba(20, 12, 8, 0.55)';
  roundRect(ctx, 12, 10, 936, 64, 12);
  ctx.fill();
  text(ctx, `SCORE ${Math.floor(state.score)}`, 28, 40, 24, '#fff3b0');
  text(ctx, `${Math.floor(state.distance)} m / ${GOAL_METRES} m`, 28, 62, 15, '#ffffff');
  // Distance progress: farm on the left, forest freedom on the right.
  const barX = 300;
  const barW = 380;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, 26, barW, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7fae4c';
  roundRect(ctx, barX, 26, barW * Math.min(1, state.distance / GOAL_METRES), 12, 6);
  ctx.fill();
  const markerX = barX + barW * Math.min(1, state.distance / GOAL_METRES);
  ellipse(ctx, markerX, 32, 7, 7, '#ffd23e');
  text(ctx, 'FARM', barX, 58, 11, '#ffffff');
  text(ctx, 'FOREST', barX + barW, 58, 11, '#7fae4c', 'Trebuchet MS, sans-serif', 'right');
  // Lives as feathers.
  text(ctx, 'LIVES', 716, 30, 12, '#ffffff');
  for (let i = 0; i < 3; i += 1) drawFeatherIcon(ctx, 736 + i * 22, 48, i < state.lives);
  // Stage and speed.
  text(ctx, stage.name, 880, 32, 15, '#ffd166', 'Trebuchet MS, sans-serif', 'right');
  text(ctx, `${Math.round(state.speed * 0.12)} km/h`, 880, 56, 13, '#ffffff', 'Trebuchet MS, sans-serif', 'right');
  // Dash cooldown pip.
  const turkey = state.turkey;
  const dashReady = turkey.dashCooldown <= 0;
  ctx.fillStyle = dashReady ? '#7ec8e3' : 'rgba(255,255,255,0.3)';
  roundRect(ctx, 28, 84, 74, 10, 5);
  ctx.fill();
  if (!dashReady) {
    ctx.fillStyle = '#7ec8e3';
    roundRect(ctx, 28, 84, 74 * (1 - turkey.dashCooldown / TURKEY.dashCooldown), 10, 5);
    ctx.fill();
  }
  text(ctx, 'DASH [Shift]', 28, 112, 11, '#ffffff');
  if (turkey.featherTimer > 0) {
    text(ctx, `GOLDEN FEATHER ${turkey.featherTimer.toFixed(1)}s — SMASH THROUGH!`, 480, 104, 16, '#ffd23e', 'Trebuchet MS, sans-serif', 'center');
  }
  if (state.bannerTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    text(ctx, state.banner, 480, 190, 44, '#fff3b0', 'Georgia, serif', 'center');
    text(ctx, state.banner === 'KITCHEN' ? 'The oven is lit. Run!' : state.banner === 'CORNFIELD' ? 'Tall corn, sharp knives.' : 'Thanksgiving is coming. RUN!', 480, 222, 18, '#ffffff', 'Trebuchet MS, sans-serif', 'center');
    ctx.restore();
  }
}

// ---------------------------------------------------------------- screens

function panel(ctx, title, lines, button, buttonLabel) {
  ctx.fillStyle = 'rgba(20, 12, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255, 243, 176, 0.95)';
  roundRect(ctx, 180, 78, 600, 384, 18);
  ctx.fill();
  ctx.strokeStyle = '#8d5a2b';
  ctx.lineWidth = 4;
  roundRect(ctx, 180, 78, 600, 384, 18);
  ctx.stroke();
  text(ctx, title, 480, 150, 46, '#8d2f23', 'Georgia, serif', 'center');
  let y = 196;
  for (const line of lines) {
    text(ctx, line, 480, y, 18, '#3a2a1a', 'Trebuchet MS, sans-serif', 'center');
    y += 30;
  }
  if (button) {
    ctx.fillStyle = '#c0392b';
    roundRect(ctx, button.x, button.y, button.w, button.h, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(buttonLabel, button.x + button.w / 2, button.y + 37);
  }
}

function drawTitle(ctx, state, time) {
  const stage = stageFor(0);
  drawSky(ctx, stage, time);
  drawHills(ctx, stage, 0);
  drawBarn(ctx, 640, GROUND_Y - 96);
  drawGround(ctx, stage, 0);
  drawCornfield(ctx, stage, 0);
  // The turkey, front and centre, with the farmer looming behind.
  const idle = { ...state.turkey, y: GROUND_Y - TURKEY.height, runPhase: Math.sin(time * 2) * 0.4 };
  ctx.save();
  ctx.translate(120, 0);
  drawTurkey(ctx, idle, 0, 0, time);
  ctx.restore();
  drawFarmer(ctx, 30, time, false);
  text(ctx, 'GOBBLE', 480, 150, 84, '#fff3b0', 'Georgia, serif', 'center');
  text(ctx, 'DASH', 480, 228, 84, '#ffd23e', 'Georgia, serif', 'center');
  text(ctx, 'A TURKEY ESCAPE  •  THANKSGIVING IS COMING — RUN!', 480, 268, 19, '#ffffff', 'Trebuchet MS, sans-serif', 'center');
  text(ctx, 'Jump [Space]  •  Slide [Down]  •  Dash [Shift]  •  Hide in haystacks [slide into one]', 480, 306, 16, '#5a3a10', 'Trebuchet MS, sans-serif', 'center');
  text(ctx, 'Grab corn and pie. Golden feathers smash everything. Outrun the farmer 1500 m to the forest!', 480, 332, 16, '#5a3a10', 'Trebuchet MS, sans-serif', 'center');
  if (state.best > 0) text(ctx, `BEST SCORE ${state.best}`, 480, 366, 18, '#ffd166', 'Trebuchet MS, sans-serif', 'center');
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, BUTTONS.start.x, BUTTONS.start.y, BUTTONS.start.w, BUTTONS.start.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START RUN', BUTTONS.start.x + BUTTONS.start.w / 2, BUTTONS.start.y + 37);
  text(ctx, 'or press Enter — M mutes sound — P pauses', 480, 492, 14, '#ffffff', 'Trebuchet MS, sans-serif', 'center');
}

function drawOver(ctx, state) {
  panel(ctx, 'CAUGHT!', [
    state.overReason,
    `You ran ${Math.floor(state.distance)} m and scored ${Math.floor(state.score)}.`,
    `Corn eaten: ${state.corn}  •  Obstacles smashed: ${state.smashed}  •  Haystack hides: ${state.hides}`,
    state.best > 0 ? `Best score: ${state.best}` : 'Tip: slide into a haystack to lose the farmer.',
  ], BUTTONS.restart, 'RUN AGAIN  [R]');
}

function drawWin(ctx, state) {
  panel(ctx, 'ESCAPED!', [
    state.overReason,
    `You ran the full ${GOAL_METRES} m and scored ${Math.floor(state.score)}.`,
    `Corn eaten: ${state.corn}  •  Obstacles smashed: ${state.smashed}  •  Haystack hides: ${state.hides}`,
    state.best > 0 ? `Best score: ${state.best}` : 'The forest is safe. Happy Thanksgiving — somewhere else.',
  ], BUTTONS.again, 'RUN AGAIN  [R]');
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20, 12, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', 480, 250, 54, '#fff3b0', 'Georgia, serif', 'center');
  text(ctx, 'Press P or Esc to keep running', 480, 300, 18, '#ffffff', 'Trebuchet MS, sans-serif', 'center');
}

// ---------------------------------------------------------------- main draw

export function draw(ctx, state, screen, time, muted) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, state, time);
    return;
  }
  const stage = stageFor(state.distance);
  if (stage.name === 'KITCHEN') drawKitchenWall(ctx, stage);
  else {
    drawSky(ctx, stage, time);
    drawHills(ctx, stage, state.distance);
    if (stage.name === 'FARMYARD') drawBarn(ctx, 640 - ((state.distance * 0.6) % 1400), GROUND_Y - 96);
    if (stage.name === 'CORNFIELD') drawCornfield(ctx, stage, state.distance);
  }
  drawGround(ctx, stage, state.distance);
  for (const pickup of state.pickups) drawPickup(ctx, pickup, time);
  for (const obstacle of state.obstacles) {
    if (obstacle.kind === 'fence') drawFence(ctx, obstacle);
    else if (obstacle.kind === 'pumpkin') drawPumpkin(ctx, obstacle, time);
    else if (obstacle.kind === 'bale') drawBale(ctx, obstacle);
    else if (obstacle.kind === 'haystack') drawHaystack(ctx, obstacle);
    else if (obstacle.kind === 'oven') drawOven(ctx, obstacle, time);
    else if (obstacle.kind === 'knife') drawKnife(ctx, obstacle, time);
  }
  // The farmer chases from the left; the turkey runs ahead of him.
  const turkey = state.turkey;
  const close = state.farmerX > TURKEY.x - 120;
  drawFarmer(ctx, state.farmerX, time, close);
  if (turkey.hiddenTimer > 0) {
    drawHayTuft(ctx, TURKEY.x + TURKEY.width / 2, GROUND_Y);
    text(ctx, 'HIDDEN!', TURKEY.x + 31, GROUND_Y - 62, 15, '#fff3b0', 'Trebuchet MS, sans-serif', 'center');
  } else {
    drawTurkey(ctx, turkey, turkey.invulnerable, turkey.featherTimer, time);
  }
  for (const particle of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    ctx.restore();
  }
  drawHud(ctx, state);
  if (muted) text(ctx, 'MUTED [M]', 932, 104, 13, '#ffffff', 'Trebuchet MS, sans-serif', 'right');
  if (screen === SCREEN_OVER) drawOver(ctx, state);
  else if (screen === SCREEN_WIN) drawWin(ctx, state);
  else if (screen === SCREEN_PAUSE) drawPause(ctx);
}

export { FARMER };
