// Ember Isle — shared tuning. One place for every number the game balances on,
// so a tweak here retunes gathering, hunger, night and crafting together.
export const TILE = 32;
export const WORLD_W = 64;
export const WORLD_H = 64;

// A full day is 240 s: long enough to gather and build, short enough that night
// always feels close. Night is the dangerous third of the cycle.
export const DAY_LENGTH = 240;
export const NIGHT_START = 0.62; // fraction of the day when dusk begins
export const NIGHT_END = 0.92; // fraction when dawn breaks

export const PLAYER_SPEED = 150; // px per second on foot
export const PLAYER_SPRINT = 235;
export const PLAYER_RADIUS = 13;
export const PLAYER_REACH = 78; // how far a click can gather or strike

export const HP_MAX = 100;
export const HUNGER_MAX = 100;
export const STAMINA_MAX = 100;
export const HUNGER_DRAIN = 100 / 210; // empty stomach in ~3.5 min of play
export const HUNGER_SPRINT_MULT = 1.8;
export const STARVE_DPS = 2.5; // HP lost per second on an empty stomach
export const HEAL_NEAR_FIRE = 1.2; // HP per second while fed and by a fire
export const HEAL_FED = 0.4; // HP per second while fed and safe

export const WOLF_HP = 30;
export const WOLF_SPEED = 118;
export const WOLF_DAMAGE = 9;
export const WOLF_SPAWN_NIGHT = 4; // wolves out on the first night
export const DEER_HP = 20;
export const DEER_SPEED = 132;

export const GATHER_TIME = 0.55; // seconds of work per swing
export const TREE_WOOD = 3;
export const ROCK_STONE = 2;
export const BUSH_BERRIES = 2;
export const FIBER_PER_BUSH = 1;

// Crafting recipes: every cost is paid from the same inventory the HUD shows.
export const RECIPES = {
  campfire: { wood: 5, stone: 3, name: 'Campfire', key: '1', blurb: 'Light, warmth, cooks meat' },
  torch: { wood: 2, fiber: 1, name: 'Torch', key: '2', blurb: 'Light that follows you' },
  spear: { wood: 3, stone: 2, name: 'Spear', key: '3', blurb: 'Longer reach, more damage' },
  wall: { wood: 4, name: 'Wooden wall', key: '4', blurb: 'Blocks wolves' },
};

export const EAT_BERRY = 26; // hunger restored by one berry
export const EAT_COOKED = 55; // hunger restored by cooked meat
export const EAT_RAW = 18; // raw meat is edible but risky
export const RAW_MEAT_HP = -6;

export const FIRE_LIGHT = 230; // px of light around a campfire at night
export const TORCH_LIGHT = 150;
export const WOLF_BITE_COOLDOWN = 1.1;

export const BEST_KEY = 'ember-isle-best-days';
export const STEP = 1 / 60;
