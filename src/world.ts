import RAPIER from '@dimforge/rapier2d-compat'
import { SURFACES, type Level, type Vec } from './level'
import { params } from './params'

const GLIDE_STOP_SPEED = 0.01
// Exponential decay rate of glide speed, per second.
const GLIDE_DECAY = 4
// Caps world speed so very fast swipes can't move a wall through the character
// in a single physics step.
const MAX_SPEED = 40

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
          RAPIER.ColliderDesc.cuboid(b.w / 2, b.h / 2)
            .setTranslation(b.x + b.w / 2, b.y + b.h / 2)
            .setFriction(SURFACES[b.surface ?? 'ground'].friction),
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
  // push the character instead of tunnelling.
  step(dt: number) {
    this.stepGlide(dt)
    const pos = this.body.translation()
    let vx = (this.target.x - pos.x) / dt
    let vy = (this.target.y - pos.y) / dt
    const speed = Math.hypot(vx, vy)
    if (speed > MAX_SPEED) {
      vx *= MAX_SPEED / speed
      vy *= MAX_SPEED / speed
    }
    this.body.setLinvel({ x: vx, y: vy }, true)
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
