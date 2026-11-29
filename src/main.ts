import RAPIER from '@dimforge/rapier2d-compat'
import { Game } from './game'
import { MotionInput } from './input/motion'
import { PanInput } from './input/pan'
import { levels } from './levels'
import { TIME_PER_METRE } from './mechanics/time'
import { params } from './params'
import { render } from './render'
import { showTitleScreen } from './title'
import { createTuningPanel, loadParams } from './tuning'
import { View } from './view'

const STEP = 1 / 240
// How far behind the finger the world follows, in ms. Pointer events arrive in
// bursts, so some delay is needed to interpolate a smooth path.
const PAN_LATENCY = 20
const MAX_FRAME_TIME = 0.1
const PROGRESS_KEY = 'midge.level'

loadParams()
await RAPIER.init()

const canvas = document.getElementById('game') as HTMLCanvasElement
const view = new View(canvas)
const pan = new PanInput(canvas)
const motion = new MotionInput()
createTuningPanel()
canvas.addEventListener('contextmenu', (e) => e.preventDefault())

// `?level=3` jumps straight to a level for testing.
const requestedLevel = new URLSearchParams(location.search).get('level')
let levelIndex = validLevel(
  requestedLevel ? Number(requestedLevel) - 1 : Number(localStorage.getItem(PROGRESS_KEY)),
)
let game = new Game(levels[levelIndex], STEP)

const menuOpen = showTitleScreen(levels, () => levelIndex, play)

function validLevel(i: number) {
  return Number.isInteger(i) && i >= 0 && i < levels.length ? i : 0
}

function play(index: number) {
  levelIndex = index
  localStorage.setItem(PROGRESS_KEY, String(index))
  game.free()
  game = new Game(levels[index], STEP)
}

// Some levels remember how earlier attempts ended.
function restart() {
  const remains = game.level.rule === 'recurrence' ? game.nextRemains() : []
  game.free()
  game = new Game(levels[levelIndex], STEP, remains)
}

pan.onPress = () => {
  if (game.status === 'won') play((levelIndex + 1) % levels.length)
  else game.world.stop()
}
pan.onRelease = (velocity) => {
  const v = view.pixelsToMetres(velocity)
  // Vertical drags move through time on the block-universe level, and time
  // doesn't glide.
  if (game.level.rule === 'time') v.y = 0
  if (game.status === 'playing') game.world.release(v)
}

if (import.meta.env.DEV)
  Object.defineProperty(window, 'game', { get: () => ({ ...game, game, params, restart }) })

let accumulator = 0
let lastTime = performance.now()
let lastPanOffset = pan.offsetAt(lastTime)

function frame(now: number) {
  accumulator += Math.min((now - lastTime) / 1000, MAX_FRAME_TIME)
  lastTime = now

  let stepTime = now - accumulator * 1000
  while (accumulator >= STEP) {
    stepTime += STEP * 1000
    const panOffset = pan.offsetAt(stepTime - PAN_LATENCY)
    const delta = { x: panOffset.x - lastPanOffset.x, y: panOffset.y - lastPanOffset.y }
    lastPanOffset = panOffset
    if (menuOpen()) {
      accumulator -= STEP
      continue
    }
    if (game.status === 'playing') {
      const move = view.pixelsToMetres(delta)
      if (game.level.rule === 'time') {
        game.scrub(move.y * TIME_PER_METRE)
        move.y = 0
      }
      game.world.pan(move)
    }
    motion.update(STEP)
    game.step(STEP, view.halfExtents, motion.gravityDirection, motion.phoneAcceleration)
    accumulator -= STEP
  }
  if (game.status === 'lost') restart()

  render(view, game, levelIndex, levels.length)
  requestAnimationFrame(frame)
}

requestAnimationFrame(frame)
