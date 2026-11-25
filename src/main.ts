import RAPIER from '@dimforge/rapier2d-compat'
import { Game } from './game'
import { MotionInput } from './input/motion'
import { PanInput } from './input/pan'
import { sandbox } from './level'
import { params } from './params'
import { render } from './render'
import { showStartScreen } from './start'
import { createTuningPanel, loadParams } from './tuning'
import { View } from './view'

const STEP = 1 / 240
// How far behind the finger the world follows, in ms. Pointer events arrive in
// bursts, so some delay is needed to interpolate a smooth path.
const PAN_LATENCY = 20
const MAX_FRAME_TIME = 0.1

loadParams()
await RAPIER.init()

const canvas = document.getElementById('game') as HTMLCanvasElement
const view = new View(canvas)
const pan = new PanInput(canvas)
const motion = new MotionInput()
createTuningPanel()
showStartScreen()
canvas.addEventListener('contextmenu', (e) => e.preventDefault())

let game = new Game(sandbox, STEP)

function restart() {
  game.free()
  game = new Game(sandbox, STEP)
}

pan.onPress = () => {
  if (game.status === 'won') restart()
  else game.world.stop()
}
pan.onRelease = (velocity) => {
  if (game.status === 'playing') game.world.release(view.pixelsToMetres(velocity))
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
    if (game.status === 'playing') game.world.pan(view.pixelsToMetres(delta))
    motion.update(STEP)
    game.step(STEP, view.halfExtents, motion.gravityDirection, motion.phoneAcceleration)
    accumulator -= STEP
  }
  if (game.status === 'lost') restart()

  render(view, game)
  requestAnimationFrame(frame)
}

requestAnimationFrame(frame)
