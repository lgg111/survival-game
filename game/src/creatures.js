// The island's creatures. Wolves own the night: they hunt in the dark and back
// off from firelight. Deer own the day: shy, fast, and worth a spear's throw
// because they are the only meat on the island.
import { WOLF_HP, WOLF_SPEED, WOLF_DAMAGE, WOLF_SPAWN_NIGHT, DEER_HP, DEER_SPEED, WOLF_BITE_COOLDOWN, PLAYER_RADIUS } from './config.js';
import { TILE, WORLD_W, WORLD_H } from './config.js';

export const EVENT_WOLF_HOWL = 'howl';
export const EVENT_KILL = 'kill';

export function createCreatures(rand, world) {
  const wolves = [];
  const deer = [];

  function randomLand() {
    for (let tries = 0; tries < 200; tries++) {
      const x = rand.int(4, WORLD_W - 5) * TILE + TILE / 2;
      const y = rand.int(4, WORLD_H - 5) * TILE + TILE / 2;
      if (!world.isWater(x, y)) return { x, y };
    }
    return { x: (WORLD_W / 2) * TILE, y: (WORLD_H / 2) * TILE };
  }

  function spawnDeer(count) {
    for (let i = 0; i < count; i++) {
      const p = randomLand();
      deer.push({ x: p.x, y: p.y, hp: DEER_HP, vx: 0, vy: 0, graze: rand.range(1, 4), face: 1, dead: false });
    }
  }

  function spawnWolves(count, near) {
    for (let i = 0; i < count; i++) {
      const angle = rand.next() * Math.PI * 2;
      const dist = rand.range(320, 520);
      const x = near.x + Math.cos(angle) * dist;
      const y = near.y + Math.sin(angle) * dist;
      wolves.push({ x, y, hp: WOLF_HP, bite: 0, face: 1, dead: false, howled: false });
    }
    return wolves.length;
  }

  function update(dt, player, events) {
    const p = player.state;

    // Wolves: chase the player, bite in range, shy away from a lit fire.
    for (const w of wolves) {
      if (w.dead) continue;
      w.bite -= dt;
      const dx = p.x - w.x;
      const dy = p.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      const nearFire = world.litFireNear(w.x, w.y, 150);
      if (!w.howled && d < 420) {
        w.howled = true;
        events.push(EVENT_WOLF_HOWL);
      }
      if (nearFire && d > 130) {
        // Circle the firelight instead of walking into it.
        w.x += (-dy / d) * WOLF_SPEED * 0.4 * dt;
        w.y += (dx / d) * WOLF_SPEED * 0.4 * dt;
      } else if (d < 26) {
        if (w.bite <= 0) {
          w.bite = WOLF_BITE_COOLDOWN;
          player.hurt(WOLF_DAMAGE, events);
        }
      } else {
        w.x += (dx / d) * WOLF_SPEED * dt;
        w.y += (dy / d) * WOLF_SPEED * dt;
      }
      w.face = dx > 0 ? 1 : -1;
    }

    // Deer: graze, wander, and bolt when the player gets close.
    for (const d of deer) {
      if (d.dead) continue;
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 120) {
        d.x -= (dx / dist) * DEER_SPEED * dt;
        d.y -= (dy / dist) * DEER_SPEED * dt;
        d.face = dx < 0 ? 1 : -1;
      } else {
        d.graze -= dt;
        if (d.graze <= 0) {
          d.graze = rand.range(2, 6);
          const a = rand.next() * Math.PI * 2;
          d.vx = Math.cos(a) * 26;
          d.vy = Math.sin(a) * 26;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.vx !== 0) d.face = d.vx > 0 ? 1 : -1;
      }
    }
  }

  // A player swing that lands on a creature: spear reaches further and hits harder.
  function strike(px, py, reach, damage, events) {
    let hit = false;
    for (const list of [wolves, deer]) {
      for (const c of list) {
        if (c.dead) continue;
        const d = Math.hypot(c.x - px, c.y - py);
        if (d < reach + 16) {
          c.hp -= damage;
          hit = true;
          if (c.hp <= 0) {
            c.dead = true;
            events.push(EVENT_KILL);
          }
        }
      }
    }
    return hit;
  }

  function wolvesAlive() {
    return wolves.filter((w) => !w.dead).length;
  }

  function deerAlive() {
    return deer.filter((d) => !d.dead).length;
  }

  function clearDead() {
    for (let i = wolves.length - 1; i >= 0; i--) if (wolves[i].dead) wolves.splice(i, 1);
    for (let i = deer.length - 1; i >= 0; i--) if (deer[i].dead) deer.splice(i, 1);
  }

  return { wolves, deer, spawnDeer, spawnWolves, update, strike, wolvesAlive, deerAlive, clearDead };
}

export { WOLF_SPAWN_NIGHT };
