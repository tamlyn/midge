import { tunes } from './audio/tunes'
import type { Level } from './level'

// In most levels the main floor's top is y = 0, Midge is 1.2 m tall and the
// spawn is the centre of Midge's torso. Steps up to 0.4 m can be walked;
// anything taller needs a throw, a tilt or a quick pan. Pits are bottomless.

// Plays before the title screen on a first visit.
export const intro: Level = {
  name: 'The cave',
  tune: tunes.cave,
  hint: 'Drag the ground. Midge walks towards the middle of the screen.',
  rule: 'cave',
  caveMouth: 34,
  spawn: { x: 0, y: 0.9 },
  flags: [{ x: 50, y: 0.6 }],
  blocks: [
    { x: -7, y: -6, w: 1, h: 13 },
    { x: -6, y: -6, w: 12, h: 6 },
    { x: 6, y: -6, w: 4, h: 6.3 },
    { x: 10, y: -6, w: 5, h: 6.6 },
    { x: 15, y: -6, w: 5, h: 6.6, rise: -0.6 },
    { x: 20, y: -6, w: 6, h: 6 },
    { x: 26, y: -6, w: 3, h: 5.65 },
    { x: 29, y: -6, w: 8, h: 6 },
    { x: -7, y: 3.4, w: 41, h: 4 },
    { x: 8, y: 2.6, w: 0.8, h: 1 },
    { x: 18, y: 2.8, w: 1, h: 1 },
    { x: 30, y: 2.7, w: 0.7, h: 1 },
    { x: 37, y: -6, w: 6, h: 6, rise: 0.6 },
    { x: 43, y: -6, w: 10, h: 6.6 },
    { x: 53, y: -6, w: 1, h: 11 },
  ],
}

export const levels: Level[] = [
  {
    name: 'Follow Midge',
    tune: tunes.followMidge,
    hint: 'Drag the flag to Midge’s feet. She finishes once she stands still beside it.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 24, y: 0.4 }],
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
    // Without vertical pans, a throw is the only way up.
    name: 'Up you go',
    ignores: ['verticalPan'],
    tune: tunes.upYouGo,
    hint: 'Here you can only drag sideways. Flick the phone upwards (or press space) to throw Midge onto the ledges.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 29, y: 1 }],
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
    // Midge falls in mid-air relative to the screen, so the player drags the
    // far side under Midge.
    name: 'Mind the gap',
    tune: tunes.mindTheGap,
    hint: 'Off an edge, Midge hangs in the screen’s air for a moment. Drag the far side under her.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 36, y: -2 }],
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
    // The ice slopes are steeper than ice can grip, so on a level phone Midge
    // slides back down the first and off the end of the second. Tilting the
    // phone to level each slope out is the only way to walk on it.
    name: 'Slippery',
    tune: tunes.slippery,
    hint: 'Midge can’t grip a slope of ice. Tilt the phone to level it out (← → on a keyboard).',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 26, y: 0 }],
    blocks: [
      { x: -6, y: -1, w: 1, h: 6 },
      { x: -5, y: -1, w: 9, h: 1 },
      { x: 4, y: -1, w: 5, h: 1, rise: 1.5, surface: 'ice' },
      { x: 9, y: -1, w: 3, h: 2.5 },
      { x: 12, y: -1, w: 5, h: 2.5, rise: -1.5, surface: 'ice' },
      { x: 19, y: -1, w: 12, h: 1 },
      { x: 31, y: -1, w: 1, h: 6 },
    ],
  },
  {
    // Turning the phone on its side makes the shaft's wall a floor.
    name: 'Shaft',
    tune: tunes.shaft,
    hint: 'Turn the phone on its side so the shaft’s wall becomes the floor.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 22, y: 11 }],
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
    tune: tunes.upsideDown,
    hint: 'Turn the phone upside down to walk on the ceiling, then back again to drop down.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 28, y: 0 }],
    blocks: [
      { x: -6, y: -1, w: 1, h: 5 },
      { x: -5, y: -1, w: 12, h: 1 },
      { x: -6, y: 3, w: 30, h: 1 },
      { x: 21, y: -1, w: 10, h: 1 },
      { x: 31, y: -1, w: 1, h: 6 },
    ],
  },
  {
    // The cloud lives in the screen's frame, like Midge, so only roofs in the
    // level can keep the rain off her.
    name: 'Her own weather',
    sky: 'storm',
    tune: tunes.herOwnWeather,
    hint: 'The cloud keeps up with Midge however you pan. Keep a roof over her: soaked through, she sits down and won’t go on.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 66, y: -0.6 }],
    cloud: { y: 3, width: 3.2, speed: 1 },
    blocks: [
      { x: -8, y: -1, w: 1, h: 6 },
      { x: -7, y: -1, w: 26, h: 1 },
      { x: 19, y: -1, w: 10, h: 1.4 },
      { x: 29, y: -1, w: 14, h: 1 },
      { x: 43, y: -1, w: 6, h: 1, rise: -0.6 },
      { x: 49, y: -1.6, w: 20, h: 1 },
      { x: 69, y: -1.6, w: 1, h: 6 },
      { x: -7, y: 2.3, w: 13, h: 0.3 },
      { x: 9, y: 2.3, w: 7, h: 0.3 },
      { x: 20, y: 2.7, w: 4, h: 0.3 },
      { x: 28, y: 2.3, w: 12, h: 0.3 },
      { x: 44, y: 1.8, w: 3, h: 0.3 },
      { x: 51, y: 1.7, w: 4, h: 0.3 },
      { x: 59, y: 1.7, w: 10, h: 0.3 },
    ],
  },
  {
    name: 'Grand tour',
    tune: tunes.grandTour,
    hint: 'Everything so far, in one go.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 47, y: 11 }],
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
    // Fleeing the centre is unstable: to drive Midge one way the screen has
    // to stay behind her, and to turn her it has to get past her. The path
    // zigzags down, so she has to be turned twice, and the last gap needs
    // the far side dragging under her as she flies off the edge.
    name: 'Contrary',
    sky: 'dusk',
    tune: tunes.contrary,
    hint: 'Here Midge runs away from the middle of the screen. Keep the middle behind her to drive her on, and get it past her to turn her round.',
    rule: 'flee',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 28, y: -5 }],
    blocks: [
      { x: -5, y: -1, w: 1, h: 6 },
      { x: -4, y: -1, w: 10, h: 1 },
      { x: 6, y: -1, w: 16, h: 1.4 },
      // Back left underneath, to drop off the far end.
      { x: 10, y: -3.5, w: 14, h: 1 },
      { x: 24, y: -3.5, w: 1, h: 4.5 },
      // Then right again across ice and a last gap.
      { x: 2, y: -6, w: 1, h: 5 },
      { x: 3, y: -6, w: 9, h: 1 },
      { x: 12, y: -6, w: 5, h: 1, surface: 'ice' },
      { x: 19, y: -6, w: 11.5, h: 1 },
      { x: 30.5, y: -6, w: 1, h: 6 },
    ],
  },
  {
    // Lodestone recesses have their own down. The first turns the ceiling
    // into a floor over a pit; the others let Midge walk up cliff faces and
    // fall sideways across a chasm.
    name: 'Lodestones',
    tune: tunes.lodestones,
    hint: 'Inside a lodestone recess, down is towards the lodestone. Walk her in, then pan to walk her along it.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 56, y: 4 }],
    zones: [
      { x: 8.5, y: 0.6, w: 13, h: 2.6, down: { x: 0, y: 1 } },
      { x: 27.5, y: 0, w: 3.6, h: 6, down: { x: 1, y: 0 } },
      { x: 40, y: -6, w: 7, h: 11.4, down: { x: 1, y: 0 } },
    ],
    blocks: [
      { x: -6, y: -1, w: 1, h: 6 },
      { x: -5, y: -1, w: 15, h: 1 },
      { x: 7, y: 3.2, w: 16, h: 1, surface: 'lodestone' },
      { x: 20, y: -1, w: 10, h: 1 },
      { x: 30, y: -1, w: 10, h: 6, surface: 'lodestone' },
      { x: 47, y: -8, w: 14, h: 12, surface: 'lodestone' },
      { x: 61, y: -8, w: 1, h: 16 },
    ],
  },
  {
    // Each sun-stone pulls Midge towards its centre within its field, so she
    // can walk all the way round one. Getting to the next takes a throw.
    name: 'Little worlds',
    sky: 'cosmos',
    tune: tunes.littleWorlds,
    hint: 'Near a sun-stone, down points at its centre. Throw Midge (flick, or space) and bring the next stone under her.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 42, y: 5 }],
    discs: [
      { x: 0, y: -3, r: 3, field: 6.5 },
      { x: 11, y: -1, r: 2, field: 5 },
      { x: 20, y: 3, r: 2.5, field: 5.5 },
      { x: 30, y: 0, r: 1.5, field: 4.5 },
      { x: 42, y: 2, r: 3, field: 7 },
    ],
    blocks: [],
  },
  {
    // In free fall Midge shares the lift's frame, so panning only moves the
    // view. Only bumping the phone can move her.
    name: 'Weightless',
    sky: 'lift',
    tune: tunes.weightless,
    hint: 'Weightless, Midge ignores panning, which only moves your view. Bump the phone and she drifts the other way (aim with ← →, bump with space).',
    rule: 'freefall',
    spawn: { x: 0, y: -3 },
    flags: [{ x: 32, y: -4 }],
    blocks: [
      { x: -6, y: -5, w: 42, h: 1 },
      { x: -6, y: 4, w: 42, h: 1 },
      { x: -6, y: -5, w: 1, h: 10 },
      { x: 35, y: -5, w: 1, h: 10 },
      { x: 6, y: -4, w: 0.6, h: 5.5 },
      { x: 13, y: -1.5, w: 0.6, h: 5.5 },
      { x: 20, y: -4, w: 0.6, h: 5.5 },
      { x: 25, y: -1, w: 4, h: 2 },
    ],
  },
  {
    name: 'The look',
    tune: tunes.theLook,
    hint: 'While a watcher sees her, Midge goes limp. Wait for its gaze to pass, or carry her through on ice.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 56, y: 0 }],
    watchers: [
      { x: 14, y: 3.8, facing: -100, sweep: 40, period: 5, range: 9, spread: 12 },
      { x: 27, y: 3.4, facing: -90, sweep: 0, period: 1, range: 6, spread: 26 },
      { x: 37, y: 3.8, facing: -90, sweep: 55, period: 3.5, range: 8, spread: 10 },
      { x: 50, y: 4, facing: -90, sweep: 45, period: 4, range: 7, spread: 8 },
    ],
    blocks: [
      { x: -6, y: -1, w: 1, h: 6 },
      { x: -5, y: -1, w: 13, h: 1 },
      { x: 8, y: -1, w: 6, h: 1, rise: -0.8 },
      { x: 14, y: -1.8, w: 9, h: 1 },
      { x: 23, y: -1.8, w: 9, h: 1, surface: 'ice' },
      { x: 32, y: -1.8, w: 3, h: 1 },
      { x: 38.5, y: -1.8, w: 5, h: 1 },
      { x: 43.5, y: -1.8, w: 2, h: 1.4 },
      { x: 45.5, y: -1, w: 13, h: 1, surface: 'ice' },
      { x: 58.5, y: -1, w: 1, h: 6 },
    ],
  },
  {
    name: 'In the dark',
    sky: 'night',
    tune: tunes.inTheDark,
    hint: 'In the dark you see only what Midge touches. She won’t walk off an edge she can feel; a throw lets her hands find the walls.',
    rule: 'dark',
    cautious: true,
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 53, y: 0 }],
    blocks: [
      { x: -7, y: -1, w: 1, h: 6 },
      { x: -6, y: -1, w: 10, h: 1 },
      { x: 4, y: -1, w: 4, h: 1.35 },
      { x: 8, y: -1, w: 5, h: 1 },
      { x: 13, y: -1.8, w: 3, h: 1 },
      { x: 16, y: -1.8, w: 1, h: 1.4 },
      { x: 17, y: -1, w: 6, h: 1 },
      { x: 23, y: -1, w: 5, h: 1, surface: 'ice' },
      { x: 28, y: -1, w: 10, h: 2 },
      { x: 23, y: 2.7, w: 11, h: 1 },
      { x: 41, y: -1, w: 6, h: 2 },
      { x: 47, y: -1, w: 8, h: 1 },
      { x: 55, y: -1, w: 1, h: 6 },
    ],
  },
  {
    // On an echo Midge is fixed to the screen, so the level can be panned any
    // distance under her while it lasts. The gaps are too wide to cross any
    // other way. Anything standing up in a gap would knock her off, so the
    // pan has to thread the level past her: down to take a pillar under her
    // feet, up to take a hanging wall over her head.
    name: 'Echoes',
    tune: tunes.echoes,
    hint: 'Rest Midge on mint stone. While its echo lasts she stays put on the screen, so pan the next bank under her, steering anything in the way above or below her.',
    rule: 'memory',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 46, y: 0 }],
    blocks: [
      { x: -6, y: -2, w: 1, h: 7 },
      { x: -5, y: -2, w: 5.8, h: 2 },
      { x: 0.8, y: -2, w: 2, h: 2, surface: 'memory' },
      { x: 13, y: -2, w: 3, h: 2 },
      { x: 16, y: -2, w: 2, h: 2, surface: 'memory' },
      // A pillar in the second gap, standing a little above the banks.
      { x: 22, y: -14, w: 1, h: 15 },
      { x: 29, y: -2, w: 2, h: 2 },
      { x: 31, y: -2, w: 2, h: 2, surface: 'memory' },
      // A wall hanging into the third gap.
      { x: 37, y: 0.3, w: 1, h: 12 },
      { x: 43, y: -2, w: 6, h: 2 },
      { x: 49, y: -2, w: 1, h: 7 },
    ],
  },
  {
    // Each moving part's track is keyed by where the screen centre is, so
    // panning moves the level through time. Midge won't walk off an edge,
    // and can't be thrown, so she has to be where a part lets her by at the
    // moment the screen is where it lets her by.
    name: 'Clockwork',
    tune: tunes.clockwork,
    hint: 'Here, the further along you pan, the later it is. Midge won’t walk off an edge.',
    rule: 'time',
    cautious: true,
    ignores: ['verticalPan', 'flick', 'tilt'],
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 39, y: 2 }],
    movers: [
      // A gate that's open only while the screen is a little way past it.
      { block: { x: 0, y: 0, w: 0.5, h: 3.2 }, track: [{ t: 9, x: 5, y: 0 }, { t: 10, x: 5, y: 3.4 }, { t: 13, x: 5, y: 3.4 }, { t: 14, x: 5, y: 0 }] },
      // A ferry that crosses the pit more slowly than the screen.
      { block: { x: 0, y: -0.3, w: 3, h: 0.3 }, track: [{ t: 16, x: 14, y: 0 }, { t: 22, x: 16, y: 0 }] },
      // A pillar that rises across the path if the screen gets too far ahead.
      { block: { x: 0, y: -1.6, w: 1.2, h: 1.6 }, track: [{ t: 26, x: 24, y: 0 }, { t: 26.6, x: 24, y: 1.6 }] },
      // A lift up to the last ledge.
      { block: { x: 0, y: -0.3, w: 2, h: 0.3 }, track: [{ t: 33, x: 28, y: 0 }, { t: 35, x: 28, y: 2 }] },
    ],
    blocks: [
      { x: -6, y: -1, w: 1, h: 6 },
      { x: -5, y: -1, w: 19, h: 1 },
      { x: 19, y: -1, w: 9, h: 1 },
      { x: 30, y: -1, w: 12, h: 3 },
      { x: 42, y: -1, w: 1, h: 9 },
    ],
  },
  {
    // The ferry's track repeats every 8 m of panning, so it swings to and
    // fro as the screen moves.
    name: 'Pendulum',
    tune: tunes.clockwork,
    hint: 'The ferry swings to and fro as you pan. Midge won’t step off an edge, so let her wait for it.',
    rule: 'time',
    cautious: true,
    ignores: ['verticalPan', 'flick', 'tilt'],
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 30, y: -3 }],
    movers: [
      {
        block: { x: 0, y: -0.3, w: 3, h: 0.3 },
        track: [{ t: 0, x: 6, y: 0 }, { t: 1, x: 6, y: 0 }, { t: 4.5, x: 9, y: 0 }, { t: 6, x: 9, y: 0 }, { t: 8, x: 6, y: 0 }],
        period: 8,
      },
      // A gate open only while the screen is 2–3 m past it.
      { block: { x: 0, y: 0, w: 0.5, h: 3.2 }, track: [{ t: 17.5, x: 16, y: 0 }, { t: 18, x: 16, y: 3.4 }, { t: 19, x: 16, y: 3.4 }, { t: 19.5, x: 16, y: 0 }] },
      // A lift down to a floor too far below to hop to.
      { block: { x: 0, y: -0.3, w: 2, h: 0.3 }, track: [{ t: 22, x: 20, y: 0 }, { t: 24, x: 20, y: -3 }] },
    ],
    blocks: [
      { x: -6, y: -1, w: 1, h: 6 },
      { x: -5, y: -1, w: 11, h: 1 },
      { x: 12, y: -1, w: 8, h: 1 },
      { x: 22, y: -4, w: 10, h: 1 },
      { x: 32, y: -4, w: 1, h: 9 },
    ],
  },
  {
    // Losing Midge off the screen leaves a stone where she last stood. Every
    // riser is 0.8 m, twice what she can step, so each needs one stone at its
    // foot: one for the first climb, three for the terraces.
    name: 'Stepping stones',
    tune: tunes.steppingStones,
    hint: 'When an attempt ends, Midge stays behind as a stone. Walk her to the foot of a step and pan her off the screen to leave one to climb on. No jumping here.',
    rule: 'recurrence',
    ignores: ['verticalPan', 'flick', 'tilt'],
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 27, y: 3.2 }],
    blocks: [
      { x: -7, y: -1, w: 1, h: 7 },
      { x: -6, y: -1, w: 16, h: 1 },
      { x: 10, y: -1, w: 6, h: 1.8 },
      { x: 16, y: -1, w: 2, h: 2.6 },
      { x: 18, y: -1, w: 2, h: 3.4 },
      { x: 20, y: -1, w: 10, h: 4.2 },
      { x: 30, y: -1, w: 1, h: 10 },
    ],
  },
  {
    name: 'Two of her',
    tune: tunes.twoOfHer,
    hint: 'The pad makes a second Midge at the far arch. Both walk towards the middle of the screen. Get each to a flag of her own.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 46, y: 0 }, { x: 40.2, y: 3 }],
    transporter: { pad: { x: 3, y: 0 }, receiver: { x: 9, y: 3 } },
    blocks: [
      { x: -7, y: -1, w: 1, h: 6 },
      { x: -6, y: -1, w: 26, h: 1 },
      { x: 23, y: -1, w: 7, h: 1 },
      { x: 33, y: -1, w: 16, h: 1 },
      { x: 49, y: -1, w: 1, h: 6 },
      { x: -2.5, y: 2.7, w: 0.5, h: 1.5 },
      { x: -2, y: 2.7, w: 20, h: 0.3 },
      { x: 21, y: 2.7, w: 10, h: 0.3 },
      { x: 34, y: 2.7, w: 7, h: 0.3 },
      { x: 41, y: 2.7, w: 0.5, h: 2 },
    ],
  },
  {
    name: 'Bells',
    tune: tunes.bells,
    hint: 'Touch a bell and Midge follows it, not the screen, while it rings. Ride each ferry’s bell across, and choose when to touch it.',
    spawn: { x: 0, y: 0.9 },
    flags: [{ x: 47, y: 6 }],
    movers: [
      {
        block: { x: 0, y: -0.3, w: 3, h: 0.3 },
        track: [{ t: 0, x: 8, y: 0 }, { t: 3, x: 8, y: 0 }, { t: 8, x: 21, y: 0 }, { t: 11, x: 21, y: 0 }, { t: 16, x: 8, y: 0 }],
        period: 16,
      },
      {
        block: { x: 0, y: -0.3, w: 3, h: 0.3 },
        track: [{ t: 0, x: 30, y: 0 }, { t: 3, x: 30, y: 0 }, { t: 8, x: 36, y: 6 }, { t: 11, x: 36, y: 6 }, { t: 16, x: 30, y: 0 }],
        period: 16,
      },
    ],
    bells: [
      { x: 1.5, y: 0.45, on: 0, ring: 6 },
      { x: 1.5, y: 0.45, on: 1, ring: 6 },
    ],
    blocks: [
      { x: -6, y: -1, w: 1, h: 6 },
      { x: -5, y: -1, w: 13, h: 1 },
      { x: 24, y: -1, w: 6, h: 1 },
      { x: 39, y: 5, w: 11, h: 1 },
      { x: 50, y: 5, w: 1, h: 5 },
    ],
  },
]
