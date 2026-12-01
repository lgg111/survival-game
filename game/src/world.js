// The island: tiles, resources, the day-night clock and the weather. Everything
// the player gathers, builds on or hides from lives here.
import { TILE, WORLD_W, WORLD_H, DAY_LENGTH, NIGHT_START, NIGHT_END } from './config.js';
import { createRandom, makeNoise } from './random.js';

export const TILE_GRASS = 0;
export const TILE_SAND = 1;
export const TILE_WATER = 2;
export const TILE_FOREST = 3;

export const EVENT_DUSK = 'dusk';
export const EVENT_DAWN = 'dawn';
export const EVENT_NIGHT = 'night';

export function createWorld(rand) {
  const noise = makeNoise(rand.seed + 7);
  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  const trees = [];
  const rocks = [];
  const bushes = [];
  const ponds = [];

  // Island shape: high noise in the middle, water at the rim, sand between.
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const dx = (x - WORLD_W / 2) / (WORLD_W / 2);
      const dy = (y - WORLD_H / 2) / (WORLD_H / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      const h = noise(x, y) * 0.85 - dist * 0.55;
      let t = TILE_GRASS;
      if (h < 0.12) t = TILE_WATER;
      else if (h < 0.22) t = TILE_SAND;
      else if (h > 0.52 && rand.chance(0.55)) t = TILE_FOREST;
      tiles[y * WORLD_W + x] = t;
      if (t === TILE_WATER && rand.chance(0.06)) ponds.push({ x, y });
    }
  }

  function scatter(list, count, tileOk, minDist) {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard++;
      const x = rand.int(3, WORLD_W - 4);
      const y = rand.int(3, WORLD_H - 4);
      const t = tiles[y * WORLD_W + x];
      if (!tileOk(t)) continue;
      const px = x * TILE + TILE / 2;
      const py = y * TILE + TILE / 2;
      if (list.some((o) => (o.x - px) ** 2 + (o.y - py) ** 2 < minDist * minDist)) continue;
      list.push({ x: px, y: py, hp: 3, max: 3, sway: rand.next() * Math.PI * 2 });
      placed++;
    }
  }

  scatter(trees, 150, (t) => t === TILE_FOREST || t === TILE_GRASS, 46);
  scatter(rocks, 55, (t) => t === TILE_GRASS || t === TILE_SAND, 60);
  scatter(bushes, 70, (t) => t === TILE_GRASS, 52);

  const state = {
    time: 0.08 * DAY_LENGTH, // morning of day 1
    day: 1,
    tiles,
    trees,
    rocks,
    bushes,
    fires: [], // {x, y, fuel, lit}
    walls: [], // {x, y, hp}
    rain: 0, // 0..1 intensity
    rainTimer: rand.range(40, 90),
    night: false,
    wolvesOut: false,
  };

  function tileAt(px, py) {
    const x = Math.floor(px / TILE);
    const y = Math.floor(py / TILE);
    if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) return TILE_WATER;
    return tiles[y * WORLD_W + x];
  }

  function isWater(px, py) {
    return tileAt(px, py) === TILE_WATER;
  }

  // A wall or a tree blocks movement; water blocks it too (no swimming).
  function blocked(px, py, r) {
    if (isWater(px, py)) return true;
    for (const w of state.walls) {
      if (Math.abs(px - w.x) < TILE / 2 + r && Math.abs(py - w.y) < TILE / 2 + r) return true;
    }
    for (const t of state.trees) {
      const dx = px - t.x;
      const dy = py - t.y;
      if (dx * dx + dy * dy < (r + 9) * (r + 9)) return true;
    }
    return false;
  }

  function nearestResource(px, py, reach) {
    let best = null;
    let bestD = reach * reach;
    const consider = (list, kind) => {
      for (const o of list) {
        if (o.hp <= 0) continue;
        const d = (o.x - px) ** 2 + (o.y - py) ** 2;
        if (d < bestD) {
          bestD = d;
          best = { kind, obj: o };
        }
      }
    };
    consider(state.trees, 'tree');
    consider(state.rocks, 'rock');
    consider(state.bushes, 'bush');
    return best;
  }

  function dayFraction() {
    return (state.time % DAY_LENGTH) / DAY_LENGTH;
  }

  // 0 = noon bright, 1 = midnight dark. Dusk and dawn ease between them.
  function darkness() {
    const f = dayFraction();
    if (f < NIGHT_START) return 0;
    if (f < NIGHT_START + 0.08) return (f - NIGHT_START) / 0.08;
    if (f < NIGHT_END) return 1;
    if (f < NIGHT_END + 0.08) return 1 - (f - NIGHT_END) / 0.08;
    return 0;
  }

  function update(dt, events) {
    const prevF = dayFraction();
    state.time += dt;
    const f = dayFraction();
    if (state.time >= state.day * DAY_LENGTH) {
      state.day += 1;
    }
    const wasNight = prevF >= NIGHT_START && prevF < NIGHT_END;
    const isNight = f >= NIGHT_START && f < NIGHT_END;
    if (!wasNight && isNight) {
      state.night = true;
      events.push(EVENT_NIGHT);
    }
    if (wasNight && !isNight) {
      state.night = false;
      state.wolvesOut = false;
      events.push(EVENT_DAWN);
    }
    if (prevF < NIGHT_START && f >= NIGHT_START) events.push(EVENT_DUSK);

    // Weather: rain comes and goes in slow waves.
    state.rainTimer -= dt;
    if (state.rainTimer <= 0) {
      state.rainTimer = rand.range(45, 110);
      state.rain = state.rain > 0 ? 0 : rand.range(0.4, 0.9);
    }

    // Campfires burn down; rain eats them faster. A dead fire is just stones.
    for (const fire of state.fires) {
      if (!fire.lit) continue;
      fire.fuel -= dt * (state.rain > 0 ? 1.6 : 1);
      if (fire.fuel <= 0) fire.lit = false;
    }
  }

  function addFire(x, y) {
    const fire = { x, y, fuel: 90, lit: true };
    state.fires.push(fire);
    return fire;
  }

  function addWall(x, y) {
    const wall = { x, y, hp: 40 };
    state.walls.push(wall);
    return wall;
  }

  function litFireNear(px, py, radius) {
    return state.fires.some((f) => f.lit && (f.x - px) ** 2 + (f.y - py) ** 2 < radius * radius);
  }

  function spawnPoint() {
    // A dry patch of grass near the island's middle: the castaway's landing spot.
    for (let tries = 0; tries < 400; tries++) {
      const x = rand.int(WORLD_W / 2 - 6, WORLD_W / 2 + 6);
      const y = rand.int(WORLD_H / 2 - 6, WORLD_H / 2 + 6);
      if (tiles[y * WORLD_W + x] === TILE_GRASS) {
        return { x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 };
      }
    }
    return { x: (WORLD_W / 2) * TILE, y: (WORLD_H / 2) * TILE };
  }

  return {
    state,
    tileAt,
    isWater,
    blocked,
    nearestResource,
    dayFraction,
    darkness,
    update,
    addFire,
    addWall,
    litFireNear,
    spawnPoint,
  };
}
