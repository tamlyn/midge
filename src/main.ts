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

const STEP = 1 / 120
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

function frame(now: number) {
  accumulator += Math.min((now - lastTime) / 1000, MAX_FRAME_TIME)
  lastTime = now

  const delta = pan.takeDelta()
  if (game.status === 'playing') game.world.pan(view.pixelsToMetres(delta))

  while (accumulator >= STEP) {
    motion.update(STEP)
    game.step(STEP, view.halfExtents, motion.gravityDirection)
    accumulator -= STEP
  }
  if (game.status === 'lost') restart()

  render(view, game)
  requestAnimationFrame(frame)
}

requestAnimationFrame(frame)
