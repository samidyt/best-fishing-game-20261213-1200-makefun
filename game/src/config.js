// Stillwater Days — configuration: the lake's species, spots, gear and tuning.
// Everything the game balances on lives here so the other files stay small.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const WATER_Y = 430; // horizon line where the water starts

// Times of day the day moves through; each catch advances the clock.
export const DAY_PHASES = [
  { id: 'dawn', label: 'Dawn', start: '05:40', skyTop: '#2e3a5e', skyMid: '#e8a06a', skyLow: '#f7cf9a', sun: 0.25 },
  { id: 'morning', label: 'Morning', start: '08:10', skyTop: '#7fb2e0', skyMid: '#bcd9ee', skyLow: '#eef3d8', sun: 0.55 },
  { id: 'noon', label: 'Midday', start: '12:00', skyTop: '#5ea0d8', skyMid: '#a8d0ea', skyLow: '#e8f2d0', sun: 0.85 },
  { id: 'afternoon', label: 'Afternoon', start: '15:30', skyTop: '#6f9fd0', skyMid: '#c9d9e8', skyLow: '#f2e2b8', sun: 0.7 },
  { id: 'dusk', label: 'Dusk', start: '18:20', skyTop: '#3a2f5e', skyMid: '#c96a5e', skyLow: '#f2a56a', sun: 0.12 },
];

// Fishing spots. Depth and cover decide which species show up and how shy they are.
export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Bank', depth: 'shallow', cover: 'reeds',
    blurb: 'Warm shallows among the reeds. Small fish, quick bites.',
    biteDelay: [2.5, 6], shy: 0.25, bonus: ['minnow', 'perch', 'dace'],
  },
  {
    id: 'pier', name: 'Old Pier', depth: 'mid', cover: 'pilings',
    blurb: 'Shade under the old pier planks. Steady, honest fishing.',
    biteDelay: [4, 9], shy: 0.4, bonus: ['perch', 'trout', 'carp'],
  },
  {
    id: 'hollow', name: 'Deep Hollow', depth: 'deep', cover: 'drop-off',
    blurb: 'Cold dark water over the drop-off. Rare fish, long waits.',
    biteDelay: [7, 14], shy: 0.6, bonus: ['trout', 'carp', 'catfish'],
  },
];

// Species. weightKg is [min, max]; value is coins per kilo, before condition.
export const SPECIES = {
  minnow: {
    name: 'Glass Minnow', latin: 'tiny and quick', weightKg: [0.02, 0.09],
    valuePerKg: 40, fight: 0.3, color: '#cfe3d8', belly: '#f2f6ee',
    blurb: 'A flicker of silver. Barely a mouthful, but it counts.',
  },
  perch: {
    name: 'Mossback Perch', latin: 'striped and stubborn', weightKg: [0.2, 0.9],
    valuePerKg: 55, fight: 0.55, color: '#7fae4e', belly: '#e8e0a8',
    blurb: 'Green back, orange fins, and a temper out of proportion.',
  },
  dace: {
    name: 'Golden Dace', latin: 'a flash in the sun', weightKg: [0.15, 0.6],
    valuePerKg: 70, fight: 0.5, color: '#d8a83c', belly: '#f2e2b0',
    blurb: 'Catches the light as it turns. The lake\'s small gold.',
  },
  trout: {
    name: 'Silverfin Trout', latin: 'cold-water royalty', weightKg: [0.6, 2.4],
    valuePerKg: 110, fight: 0.8, color: '#8fa8b8', belly: '#e8eef0',
    blurb: 'Spots like freckles, a leap like a thrown stone.',
  },
  carp: {
    name: 'Ember Carp', latin: 'old and orange', weightKg: [1.2, 4.5],
    valuePerKg: 90, fight: 0.9, color: '#c96a2e', belly: '#e8c898',
    blurb: 'A slow, heavy pull. It has been down there for years.',
  },
  catfish: {
    name: 'Old Muddy', latin: 'the hollow\'s whiskered king', weightKg: [2.5, 9.0],
    valuePerKg: 130, fight: 1.0, color: '#5e5a52', belly: '#c8c0b0',
    blurb: 'Nobody has landed him twice. Whiskers like a story.',
  },
};

// Which species each phase favours (multiplier on appearance odds).
export const PHASE_FAVOURITES = {
  dawn: ['trout', 'dace'],
  morning: ['perch', 'minnow'],
  noon: ['minnow', 'perch'],
  afternoon: ['carp', 'dace'],
  dusk: ['catfish', 'trout'],
};

// Rods: power (cast distance), strength (tension ceiling), reel speed.
export const RODS = [
  { id: 'bamboo', name: 'Bamboo Pole', price: 0, power: 0.55, strength: 0.55, reel: 0.8, blurb: 'Grandad\'s pole. Short casts, gentle hands.' },
  { id: 'glass', name: 'Fibreglass Rod', price: 120, power: 0.75, strength: 0.75, reel: 1.0, blurb: 'A proper rod. Reaches the middle water.' },
  { id: 'carbon', name: 'Carbon Rod', price: 320, power: 1.0, strength: 1.0, reel: 1.3, blurb: 'Light as a reed, strong as a promise.' },
];

// Bait: how fast fish come, and which species it tempts.
export const BAITS = [
  { id: 'bread', name: 'Bread Crumb', price: 0, speed: 1.0, tempts: ['minnow', 'perch', 'dace'], blurb: 'Free, and the small ones love it.' },
  { id: 'worm', name: 'Dug Worm', price: 25, speed: 1.35, tempts: ['perch', 'trout', 'carp'], blurb: 'Wriggles. Everything notices a wriggle.' },
  { id: 'lure', name: 'Shiny Lure', price: 60, speed: 1.15, tempts: ['trout', 'carp', 'catfish'], blurb: 'Flashes like a dare. The big ones can\'t resist.' },
];

// Fight tuning.
export const FIGHT = {
  maxTension: 100,
  reelGain: 32, // distance closed per second while reeling (x rod.reel)
  slackGain: 12, // distance the fish regains per second while not reeling
  tensionReel: 26, // tension gained per second while reeling
  tensionRun: 20, // extra tension while the fish runs
  tensionRelief: 46, // tension lost per second while slack
  escapeDistance: 260, // if the fish gets this far, it is gone
  hookDistance: 26, // close enough to land it
};

// A day lasts this many catches before dusk closes it.
export const DAY_CATCH_LIMIT = 8;
export const START_COINS = 40;
