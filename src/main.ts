import RAPIER from '@dimforge/rapier2d-compat'
import { Character } from './character'
import { PanInput } from './input/pan'
import { sandbox } from './level'
import { params } from './params'
import { render } from './render'
import { createTuningPanel, loadParams } from './tuning'
import { View } from './view'
import { World } from './world'

const STEP = 1 / 120
const MAX_FRAME_TIME = 0.1

loadParams()
await RAPIER.init()

const canvas = document.getElementById('game') as HTMLCanvasElement
const view = new View(canvas)
const pan = new PanInput(canvas)
createTuningPanel()

const physics = new RAPIER.World({ x: 0, y: -params.gravity })
physics.timestep = STEP

// The character starts at the screen centre, so the level is offset to put
// the spawn point there.
const world = new World(physics, sandbox, { x: -sandbox.spawn.x, y: -sandbox.spawn.y })
const character = new Character(physics, { x: 0, y: 0 })

pan.onPress = () => world.stop()
pan.onRelease = (velocity) => world.release(view.pixelsToMetres(velocity))

if (import.meta.env.DEV) Object.assign(window, { game: { physics, world, character, params } })

let accumulator = 0
let lastTime = performance.now()

function frame(now: number) {
  accumulator += Math.min((now - lastTime) / 1000, MAX_FRAME_TIME)
  lastTime = now

  world.pan(view.pixelsToMetres(pan.takeDelta()))

  while (accumulator >= STEP) {
    physics.gravity = { x: 0, y: -params.gravity }
    world.step(STEP)
    character.update(STEP, physics.gravity)
    physics.step()
    accumulator -= STEP
  }

  render(view, world, character)
  requestAnimationFrame(frame)
}

requestAnimationFrame(frame)
