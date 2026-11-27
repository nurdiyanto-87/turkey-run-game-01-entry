// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over (caught or escaped).
//
// ?seed=N fixes the farm's random pattern. ?shot=title|farm|kitchen|caught|
// escaped (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_HIDE, EVENT_SPOTTED, EVENT_ESCAPED, EVENT_THROW } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_JUMP, ACTION_DASH, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let buttons = [];
  let heartbeatTimer = 0;
  // Jump and dash presses are stashed here by handleActions and spent by the
  // next world step; handleActions already consumed the action queue.
  let frameJump = false;
  let frameDash = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.gobble();
    announce(`Playing. ${LIVES} lives. Outrun the farmer!`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    const score = Math.floor(world.state.score);
    if (world.state.over === 'escaped') {
      audio.win();
      announce(`Escaped! Score ${score}.`);
    } else {
      audio.caught();
      announce(`Caught. Score ${score}. Best ${best}.`);
    }
    if (score > best) {
      best = score;
      saveBest(best);
    }
  }

  function clickOnButton(click) {
    if (!click) return null;
    for (const b of buttons) {
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) return b.id;
    }
    return null;
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_JUMP) frameJump = true;
    if (actions & ACTION_DASH) frameDash = true;
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    const pressed = clickOnButton(click);
    if (screen === SCREEN_TITLE) {
      if (pressed === 'start' || (actions & ACTION_CONFIRM) || (click && !pressed)) startGame();
    } else if (screen === SCREEN_OVER) {
      if (pressed === 'restart' || (actions & (ACTION_CONFIRM | ACTION_RESTART))) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM) || click) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if ((actions & ACTION_RESTART) && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) startGame();
  }

  function stepWorld() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { dir: 0, jump: false, slide: false, dash: false }, true);
      return;
    }
    const jump = frameJump;
    frameJump = false;
    const dash = frameDash;
    frameDash = false;
    const events = world.step(STEP, {
      dir: input.direction(),
      jump,
      slide: input.sliding(),
      dash,
    }, false);
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_HIDE) {
      audio.gobble();
      announce('Hidden! The farmer is searching…');
    }
    if (events & EVENT_SPOTTED) {
      audio.alarm();
      announce('Spotted! Run!');
    }
    if (events & EVENT_THROW) audio.knife();
    if (events & EVENT_ESCAPED) announce('Escaped!');
    if (events & EVENT_OVER) endGame();
    // A heartbeat when the farmer is right behind the turkey.
    if (!world.state.over && world.state.gap < 12) {
      heartbeatTimer -= STEP;
      if (heartbeatTimer <= 0) {
        audio.heartbeat();
        heartbeatTimer = 0.85;
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        stepWorld();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const drawn = renderer.draw(world.state, screen, best, audio.isMuted());
    buttons = drawn.buttons;
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Turkey Run: The Great Escape. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
