import RAPIER from '@dimforge/rapier2d-compat'
import { Character, RIDE_HEIGHT } from './character'
import { Idle } from './idle'
import type { Level, Vec } from './level'
import { Limbs } from './limbs'
import { params } from './params'
import { World } from './world'

// Generous enough to cover the torso and legs, so "off-screen" means the
// whole character is out of view.
const CHARACTER_EXTENT = 0.9
const FLAG_REACH = 0.8
// Midge has to stand still by the flag this long to finish, so falling past it
// or landing in a heap next to it doesn't count.
const FLAG_HOLD = 0.5
// Fully off-screen, Midge counts down from 9 to 0, a number this many seconds
// each, before the level restarts.
const COUNTDOWN_FROM = 9
const COUNT_TIME = 0.12
// Cap on the flick push, in m/s², so a stumble with the phone can't launch it.
const MAX_FLICK_ACCEL = 150

export const MEMORY_SECONDS = 4
export const MEMORY_WIDTH = 2.6

export type Status = 'playing' | 'won' | 'lost'

// One attempt at a level. Restarting throws it away and makes a new one.
export class Game {
  readonly physics: RAPIER.World
  readonly world: World
  readonly character: Character
  readonly limbs: Limbs
  readonly idle = new Idle()
  status: Status = 'playing'
  memory: { point: Vec; remaining: number; collider: RAPIER.Collider } | null = null
  memoryCharge = 0
  private offscreenTime = 0
  private flagTime = 0

  constructor(level: Level, timestep: number) {
    this.physics = new RAPIER.World({ x: 0, y: -params.gravity })
    this.physics.timestep = timestep
    // The character starts at the screen centre, so the level is offset to put
    // the spawn point there.
    this.world = new World(this.physics, level, { x: -level.spawn.x, y: -level.spawn.y })
    this.character = new Character(this.physics, { x: 0, y: 0 }, level.rule === 'flee')
    this.limbs = new Limbs(this.physics, this.character)
  }

  step(dt: number, halfExtents: Vec, down: Vec, phoneAcceleration: Vec) {
    const gravity = { x: down.x * params.gravity, y: down.y * params.gravity }
    const inertial = inertialAcceleration(phoneAcceleration)
    this.physics.gravity = gravity
    this.idle.update(dt, this.character.resting)
    this.character.lean = this.idle.lean
    this.world.step(dt)
    this.character.update(dt, gravity)
    this.character.push(dt, inertial)
    this.character.push(dt, airResistance(this.character.body.linvel()))
    if (this.character.state === 'airborne') this.character.limitSpeed(params.topSpeed)
    this.physics.step()
    const limbAccel = { x: gravity.x + inertial.x, y: gravity.y + inertial.y }
    this.limbs.update(dt, this.character, this.world, limbAccel, gravity)
    if (this.status === 'playing') {
      if (this.world.level.rule === 'memory') this.stepMemory(dt)
      this.checkRules(dt, halfExtents)
    }
  }

  private stepMemory(dt: number) {
    if (this.memory) {
      this.memory.remaining -= dt
      if (this.memory.remaining <= 0) {
        this.physics.removeCollider(this.memory.collider, true)
        this.memory = null
      }
      return
    }

    const ground = this.character.ground
    if (!ground || !this.character.resting || ground.normal.y < 0.95 ||
        !this.world.memoryStones.has(ground.collider.handle)) {
      this.memoryCharge = 0
      return
    }
    this.memoryCharge += dt
    if (this.memoryCharge < 0.45) return
    const point = { x: ground.point.x, y: ground.point.y + 0.04 }
    const collider = this.physics.createCollider(
      RAPIER.ColliderDesc.cuboid(MEMORY_WIDTH / 2, 0.04)
        .setTranslation(point.x, point.y - 0.04).setFriction(1.25),
    )
    this.memory = { point, collider, remaining: MEMORY_SECONDS }
    this.memoryCharge = 0
  }

  // The number to show while Midge is off-screen, or null when on-screen.
  get countdown(): number | null {
    if (this.offscreenTime === 0) return null
    return Math.max(0, COUNTDOWN_FROM - Math.floor(this.offscreenTime / COUNT_TIME))
  }

  private checkRules(dt: number, halfExtents: Vec) {
    if (isOffscreen(this.character.position, halfExtents)) {
      this.offscreenTime += dt
      if (this.offscreenTime > (COUNTDOWN_FROM + 1) * COUNT_TIME) this.status = 'lost'
    } else {
      this.offscreenTime = 0
    }

    const offset = this.world.offset
    const p = this.character.position
    const flag = this.world.level.flag
    const dx = p.x - offset.x - flag.x
    const dy = p.y - offset.y - (flag.y + RIDE_HEIGHT)
    if (this.world.level.rule === 'flee' && Math.hypot(dx, dy) < FLAG_REACH) {
      this.status = 'won'
      return
    }
    const atFlag = Math.hypot(dx, dy) < FLAG_REACH && this.character.resting
    this.flagTime = atFlag ? this.flagTime + dt : 0
    if (this.flagTime > FLAG_HOLD) this.status = 'won'
  }

  free() {
    this.physics.free()
  }
}

// The world is fixed to the phone, so when the phone accelerates only the
// character feels it, as an opposite push like a passenger in a braking car.
function inertialAcceleration(phone: Vec): Vec {
  const a = { x: -phone.x * params.flickStrength, y: -phone.y * params.flickStrength }
  const magnitude = Math.hypot(a.x, a.y)
  if (magnitude <= MAX_FLICK_ACCEL) return a
  const k = MAX_FLICK_ACCEL / magnitude
  return { x: a.x * k, y: a.y * k }
}

// Quadratic drag from air that is still relative to the screen rather than the
// world. Deliberately unphysical: it lets the world move freely under a
// character in mid-air, but stops sudden pans flinging it off-screen. The
// coefficient makes drag balance gravity at the top speed. Drag alone only
// trims launch heights logarithmically, so airborne speed is also clipped to
// the top speed.
function airResistance(v: Vec): Vec {
  const k = (params.gravity / params.topSpeed ** 2) * Math.hypot(v.x, v.y)
  return { x: -k * v.x, y: -k * v.y }
}

export function isOffscreen(p: Vec, halfExtents: Vec): boolean {
  return (
    Math.abs(p.x) > halfExtents.x + CHARACTER_EXTENT ||
    Math.abs(p.y) > halfExtents.y + CHARACTER_EXTENT
  )
}
