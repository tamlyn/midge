import RAPIER from '@dimforge/rapier2d-compat'
import type { Vec } from './level'
import { params } from './params'

export const CHARACTER_HEIGHT = 1.2
export const CHARACTER_RADIUS = 0.3

export class Character {
  readonly body: RAPIER.RigidBody
  readonly collider: RAPIER.Collider

  constructor(physics: RAPIER.World, position: Vec) {
    this.body = physics.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(position.x, position.y).setCcdEnabled(true),
    )
    this.collider = physics.createCollider(
      RAPIER.ColliderDesc.capsule(CHARACTER_HEIGHT / 2 - CHARACTER_RADIUS, CHARACTER_RADIUS)
        .setFriction(params.characterFriction)
        .setDensity(1),
      this.body,
    )
  }

  update(dt: number, gravity: Vec) {
    this.applyUprightTorque(dt, gravity)
  }

  // A capped spring-damper towards "up", so big enough shoves still topple it.
  private applyUprightTorque(dt: number, gravity: Vec) {
    const g = Math.hypot(gravity.x, gravity.y)
    if (g === 0) return
    const targetAngle = Math.atan2(gravity.x / g, -gravity.y / g)
    const error = wrapAngle(this.body.rotation() - targetAngle)
    const accel = clamp(
      -params.uprightStiffness * error - params.uprightDamping * this.body.angvel(),
      -params.uprightMaxAccel,
      params.uprightMaxAccel,
    )
    this.body.applyTorqueImpulse(accel * this.body.effectiveAngularInertia() * dt, true)
  }
}

export function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a))
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}
