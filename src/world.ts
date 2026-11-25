import RAPIER from '@dimforge/rapier2d-compat'
import type { Level, Vec } from './level'
import { params } from './params'

const GLIDE_STOP_SPEED = 0.01

// The level geometry as a single kinematic body. Its translation is where the
// level's origin sits on screen.
export class World {
  readonly body: RAPIER.RigidBody
  readonly level: Level
  private readonly colliders: RAPIER.Collider[] = []
  private target: Vec
  private glide: Vec = { x: 0, y: 0 }

  constructor(physics: RAPIER.World, level: Level, offset: Vec) {
    this.level = level
    this.target = { ...offset }
    this.body = physics.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicVelocityBased().setTranslation(offset.x, offset.y),
    )
    for (const b of level.blocks) {
      this.colliders.push(
        physics.createCollider(
          RAPIER.ColliderDesc.cuboid(b.w / 2, b.h / 2).setTranslation(b.x + b.w / 2, b.y + b.h / 2),
          this.body,
        ),
      )
    }
  }

  get offset(): Vec {
    return this.body.translation()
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
  // push the character instead of tunnelling. Pointer events often arrive less
  // often than frames, so the world eases towards the target over a short time
  // rather than lurching once per event.
  step(dt: number) {
    this.stepGlide(dt)
    const pos = this.body.translation()
    const t = Math.max(dt, params.panSmoothing)
    this.body.setLinvel({ x: (this.target.x - pos.x) / t, y: (this.target.y - pos.y) / t }, true)
    for (const c of this.colliders) c.setFriction(params.worldFriction)
  }

  private stepGlide(dt: number) {
    if (this.glide.x === 0 && this.glide.y === 0) return
    this.target.x += this.glide.x * dt
    this.target.y += this.glide.y * dt
    const decay = Math.exp(-params.panGlideDecay * dt)
    this.glide.x *= decay
    this.glide.y *= decay
    if (Math.hypot(this.glide.x, this.glide.y) < GLIDE_STOP_SPEED) this.glide = { x: 0, y: 0 }
  }
}
