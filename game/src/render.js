// Every pixel the game shows: the farmyard, the barn and the kitchen, the
// turkey and the farmer, the obstacles and pickups, the HUD and the menus.
// All art is drawn with canvas paths — no image files, nothing fetched.
import { FIELD, PALETTE, FONT, STAGES, ESCAPE_DISTANCE, PX_PER_METRE, TURKEY, FARMER } from './config.js';
import { KIND_FENCE, KIND_HAYBALE, KIND_PUDDLE, KIND_SCARECROW, KIND_CRATE, KIND_BEAM, KIND_BARREL, KIND_OVEN, KIND_POT, KIND_KNIFE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function drawSky(stage, distance, time) {
    if (stage === 0) {
      const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
      g.addColorStop(0, PALETTE.skyTop);
      g.addColorStop(0.55, PALETTE.skyMid);
      g.addColorStop(1, PALETTE.skyBot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      // Low autumn sun.
      ctx.fillStyle = PALETTE.sun;
      ellipse(ctx, 1060, 150, 58, 58);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 217, 122, 0.25)';
      ellipse(ctx, 1060, 150, 84, 84);
      ctx.fill();
      // Drifting clouds.
      ctx.fillStyle = PALETTE.cloud;
      const off = (distance * 6) % 1500;
      for (const cx of [200 - off, 700 - off, 1200 - off, 1500 - off]) {
        ellipse(ctx, cx, 110, 70, 22);
        ctx.fill();
        ellipse(ctx, cx + 40, 122, 52, 18);
        ctx.fill();
      }
      // Distant hills and the barn silhouette.
      ctx.fillStyle = PALETTE.hillFar;
      ctx.beginPath();
      ctx.moveTo(0, 520);
      ctx.quadraticCurveTo(320, 420, 700, 500);
      ctx.quadraticCurveTo(1000, 560, 1280, 470);
      ctx.lineTo(1280, FIELD.groundY);
      ctx.lineTo(0, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.barnDark;
      ctx.fillRect(880, 420, 190, 130);
      ctx.beginPath();
      ctx.moveTo(860, 424);
      ctx.lineTo(975, 340);
      ctx.lineTo(1090, 424);
      ctx.closePath();
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.fill();
      ctx.fillStyle = '#f7d774';
      ctx.fillRect(955, 460, 40, 50);
      // Autumn trees.
      for (const tx of [120, 420, 700, 1240]) {
        const sway = Math.sin(time * 0.7 + tx) * 4;
        ctx.fillStyle = '#5d3416';
        ctx.fillRect(tx - 6, 470, 12, 80);
        ctx.fillStyle = '#c96f2e';
        ellipse(ctx, tx + sway, 450, 62, 44);
        ctx.fill();
        ctx.fillStyle = '#e8a33c';
        ellipse(ctx, tx + sway - 26, 470, 34, 26);
        ctx.fill();
      }
    } else if (stage === 1) {
      // Barn interior: warm plank walls, beams, hanging lanterns.
      ctx.fillStyle = PALETTE.barnWood;
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let x = 0; x < FIELD.width; x += 90) ctx.fillRect(x, 0, 5, FIELD.groundY);
      ctx.fillStyle = PALETTE.barnDark;
      ctx.fillRect(0, 0, FIELD.width, 26);
      ctx.fillRect(0, 150, FIELD.width, 18);
      ctx.fillRect(0, 330, FIELD.width, 18);
      // Lanterns swaying from the beams.
      const off = (distance * 8) % 640;
      for (const lx of [180 - off, 500 - off, 820 - off, 1140 - off, 1460 - off]) {
        const sway = Math.sin(time * 1.1 + lx) * 6;
        ctx.strokeStyle = '#2f1d0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lx + sway, 168);
        ctx.lineTo(lx + sway, 210);
        ctx.stroke();
        ctx.fillStyle = '#ffb347';
        ellipse(ctx, lx + sway, 224, 16, 20);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 179, 71, 0.22)';
        ellipse(ctx, lx + sway, 224, 44, 48);
        ctx.fill();
      }
      // Hay bales stacked at the back.
      ctx.fillStyle = '#c99a3f';
      for (const hx of [80, 1150]) {
        ellipse(ctx, hx, 560, 90, 56);
        ctx.fill();
        ellipse(ctx, hx + 40, 520, 60, 40);
        ctx.fill();
      }
    } else {
      // Kitchen: warm tiles, a dusk window, hanging pans, the oven glowing.
      ctx.fillStyle = PALETTE.kitchenWall;
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.fillStyle = PALETTE.kitchenTile;
      for (let y = 0; y < FIELD.groundY; y += 64) {
        for (let x = ((y / 64) % 2) * 64; x < FIELD.width; x += 128) {
          ctx.fillRect(x, y, 62, 62);
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      for (let y = 0; y < FIELD.groundY; y += 64) ctx.fillRect(0, y, FIELD.width, 2);
      // Window on a November dusk.
      ctx.fillStyle = '#2c2a4a';
      rr(ctx, 480, 70, 320, 220, 10);
      ctx.fill();
      ctx.fillStyle = '#f7b267';
      ellipse(ctx, 700, 250, 34, 34);
      ctx.fill();
      ctx.fillStyle = '#fff3e0';
      ellipse(ctx, 540, 120, 8, 8);
      ctx.fill();
      ellipse(ctx, 620, 100, 6, 6);
      ctx.fill();
      ctx.strokeStyle = PALETTE.tableWood;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(640, 70);
      ctx.lineTo(640, 290);
      ctx.moveTo(480, 180);
      ctx.lineTo(800, 180);
      ctx.stroke();
      // Hanging pans.
      for (const px of [120, 220, 980, 1080, 1180]) {
        ctx.strokeStyle = '#2f2f38';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px, 30);
        ctx.lineTo(px, 70);
        ctx.stroke();
        ctx.fillStyle = '#4a4a58';
        ellipse(ctx, px, 108, 34, 40);
        ctx.fill();
        ctx.fillStyle = '#6a6a7a';
        ellipse(ctx, px, 108, 24, 30);
        ctx.fill();
      }
      // The oven's glow washes the back wall.
      const flicker = 0.5 + Math.sin(time * 9) * 0.08;
      ctx.fillStyle = `rgba(255, 123, 28, ${0.14 * flicker + 0.08})`;
      ellipse(ctx, 1150, 480, 260, 170);
      ctx.fill();
    }
  }

  function drawGround(stage, distance, time) {
    const gy = FIELD.groundY;
    if (stage === 0) {
      ctx.fillStyle = PALETTE.dirt;
      ctx.fillRect(0, gy, FIELD.width, FIELD.height - gy);
      ctx.fillStyle = PALETTE.grass;
      ctx.fillRect(0, gy, FIELD.width, 14);
      ctx.fillStyle = PALETTE.dirtDark;
      const off = (distance * PX_PER_METRE) % 90;
      for (let x = -off; x < FIELD.width; x += 90) {
        ellipse(ctx, x + 30, gy + 44, 26, 7);
        ctx.fill();
        ellipse(ctx, x + 70, gy + 62, 18, 5);
        ctx.fill();
      }
      // Fence posts marching past.
      ctx.fillStyle = '#6b4226';
      const foff = (distance * PX_PER_METRE) % 170;
      for (let x = -foff; x < FIELD.width; x += 170) {
        ctx.fillRect(x, gy - 66, 12, 66);
        ctx.fillRect(x, gy - 66, 12, 8);
      }
      ctx.fillRect(0, gy - 58, FIELD.width, 8);
      ctx.fillRect(0, gy - 34, FIELD.width, 8);
    } else if (stage === 1) {
      ctx.fillStyle = '#6b4a26';
      ctx.fillRect(0, gy, FIELD.width, FIELD.height - gy);
      ctx.fillStyle = '#5d3d1e';
      const off = (distance * PX_PER_METRE) % 140;
      for (let x = -off; x < FIELD.width; x += 140) ctx.fillRect(x, gy, 6, FIELD.height - gy);
      ctx.fillStyle = 'rgba(255, 220, 150, 0.12)';
      ctx.fillRect(0, gy, FIELD.width, 10);
    } else {
      // Kitchen checkerboard floor.
      for (let x = 0; x < FIELD.width; x += 64) {
        for (let y = gy; y < FIELD.height; y += 40) {
          ctx.fillStyle = ((x / 64 + y / 40) % 2 === 0) ? '#e8dcc0' : '#c9a86a';
          ctx.fillRect(x, y, 64, 40);
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(0, gy, FIELD.width, 6);
    }
  }

  function drawHideSpot(s) {
    const gy = FIELD.groundY;
    if (s.kind === 'haystack') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.moveTo(s.x, gy);
      ctx.quadraticCurveTo(s.x + s.w / 2, gy - 150, s.x + s.w, gy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#a67c2e';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.moveTo(s.x + 12 + i * 16, gy - 8);
        ctx.quadraticCurveTo(s.x + 20 + i * 16, gy - 60 - (i % 3) * 18, s.x + 30 + i * 16, gy - 110 + (i % 2) * 20);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#7c4a21';
      rr(ctx, s.x, gy - 130, s.w, 130, 8);
      ctx.fill();
      ctx.strokeStyle = '#5d3416';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s.x + s.w / 2, gy - 130);
      ctx.lineTo(s.x + s.w / 2, gy);
      ctx.stroke();
      ctx.fillStyle = '#d9a441';
      ctx.fillRect(s.x + s.w / 2 - 14, gy - 70, 10, 10);
      ctx.fillRect(s.x + s.w / 2 + 4, gy - 70, 10, 10);
    }
  }

  function drawObstacle(o, time) {
    const gy = FIELD.groundY;
    const top = gy - o.h;
    if (o.kind === KIND_FENCE) {
      ctx.fillStyle = '#7c4a21';
      ctx.fillRect(o.x, top, 10, o.h);
      ctx.fillRect(o.x + o.w - 10, top, 10, o.h);
      ctx.fillRect(o.x, top + 8, o.w, 10);
      ctx.fillRect(o.x, top + 34, o.w, 10);
      ctx.fillStyle = '#a9713f';
      ctx.fillRect(o.x, top, o.w, 5);
    } else if (o.kind === KIND_HAYBALE) {
      ctx.fillStyle = '#d9a441';
      rr(ctx, o.x, top, o.w, o.h, 18);
      ctx.fill();
      ctx.strokeStyle = '#a67c2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(o.x + 10, top + 14);
      ctx.lineTo(o.x + o.w - 10, top + 14);
      ctx.moveTo(o.x + 10, top + 30);
      ctx.lineTo(o.x + o.w - 10, top + 30);
      ctx.moveTo(o.x + 10, top + 46);
      ctx.lineTo(o.x + o.w - 10, top + 46);
      ctx.stroke();
    } else if (o.kind === KIND_PUDDLE) {
      ctx.fillStyle = '#5a7fa8';
      ellipse(ctx, o.x + o.w / 2, gy - 4, o.w / 2, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ellipse(ctx, o.x + o.w / 2 - 20, gy - 7, o.w / 4, 4);
      ctx.fill();
    } else if (o.kind === KIND_SCARECROW) {
      ctx.fillStyle = '#5d3416';
      ctx.fillRect(o.x + o.w / 2 - 5, gy - o.h, 10, o.h);
      ctx.fillStyle = '#4a7c59';
      ctx.fillRect(o.x - 6, gy - o.h + 26, o.w + 12, 16);
      // Straw arms hang low: slide under them.
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 5;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(o.x + 4 + i * 6, gy - o.h + 40);
        ctx.lineTo(o.x + 2 + i * 6, gy - 34);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(o.x + o.w - 4 - i * 6, gy - o.h + 40);
        ctx.lineTo(o.x + o.w - 2 - i * 6, gy - 34);
        ctx.stroke();
      }
      ctx.fillStyle = '#e8a33c';
      ellipse(ctx, o.x + o.w / 2, gy - o.h + 8, 20, 18);
      ctx.fill();
      ctx.fillStyle = '#8a5a30';
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2 - 26, gy - o.h + 2);
      ctx.lineTo(o.x + o.w / 2 + 26, gy - o.h + 2);
      ctx.lineTo(o.x + o.w / 2 + 14, gy - o.h - 12);
      ctx.lineTo(o.x + o.w / 2 - 14, gy - o.h - 12);
      ctx.closePath();
      ctx.fill();
    } else if (o.kind === KIND_CRATE) {
      ctx.fillStyle = '#a9713f';
      ctx.fillRect(o.x, top, o.w, o.h);
      ctx.strokeStyle = '#7c4a21';
      ctx.lineWidth = 5;
      ctx.strokeRect(o.x + 3, top + 3, o.w - 6, o.h - 6);
      ctx.beginPath();
      ctx.moveTo(o.x + 3, top + 3);
      ctx.lineTo(o.x + o.w - 3, top + o.h - 3);
      ctx.moveTo(o.x + o.w - 3, top + 3);
      ctx.lineTo(o.x + 3, top + o.h - 3);
      ctx.stroke();
    } else if (o.kind === KIND_BEAM) {
      ctx.fillStyle = '#6b4226';
      rr(ctx, o.x, gy - o.h + 8, o.w, 22, 8);
      ctx.fill();
      ctx.fillStyle = '#8a5a30';
      ctx.fillRect(o.x + 8, gy - o.h + 30, 10, o.h - 30);
      ctx.fillRect(o.x + o.w - 18, gy - o.h + 30, 10, o.h - 30);
      ctx.fillStyle = '#e8c9a0';
      ctx.font = 'bold 15px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('DUCK!', o.x + o.w / 2, gy - o.h - 6);
    } else if (o.kind === KIND_BARREL) {
      ctx.save();
      ctx.translate(o.x + o.w / 2, gy - o.h / 2);
      ctx.rotate(time * 2 + o.seed);
      ctx.fillStyle = '#8a5a2b';
      ellipse(ctx, 0, 0, o.w / 2, o.h / 2);
      ctx.fill();
      ctx.strokeStyle = '#3d3d4d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, -o.h / 4, o.w / 2 - 2, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, o.h / 4, o.w / 2 - 2, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (o.kind === KIND_OVEN) {
      // A roaring oven with its hot grate spilling onto the floor.
      const flicker = 0.6 + Math.sin(time * 11 + o.seed) * 0.25;
      ctx.fillStyle = `rgba(255, 123, 28, ${0.25 * flicker})`;
      ellipse(ctx, o.x + o.w / 2, gy - 6, o.w / 2 + 40, 26);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenBody;
      rr(ctx, o.x - 30, gy - 170, 70, 170, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenFire;
      rr(ctx, o.x - 18, gy - 120, 46, 60, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenGlow;
      ellipse(ctx, o.x + 5, gy - 92, 14, 22 - Math.sin(time * 9) * 5);
      ctx.fill();
      ctx.fillStyle = '#1d1d26';
      for (let i = 0; i < 4; i += 1) ctx.fillRect(o.x + 8 + i * 30, gy - 22, 18, 8);
      ctx.fillStyle = '#ff4d4d';
      ctx.font = 'bold 16px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', o.x + o.w / 2, gy - 34);
    } else if (o.kind === KIND_POT) {
      ctx.fillStyle = '#3d3d4d';
      rr(ctx, o.x, top + 14, o.w, o.h - 14, 10);
      ctx.fill();
      ctx.fillStyle = '#6a6a7a';
      ellipse(ctx, o.x + o.w / 2, top + 16, o.w / 2, 10);
      ctx.fill();
      // Boiling bubbles and steam.
      ctx.fillStyle = '#bfe8ff';
      for (let i = 0; i < 3; i += 1) {
        const bx = o.x + 16 + i * 26 + Math.sin(time * 5 + i * 2) * 4;
        ellipse(ctx, bx, top + 10 - ((time * 30 + i * 13) % 26), 6, 6);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(o.x + 20, top - 6);
      ctx.quadraticCurveTo(o.x + 30, top - 34, o.x + 22, top - 52);
      ctx.stroke();
    }
  }

  function drawPickup(p, time) {
    const bob = Math.sin(time * 3 + p.phase) * 4;
    const y = p.y + bob;
    if (p.kind === 'corn') {
      ctx.fillStyle = '#4a7c59';
      ctx.beginPath();
      ctx.moveTo(p.x - 12, y + 8);
      ctx.lineTo(p.x - 20, y + 22);
      ctx.lineTo(p.x - 4, y + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.corn;
      rr(ctx, p.x - 11, y - 16, 22, 32, 10);
      ctx.fill();
      ctx.fillStyle = '#d9a441';
      for (let r = 0; r < 3; r += 1) {
        ctx.fillRect(p.x - 8, y - 10 + r * 10, 16, 2);
      }
    } else if (p.kind === 'pie') {
      ctx.fillStyle = '#e8a33c';
      ctx.beginPath();
      ctx.moveTo(p.x - 18, y + 10);
      ctx.lineTo(p.x + 18, y + 10);
      ctx.lineTo(p.x, y - 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8a5a30';
      ctx.fillRect(p.x - 18, y + 10, 36, 6);
      ctx.fillStyle = '#fff3e0';
      ellipse(ctx, p.x, y - 4, 6, 5);
      ctx.fill();
    } else if (p.kind === 'feather') {
      const glow = 0.5 + Math.sin(time * 6) * 0.2;
      ctx.fillStyle = `rgba(255, 215, 0, ${glow * 0.4})`;
      ellipse(ctx, p.x, y, 30, 30);
      ctx.fill();
      ctx.fillStyle = PALETTE.feather;
      ctx.beginPath();
      ctx.moveTo(p.x, y - 22);
      ctx.quadraticCurveTo(p.x + 18, y - 6, p.x + 4, y + 20);
      ctx.quadraticCurveTo(p.x - 10, y + 4, p.x, y - 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, y - 20);
      ctx.lineTo(p.x + 2, y + 18);
      ctx.stroke();
    }
  }

  function drawKnife(k) {
    ctx.save();
    ctx.translate(k.x + 27, k.y + 7);
    ctx.rotate(k.rot);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(-26, -5);
    ctx.lineTo(14, -5);
    ctx.lineTo(26, 0);
    ctx.lineTo(14, 5);
    ctx.lineTo(-26, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-34, -6, 12, 12);
    ctx.restore();
  }

  function drawTurkey(t, time) {
    if (t.hidden) {
      // Only a few tail feathers poke out of the haystack.
      const x = t.x + TURKEY.width / 2;
      ctx.fillStyle = PALETTE.turkeyTail[1];
      for (let i = -1; i <= 1; i += 1) {
        ctx.save();
        ctx.translate(x + i * 10, FIELD.groundY - 96);
        ctx.rotate(i * 0.35);
        ellipse(ctx, 0, -16, 7, 20);
        ctx.fill();
        ctx.restore();
      }
      return;
    }
    if (t.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) return;
    const x = t.x;
    const gy = FIELD.groundY;
    const h = t.sliding ? TURKEY.slideHeight : TURKEY.height;
    const bodyY = gy - h / 2 - (t.onGround ? Math.abs(Math.sin(t.runPhase)) * 3 : 0);
    const squash = t.sliding ? 1.35 : 1;
    ctx.save();
    ctx.translate(x + TURKEY.width / 2, bodyY);
    ctx.scale(squash, t.sliding ? 0.55 : 1);
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      const ang = (-0.9 + i * 0.45) + Math.sin(time * 2 + i) * 0.04;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = PALETTE.turkeyTail[i];
      ellipse(ctx, -34, 0, 10, 26);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ellipse(ctx, -34, -14, 5, 8);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 0, 0, 30, 24);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyDark;
    ellipse(ctx, -4, 8, 24, 14);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#a9713f';
    const wingFlap = t.onGround ? Math.sin(t.runPhase * 2) * 4 : -10;
    ellipse(ctx, -2, -2 + wingFlap * 0.4, 16, 10);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 4;
    if (t.onGround) {
      const lp = Math.sin(t.runPhase);
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(-8 + lp * 10, 34);
      ctx.moveTo(8, 20);
      ctx.lineTo(8 - lp * 10, 34);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(-12, 34);
      ctx.moveTo(8, 20);
      ctx.lineTo(12, 30);
      ctx.stroke();
    }
    // Head, beak, wattle, eye.
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, 26, -20, 13, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(36, -22);
    ctx.lineTo(50, -16);
    ctx.lineTo(36, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ellipse(ctx, 34, -6, 5, 9);
    ctx.fill();
    ctx.fillStyle = '#1d1d26';
    ellipse(ctx, 30, -24, 3, 4);
    ctx.fill();
    ctx.fillStyle = '#e5534b';
    ellipse(ctx, 24, -32, 6, 4);
    ctx.fill();
    ctx.restore();
    // Dash streaks.
    if (t.dashTime > 0) {
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.7)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x - 10 - i * 18, gy - 20 - i * 12);
        ctx.lineTo(x - 40 - i * 18, gy - 20 - i * 12);
        ctx.stroke();
      }
    }
  }

  function drawFarmer(state, time) {
    const t = state.turkey;
    const f = state.farmer;
    const fx = t.x - state.gap * PX_PER_METRE;
    if (fx < -160 || fx > FIELD.width + 40) return;
    const gy = FIELD.groundY;
    const run = f.mode === 'sprint' ? 14 : f.mode === 'search' ? 3 : 9;
    const bob = Math.abs(Math.sin(f.animTime * run)) * 4;
    ctx.save();
    ctx.translate(fx + 40, gy - 52 - bob);
    // Legs.
    ctx.strokeStyle = PALETTE.farmerPants;
    ctx.lineWidth = 9;
    const lp = Math.sin(f.animTime * run);
    ctx.beginPath();
    ctx.moveTo(-8, 26);
    ctx.lineTo(-8 + lp * 14, 52);
    ctx.moveTo(10, 26);
    ctx.lineTo(10 - lp * 14, 52);
    ctx.stroke();
    // Body: overalls over a green shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(ctx, -26, -18, 52, 48, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-22, 4, 44, 26);
    ctx.fillRect(-22, -18, 12, 26);
    ctx.fillRect(10, -18, 12, 26);
    // Pitchfork, raised when he is about to throw.
    const armRaise = f.throwing > 0 ? -1.2 : -0.3;
    ctx.strokeStyle = '#7c4a21';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(22, -6);
    ctx.lineTo(52, -6 + armRaise * 30);
    ctx.lineTo(58, -70 + armRaise * 20);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    for (const dx of [-4, 0, 4]) {
      ctx.beginPath();
      ctx.moveTo(58 + dx, -70 + armRaise * 20);
      ctx.lineTo(58 + dx, -84 + armRaise * 20);
      ctx.stroke();
    }
    // Head with straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 4, -36, 17, 18);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, 4, -50, 26, 8);
    ctx.fill();
    ctx.fillRect(-8, -66, 24, 16);
    // Angry eyes and moustache.
    ctx.fillStyle = '#1d1d26';
    ctx.fillRect(10, -42, 5, 4);
    ctx.fillRect(20, -42, 5, 4);
    ctx.strokeStyle = '#1d1d26';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, -46);
    ctx.lineTo(16, -43);
    ctx.moveTo(26, -43);
    ctx.lineTo(18, -46);
    ctx.stroke();
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(10, -28, 16, 5);
    ctx.restore();
    // Warning when he is right behind the turkey.
    if (state.gap < FARMER.closeGap && !state.over) {
      ctx.fillStyle = '#ff4d4d';
      ctx.font = 'bold 30px ' + FONT;
      ctx.textAlign = 'center';
      const pulse = 0.7 + Math.sin(time * 8) * 0.3;
      ctx.globalAlpha = pulse;
      ctx.fillText('!', fx + 40, gy - 150);
      ctx.globalAlpha = 1;
    }
  }

  function drawHud(state, screen, muted) {
    const gy = FIELD.groundY;
    // Top panel.
    ctx.fillStyle = 'rgba(30, 18, 10, 0.72)';
    rr(ctx, 14, 12, 640, 64, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(ctx, 14, 12, 640, 64, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('SCORE ' + Math.floor(state.score), 30, 42);
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText(Math.floor(state.distance) + ' m', 30, 68);
    // Stage + progress to the escape.
    const stageName = STAGES[state.stage].name.toUpperCase();
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(stageName, 470, 36);
    const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    rr(ctx, 360, 46, 220, 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.good;
    rr(ctx, 360, 46, 220 * progress, 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText('ESCAPE ' + Math.round(progress * 100) + '%', 470, 72);
    // Lives as hearts, top right.
    ctx.textAlign = 'right';
    for (let i = 0; i < 3; i += 1) {
      const hx = 1236 - i * 44;
      ctx.fillStyle = i < state.lives ? '#ff5a5a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, 52);
      ctx.bezierCurveTo(hx - 16, 36, hx - 26, 48, hx - 12, 60);
      ctx.bezierCurveTo(hx - 4, 66, hx, 62, hx, 52);
      ctx.bezierCurveTo(hx, 62, hx + 4, 66, hx + 12, 60);
      ctx.bezierCurveTo(hx + 26, 48, hx + 16, 36, hx, 52);
      ctx.fill();
    }
    // Dash stamina bar.
    ctx.fillStyle = 'rgba(30, 18, 10, 0.72)';
    rr(ctx, 1050, 90, 216, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd700';
    rr(ctx, 1056, 96, 204 * (state.turkey.stamina / 100), 14, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('DASH [Shift]', 1058, 86);
    // Farmer gap meter.
    const gapFrac = Math.min(1, state.gap / FARMER.maxGap);
    ctx.fillStyle = 'rgba(30, 18, 10, 0.72)';
    rr(ctx, 14, FIELD.height - 52, 420, 38, 10);
    ctx.fill();
    ctx.fillStyle = state.gap < FARMER.closeGap ? '#ff4d4d' : '#ff9d5c';
    rr(ctx, 20, FIELD.height - 44, 408 * gapFrac, 22, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(
      state.gap < FARMER.closeGap ? 'FARMER RIGHT BEHIND YOU!' : 'Farmer ' + Math.round(state.gap) + ' m behind',
      28, FIELD.height - 24,
    );
    if (muted) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText('MUTED [M]', FIELD.width - 20, FIELD.height - 60);
    }
    // Stage banner.
    if (state.bannerTime > 0 && screen === SCREEN_PLAY) {
      ctx.globalAlpha = Math.min(1, state.bannerTime);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 44px ' + FONT;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(30,18,10,0.8)';
      ctx.lineWidth = 6;
      ctx.strokeText(state.banner, FIELD.width / 2, 220);
      ctx.fillText(state.banner, FIELD.width / 2, 220);
      ctx.globalAlpha = 1;
    }
    // Hide prompt.
    if (screen === SCREEN_PLAY && !state.turkey.hidden) {
      let near = false;
      for (const s of state.hideSpots) {
        if (!s.used && Math.abs(state.turkey.x + TURKEY.width / 2 - (s.x + s.w / 2)) < 80) near = true;
      }
      if (near) {
        ctx.fillStyle = PALETTE.text;
        ctx.font = 'bold 20px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('Hold DOWN to hide!', FIELD.width / 2, FIELD.height - 90);
      }
    }
    // Close-farmer red vignette.
    if (state.gap < FARMER.closeGap && screen === SCREEN_PLAY && !state.over) {
      const pulse = 0.1 + Math.sin(state.time * 6) * 0.05;
      const g = ctx.createLinearGradient(0, 0, 260, 0);
      g.addColorStop(0, `rgba(255, 40, 40, ${pulse + 0.12})`);
      g.addColorStop(1, 'rgba(255, 40, 40, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 260, FIELD.height);
    }
    // Hit flash.
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 60, ${state.flash * 0.9})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function button(id, x, y, w, h, label) {
    ctx.fillStyle = '#e8a33c';
    rr(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = '#8a5a30';
    ctx.lineWidth = 3;
    rr(ctx, x, y, w, h, 12);
    ctx.stroke();
    ctx.fillStyle = '#3a2410';
    ctx.font = 'bold 26px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 9);
    return { id, x, y, w, h };
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 10, 5, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 78px ' + FONT;
    ctx.strokeStyle = 'rgba(30,18,10,0.85)';
    ctx.lineWidth = 10;
    ctx.strokeText('TURKEY RUN', FIELD.width / 2, 170);
    ctx.fillText('TURKEY RUN', FIELD.width / 2, 170);
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 34px ' + FONT;
    ctx.fillText('— The Great Escape —', FIELD.width / 2, 220);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '22px ' + FONT;
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', FIELD.width / 2, 268);
    ctx.fillText('Run the farmyard, sneak through the barn, dodge the oven —', FIELD.width / 2, 300);
    ctx.fillText('and make it to the woods before you become dinner.', FIELD.width / 2, 330);
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('← → run   •   SPACE / click jump   •   ↓ slide & hide   •   SHIFT dash   •   P pause   •   M mute', FIELD.width / 2, 392);
    ctx.fillText('Grab corn, pie and golden feathers. Hide in haystacks to lose the farmer.', FIELD.width / 2, 422);
    if (best > 0) {
      ctx.fillStyle = '#ffd97a';
      ctx.font = 'bold 24px ' + FONT;
      ctx.fillText('BEST SCORE: ' + best, FIELD.width / 2, 470);
    }
    const btn = button('start', FIELD.width / 2 - 140, 510, 280, 64, '▶  START RUN');
    return [btn];
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 10, 5, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.font = '22px ' + FONT;
    ctx.fillText('Press P or click to keep running.', FIELD.width / 2, 380);
    return [];
  }

  function drawOver(state, best) {
    const escaped = state.over === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(10, 40, 10, 0.55)' : 'rgba(40, 8, 8, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#7ddb6a' : '#ff6b5e';
    ctx.font = 'bold 84px ' + FONT;
    ctx.strokeStyle = 'rgba(20,10,5,0.85)';
    ctx.lineWidth = 10;
    const title = escaped ? 'ESCAPED!' : 'CAUGHT!';
    ctx.strokeText(title, FIELD.width / 2, 210);
    ctx.fillText(title, FIELD.width / 2, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '24px ' + FONT;
    if (escaped) {
      ctx.fillText('You burst through the woods gate — no Thanksgiving dinner for you!', FIELD.width / 2, 268);
      ctx.fillText('The farmer is still looking under haystacks.', FIELD.width / 2, 300);
    } else if (state.overReason === 'stumbled') {
      ctx.fillText('One stumble too many — the farmer caught up and grabbed you.', FIELD.width / 2, 268);
      ctx.fillText('The oven was already warming up…', FIELD.width / 2, 300);
    } else {
      ctx.fillText('The farmer caught up and grabbed you by the tail feathers.', FIELD.width / 2, 268);
      ctx.fillText('The oven was already warming up…', FIELD.width / 2, 300);
    }
    // Stats.
    ctx.fillStyle = 'rgba(30, 18, 10, 0.72)';
    rr(ctx, FIELD.width / 2 - 260, 330, 520, 150, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(ctx, FIELD.width / 2 - 260, 330, 520, 150, 14);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 28px ' + FONT;
    ctx.fillText('SCORE  ' + Math.floor(state.score), FIELD.width / 2, 372);
    ctx.font = '20px ' + FONT;
    ctx.fillText(
      'Distance ' + Math.floor(state.distance) + ' m   •   Corn ' + state.corn +
      '   •   Hides ' + state.hides + '   •   Knives dodged ' + state.knivesDodged,
      FIELD.width / 2, 410,
    );
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 22px ' + FONT;
    const bestShown = Math.floor(best);
    const isBest = Math.floor(state.score) >= bestShown && bestShown > 0;
    ctx.fillText(isBest ? '★ NEW BEST! ★' : 'Best: ' + bestShown, FIELD.width / 2, 448);
    const btn = button('restart', FIELD.width / 2 - 140, 520, 280, 64, '↻  RUN AGAIN  [R]');
    return [btn];
  }

  function draw(state, screen, best, muted) {
    ctx.save();
    if (state.shake > 0) {
      const s = state.shake * 22;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    drawSky(state.stage, state.distance, state.time);
    drawGround(state.stage, state.distance, state.time);
    for (const s of state.hideSpots) drawHideSpot(s);
    for (const o of state.obstacles) drawObstacle(o, state.time);
    for (const p of state.pickups) drawPickup(p, state.time);
    for (const k of state.knives) drawKnife(k);
    drawFarmer(state, state.time);
    drawTurkey(state.turkey, state.time);
    ctx.restore();
    let buttons = [];
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, screen, muted);
    if (screen === SCREEN_TITLE) buttons = drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) buttons = drawPaused();
    else if (screen === SCREEN_OVER) buttons = drawOver(state, best);
    return { buttons };
  }

  return { draw };
}
