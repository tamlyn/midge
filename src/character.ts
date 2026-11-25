import RAPIER from '@dimforge/rapier2d-compat'
import type { Vec } from './level'
import { params } from './params'

// The physics body is only the torso. It floats at RIDE_HEIGHT above the
// ground on a spring, with legs drawn in the gap. This climbs steps (the probe
// lands on the step and the spring lifts), absorbs landings and leaves the legs
// free to be animated.
export const CHARACTER_HEIGHT = 1.2
export const TORSO_RADIUS = 0.25
export const TORSO_HALF_HEIGHT = 0.125
export const RIDE_HEIGHT = CHARACTER_HEIGHT - TORSO_RADIUS - TORSO_HALF_HEIGHT

// The probe reaches this far below the ride height so the character stays
// planted over small drops instead of hopping.
const GROUND_TOLERANCE = 0.25

export interface Ground {
  point: Vec
  normal: Vec
  velocity: Vec
}

export class Character {
  readonly body: RAPIER.RigidBody
  readonly collider: RAPIER.Collider
  ground: Ground | null = null

  private readonly physics: RAPIER.World

  constructor(physics: RAPIER.World, position: Vec) {
    this.physics = physics
    this.body = physics.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(position.x, position.y).setCcdEnabled(true),
    )
    this.collider = physics.createCollider(
      RAPIER.ColliderDesc.capsule(TORSO_HALF_HEIGHT, TORSO_RADIUS).setDensity(1),
      this.body,
    )
  }

  get position(): Vec {
    return this.body.translation()
  }

  update(dt: number, gravity: Vec) {
    this.collider.setFriction(params.characterFriction)
    const g = Math.hypot(gravity.x, gravity.y)
    if (g === 0) {
      this.ground = null
      return
    }
    const up = { x: -gravity.x / g, y: -gravity.y / g }
    this.applyUprightTorque(dt, up)
    this.ground = this.probeGround(up)
    if (this.ground) {
      this.applyRideSpring(dt, up, g, this.ground)
      this.walk(dt, up, this.ground)
    }
  }

  private probeGround(up: Vec): Ground | null {
    const origin = this.body.translation()
    const ray = new RAPIER.Ray(origin, { x: -up.x, y: -up.y })
    const hit = this.physics.castRayAndGetNormal(
      ray,
      RIDE_HEIGHT + GROUND_TOLERANCE,
      true,
      undefined,
      undefined,
      undefined,
      this.body,
    )
    if (!hit) return null
    if (dot(hit.normal, up) < Math.cos((params.maxSlopeDegrees * Math.PI) / 180)) return null
    return {
      point: { x: origin.x - up.x * hit.timeOfImpact, y: origin.y - up.y * hit.timeOfImpact },
      normal: hit.normal,
      velocity: hit.collider.parent()?.linvel() ?? { x: 0, y: 0 },
    }
  }

  private applyRideSpring(dt: number, up: Vec, g: number, ground: Ground) {
    const pos = this.body.translation()
    const height = dot(sub(pos, ground.point), up)
    const speed = dot(sub(this.body.linvel(), ground.velocity), up)
    const accel = Math.max(
      0,
      g + params.rideStiffness * (RIDE_HEIGHT - height) - params.rideDamping * speed,
    )
    const impulse = this.body.mass() * accel * dt
    this.body.applyImpulse({ x: up.x * impulse, y: up.y * impulse }, true)
  }

  // Walks towards the screen centre (the origin), with limited grip on the
  // ground. The grip pushes at the feet, below the centre of mass, so a lurch
  // of the ground makes the body lean.
  private walk(dt: number, up: Vec, ground: Ground) {
    const tangent = { x: ground.normal.y, y: -ground.normal.x }
    const pos = this.body.translation()
    const groundSpeed = dot(ground.velocity, tangent)
    const wanted = clamp(-params.seekGain * dot(pos, tangent), -params.walkSpeed, params.walkSpeed)
    const wantedRelative = clamp(wanted - groundSpeed, -params.walkSpeed, params.walkSpeed)
    const relative = dot(this.body.linvel(), tangent) - groundSpeed
    const deltaV = clamp(wantedRelative - relative, -params.grip * dt, params.grip * dt)
    const impulse = this.body.mass() * deltaV
    const lever = RIDE_HEIGHT * params.gripLean
    this.body.applyImpulseAtPoint(
      { x: tangent.x * impulse, y: tangent.y * impulse },
      { x: pos.x - up.x * lever, y: pos.y - up.y * lever },
      true,
    )
  }

  // A capped spring-damper towards "up", so big enough shoves still topple it.
  private applyUprightTorque(dt: number, up: Vec) {
    const targetAngle = Math.atan2(-up.x, up.y)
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

export function dot(a: Vec, b: Vec): number {
  return a.x * b.x + a.y * b.y
}

export function sub(a: Vec, b: Vec): Vec {
  return { x: a.x - b.x, y: a.y - b.y }
}
