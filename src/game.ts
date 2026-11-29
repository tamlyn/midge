import RAPIER from '@dimforge/rapier2d-compat'
import { Character, RIDE_HEIGHT } from './character'
import { Idle } from './idle'
import type { Level, Vec } from './level'
import { Limbs } from './limbs'
import { createMechanics, type Mechanic } from './mechanics'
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
// Seconds Midge lies hurt before the level restarts.
const FAIL_TIME = 0.9

export type Status = 'playing' | 'failing' | 'won' | 'lost'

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
  private flagTime = 0
  private failed: Midge | null = null

  // `remains` are where earlier attempts at this level ended, in level
  // coordinates, for rules that remember them.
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
  }

  get midge(): Midge {
    return this.midges[0]
  }

  addMidge(at: Vec): Midge {
    const character = new Character(this.physics, at)
    const midge = { character, limbs: new Limbs(this.physics, character), idle: new Idle(), gravity: { x: 0, y: 0 }, offscreenTime: 0, foothold: null }
    this.midges.push(midge)
    return midge
  }

  // Midge has been hurt; the level restarts shortly.
  fail(midge: Midge) {
    if (this.status !== 'playing') return
    this.status = 'failing'
    this.statusTime = 0
    this.failed = midge
  }

  // Where earlier attempts ended, including this one if it was lost: the
  // last place the lost Midge stood.
  nextRemains(): Vec[] {
    const foothold = this.failed?.foothold
    return foothold ? [...this.remains, foothold] : this.remains
  }

  step(dt: number, halfExtents: Vec, down: Vec, phoneAcceleration: Vec) {
    this.halfExtents = halfExtents
    this.elapsed += dt
    this.statusTime += dt
    if (this.level.rule !== 'time') this.world.time = this.elapsed
    const phoneDown = rotate(down, this.twist)
    const inertial = inertialAcceleration(phoneAcceleration)
    this.world.step(dt)

    for (const m of this.midges) {
      m.character.goal = { x: 0, y: 0 }
      m.character.flees = this.level.rule === 'flee'
      m.character.limp = this.status === 'failing' && m === this.failed
    }
    for (const mechanic of this.mechanics) mechanic.before?.(dt)

    const freefall = this.level.rule === 'freefall'
    // In free fall Midge shares the world's frame: its air, and whatever the
    // pan does to it, so panning only moves the view.
    const air = freefall ? this.world.velocity : { x: 0, y: 0 }
    for (const m of this.midges) {
      const c = m.character
      m.gravity = this.gravityAt(c.position, phoneDown)
      m.idle.update(dt, c.resting)
      c.lean = m.idle.lean
      c.update(dt, m.gravity)
      if (freefall) {
        const v = c.body.linvel()
        const a = this.world.acceleration
        c.body.setLinvel({ x: v.x + a.x, y: v.y + a.y }, true)
      }
      c.push(dt, m.gravity)
      c.push(dt, inertial)
      const v = c.body.linvel()
      c.push(dt, airResistance({ x: v.x - air.x, y: v.y - air.y }))
      // Weightless, a jolt that's capped on the way out but not on the way
      // back would leave Midge drifting. Uncapped, she can only push off walls.
      if (c.state === 'airborne' && !freefall) c.limitSpeed(params.topSpeed, air)
    }
    this.physics.step()
    for (const m of this.midges) {
      const ground = m.character.ground
      if (ground && m.character.state === 'standing' && ground.collider.parent() === this.world.body)
        m.foothold = this.world.toLevel(ground.point)
      const limbAccel = { x: m.gravity.x + inertial.x, y: m.gravity.y + inertial.y }
      m.limbs.update(dt, m.character, this.world, limbAccel, m.gravity)
    }
    for (const mechanic of this.mechanics) mechanic.after?.(dt)

    if (this.status === 'playing') this.checkRules(dt)
    else if (this.status === 'failing' && this.statusTime > FAIL_TIME) this.status = 'lost'
  }

  // Moves the level's time, within the level's duration.
  scrub(seconds: number) {
    this.world.time = Math.max(0, Math.min(this.level.duration ?? 10, this.world.time + seconds))
  }

  // Down is the phone's, unless the level has its own idea at this point.
  gravityAt(p: Vec, phoneDown: Vec): Vec {
    const g = params.gravity
    if (this.level.rule === 'freefall') return { x: 0, y: 0 }
    const at = this.world.toLevel(p)
    for (const z of this.level.zones ?? []) {
      if (at.x > z.x && at.x < z.x + z.w && at.y > z.y && at.y < z.y + z.h) return { x: z.down.x * g, y: z.down.y * g }
    }
    let nearest: { d: number; v: Vec } | null = null
    for (const disc of this.level.discs ?? []) {
      const v = { x: disc.x - at.x, y: disc.y - at.y }
      const d = Math.hypot(v.x, v.y)
      if (d < disc.field && d > 0 && (!nearest || d < nearest.d)) nearest = { d, v }
    }
    if (nearest) return { x: (nearest.v.x / nearest.d) * g, y: (nearest.v.y / nearest.d) * g }
    return { x: phoneDown.x * g, y: phoneDown.y * g }
  }

  // The number to show while a Midge is off-screen, or null when on-screen.
  countdown(midge: Midge): number | null {
    if (midge.offscreenTime === 0) return null
    return Math.max(0, COUNTDOWN_FROM - Math.floor(midge.offscreenTime / COUNT_TIME))
  }

  get winsOnTouch(): boolean {
    return this.level.rule === 'flee' || this.level.rule === 'freefall'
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
    const atFlags = everyoneHasOwnFlag(reach)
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
    const up = m.gravity.x === 0 && m.gravity.y === 0 ? { x: 0, y: 1 } : normalise({ x: -m.gravity.x, y: -m.gravity.y })
    return Math.hypot(p.x - f.x - up.x * RIDE_HEIGHT, p.y - f.y - up.y * RIDE_HEIGHT) < FLAG_REACH
  }

  free() {
    this.physics.free()
  }
}

// Whether each Midge can be matched to a different flag it's at.
function everyoneHasOwnFlag(reach: number[][], taken = new Set<number>(), i = 0): boolean {
  if (i === reach.length) return true
  return reach[i].some((f) => {
    if (taken.has(f)) return false
    taken.add(f)
    const ok = everyoneHasOwnFlag(reach, taken, i + 1)
    taken.delete(f)
    return ok
  })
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

export function rotate(v: Vec, angle: number): Vec {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c }
}

export function normalise(v: Vec): Vec {
  const d = Math.hypot(v.x, v.y) || 1
  return { x: v.x / d, y: v.y / d }
}
