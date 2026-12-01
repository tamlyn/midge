import RAPIER from '@dimforge/rapier2d-compat'
import { Character, RIDE_HEIGHT, upFrom } from './character'
import { Idle } from './idle'
import type { Control, Level, Vec } from './level'
import { Limbs } from './limbs'
import { createMechanics, type Mechanic } from './mechanics'
import { params } from './params'
import { rotate } from './vec'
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
// Without vertical pans the view follows Midge up and down instead, closing
// this fraction of the gap per second. Only while she stands, so it can't
// move ground into her mid-air.
const FOLLOW_RATE = 2

// Seconds before the level restarts, by how Midge stopped. Sitting down needs
// longer to read as a choice rather than a fall.
const FAIL_TIME: Record<Setback, number> = { hurt: 0.9, sulk: 1.6 }

export type Status = 'playing' | 'failing' | 'won' | 'lost'

// How an attempt ends: hurt, Midge falls limp; fed up, she sits down.
export type Setback = 'hurt' | 'sulk'

export interface Midge {
  character: Character
  limbs: Limbs
  idle: Idle
  gravity: Vec
  offscreenTime: number
  // Where she last stood, in level coordinates.
  foothold: Vec | null
}

// One attempt at a level. Restarting throws it away and makes a new one.
export class Game {
  readonly physics: RAPIER.World
  readonly world: World
  readonly level: Level
  readonly midges: Midge[] = []
  readonly mechanics: Mechanic[]
  status: Status = 'playing'
  // Seconds since the attempt started.
  elapsed = 0
  // Seconds since the level was finished or failed.
  statusTime = 0
  // Half the visible area, as of the last step.
  halfExtents: Vec = { x: 8, y: 4 }
  // Extra rotation of the phone's down, in radians, for scripted moments.
  twist = 0
  readonly winsOnTouch: boolean
  private readonly sharesLevelFrame: boolean
  private flagTime = 0
  private failed: Midge | null = null
  private setback: Setback = 'hurt'

  // `remains` are where earlier attempts at this level ended, in level
  // coordinates, for mechanics that remember them.
  constructor(level: Level, timestep: number, readonly remains: Vec[] = []) {
    this.level = level
    // Gravity is applied to each Midge separately, since it can differ
    // between them.
    this.physics = new RAPIER.World({ x: 0, y: 0 })
    this.physics.timestep = timestep
    // Midge starts at the screen centre, so the level is offset to put the
    // spawn point there.
    this.world = new World(this.physics, level, { x: -level.spawn.x, y: -level.spawn.y })
    this.addMidge({ x: 0, y: 0 })
    this.mechanics = createMechanics(this)
    this.sharesLevelFrame = this.mechanics.some((m) => m.sharesLevelFrame)
    this.winsOnTouch = this.mechanics.some((m) => m.winsOnTouch)
  }

  // The Midge the level starts with. Mechanics that follow a single Midge
  // follow her; only Fission ever adds another.
  get midge(): Midge {
    return this.midges[0]
  }

  addMidge(at: Vec): Midge {
    const character = new Character(this.physics, at)
    const midge = { character, limbs: new Limbs(this.physics, character), idle: new Idle(), gravity: { x: 0, y: 0 }, offscreenTime: 0, foothold: null }
    this.midges.push(midge)
    return midge
  }

  // Midge can't go on; the level restarts shortly.
  fail(midge: Midge, setback: Setback = 'hurt') {
    if (this.status !== 'playing') return
    this.status = 'failing'
    this.statusTime = 0
    this.failed = midge
    this.setback = setback
  }

  // Where earlier attempts ended, including this one if it was lost: the
  // last place the lost Midge stood.
  nextRemains(): Vec[] {
    const foothold = this.failed?.foothold
    return foothold ? [...this.remains, foothold] : this.remains
  }

  // A drag, offered to the level's mechanics before the world gets the rest.
  pan(delta: Vec) {
    if (this.status !== 'playing') return
    const allowed = this.ignores('verticalPan') ? { x: delta.x, y: 0 } : delta
    this.world.pan(this.mechanics.reduce((d, m) => m.pan?.(d) ?? d, allowed))
  }

  step(dt: number, halfExtents: Vec, down: Vec, phoneAcceleration: Vec) {
    this.halfExtents = halfExtents
    this.elapsed += dt
    this.statusTime += dt
    const phoneDown = rotate(this.ignores('tilt') ? { x: 0, y: -1 } : down, this.twist)
    const inertial = this.ignores('flick') ? { x: 0, y: 0 } : inertialAcceleration(phoneAcceleration)
    this.pan(this.world.glideStep(dt))
    this.follow(dt)
    this.world.step(dt)

    for (const m of this.midges) {
      m.character.goal = { x: 0, y: 0 }
      m.character.flees = false
      const stopped = this.status === 'failing' && m === this.failed
      m.character.limp = stopped && this.setback === 'hurt'
      m.character.sitting = stopped && this.setback === 'sulk'
    }
    for (const mechanic of this.mechanics) mechanic.before?.(dt)

    // Sharing the level's frame, Midge has its air and feels whatever the pan
    // does to it, so panning only moves the view.
    const levelFrame = this.sharesLevelFrame
    const air = levelFrame ? this.world.body.linvel() : { x: 0, y: 0 }
    const jump = levelFrame ? this.world.acceleration : { x: 0, y: 0 }
    for (const m of this.midges) {
      const c = m.character
      m.gravity = this.gravityAt(c.position, phoneDown)
      m.idle.update(dt, c.resting)
      c.lean = m.idle.lean
      c.update(dt, m.gravity)
      if (levelFrame) {
        const v = c.body.linvel()
        c.body.setLinvel({ x: v.x + jump.x, y: v.y + jump.y }, true)
      }
      c.push(dt, m.gravity)
      c.push(dt, inertial)
      const v = c.body.linvel()
      c.push(dt, airResistance({ x: v.x - air.x, y: v.y - air.y }))
      // The cap only exists to keep the screen's air from flinging her off
      // screen. In the level's frame it would make a jolt, capped on the way
      // out but not back, leave her drifting.
      if (c.state === 'airborne' && !levelFrame) c.limitSpeed(params.topSpeed, air)
    }
    this.physics.step()
    for (const m of this.midges) {
      const ground = m.character.ground
      if (ground && m.character.state === 'standing' && ground.collider.parent() === this.world.body)
        m.foothold = this.world.toLevel(ground.point)
      // Her limbs share the level's frame too, or a pan would leave them
      // swinging behind her.
      const limbAccel = { x: m.gravity.x + inertial.x + jump.x / dt, y: m.gravity.y + inertial.y + jump.y / dt }
      m.limbs.update(dt, m.character, this.world, limbAccel, m.gravity)
    }
    for (const mechanic of this.mechanics) mechanic.after?.(dt)

    if (this.status === 'playing') this.checkRules(dt)
    else if (this.status === 'failing' && this.statusTime > FAIL_TIME[this.setback]) this.status = 'lost'
  }

  private follow(dt: number) {
    const c = this.midge.character
    if (!this.ignores('verticalPan') || this.status !== 'playing' || c.state !== 'standing') return
    this.world.pan({ x: 0, y: -c.position.y * FOLLOW_RATE * dt })
  }

  private ignores(control: Control): boolean {
    return this.level.ignores?.includes(control) ?? false
  }

  // Down is the phone's, unless the level has its own idea at this point.
  private gravityAt(p: Vec, phoneDown: Vec): Vec {
    const at = this.world.toLevel(p)
    let down = phoneDown
    for (const m of this.mechanics) {
      const own = m.gravityAt?.(at)
      if (own) {
        down = own
        break
      }
    }
    return { x: down.x * params.gravity, y: down.y * params.gravity }
  }

  // The number to show while a Midge is off-screen, or null when on-screen.
  countdown(midge: Midge): number | null {
    if (midge.offscreenTime === 0) return null
    return Math.max(0, COUNTDOWN_FROM - Math.floor(midge.offscreenTime / COUNT_TIME))
  }

  private checkRules(dt: number) {
    for (const m of this.midges) {
      if (isOffscreen(m.character.position, this.halfExtents)) {
        m.offscreenTime += dt
        if (m.offscreenTime > (COUNTDOWN_FROM + 1) * COUNT_TIME) {
          this.failed = m
          this.status = 'lost'
          return
        }
      } else {
        m.offscreenTime = 0
      }
    }

    const touching = this.winsOnTouch
    const reach = this.midges.map((m) =>
      this.level.flags.flatMap((_, i) => (this.atFlag(m, i) && (touching || m.character.resting) ? [i] : [])),
    )
    const atFlags = everyFlagHeld(reach, this.level.flags.length)
    if (atFlags && touching) {
      this.win()
      return
    }
    this.flagTime = atFlags ? this.flagTime + dt : 0
    if (this.flagTime > FLAG_HOLD) this.win()
  }

  private win() {
    this.status = 'won'
    this.statusTime = 0
  }

  atFlag(m: Midge, flag: number): boolean {
    const f = this.level.flags[flag]
    const p = this.world.toLevel(m.character.position)
    const up = upFrom(m.gravity)
    return Math.hypot(p.x - f.x - up.x * RIDE_HEIGHT, p.y - f.y - up.y * RIDE_HEIGHT) < FLAG_REACH
  }

  free() {
    this.physics.free()
  }
}

// Whether every Midge is at a flag and every flag has a Midge, so Fission
// can't be won without the split.
function everyFlagHeld(reach: number[][], flagCount: number): boolean {
  return reach.every((flags) => flags.length > 0) && new Set(reach.flat()).size === flagCount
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

// Quadratic drag from air that is normally still relative to the screen rather
// than the world. Deliberately unphysical: it lets the world move freely under
// a character in mid-air, but stops sudden pans flinging it off-screen. The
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
