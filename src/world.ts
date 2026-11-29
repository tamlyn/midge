import RAPIER from '@dimforge/rapier2d-compat'
import { SURFACES, type Block, type Disc, type Keyframe, type Level, type Mover, type Surface, type Vec } from './level'
import { params } from './params'

const GLIDE_STOP_SPEED = 0.01
// Exponential decay rate of glide speed, per second.
const GLIDE_DECAY = 4
// Caps body speed so very fast swipes can't move a wall through the character
// in a single physics step.
const MAX_SPEED = 40

// A piece of level geometry, in the local coordinates of the body it's on.
export type Solid =
  | { kind: 'block'; block: Block; body: RAPIER.RigidBody; collider: RAPIER.Collider; surface: Surface }
  | { kind: 'disc'; disc: Disc; body: RAPIER.RigidBody; collider: RAPIER.Collider; surface: Surface }

// The level geometry. Most of it is a single kinematic body whose translation
// is where the level's origin sits on screen. Movers are separate kinematic
// bodies that follow their tracks relative to that origin.
export class World {
  readonly body: RAPIER.RigidBody
  readonly level: Level
  readonly solids: Solid[] = []
  readonly movers: { mover: Mover; body: RAPIER.RigidBody }[] = []
  // Time the movers' tracks are read at.
  time = 0
  private readonly physics: RAPIER.World
  private readonly byCollider = new Map<number, Solid>()
  private target: Vec
  private glide: Vec = { x: 0, y: 0 }
  private previousVelocity: Vec = { x: 0, y: 0 }

  constructor(physics: RAPIER.World, level: Level, offset: Vec) {
    this.physics = physics
    this.level = level
    this.target = { ...offset }
    this.body = kinematic(physics, offset)
    for (const b of level.blocks) this.addBlock(b, this.body)
    for (const d of level.discs ?? []) {
      const collider = physics.createCollider(
        RAPIER.ColliderDesc.ball(d.r).setTranslation(d.x, d.y).setFriction(SURFACES.ground.friction),
        this.body,
      )
      this.register({ kind: 'disc', disc: d, body: this.body, collider, surface: 'ground' })
    }
    for (const mover of level.movers ?? []) {
      const p = trackAt(mover, 0)
      const body = kinematic(physics, { x: offset.x + p.x, y: offset.y + p.y })
      this.addBlock(mover.block, body)
      this.movers.push({ mover, body })
    }
  }

  addBlock(b: Block, body = this.body): Solid {
    const shape = b.rise
      ? RAPIER.ColliderDesc.convexHull(new Float32Array([0, 0, b.w, 0, b.w, b.h + b.rise, 0, b.h]))!
          .setTranslation(b.x, b.y)
      : RAPIER.ColliderDesc.cuboid(b.w / 2, b.h / 2).setTranslation(b.x + b.w / 2, b.y + b.h / 2)
    const surface = b.surface ?? 'ground'
    const collider = this.physics.createCollider(shape.setFriction(SURFACES[surface].friction), body)
    const solid: Solid = { kind: 'block', block: b, body, collider, surface }
    this.register(solid)
    return solid
  }

  removeSolid(solid: Solid) {
    this.solids.splice(this.solids.indexOf(solid), 1)
    this.byCollider.delete(solid.collider.handle)
    this.physics.removeCollider(solid.collider, true)
  }

  private register(solid: Solid) {
    this.solids.push(solid)
    this.byCollider.set(solid.collider.handle, solid)
  }

  solidOf(collider: RAPIER.Collider): Solid | undefined {
    return this.byCollider.get(collider.handle)
  }

  get offset(): Vec {
    return this.body.translation()
  }

  get velocity(): Vec {
    return this.body.linvel()
  }

  // How much the world's velocity changed in the last step.
  get acceleration(): Vec {
    const v = this.body.linvel()
    return { x: v.x - this.previousVelocity.x, y: v.y - this.previousVelocity.y }
  }

  // Converts a point in level coordinates to the screen, and back.
  toScreen(p: Vec): Vec {
    const o = this.offset
    return { x: p.x + o.x, y: p.y + o.y }
  }

  toLevel(p: Vec): Vec {
    const o = this.offset
    return { x: p.x - o.x, y: p.y - o.y }
  }

  // Where a mover currently sits relative to the level origin.
  moverOffset(index: number): Vec {
    const body = this.movers[index].body.translation()
    const o = this.offset
    return { x: body.x - o.x, y: body.y - o.y }
  }

  pan(delta: Vec) {
    this.target.x += delta.x
    this.target.y += delta.y
  }

  stop() {
    this.target = { ...this.body.translation() }
    this.glide = { x: 0, y: 0 }
  }

  release(velocity: Vec) {
    if (params.panGlide) this.glide = { ...velocity }
  }

  // Moved by velocity rather than teleporting so contacts see the motion and
  // push the character instead of tunnelling.
  step(dt: number) {
    this.stepGlide(dt)
    this.previousVelocity = { ...this.body.linvel() }
    const pos = this.body.translation()
    const v = capped({ x: (this.target.x - pos.x) / dt, y: (this.target.y - pos.y) / dt })
    this.body.setLinvel(v, true)
    // Movers aim for where they'll need to be once the world has moved.
    const next = { x: pos.x + v.x * dt, y: pos.y + v.y * dt }
    for (const { mover, body } of this.movers) {
      const p = trackAt(mover, this.time)
      const at = body.translation()
      body.setLinvel(capped({ x: (next.x + p.x - at.x) / dt, y: (next.y + p.y - at.y) / dt }), true)
    }
  }

  private stepGlide(dt: number) {
    if (this.glide.x === 0 && this.glide.y === 0) return
    this.target.x += this.glide.x * dt
    this.target.y += this.glide.y * dt
    const decay = Math.exp(-GLIDE_DECAY * dt)
    this.glide.x *= decay
    this.glide.y *= decay
    if (Math.hypot(this.glide.x, this.glide.y) < GLIDE_STOP_SPEED) this.glide = { x: 0, y: 0 }
  }
}

function kinematic(physics: RAPIER.World, at: Vec): RAPIER.RigidBody {
  return physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicVelocityBased().setTranslation(at.x, at.y))
}

function capped(v: Vec): Vec {
  const speed = Math.hypot(v.x, v.y)
  return speed > MAX_SPEED ? { x: (v.x * MAX_SPEED) / speed, y: (v.y * MAX_SPEED) / speed } : v
}

export function trackAt(mover: Mover, time: number): Vec {
  const t = mover.period ? ((time % mover.period) + mover.period) % mover.period : time
  return interpolate(mover.track, t)
}

function interpolate(track: Keyframe[], t: number): Vec {
  if (t <= track[0].t) return track[0]
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1]
    const b = track[i]
    if (t <= b.t) {
      const k = (t - a.t) / (b.t - a.t)
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }
    }
  }
  return track[track.length - 1]
}
