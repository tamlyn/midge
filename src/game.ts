import RAPIER from '@dimforge/rapier2d-compat'
import { Character, RIDE_HEIGHT } from './character'
import type { Level, Vec } from './level'
import { params } from './params'
import { World } from './world'

// Generous enough to cover the torso and legs, so "off-screen" means the
// whole character is out of view.
const CHARACTER_EXTENT = 0.9
const FLAG_REACH = 0.8

export type Status = 'playing' | 'won' | 'lost'

// One attempt at a level. Restarting throws it away and makes a new one.
export class Game {
  readonly physics: RAPIER.World
  readonly world: World
  readonly character: Character
  status: Status = 'playing'
  private offscreenTime = 0

  constructor(level: Level, timestep: number) {
    this.physics = new RAPIER.World({ x: 0, y: -params.gravity })
    this.physics.timestep = timestep
    // The character starts at the screen centre, so the level is offset to put
    // the spawn point there.
    this.world = new World(this.physics, level, { x: -level.spawn.x, y: -level.spawn.y })
    this.character = new Character(this.physics, { x: 0, y: 0 })
  }

  // The world is fixed to the phone, so when the phone accelerates only the
  // character feels it, as an opposite push like a passenger in a braking car.
  step(dt: number, halfExtents: Vec, down: Vec, phoneAcceleration: Vec) {
    this.physics.gravity = { x: down.x * params.gravity, y: down.y * params.gravity }
    this.world.step(dt)
    this.character.update(dt, this.physics.gravity)
    this.character.push(dt, inertialAcceleration(phoneAcceleration))
    this.physics.step()
    if (this.status === 'playing') this.checkRules(dt, halfExtents)
  }

  private checkRules(dt: number, halfExtents: Vec) {
    if (isOffscreen(this.character.position, halfExtents)) {
      this.offscreenTime += dt
      if (this.offscreenTime > params.offscreenGrace) this.status = 'lost'
    } else {
      this.offscreenTime = 0
    }

    const offset = this.world.offset
    const p = this.character.position
    const flag = this.world.level.flag
    const dx = p.x - offset.x - flag.x
    const dy = p.y - offset.y - (flag.y + RIDE_HEIGHT)
    if (Math.hypot(dx, dy) < FLAG_REACH) this.status = 'won'
  }

  free() {
    this.physics.free()
  }
}

function inertialAcceleration(phone: Vec): Vec {
  const a = { x: -phone.x * params.flickGain, y: -phone.y * params.flickGain }
  const magnitude = Math.hypot(a.x, a.y)
  if (magnitude <= params.flickMaxAccel) return a
  const k = params.flickMaxAccel / magnitude
  return { x: a.x * k, y: a.y * k }
}

export function isOffscreen(p: Vec, halfExtents: Vec): boolean {
  return (
    Math.abs(p.x) > halfExtents.x + CHARACTER_EXTENT ||
    Math.abs(p.y) > halfExtents.y + CHARACTER_EXTENT
  )
}
