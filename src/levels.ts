import type { Level } from './level'

// Each level introduces one idea, then the last puts them together. In every
// level the main floor's top is y = 0, Midge is 1.2 m tall and the spawn is the
// centre of Midge's torso. Steps up to 0.4 m can be walked; anything taller
// needs a throw, a tilt or a quick pan.
export const levels: Level[] = [
  {
    name: 'Follow Midge',
    spawn: { x: 0, y: 0.9 },
    flag: { x: 24, y: 0.4 },
    blocks: [
      { x: -6, y: -1, w: 1, h: 6 },
      { x: -5, y: -1, w: 14, h: 1 },
      { x: 9, y: -1, w: 4, h: 1, rise: 0.8 },
      { x: 13, y: -1, w: 4, h: 1.8 },
      { x: 17, y: -1, w: 5, h: 1.8, rise: -0.4 },
      { x: 22, y: -1, w: 5, h: 1.4 },
      { x: 27, y: -1, w: 1, h: 6 },
    ],
  },
  {
    // Midge falls in mid-air relative to the screen, so the player drags the
    // far side under Midge.
    name: 'Mind the gap',
    spawn: { x: 0, y: 0.9 },
    flag: { x: 36, y: -2 },
    blocks: [
      { x: -6, y: -1, w: 1, h: 6 },
      { x: -5, y: -1, w: 13, h: 1 },
      { x: 10, y: -1, w: 8, h: 1 },
      { x: 21, y: -1, w: 4, h: 1 },
      { x: 29, y: -3, w: 10, h: 1 },
      { x: 39, y: -3, w: 1, h: 6 },
    ],
  },
  {
    name: 'Up you go',
    spawn: { x: 0, y: 0.9 },
    flag: { x: 29, y: 1 },
    blocks: [
      { x: -6, y: -1, w: 1, h: 6 },
      { x: -5, y: -1, w: 11, h: 1 },
      { x: 6, y: -1, w: 5, h: 2 },
      { x: 11, y: -1, w: 5, h: 3 },
      { x: 19, y: -1, w: 12, h: 2 },
      { x: 25, y: 1, w: 0.3, h: 1.2 },
      { x: 31, y: -1, w: 1, h: 7 },
    ],
  },
  {
    // Ice lets go at a slight tilt, so the phone has to be held level.
    name: 'Slippery',
    spawn: { x: 0, y: 0.9 },
    flag: { x: 28, y: 0 },
    blocks: [
      { x: -6, y: -1, w: 1, h: 6 },
      { x: -5, y: -1, w: 10, h: 1 },
      { x: 5, y: -1, w: 6, h: 1, surface: 'ice' },
      { x: 13, y: -1, w: 3, h: 1, surface: 'ice' },
      { x: 18, y: -0.6, w: 3, h: 1, surface: 'ice' },
      { x: 23, y: -1, w: 8, h: 1 },
      { x: 31, y: -1, w: 1, h: 6 },
    ],
  },
  {
    // Turning the phone on its side makes the shaft's wall a floor.
    name: 'Shaft',
    spawn: { x: 0, y: 0.9 },
    flag: { x: 22, y: 11 },
    blocks: [
      { x: -6, y: -1, w: 1, h: 9 },
      { x: -5, y: -1, w: 19, h: 1 },
      { x: 9, y: 3.2, w: 1, h: 11 },
      { x: 13, y: 0, w: 1, h: 11 },
      { x: 9, y: 14.2, w: 16, h: 1 },
      { x: 14, y: 10, w: 10, h: 1 },
      { x: 24, y: 10, w: 1, h: 4.2 },
    ],
  },
  {
    // The floor runs out but the ceiling doesn't: turn the phone upside down
    // to walk along it, then back again to drop onto the far side.
    name: 'Upside down',
    spawn: { x: 0, y: 0.9 },
    flag: { x: 28, y: 0 },
    blocks: [
      { x: -6, y: -1, w: 1, h: 5 },
      { x: -5, y: -1, w: 12, h: 1 },
      { x: -6, y: 3, w: 30, h: 1 },
      { x: 21, y: -1, w: 10, h: 1 },
      { x: 31, y: -1, w: 1, h: 6 },
    ],
  },
  {
    name: 'Grand tour',
    spawn: { x: 0, y: 0.9 },
    flag: { x: 47, y: 11 },
    blocks: [
      { x: -11, y: -1, w: 1, h: 9 },
      { x: -10, y: -1, w: 22, h: 1 },
      { x: 12, y: -1, w: 5, h: 1.4 },
      { x: 17, y: -1, w: 5, h: 1.8, surface: 'ice' },
      { x: 25, y: -1, w: 13, h: 1.8 },
      { x: 30, y: 0.8, w: 0.3, h: 1.4 },
      { x: 34, y: 3.2, w: 1, h: 11 },
      { x: 38, y: -1, w: 1, h: 12 },
      { x: 34, y: 14.2, w: 16, h: 1 },
      { x: 39, y: 10, w: 10, h: 1 },
    ],
  },
  {
    name: 'Eccentricity',
    rule: 'flee',
    spawn: { x: 0, y: 0.9 },
    flag: { x: 14, y: 0 },
    blocks: [
      { x: -4, y: -2, w: 7, h: 2 },
      { x: 3, y: -2, w: 4, h: 2, rise: 1 },
      { x: 7, y: -2, w: 2, h: 3 },
      { x: 9, y: -2, w: 4, h: 3, rise: -1 },
      { x: 13, y: -2, w: 4, h: 2 },
    ],
  },
  {
    name: 'Duration',
    rule: 'memory',
    spawn: { x: 0, y: 0.9 },
    flag: { x: 23, y: 0 },
    blocks: [
      { x: -5, y: -2, w: 5.8, h: 2 },
      { x: 0.8, y: -2, w: 2, h: 2, surface: 'memory' },
      { x: 9, y: -2, w: 2, h: 2 },
      { x: 11, y: -2, w: 2, h: 2, surface: 'memory' },
      { x: 21, y: -2, w: 5, h: 2 },
    ],
  },
]
