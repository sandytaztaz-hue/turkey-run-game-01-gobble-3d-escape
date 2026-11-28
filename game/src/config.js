// Gobble Past Moonrise — configuration: the seven legs, the twelve upgrades,
// the refit sets and the twelve feats. All data, no drawing here.
export const W = 1280;
export const H = 720;
export const HUD_H = 56;
export const GROUND_Y = 596;

export const TITLE =
  'Gobble Past Moonrise — Seven Fences, One Pardon, and a Turkey Who Outruns Thanksgiving Into the Night';

export const LEGS = [
  {
    id: 0, name: 'Barnyard Breakout', short: 'Barnyard', time: 'golden',
    blurb: 'Run, jump, first corn, first knife.',
    length: 900, speed: 300, sky: ['#f7b733', '#e8833a', '#b4552d'],
    ground: '#8a5a2b', far: '#7a4a22',
    rushes: [{ at: 0.55, name: "HANK'S FIRST LUNGE", caller: 'Hank', line: 'Come back here, bird!' }],
  },
  {
    id: 1, name: 'Cornfield Maze', short: 'Cornfield', time: 'golden',
    blurb: 'Tall corn rows converge on the horizon.',
    length: 1050, speed: 320, sky: ['#f5a623', '#e07b2e', '#a34d24'],
    ground: '#7d5226', far: '#6b4420',
    rushes: [{ at: 0.5, name: 'CORNFIELD STAMPEDE', caller: 'Henrietta', line: 'The flock is running with you!' }],
  },
  {
    id: 2, name: 'Pumpkin Patch Dash', short: 'Pumpkin Patch', time: 'dusk',
    blurb: 'Moon rising, lanterns lit, rolling pumpkins.',
    length: 1150, speed: 340, sky: ['#e07b4a', '#8a4a6e', '#3d2b52'],
    ground: '#6e4a26', far: '#54371d',
    rushes: [{ at: 0.5, name: 'THE GREAT GRAVY FLOOD', caller: 'Gus', line: 'Gravy everywhere! Slide, Gobble, slide!' }],
  },
  {
    id: 3, name: 'The Old Barn', short: 'Old Barn', time: 'dusk',
    blurb: 'Two ovens, shelves, Marge stirring, knives in the air.',
    length: 1150, speed: 350, sky: ['#c96a3f', '#6e3f5e', '#2e2342'],
    ground: '#5f4122', far: '#4a3018',
    rushes: [
      { at: 0.35, name: 'FEED-TIME RUSH', caller: 'Marge', line: 'Dinner is served, turkey!' },
      { at: 0.7, name: "OVEN'S LAST CALL", caller: 'Marge', line: 'Into the oven, bird!' },
    ],
  },
  {
    id: 4, name: 'Orchard Sprint', short: 'Orchard', time: 'dusk',
    blurb: 'Apple trees, falling apples, ladders, hay bales.',
    length: 1200, speed: 360, sky: ['#d97a45', '#7a4568', '#33264a'],
    ground: '#6a4a24', far: '#4e3519',
    rushes: [{ at: 0.55, name: 'APPLE AVALANCHE', caller: 'Percy', line: 'Apples! Watch the sky, Gobble!' }],
  },
  {
    id: 5, name: 'Creek Crossing', short: 'Creek', time: 'night',
    blurb: 'Dark water, moon reflections, fireflies, Hank’s lantern.',
    length: 1250, speed: 370, sky: ['#1d2b52', '#141a38', '#0a0e24'],
    ground: '#3d2f1c', far: '#2a2113',
    rushes: [{ at: 0.5, name: 'THE MIDNIGHT HARVEST', caller: 'Hank', line: 'My lantern will find you, bird!' }],
  },
  {
    id: 6, name: 'Golden Gate', short: 'Golden Gate', time: 'night',
    blurb: 'The last fence under a huge moon. The whole flock stampedes.',
    length: 1300, speed: 390, sky: ['#232c5e', '#161b3c', '#0b0f26'],
    ground: '#43331d', far: '#2e2212',
    rushes: [{ at: 0.45, name: 'THE GOLDEN GATE STAMPEDE', caller: 'Henrietta', line: 'Every bird runs tonight! GO!' }],
  },
];

export const UPGRADES = [
  { id: 'boots', name: 'Wing Boots', cost: 30, icon: 'boot', effect: 'Jump higher and farther.' },
  { id: 'magnet', name: 'Corn Magnet', cost: 40, icon: 'magnet', effect: 'Corn drifts toward you.' },
  { id: 'pouch', name: 'Feather Pouch', cost: 35, icon: 'pouch', effect: 'One extra feather burst per leg.' },
  { id: 'horn', name: 'Gobble Horn', cost: 45, icon: 'horn', effect: 'Gobble stun lasts one second longer.' },
  { id: 'legs', name: 'Sturdy Legs', cost: 30, icon: 'legs', effect: 'Recover from a hit faster.' },
  { id: 'clover', name: 'Lucky Clover', cost: 25, icon: 'clover', effect: 'Corn is worth +2 points each.' },
  { id: 'quiet', name: 'Quiet Steps', cost: 35, icon: 'quiet', effect: 'Hank closes in more slowly.' },
  { id: 'scarf', name: 'Warm Scarf', cost: 20, icon: 'scarf', effect: 'Start each leg with a full heart bonus.' },
  { id: 'lantern', name: 'Moon Lantern', cost: 50, icon: 'lantern', effect: 'See clearly on night legs; Hank’s cone is shown.' },
  { id: 'cloak', name: 'Feather Cloak', cost: 55, icon: 'cloak', effect: 'One free hit per leg.' },
  { id: 'gpouch', name: 'Golden Pouch', cost: 50, icon: 'gpouch', effect: 'Golden combo timer lasts twice as long.' },
  { id: 'flask', name: 'Gravy Flask', cost: 40, icon: 'flask', effect: 'Start every leg with a gravy slide ready.' },
];

export const REFITS = [
  { id: 'barn1', name: 'Barn Plank', set: 'Barn Set', rarity: 'Common', effect: '+10% speed in the barn.' },
  { id: 'barn2', name: 'Oven Mitt', set: 'Barn Set', rarity: 'Rare', effect: 'Oven flames hurt half as much.' },
  { id: 'maple1', name: 'Maple Syrup', set: 'Maple Set', rarity: 'Common', effect: 'Corn heals the combo timer.' },
  { id: 'maple2', name: 'Maple Leaf', set: 'Maple Set', rarity: 'Rare', effect: 'One free reroll of the shop.' },
  { id: 'creek1', name: 'Creek Stone', set: 'Creek Set', rarity: 'Common', effect: 'Slide longer on wet ground.' },
  { id: 'creek2', name: 'River Reed', set: 'Creek Set', rarity: 'Rare', effect: 'Waffles ferries you twice as fast.' },
  { id: 'moon1', name: 'Moon Moth', set: 'Moonrise Set', rarity: 'Common', effect: 'Fireflies mark corn at night.' },
  { id: 'moon2', name: 'Moon Feather', set: 'Moonrise Set', rarity: 'Rare', effect: 'Pardon head start lasts 8 seconds.' },
];

export const FEATS = [
  { id: 'firstflight', name: 'First Flight', desc: 'Escape leg 1 without a hit.' },
  { id: 'cornking', name: 'Corn King', desc: '100 corn in one leg.' },
  { id: 'ghost', name: 'Ghost', desc: 'Never caught in Hank’s lantern cone on leg 6.' },
  { id: 'fulltable', name: 'Full Table', desc: 'Collect every golden corn in a leg.' },
  { id: 'pardonsaved', name: 'Pardon Saved', desc: 'Finish the run with the pardon unspent.' },
  { id: 'featherstorm', name: 'Feather Storm', desc: 'Use 10 bursts in one run.' },
  { id: 'gravyking', name: 'Gravy King', desc: 'Slide 500 metres total.' },
  { id: 'stunmaster', name: 'Stun Master', desc: 'Stun Hank 8 times.' },
  { id: 'nightowl', name: 'Night Owl', desc: 'Escape leg 7 at night without a hit.' },
  { id: 'flockfriend', name: 'Flock Friend', desc: 'All three helpers used in one run.' },
  { id: 'shopsmart', name: 'Shop Smart', desc: 'Buy 6 upgrades in one run.' },
  { id: 'golden', name: 'Golden Escape', desc: 'Finish with grade S.' },
];

export const SAVE_KEY = 'gobble-past-moonrise-save-v1';
export const HANK_START_GAP = 62;
