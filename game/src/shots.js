// The screenshot scenes behind ?shot=title|farm|kitchen|caught|escaped. Each one
// plays the real rules forward from a fresh world for a fixed stretch, steered
// by a simple autopilot (jump the jumpable thing ahead, slide under the low
// one, dash when the farmer closes in), so the frame is what a real game looks
// like and the same seed always gives the same frame.
import { FIELD, STEP, TURKEY, PX_PER_METRE } from './config.js';
import { KIND_KNIFE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const FARM_SECONDS = 16;
const FARM_MAX_SECONDS = 40;
const KITCHEN_DISTANCE = 1150;
const KITCHEN_SECONDS = 14;
const END_LIMIT_SECONDS = 600;

/** Every obstacle or knife ahead of the turkey, nearest first. */
function threatsAhead(state) {
  const t = state.turkey;
  const list = [];
  for (const o of state.obstacles) {
    if (o.x + o.w < t.x || o.x > t.x + 620) continue;
    list.push({ x: o.x, w: o.w, kind: o.kind, top: FIELD.groundY - o.h });
  }
  for (const k of state.knives) {
    if (k.x + k.w < t.x || k.x > t.x + 620) continue;
    list.push({ x: k.x, w: k.w, kind: KIND_KNIFE, top: k.y });
  }
  list.sort((a, b) => a.x - b.x);
  return list;
}

/** Jumpable things are jumped; low-hanging ones are slid under; a low knife
 * is jumped and a high knife is ducked by simply staying on the ground.
 * The jump is timed late: the turkey must still be airborne when the
 * obstacle's back edge passes it, so the trigger shrinks with the width —
 * and it must not jump once the front edge is already on top of it. */
export function autopilot(state, skill) {
  const t = state.turkey;
  if (t.hidden) return { dir: 0, jump: false, slide: false, dash: false };
  // Look at every threat ahead, not just the nearest: a jumpable obstacle
  // right behind a beam still needs its jump, and a jump always beats a
  // slide — sliding under one thing must not walk the turkey into the next.
  let jump = false;
  let slide = false;
  for (const threat of threatsAhead(state)) {
    const gap = threat.x - (t.x + TURKEY.width);
    if (threat.kind === 'scarecrow' || threat.kind === 'beam') {
      // Keep sliding until the whole thing has passed the turkey's body:
      // it still overlaps the turkey until its back edge clears the front.
      if (gap < 200 * skill && gap > -threat.w - TURKEY.width - 10 && t.onGround) slide = true;
    } else if (threat.kind === KIND_KNIFE) {
      if (threat.top > FIELD.groundY - 70) {
        if (gap < 130 * skill && gap > 15 && t.onGround) jump = true;
      }
      // A high knife sails over a turkey that stays on the ground.
    } else if (threat.kind !== 'puddle') {
      const scroll = 250 + state.stage * 50;
      const trigger = Math.max(30, Math.min(140, 0.93 * scroll - threat.w - 54 - 10));
      if (gap < trigger * skill && gap > 15 && t.onGround) jump = true;
    }
  }
  if (jump) slide = false;
  // Hold a station near x=320 so obstacles arrive at the scroll's own pace.
  // Corn is a bonus, never worth chasing sideways into the next fence.
  let dir = 0;
  if (t.x > 370) dir = -1;
  else if (t.x < 280) dir = 1;
  // Hide on purpose when the farmer is close and a haystack is at hand:
  // hold Down beside it and he will search, give up and lose the trail.
  let nearSpot = false;
  for (const s of state.hideSpots) {
    if (!s.used && Math.abs(t.x + TURKEY.width / 2 - (s.x + s.w / 2)) < 80) nearSpot = true;
  }
  if (nearSpot && state.gap < 12 && t.onGround) slide = true;
  const dash = state.gap < 9 && t.stamina >= 55;
  return { dir, jump, slide, dash };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'farm' && name !== 'kitchen' && name !== 'caught' && name !== 'escaped') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.step(STEP, { dir: 0, jump: false, slide: false, dash: false }, true);
    return { screen: SCREEN_TITLE, best: 1240 };
  }
  if (name === 'caught') {
    // A panicked turkey that never jumps: it stumbles until the farmer grabs it.
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, { dir: 1, jump: false, slide: false, dash: false }, false);
      if (events & 2) break;
    }
    return { screen: SCREEN_OVER, best: 1240 };
  }
  if (name === 'escaped') {
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, autopilot(world.state, 1), false);
      if (events & 2) break;
    }
    return { screen: SCREEN_OVER, best: 1240 };
  }
  if (name === 'kitchen') {
    // Play to the kitchen, then a little further so the oven and a thrown
    // knife are in frame.
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      world.step(STEP, autopilot(world.state, 1), false);
      if (world.state.distance >= KITCHEN_DISTANCE) break;
      if (world.state.over) break;
    }
    for (let i = 0; i < KITCHEN_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, autopilot(world.state, 1), false);
      if (events & 2) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  for (let i = 0; i < FARM_SECONDS / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, 1), false);
    if (events & 2) break;
  }
  // Keep running until the farmer has closed in enough to be in frame
  // (12 m or less), so the cover shows the chase, not just the turkey.
  for (let i = 0; i < (FARM_MAX_SECONDS - FARM_SECONDS) / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, 1), false);
    if (events & 2) break;
    if (world.state.gap <= 12 && world.state.turkey.onGround) break;
  }
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
}
