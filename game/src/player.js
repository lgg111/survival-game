// The castaway: movement, hunger and health, the inventory, and every swing of
// the axe. The player spends resources to stay alive; nothing here is free.
import {
  PLAYER_SPEED, PLAYER_SPRINT, PLAYER_RADIUS, PLAYER_REACH,
  HP_MAX, HUNGER_MAX, STAMINA_MAX, HUNGER_DRAIN, HUNGER_SPRINT_MULT,
  STARVE_DPS, HEAL_NEAR_FIRE, HEAL_FED, GATHER_TIME,
  TREE_WOOD, ROCK_STONE, BUSH_BERRIES, FIBER_PER_BUSH,
  EAT_BERRY, EAT_COOKED, EAT_RAW, RAW_MEAT_HP,
} from './config.js';

export const EVENT_GATHER = 'gather';
export const EVENT_HURT = 'hurt';
export const EVENT_EAT = 'eat';
export const EVENT_DEAD = 'dead';

export function createPlayer(spawn, world) {
  const state = {
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    face: 1, // -1 left, 1 right
    hp: HP_MAX,
    hunger: HUNGER_MAX,
    stamina: STAMINA_MAX,
    sprinting: false,
    moving: false,
    swing: 0, // seconds left of the current swing
    swingTarget: null,
    dead: false,
    hasSpear: false,
    hasTorch: false,
    days: 0,
    gathered: 0,
    kills: 0,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, meat: 0, cooked: 0 },
  };

  function canAfford(cost) {
    return Object.entries(cost).every(([k, v]) => (state.inv[k] ?? 0) >= v);
  }

  function pay(cost) {
    for (const [k, v] of Object.entries(cost)) state.inv[k] -= v;
  }

  function update(dt, input, events) {
    if (state.dead) return;
    const sprint = input.sprint && state.stamina > 1 && (input.x !== 0 || input.y !== 0);
    state.sprinting = sprint;
    const speed = sprint ? PLAYER_SPRINT : PLAYER_SPEED;
    const len = Math.hypot(input.x, input.y) || 1;
    const mx = (input.x / len) * speed * (input.x || input.y ? 1 : 0);
    const my = (input.y / len) * speed * (input.x || input.y ? 1 : 0);
    state.moving = input.x !== 0 || input.y !== 0;

    // Move axis by axis so the player slides along obstacles instead of sticking.
    const nx = state.x + mx * dt;
    if (!world.blocked(nx, state.y, PLAYER_RADIUS)) state.x = nx;
    const ny = state.y + my * dt;
    if (!world.blocked(state.x, ny, PLAYER_RADIUS)) state.y = ny;
    if (input.x !== 0) state.face = input.x > 0 ? 1 : -1;

    if (sprint) state.stamina = Math.max(0, state.stamina - dt * 22);
    else state.stamina = Math.min(STAMINA_MAX, state.stamina + dt * 14);

    // Hunger drains all the time, faster while sprinting; an empty stomach hurts.
    state.hunger = Math.max(0, state.hunger - HUNGER_DRAIN * (sprint ? HUNGER_SPRINT_MULT : 1) * dt);
    if (state.hunger <= 0) {
      state.hp -= STARVE_DPS * dt;
      events.push(EVENT_HURT);
    } else if (world.litFireNear(state.x, state.y, 120)) {
      state.hp = Math.min(HP_MAX, state.hp + HEAL_NEAR_FIRE * dt);
    } else if (state.hunger > 60) {
      state.hp = Math.min(HP_MAX, state.hp + HEAL_FED * dt);
    }

    // A swing is one gather action: it lands when the timer runs out.
    if (state.swing > 0) {
      state.swing -= dt;
      if (state.swing <= 0 && state.swingTarget) {
        finishGather(state.swingTarget, events);
        state.swingTarget = null;
      }
    }

    if (state.hp <= 0) {
      state.hp = 0;
      state.dead = true;
      events.push(EVENT_DEAD);
    }
  }

  function tryGather(events) {
    if (state.dead || state.swing > 0) return false;
    const target = world.nearestResource(state.x, state.y, PLAYER_REACH);
    if (!target) return false;
    state.swing = GATHER_TIME;
    state.swingTarget = target;
    return true;
  }

  function finishGather(target, events) {
    const { kind, obj } = target;
    obj.hp -= 1;
    if (kind === 'tree') {
      state.inv.wood += TREE_WOOD;
      state.gathered += TREE_WOOD;
    } else if (kind === 'rock') {
      state.inv.stone += ROCK_STONE;
      state.gathered += ROCK_STONE;
    } else if (kind === 'bush') {
      state.inv.berry += BUSH_BERRIES;
      state.inv.fiber += FIBER_PER_BUSH;
      state.gathered += BUSH_BERRIES + FIBER_PER_BUSH;
    }
    if (obj.hp <= 0) {
      // A felled tree or mined rock is gone for good; bushes grow back a little.
      if (kind === 'bush') obj.hp = 1;
    }
    events.push(EVENT_GATHER);
  }

  function eat(kind, events) {
    if (state.dead) return false;
    if (kind === 'berry' && state.inv.berry > 0) {
      state.inv.berry -= 1;
      state.hunger = Math.min(HUNGER_MAX, state.hunger + EAT_BERRY);
    } else if (kind === 'cooked' && state.inv.cooked > 0) {
      state.inv.cooked -= 1;
      state.hunger = Math.min(HUNGER_MAX, state.hunger + EAT_COOKED);
    } else if (kind === 'meat' && state.inv.meat > 0) {
      state.inv.meat -= 1;
      state.hunger = Math.min(HUNGER_MAX, state.hunger + EAT_RAW);
      state.hp = Math.max(1, state.hp + RAW_MEAT_HP);
    } else {
      return false;
    }
    events.push(EVENT_EAT);
    return true;
  }

  // Cook raw meat at a lit campfire: one click, one piece, a few seconds.
  function cook(events) {
    if (state.inv.meat <= 0) return false;
    if (!world.litFireNear(state.x, state.y, 130)) return false;
    state.inv.meat -= 1;
    state.inv.cooked += 1;
    events.push(EVENT_EAT);
    return true;
  }

  function hurt(amount, events) {
    if (state.dead) return;
    state.hp -= amount;
    events.push(EVENT_HURT);
    if (state.hp <= 0) {
      state.hp = 0;
      state.dead = true;
      events.push(EVENT_DEAD);
    }
  }

  return { state, update, tryGather, eat, cook, hurt, canAfford, pay };
}
