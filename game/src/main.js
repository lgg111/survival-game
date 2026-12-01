// Boot and the one loop: input every frame, the world in fixed 1/60 s steps,
// and the renderer paints what is there. Four screens: title, play, paused,
// game over. ?seed=N fixes the island; ?shot=start|day|night|end stages a
// scene for a screenshot instead of running the loop.
import { STEP, BEST_KEY, DAY_LENGTH, WOLF_SPAWN_NIGHT, PLAYER_REACH } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DUSK, EVENT_DAWN, EVENT_NIGHT } from './world.js';
import { createPlayer, EVENT_GATHER, EVENT_HURT, EVENT_EAT, EVENT_DEAD } from './player.js';
import { createCreatures, EVENT_WOLF_HOWL, EVENT_KILL } from './creatures.js';
import { createCrafting, EVENT_CRAFT, EVENT_BUILD } from './crafting.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const rand = createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(rand);
const spawn = world.spawnPoint();
const player = createPlayer(spawn, world);
const creatures = createCreatures(rand, world);
const crafting = createCrafting(player, world);
const input = createInput(canvas);
const audio = createAudio();
const renderer = createRenderer(canvas);

creatures.spawnDeer(5);

let screen = SCREEN_TITLE;
let best = readBest();
let toast = '';
let toastTimer = 0;
let nightSpawned = false;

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
    // Storage can be off: the best score then lasts this visit only.
  }
}

function say(text) {
  toast = text;
  toastTimer = 3.5;
}

function handleEvents(events) {
  for (const e of events) {
    if (e === EVENT_GATHER) { audio.pickup(); }
    else if (e === EVENT_HURT) { audio.hurt(); }
    else if (e === EVENT_EAT) { audio.eat(); }
    else if (e === EVENT_CRAFT || e === EVENT_BUILD) { audio.craft(); say(e === EVENT_CRAFT ? 'Crafted!' : 'Built!'); }
    else if (e === EVENT_KILL) { player.state.kills += 1; audio.hurt(); say('Taken down! Meat in your pack.'); player.state.inv.meat += 2; }
    else if (e === EVENT_WOLF_HOWL) { audio.howl(); say('Wolves are circling…'); }
    else if (e === EVENT_DUSK) { audio.howl(); say('Dusk — light a fire before dark.'); }
    else if (e === EVENT_DAWN) { audio.day(); say(`You survived night ${world.state.day - 1}. Day ${world.state.day} begins.`); }
    else if (e === EVENT_NIGHT) {
      const count = WOLF_SPAWN_NIGHT + Math.min(4, world.state.day - 1);
      creatures.spawnWolves(count, player.state);
      nightSpawned = true;
      say(`${count} wolves are out tonight. Stay near fire.`);
    } else if (e === EVENT_DEAD) {
      screen = SCREEN_OVER;
      if (world.state.day > best) {
        best = world.state.day;
        saveBest(best);
      }
    }
  }
}

// Camera math, shared with the renderer: the player stays centred.
function camera() {
  const p = player.state;
  return {
    x: Math.max(0, Math.min(64 * 32 - canvas.width, p.x - canvas.width / 2)),
    y: Math.max(0, Math.min(64 * 32 - canvas.height, p.y - canvas.height / 2)),
  };
}

function onClick() {
  const click = input.takeClick();
  if (!click) return;
  audio.unlock();
  if (screen === SCREEN_TITLE) {
    screen = SCREEN_PLAY;
    say('Gather wood and stone before nightfall.');
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  const cam = camera();
  const wx = click.x + cam.x;
  const wy = click.y + cam.y;
  const p = player.state;
  const reach = PLAYER_REACH + (p.hasSpear ? 46 : 0);
  const dx = wx - p.x;
  const dy = wy - p.y;
  if (dx * dx + dy * dy > reach * reach) return;
  // A strike first: creatures take priority over resources.
  const events = [];
  const damage = p.hasSpear ? 14 : 8;
  if (creatures.strike(wx, wy, reach, damage, events)) {
    player.state.swing = 0.4;
    audio.chop();
    handleEvents(events);
    return;
  }
  if (player.tryGather(events)) audio.chop();
  handleEvents(events);
}

// Number keys and action keys are edge-triggered through keydown events.
const pressedOnce = new Set();
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (pressedOnce.has(k) || screen !== SCREEN_PLAY) return;
  pressedOnce.add(k);
  const events = [];
  if (k === '1') {
    if (crafting.build('campfire', events)) say('Campfire lit — it keeps wolves back and cooks meat.');
    else if (!player.canAfford({ wood: 5, stone: 3 })) say('Campfire needs 5 wood and 3 stone.');
  } else if (k === '2') {
    if (crafting.craft('torch', events)) say('Torch lit — it follows you into the dark.');
  } else if (k === '3') {
    if (crafting.craft('spear', events)) say('Spear ready — longer reach, harder hits.');
  } else if (k === '4') {
    if (crafting.build('wall', events)) say('Wall raised.');
  } else if (k === 'f') {
    if (player.state.inv.berry > 0) player.eat('berry', events);
    else if (player.state.inv.cooked > 0) player.eat('cooked', events);
    else say('Nothing to eat — pick berries from bushes.');
  } else if (k === 'c') {
    if (player.cook(events)) say('Meat cooked over the fire.');
    else say('Cook at a lit campfire with raw meat in your pack.');
  } else if (k === 'm') {
    say(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
  }
  handleEvents(events);
});
window.addEventListener('keyup', (e) => pressedOnce.delete(e.key.toLowerCase()));

function step() {
  const events = [];
  const inputState = input.state;
  player.update(STEP, inputState, events);
  world.update(STEP, events);
  creatures.update(STEP, player, events);
  if (world.state.day > player.state.days) player.state.days = world.state.day;
  handleEvents(events);
  if (toastTimer > 0) {
    toastTimer -= STEP;
    if (toastTimer <= 0) toast = '';
  }
}

function runShot(name) {
  const staged = stageShot(name, world, player, creatures, crafting, rand);
  screen = staged.screen;
  best = staged.best;
  let painted = 0;
  function paint() {
    renderer.draw(world, player, creatures, crafting, screen, world.state.day, best, toast);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (input.takePause() && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
    }
    if (input.takeConfirm() && screen === SCREEN_TITLE) {
      screen = SCREEN_PLAY;
      say('Gather wood and stone before nightfall.');
    }
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
      onClick();
    } else {
      onClick();
    }
    if (screen === SCREEN_OVER && (input.takeConfirm() || input.pressed('r'))) {
      window.location.reload();
    }
    renderer.draw(world, player, creatures, crafting, screen, world.state.day, best, toast);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

if (status) status.textContent = `Ember Isle — seed ${seed}`;
