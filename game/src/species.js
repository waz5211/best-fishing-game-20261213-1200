// Emberfin Cove data: the fish of the cove, the baits, the spots and the gear.
// Every name, colour and price here is original to this game.

// rarity 1 (common) .. 5 (legendary). zones: 0 near, 1 mid, 2 far.
// phases: 0 dawn, 1 day, 2 dusk. fight: how hard it pulls while reeling.
export const SPECIES = [
  { id: 'pebble-minnow', name: 'Pebble Minnow', rarity: 1, spots: [0, 1], zones: [0, 1], phases: [0, 1, 2],
    minKg: 0.1, maxKg: 0.5, coinsPerKg: 14, fight: 0.55, pattern: 'plain',
    body: '#b8c9c2', belly: '#eef3ec', fin: '#7fa39a', stripe: '#8fb0a4',
    blurb: 'A thumb-sized silver flicker that lives between the dock posts.' },
  { id: 'sunperch', name: 'Sunperch', rarity: 1, spots: [0, 1], zones: [0, 1, 2], phases: [0, 1],
    minKg: 0.3, maxKg: 1.4, coinsPerKg: 18, fight: 0.8, pattern: 'bars',
    body: '#f2a541', belly: '#ffe3ae', fin: '#d96f32', stripe: '#b34a24',
    blurb: 'Orange as a dropped apricot, and just as eager to be noticed.' },
  { id: 'reed-darter', name: 'Reed Darter', rarity: 2, spots: [1], zones: [0, 1], phases: [0, 1, 2],
    minKg: 0.2, maxKg: 0.9, coinsPerKg: 30, fight: 0.95, pattern: 'stripe',
    body: '#5da85f', belly: '#dff0c8', fin: '#2f7a4d', stripe: '#e8f7a0',
    blurb: 'It threads the reedbed like a green needle through cloth.' },
  { id: 'mudwhisker', name: 'Mudwhisker', rarity: 2, spots: [0, 2], zones: [1, 2], phases: [0, 2],
    minKg: 0.8, maxKg: 4.2, coinsPerKg: 22, fight: 1.15, pattern: 'whiskers',
    body: '#6b5a72', belly: '#cbb8c9', fin: '#4a3d55', stripe: '#57455f',
    blurb: 'A patient bottom-dweller that tastes the whole cove through its whiskers.' },
  { id: 'silver-rudd', name: 'Silver Rudd', rarity: 2, spots: [0, 1, 2], zones: [1, 2], phases: [1],
    minKg: 0.4, maxKg: 1.8, coinsPerKg: 28, fight: 1.0, pattern: 'plain',
    body: '#cfd8dc', belly: '#ffffff', fin: '#e2574c', stripe: '#9fb4bc',
    blurb: 'Scales like poured mercury, fins like a signal flag.' },
  { id: 'velvet-carp', name: 'Velvet Carp', rarity: 3, spots: [1, 2], zones: [1, 2], phases: [0, 1, 2],
    minKg: 1.5, maxKg: 7.5, coinsPerKg: 26, fight: 1.35, pattern: 'scales',
    body: '#c98a4b', belly: '#f4d9ae', fin: '#96602c', stripe: '#a9763c',
    blurb: 'Old, broad and unhurried. It has seen every bait you own.' },
  { id: 'bramble-pike', name: 'Bramble Pike', rarity: 3, spots: [1, 2], zones: [0, 1, 2], phases: [0, 1],
    minKg: 1.2, maxKg: 6.0, coinsPerKg: 34, fight: 1.55, pattern: 'spots',
    body: '#4e7a52', belly: '#e6efc9', fin: '#33573a', stripe: '#d9e8a8',
    blurb: 'A long green ambush with a grin full of punctuation.' },
  { id: 'moon-trout', name: 'Moon Trout', rarity: 3, spots: [2], zones: [1, 2], phases: [2],
    minKg: 0.6, maxKg: 3.0, coinsPerKg: 52, fight: 1.45, pattern: 'spots',
    body: '#7d8fc9', belly: '#e8ecff', fin: '#54649e', stripe: '#f4f0c0',
    blurb: 'It rises only when the first stars prick through the dusk.' },
  { id: 'lantern-koi', name: 'Lantern Koi', rarity: 4, spots: [1], zones: [0, 1], phases: [2],
    minKg: 0.9, maxKg: 4.5, coinsPerKg: 70, fight: 1.3, pattern: 'patch',
    body: '#f6ead2', belly: '#fffaf0', fin: '#e8873a', stripe: '#d9532b',
    blurb: 'Cream and ember patches that seem to glow against dark water.' },
  { id: 'storm-eel', name: 'Storm Eel', rarity: 4, spots: [2], zones: [2], phases: [0, 2],
    minKg: 1.0, maxKg: 5.5, coinsPerKg: 64, fight: 1.8, pattern: 'eel',
    body: '#3d5a73', belly: '#a9c6d4', fin: '#27404f', stripe: '#9fd8e8',
    blurb: 'It arrives with the weather and leaves like a rumour.' },
  { id: 'gilded-sturgeon', name: 'Gilded Sturgeon', rarity: 5, spots: [2], zones: [2], phases: [1, 2],
    minKg: 4.0, maxKg: 18.0, coinsPerKg: 58, fight: 2.1, pattern: 'armor',
    body: '#a8894f', belly: '#e8d9ae', fin: '#7a6234', stripe: '#f2d98a',
    blurb: 'Armoured in old coin-gold. The dock goes quiet when it surfaces.' },
  { id: 'emberfin', name: 'The Emberfin', rarity: 5, spots: [0, 1, 2], zones: [1, 2], phases: [2],
    minKg: 2.0, maxKg: 9.0, coinsPerKg: 110, fight: 2.0, pattern: 'ember',
    body: '#e85d2a', belly: '#ffd9a0', fin: '#b02a1e', stripe: '#ffe98a',
    blurb: 'The cove is named for the coal-bright fin seen at last light. Few have held it.' },
];

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['', '#b9c9c2', '#7fd08a', '#5fb6e8', '#c792ff', '#ffb340'];

export const SPOTS = [
  { name: 'The Shallows', key: '1', note: 'Warm, bright, forgiving. Small fish, quick bites.', biteSpeed: 1.15, rarityBoost: 0 },
  { name: 'The Reedbed', key: '2', note: 'Green shadows. Darters, pike and the Lantern Koi at dusk.', biteSpeed: 1.0, rarityBoost: 0.35 },
  { name: 'Deep Channel', key: '3', note: 'Cold and dark. Slow bites, heavy fish, real danger.', biteSpeed: 0.8, rarityBoost: 0.8 },
];

export const BAITS = [
  { id: 'worm', name: 'Dock Worm', price: 0, note: 'Free forever. Honest, wriggly, ordinary.', rarityBoost: 0, biteSpeed: 1.0, color: '#e88ca0' },
  { id: 'grub', name: 'Glow Grub', price: 6, note: 'Shines faintly. Rare fish notice it first.', rarityBoost: 0.7, biteSpeed: 1.05, color: '#b8f26d' },
  { id: 'minnow', name: 'Silver Minnow', price: 9, note: 'Predators cannot leave it alone. Faster bites.', rarityBoost: 0.35, biteSpeed: 1.35, color: '#dfe9ee' },
  { id: 'ember', name: 'Ember Lure', price: 16, note: 'A coal on a hook. Dusk legends rise for it.', rarityBoost: 1.3, biteSpeed: 0.95, color: '#ff7a33' },
];

export const UPGRADES = [
  { id: 'rod', name: 'Cedar Rod', max: 3, prices: [40, 90, 180],
    note: 'Reels faster and tires fish sooner.', effect: (lvl) => `Reel speed +${lvl * 18}%` },
  { id: 'line', name: 'Braided Line', max: 3, prices: [35, 80, 160],
    note: 'A higher snap point for surges.', effect: (lvl) => `Snap point +${lvl * 12}` },
  { id: 'lantern', name: 'Harbour Lantern', max: 2, prices: [55, 130],
    note: 'Dusk fish gather in its light.', effect: (lvl) => `Dusk rarity +${lvl * 50}%` },
  { id: 'creel', name: 'Woven Creel', max: 2, prices: [30, 75],
    note: 'Fish arrive fresher. Every catch is worth more.', effect: (lvl) => `Catch value +${lvl * 15}%` },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
