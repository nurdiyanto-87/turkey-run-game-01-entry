// Turkey Run: Great Escape — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of scroll that make one metre of escape distance. */
export const PX_PER_METRE = 24;

/** How far the turkey may roam horizontally on screen. */
export const TURKEY = {
  xMin: 120,
  xMax: 920,
  startX: 300,
  width: 66,
  height: 58,
  slideHeight: 30,
  runAccel: 2600,
  runSpeed: 300,
  jumpVelocity: -1150,
  gravity: 2300,
  dashTime: 0.7,
  dashMultiplier: 1.6,
  staminaMax: 100,
  dashCost: 55,
  staminaRegen: 18,
};

export const LIVES = 3;

/** The farmer's gap behind the turkey, in metres. 0 means caught. */
export const FARMER = {
  startGap: 18,
  maxGap: 30,
  /** Base metres per second the farmer closes in, plus per-stage extra. */
  gainBase: 0.2,
  gainPerStage: 0.11,
  /** Extra gain while the farmer is sprinting after spotting the turkey. */
  sprintGain: 1.6,
  sprintTime: 2.2,
  /** Gap added when a dash carries the turkey away / a hide succeeds. */
  dashBonus: 1.8,
  hideBonus: 8,
  featherBonus: 3,
  /** Gap lost on a stumble. */
  stumbleLoss: 6,
  /** Below this gap the screen warns the farmer is right behind. */
  closeGap: 12,
};

/** Stage boundaries, in metres of escape distance. */
export const STAGES = [
  { name: 'The Farmyard', until: 500, scroll: 250, spawn: 1.15, knifeEvery: 0 },
  { name: 'The Barn', until: 1100, scroll: 300, spawn: 0.95, knifeEvery: 0 },
  { name: 'The Kitchen', until: 1700, scroll: 330, spawn: 0.8, knifeEvery: 6 },
];
export const ESCAPE_DISTANCE = 1700;

export const SPAWN = {
  /** Minimum scroll pixels between spawned obstacles. */
  minGapPx: 400,
  cornChance: 0.55,
  featherChance: 0.1,
  pieChance: 0.16,
  hideChance: 0.22,
};

export const SCORE = {
  corn: 10,
  pie: 25,
  feather: 50,
  hide: 25,
  perMetre: 1,
  escapeBonus: 500,
};

export const PALETTE = {
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyBot: '#e85d4a',
  sun: '#ffd97a',
  cloud: '#fff3e0',
  hillFar: '#b5651d',
  hillNear: '#8a4b2a',
  dirt: '#a9713f',
  dirtDark: '#8a5a30',
  grass: '#7da05c',
  barnWood: '#7c4a21',
  barnDark: '#5d3416',
  barnRoof: '#a63d2f',
  kitchenWall: '#f3e3c8',
  kitchenTile: '#e8d3ae',
  kitchenTileDark: '#d9bf92',
  ovenBody: '#3d3d4d',
  ovenFire: '#ff7b1c',
  ovenGlow: '#ffb347',
  tableWood: '#8a5a2b',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c96f2e', '#8a4b2a'],
  turkeyHead: '#e8e0d0',
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerShirt: '#4a7c59',
  farmerOveralls: '#3a5a8c',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b64a',
  farmerPants: '#2f4a6e',
  knife: '#d7dce3',
  knifeHandle: '#5d3416',
  corn: '#f2c94c',
  feather: '#ffd700',
  pie: '#c96f2e',
  panel: 'rgba(30, 18, 10, 0.78)',
  panelEdge: '#d9a441',
  text: '#fff6e8',
  muted: '#e8c9a0',
  danger: '#ff4d4d',
  good: '#7ddb6a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run-great-escape.best';
