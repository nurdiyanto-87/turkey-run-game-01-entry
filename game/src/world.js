// The turkey's escape, simulated: the scrolling farm, the chasing farmer, the
// obstacles and pickups, the hide spots, the thrown knives and the oven. The
// world knows nothing about the keyboard or the canvas; main.js feeds it an
// input object ({dir, jump, slide, dash}) and reads back events.
import {
  FIELD,
  STEP,
  PX_PER_METRE,
  TURKEY,
  LIVES,
  FARMER,
  STAGES,
  ESCAPE_DISTANCE,
  SPAWN,
  SCORE,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_HIDE = 8;
export const EVENT_SPOTTED = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_THROW = 64;

export const KIND_FENCE = 'fence';
export const KIND_HAYBALE = 'haybale';
export const KIND_PUDDLE = 'puddle';
export const KIND_SCARECROW = 'scarecrow';
export const KIND_CRATE = 'crate';
export const KIND_BEAM = 'beam';
export const KIND_BARREL = 'barrel';
export const KIND_OVEN = 'oven';
export const KIND_POT = 'pot';
export const KIND_KNIFE = 'knife';

const JUMP_OVER = [KIND_FENCE, KIND_HAYBALE, KIND_CRATE, KIND_POT, KIND_BARREL];
const SLIDE_UNDER = [KIND_SCARECROW, KIND_BEAM];

/** Obstacle table by stage: kind, width, height above ground, weight. */
function obstacleTable(stage) {
  if (stage === 0) {
    return [
      { kind: KIND_FENCE, w: 46, h: 74, weight: 3 },
      { kind: KIND_HAYBALE, w: 92, h: 58, weight: 3 },
      { kind: KIND_PUDDLE, w: 140, h: 14, weight: 2 },
      { kind: KIND_SCARECROW, w: 60, h: 96, weight: 2 },
    ];
  }
  if (stage === 1) {
    return [
      { kind: KIND_CRATE, w: 78, h: 66, weight: 3 },
      { kind: KIND_BEAM, w: 120, h: 92, weight: 2 },
      { kind: KIND_BARREL, w: 64, h: 64, weight: 3 },
      { kind: KIND_HAYBALE, w: 92, h: 58, weight: 2 },
      { kind: KIND_PUDDLE, w: 140, h: 14, weight: 1 },
    ];
  }
  return [
    { kind: KIND_OVEN, w: 120, h: 26, weight: 2 },
    { kind: KIND_POT, w: 84, h: 62, weight: 3 },
    { kind: KIND_BEAM, w: 120, h: 92, weight: 2 },
    { kind: KIND_CRATE, w: 78, h: 66, weight: 2 },
    { kind: KIND_BARREL, w: 64, h: 64, weight: 2 },
  ];
}

function weightedPick(random, table) {
  let total = 0;
  for (const row of table) total += row.weight;
  let roll = random.next() * total;
  for (const row of table) {
    roll -= row.weight;
    if (roll <= 0) return row;
  }
  return table[table.length - 1];
}

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    stage: 0,
    gap: FARMER.startGap,
    over: null,
    overReason: '',
    corn: 0,
    hides: 0,
    stumbles: 0,
    knivesDodged: 0,
    bestCombo: 0,
    turkey: null,
    farmer: null,
    obstacles: [],
    pickups: [],
    hideSpots: [],
    knives: [],
    shake: 0,
    flash: 0,
    banner: '',
    bannerTime: 0,
  };

  let spawnInPx = 420;
  let throwTimer = 4;
  let hideHold = 0;

  function freshTurkey() {
    return {
      x: TURKEY.startX,
      y: FIELD.groundY - TURKEY.height,
      vy: 0,
      onGround: true,
      sliding: false,
      dashTime: 0,
      stamina: TURKEY.staminaMax,
      invulnerable: 0,
      hidden: false,
      suspicion: 0,
      animTime: 0,
      runPhase: 0,
    };
  }

  function freshFarmer() {
    return { mode: 'chase', modeTime: 0, animTime: 0, throwing: 0, throwFlash: 0 };
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.stage = 0;
    state.gap = FARMER.startGap;
    state.over = null;
    state.overReason = '';
    state.corn = 0;
    state.hides = 0;
    state.stumbles = 0;
    state.knivesDodged = 0;
    state.bestCombo = 0;
    state.turkey = freshTurkey();
    state.farmer = freshFarmer();
    state.obstacles = [];
    state.pickups = [];
    state.hideSpots = [];
    state.knives = [];
    state.shake = 0;
    state.flash = 0;
    state.banner = '';
    state.bannerTime = 0;
    spawnInPx = 420;
    throwTimer = 4;
    hideHold = 0;
  }

  function stageOf(distance) {
    for (let i = 0; i < STAGES.length; i += 1) {
      if (distance < STAGES[i].until) return i;
    }
    return STAGES.length - 1;
  }

  function scrollSpeed() {
    const turkey = state.turkey;
    let speed = STAGES[state.stage].scroll;
    if (turkey.dashTime > 0) speed *= TURKEY.dashMultiplier;
    if (inPuddle()) speed *= 0.55;
    if (turkey.hidden) speed = 0;
    return speed;
  }

  function inPuddle() {
    const t = state.turkey;
    if (!t.onGround) return false;
    for (const o of state.obstacles) {
      if (o.kind !== KIND_PUDDLE) continue;
      if (t.x + TURKEY.width > o.x + 8 && t.x < o.x + o.w - 8) return true;
    }
    return false;
  }

  function nearHideSpot() {
    const t = state.turkey;
    for (const s of state.hideSpots) {
      if (!s.used && Math.abs(t.x + TURKEY.width / 2 - (s.x + s.w / 2)) < 80) return s;
    }
    return null;
  }

  function spawnPattern() {
    const stage = state.stage;
    const table = obstacleTable(stage);
    const row = weightedPick(random, table);
    const x = FIELD.width + 80;
    const obstacle = { kind: row.kind, x, w: row.w, h: row.h, seed: random.next() * 10 };
    if (row.kind === KIND_BARREL) obstacle.vx = 50;
    state.obstacles.push(obstacle);

    // Corn arched over a jumpable obstacle, or a low line of corn on the ground.
    if (JUMP_OVER.includes(row.kind) && random.chance(SPAWN.cornChance)) {
      const cx = x + row.w / 2;
      state.pickups.push(
        { kind: 'corn', x: cx - 70, y: FIELD.groundY - 150, taken: false, phase: random.next() * 6 },
        { kind: 'corn', x: cx, y: FIELD.groundY - 185, taken: false, phase: random.next() * 6 },
        { kind: 'corn', x: cx + 70, y: FIELD.groundY - 150, taken: false, phase: random.next() * 6 },
      );
    } else if (random.chance(SPAWN.cornChance)) {
      const cx = x + 180;
      for (let i = 0; i < 3; i += 1) {
        state.pickups.push({ kind: 'corn', x: cx + i * 44, y: FIELD.groundY - 34, taken: false, phase: random.next() * 6 });
      }
    }
    if (random.chance(SPAWN.featherChance)) {
      state.pickups.push({ kind: 'feather', x: x + 260, y: FIELD.groundY - 170, taken: false, phase: random.next() * 6 });
    } else if (random.chance(SPAWN.pieChance)) {
      state.pickups.push({ kind: 'pie', x: x + 240, y: FIELD.groundY - 40, taken: false, phase: random.next() * 6 });
    }
    // A haystack to duck into, never right on top of an obstacle.
    if (random.chance(SPAWN.hideChance)) {
      const kind = stage === 2 ? 'cupboard' : 'haystack';
      state.hideSpots.push({ kind, x: x + 320 + random.range(0, 160), w: 110, used: false });
    }
    // Space obstacles by time, not just pixels: at the kitchen's faster
    // scroll the same pixel gap would arrive before the turkey has landed
    // from the last jump. 1.4 s of travel between obstacles, at least.
    const minGap = Math.max(SPAWN.minGapPx, Math.round(1.4 * STAGES[state.stage].scroll));
    spawnInPx = random.range(minGap, minGap + 260);
  }

  function turkeyBox() {
    const t = state.turkey;
    const h = t.sliding ? TURKEY.slideHeight : TURKEY.height;
    // The box follows the turkey's real top edge, so a jump really clears
    // an obstacle instead of colliding with it from the ground.
    return { x: t.x + 6, y: t.y, w: TURKEY.width - 12, h };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function stumble(events) {
    const t = state.turkey;
    state.lives -= 1;
    state.stumbles += 1;
    state.gap = Math.max(0, state.gap - FARMER.stumbleLoss);
    state.shake = 0.35;
    state.flash = 0.25;
    t.invulnerable = 1.5;
    t.sliding = false;
    t.vy = -320;
    t.onGround = false;
    if (state.lives <= 0) {
      state.over = 'caught';
      state.overReason = 'stumbled';
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  function step(dt, input, ambient) {
    const t = state.turkey;
    const f = state.farmer;
    let events = 0;
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.bannerTime > 0) state.bannerTime = Math.max(0, state.bannerTime - dt);
    if (t.invulnerable > 0) t.invulnerable = Math.max(0, t.invulnerable - dt);
    if (f.throwFlash > 0) f.throwFlash = Math.max(0, f.throwFlash - dt);

    // Title-screen ambience: the farm scrolls by, nothing chases.
    if (ambient) {
      const speed = 90;
      for (const o of state.obstacles) o.x -= speed * dt;
      for (const p of state.pickups) p.x -= speed * dt;
      for (const s of state.hideSpots) s.x -= speed * dt;
      state.obstacles = state.obstacles.filter((o) => o.x > -240);
      state.pickups = state.pickups.filter((p) => p.x > -80);
      state.hideSpots = state.hideSpots.filter((s) => s.x > -200);
      spawnInPx -= speed * dt;
      if (spawnInPx <= 0) spawnPattern();
      t.animTime += dt;
      t.runPhase += dt * 6;
      return 0;
    }

    if (state.over) return 0;

    const prevStage = state.stage;
    state.stage = stageOf(state.distance);
    if (state.stage !== prevStage) {
      state.banner = STAGES[state.stage].name;
      state.bannerTime = 2.4;
      state.score += 100;
      // Bursting through the next door buys a couple of metres of lead.
      state.gap = Math.min(FARMER.maxGap, state.gap + 2);
    }

    // --- Hiding: hold Down beside a haystack or cupboard to duck in. ---
    const spot = nearHideSpot();
    if (spot && input.slide && t.onGround && !t.hidden) {
      hideHold += dt;
      if (hideHold >= 0.35) {
        t.hidden = true;
        spot.used = true;
        hideHold = 0;
        state.hides += 1;
        state.score += SCORE.hide;
        f.mode = 'search';
        f.modeTime = 0;
        events |= EVENT_HIDE;
      }
    } else {
      hideHold = 0;
    }
    if (t.hidden) {
      // Bolting out while he is close: spotted! Slipping out while he is
      // far away is a clean exit. Otherwise the farmer keeps searching.
      if (input.jump || input.dir !== 0 || input.dash) {
        if (state.gap < 10) {
          t.hidden = false;
          t.suspicion = 0;
          f.mode = 'sprint';
          f.modeTime = FARMER.sprintTime;
          events |= EVENT_SPOTTED;
        } else {
          t.hidden = false;
          t.suspicion = 0;
        }
      }
    }

    // --- Farmer AI: chase, search, or sprint after a spotting. ---
    if (f.mode === 'sprint') {
      f.modeTime -= dt;
      state.gap = Math.max(0, state.gap - FARMER.sprintGain * dt);
      if (f.modeTime <= 0) f.mode = 'chase';
    } else if (f.mode === 'search') {
      // He hurries to the last place he saw the turkey, then inspects the
      // spot for a while. Suspicion grows only while he is right on top of
      // the hiding place — 2.5 s of looking is not quite enough to find it.
      if (state.gap > 0.5) {
        state.gap = Math.max(0.5, state.gap - 1.4 * dt);
      } else {
        f.modeTime += dt;
        t.suspicion = Math.min(1, t.suspicion + dt * 0.3);
        if (f.modeTime >= 2.5) {
          // He gives up, turns away and loses the trail completely.
          t.hidden = false;
          t.suspicion = 0;
          state.gap = 14;
          state.score += SCORE.hide;
          f.mode = 'chase';
          f.modeTime = 0;
          state.banner = 'Lost him! +25';
          state.bannerTime = 1.6;
        }
      }
    } else {
      let gain = FARMER.gainBase + FARMER.gainPerStage * state.stage;
      if (input.dir > 0) gain *= 0.75;
      else if (input.dir < 0) gain *= 1.2;
      if (state.gap > 22) gain *= 1.5;
      if (inPuddle()) gain *= 1.6;
      state.gap = Math.max(0, state.gap - gain * dt);
    }
    f.animTime += dt;

    // The farmer walks past a well-hidden turkey and loses the trail.
    if (t.hidden && state.gap <= 0) {
      if (t.suspicion >= 1) {
        t.hidden = false;
        t.suspicion = 0;
        f.mode = 'chase';
        events = stumble(events);
      } else {
        t.hidden = false;
        t.suspicion = 0;
        state.gap = 14;
        state.score += SCORE.hide;
        f.mode = 'chase';
        state.banner = 'Lost him! +25';
        state.bannerTime = 1.6;
      }
    }
    if (!t.hidden && state.gap <= 0) {
      state.over = 'caught';
      state.overReason = 'caught';
      return events | EVENT_OVER;
    }

    // --- Turkey movement. ---
    if (!t.hidden) {
      t.x += input.dir * TURKEY.runSpeed * dt;
      t.x = Math.max(TURKEY.xMin, Math.min(TURKEY.xMax, t.x));
      // A dash is a burst of speed in any direction — it works mid-jump too.
      if (input.dash && t.dashTime <= 0 && t.stamina >= TURKEY.dashCost) {
        t.dashTime = TURKEY.dashTime;
        t.stamina -= TURKEY.dashCost;
        state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.dashBonus);
      }
    }
    if (t.dashTime > 0) t.dashTime = Math.max(0, t.dashTime - dt);
    t.stamina = Math.min(TURKEY.staminaMax, t.stamina + TURKEY.staminaRegen * dt);
    t.sliding = input.slide && t.onGround && !t.hidden;
    if (t.onGround) {
      // Snap the turkey's top edge to its current pose at once, so a slide
      // ducks under a low beam the same frame it starts.
      t.y = FIELD.groundY - (t.sliding ? TURKEY.slideHeight : TURKEY.height);
    }
    if (input.jump && t.onGround && !t.hidden) {
      t.vy = TURKEY.jumpVelocity;
      t.onGround = false;
      t.sliding = false;
    }
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= FIELD.groundY - (t.sliding ? TURKEY.slideHeight : TURKEY.height)) {
      t.y = FIELD.groundY - (t.sliding ? TURKEY.slideHeight : TURKEY.height);
      t.vy = 0;
      t.onGround = true;
    }
    t.animTime += dt;
    if (t.onGround) t.runPhase += dt * (7 + state.stage);

    // --- Scrolling, distance and score. ---
    const speed = scrollSpeed();
    const scrolled = speed * dt;
    state.distance += scrolled / PX_PER_METRE;
    state.score += (scrolled / PX_PER_METRE) * SCORE.perMetre;
    for (const o of state.obstacles) {
      o.x -= scrolled;
      if (o.kind === KIND_BARREL) o.x -= (o.vx || 0) * dt;
    }
    for (const p of state.pickups) p.x -= scrolled;
    for (const s of state.hideSpots) s.x -= scrolled;
    for (const k of state.knives) {
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.vy += 900 * dt;
      k.rot += dt * 9;
    }
    state.obstacles = state.obstacles.filter((o) => o.x > -260);
    state.pickups = state.pickups.filter((p) => p.x > -80);
    state.hideSpots = state.hideSpots.filter((s) => s.x > -200);
    state.knives = state.knives.filter((k) => k.x < FIELD.width + 120 && k.y < FIELD.groundY + 40);

    spawnInPx -= scrolled;
    if (spawnInPx <= 0) spawnPattern();

    // --- The farmer throws a carving knife (kitchen stage). ---
    const stageDef = STAGES[state.stage];
    if (stageDef.knifeEvery > 0) {
      throwTimer -= dt;
      if (throwTimer <= 0.6 && f.throwing <= 0) {
        f.throwing = 0.6;
        f.throwFlash = 0.6;
        events |= EVENT_THROW;
      }
      if (throwTimer <= 0) {
        throwTimer = stageDef.knifeEvery * random.range(0.85, 1.2);
        f.throwing = 0;
        const low = random.chance(0.5);
        state.knives.push({
          kind: KIND_KNIFE,
          x: -40,
          y: low ? FIELD.groundY - 46 : FIELD.groundY - 132,
          vx: 560 + state.stage * 30,
          vy: -40,
          rot: 0,
          w: 54,
          h: 14,
        });
      }
    }

    // --- Collisions. ---
    if (t.invulnerable <= 0 && !t.hidden) {
      const box = turkeyBox();
      for (const o of state.obstacles) {
        const ob = { x: o.x, y: FIELD.groundY - o.h, w: o.w, h: o.h };
        if (o.kind === KIND_PUDDLE) continue;
        if (o.kind === KIND_OVEN) {
          // The oven's grate burns bare feet on the ground.
          if (t.onGround && t.x + TURKEY.width > o.x + 10 && t.x < o.x + o.w - 10) {
            events = stumble(events);
            break;
          }
          continue;
        }
        if (SLIDE_UNDER.includes(o.kind)) {
          // The beam / scarecrow arms hang low: only a slide (or a jump over the
          // top, which is impossible) gets under; a standing turkey is hit.
          const lowBox = { x: o.x, y: FIELD.groundY - o.h, w: o.w, h: o.h - 34 };
          if (overlaps(box, lowBox)) {
            events = stumble(events);
            break;
          }
          continue;
        }
        if (overlaps(box, ob)) {
          events = stumble(events);
          break;
        }
      }
      if (!state.over) {
        for (const k of state.knives) {
          const kb = { x: k.x, y: k.y, w: k.w, h: k.h };
          if (overlaps(box, kb)) {
            state.knives.splice(state.knives.indexOf(k), 1);
            events = stumble(events);
            break;
          }
        }
      }
    }
    // A knife that sails past the turkey was dodged.
    for (const k of state.knives) {
      if (!k.counted && k.x > t.x + TURKEY.width) {
        k.counted = true;
        state.knivesDodged += 1;
        state.score += 5;
      }
    }

    // --- Pickups. ---
    if (!t.hidden) {
      const box = turkeyBox();
      const reach = { x: box.x - 6, y: box.y - 14, w: box.w + 12, h: box.h + 28 };
      for (const p of state.pickups) {
        if (p.taken) continue;
        const pb = { x: p.x - 16, y: p.y - 16, w: 32, h: 32 };
        if (!overlaps(reach, pb)) continue;
        p.taken = true;
        if (p.kind === 'corn') {
          state.score += SCORE.corn;
          state.corn += 1;
          events |= EVENT_PICKUP;
        } else if (p.kind === 'pie') {
          state.score += SCORE.pie;
          state.corn += 1;
          events |= EVENT_PICKUP;
        } else if (p.kind === 'feather') {
          state.score += SCORE.feather;
          t.stamina = TURKEY.staminaMax;
          state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.featherBonus);
          events |= EVENT_PICKUP;
        }
      }
    }
    state.pickups = state.pickups.filter((p) => !p.taken);

    // --- Escape! ---
    if (state.distance >= ESCAPE_DISTANCE) {
      state.over = 'escaped';
      state.overReason = 'escaped';
      state.score += SCORE.escapeBonus;
      return events | EVENT_ESCAPED | EVENT_OVER;
    }
    if (state.over) return events | EVENT_OVER;
    return events;
  }

  reset();

  return { state, reset, step, stageOf };
}
