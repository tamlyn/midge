import RAPIER from '@dimforge/rapier2d-compat'
import { Score } from './audio/score'
import { audio } from './audio/voices'
import { Game } from './game'
import { MotionInput } from './input/motion'
import { PanInput } from './input/pan'
import { intro, levels } from './levels'
import { params } from './params'
import { render } from './render'
import { createMenus, type Choice } from './title'
import { createTuningPanel, loadParams } from './tuning'
import { View } from './view'

const STEP = 1 / 240
// How far behind the finger the world follows, in ms. Pointer events arrive in
// bursts, so some delay is needed to interpolate a smooth path.
const PAN_LATENCY = 20
const MAX_FRAME_TIME = 0.1
const PROGRESS_KEY = 'midge.level'
// Seconds after Midge reaches the flag outside the cave before the title shows.
const TITLE_AFTER_INTRO = 1.5

loadParams()
await RAPIER.init()

const canvas = document.getElementById('game') as HTMLCanvasElement
const view = new View(canvas)
const pan = new PanInput(canvas)
const motion = new MotionInput()
createTuningPanel()
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
addEventListener('pointerdown', () => audio.resume())
const score = new Score()

// `?level=3` jumps straight to a level for testing, and `?level=0` to the
// intro. A first visit starts with the intro.
const requestedLevel = new URLSearchParams(location.search).get('level')
const savedLevel = localStorage.getItem(PROGRESS_KEY)
let levelIndex: Choice = requestedLevel
  ? validLevel(Number(requestedLevel) - 1)
  : savedLevel === null ? null : validLevel(Number(savedLevel))
let game = new Game(levelOf(levelIndex), STEP)

const menus = createMenus(intro, levels, () => levelIndex, (c) => {
  if (c !== levelIndex || game.status === 'won') play(c)
})
if (levelIndex === null) menus.openStart()
else menus.openTitle(levelIndex)

function levelOf(c: Choice) {
  return c === null ? intro : levels[c]
}

function validLevel(i: number): Choice {
  if (i === -1) return null
  return Number.isInteger(i) && i >= 0 && i < levels.length ? i : 0
}

function play(c: Choice) {
  levelIndex = c
  if (c !== null) localStorage.setItem(PROGRESS_KEY, String(c))
  game.free()
  game = new Game(levelOf(c), STEP)
}

// Earlier attempts at the level are passed on, for levels that remember them.
function restart() {
  const remains = game.nextRemains()
  game.free()
  game = new Game(levelOf(levelIndex), STEP, remains)
}

pan.onPress = () => {
  if (game.status === 'won' && levelIndex !== null) play((levelIndex + 1) % levels.length)
  else game.world.stop()
}
pan.onRelease = (velocity) => {
  if (game.status === 'playing') game.world.release(view.pixelsToMeters(velocity))
}

if (import.meta.env.DEV)
  Object.defineProperty(window, 'game', { get: () => ({ ...game, game, params, restart }) })

let accumulator = 0
let lastTime = performance.now()
let lastPanOffset = pan.offsetAt(lastTime)

function frame(now: number) {
  const frameTime = Math.min((now - lastTime) / 1000, MAX_FRAME_TIME)
  accumulator += frameTime
  lastTime = now

  let stepTime = now - accumulator * 1000
  while (accumulator >= STEP) {
    stepTime += STEP * 1000
    const panOffset = pan.offsetAt(stepTime - PAN_LATENCY)
    const delta = { x: panOffset.x - lastPanOffset.x, y: panOffset.y - lastPanOffset.y }
    lastPanOffset = panOffset
    if (menus.isOpen()) {
      accumulator -= STEP
      continue
    }
    game.pan(view.pixelsToMeters(delta))
    motion.update(STEP)
    game.step(STEP, view.halfExtents, motion.gravityDirection, motion.phoneAcceleration)
    accumulator -= STEP
  }
  score.update(game, frameTime)
  if (game.status === 'lost') restart()
  if (levelIndex === null && game.status === 'won' && game.statusTime > TITLE_AFTER_INTRO && !menus.isOpen())
    menus.openTitle(0)

  render(view, game, levelIndex, levels.length)
  requestAnimationFrame(frame)
}

requestAnimationFrame(frame)
