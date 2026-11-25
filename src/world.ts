import RAPIER from '@dimforge/rapier2d-compat'
import type { Level, Vec } from './level'
import { params } from './params'

// The level geometry as a single kinematic body. Its translation is where the
// level's origin sits on screen.
export class World {
  readonly body: RAPIER.RigidBody
  readonly level: Level
  private target: Vec

  constructor(physics: RAPIER.World, level: Level, offset: Vec) {
    this.level = level
    this.target = { ...offset }
    this.body = physics.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicVelocityBased().setTranslation(offset.x, offset.y),
    )
    for (const b of level.blocks) {
      physics.createCollider(
        RAPIER.ColliderDesc.cuboid(b.w / 2, b.h / 2)
          .setTranslation(b.x + b.w / 2, b.y + b.h / 2)
          .setFriction(params.worldFriction),
        this.body,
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

  // Moved by velocity rather than teleporting so contacts see the motion and
  // push the character instead of tunnelling. Pointer events often arrive less
  // often than frames, so the world eases towards the target over a short time
  // rather than lurching once per event.
  step(dt: number) {
    const pos = this.body.translation()
    const t = Math.max(dt, params.panSmoothing)
    this.body.setLinvel({ x: (this.target.x - pos.x) / t, y: (this.target.y - pos.y) / t }, true)
  }
}
