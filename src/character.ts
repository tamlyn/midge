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

// Tilt below which a character getting up counts as back on its feet.
const RECOVERED_TILT = 0.3

export type CharacterState = 'standing' | 'airborne' | 'down' | 'gettingUp'

export class Character {
  readonly body: RAPIER.RigidBody
  readonly collider: RAPIER.Collider
  ground: Ground | null = null
  state: CharacterState = 'standing'

  private readonly physics: RAPIER.World
  private downTime = 0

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
    const strength = this.updateState(dt, up)
    this.ground = this.probeGround(up)
    const support = this.ground ? this.applyRideSpring(dt, up, g, strength, this.ground) : 0
    this.applyUprightTorque(dt, up, support > 0 ? strength : strength * params.airUprightScale)
    const recovering = this.state === 'down' || this.state === 'gettingUp'
    if (this.ground && support > 0 && !recovering) this.walk(dt, up, this.ground, support)
    if (!recovering) this.state = support > 0 ? 'standing' : 'airborne'
  }

  // Applies an acceleration to the whole character, e.g. from the phone moving.
  push(dt: number, accel: Vec) {
    const m = this.body.mass() * dt
    this.body.applyImpulse({ x: accel.x * m, y: accel.y * m }, true)
  }

  // Tipping past the knockdown angle leaves the character limp for a while,
  // then its muscles (upright torque and ride spring) ramp back in to stand it
  // up. Returns the current muscle strength from 0 to 1.
  private updateState(dt: number, up: Vec): number {
    const tilt = Math.abs(this.tiltError(up))
    if (this.state === 'down' || this.state === 'gettingUp') {
      this.downTime += dt
      const ramp = clamp((this.downTime - params.downDuration) / params.getUpDuration, 0, 1)
      if (ramp === 1 && tilt < RECOVERED_TILT) {
        this.state = 'standing'
        return 1
      }
      this.state = ramp > 0 ? 'gettingUp' : 'down'
      return ramp
    }
    if (tilt > (params.knockdownDegrees * Math.PI) / 180) {
      this.state = 'down'
      this.downTime = 0
      return 0
    }
    return 1
  }

  private tiltError(up: Vec): number {
    return wrapAngle(this.body.rotation() - Math.atan2(-up.x, up.y))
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

  // Returns how much of the character's weight the legs are bearing, from 0 to
  // 1. Grip scales with it, like friction with normal force, so a character
  // taking off or barely touching down can't steer.
  private applyRideSpring(dt: number, up: Vec, g: number, strength: number, ground: Ground): number {
    const pos = this.body.translation()
    const height = dot(sub(pos, ground.point), up)
    const speed = dot(sub(this.body.linvel(), ground.velocity), up)
    const accel = Math.max(
      0,
      strength * (g + params.rideStiffness * (RIDE_HEIGHT - height) - params.rideDamping * speed),
    )
    const impulse = this.body.mass() * accel * dt
    this.body.applyImpulse({ x: up.x * impulse, y: up.y * impulse }, true)
    return Math.min(1, accel / g)
  }

  // Walks towards the screen centre (the origin), with limited grip on the
  // ground. The grip pushes at the feet, below the centre of mass, so a lurch
  // of the ground makes the body lean.
  private walk(dt: number, up: Vec, ground: Ground, support: number) {
    const tangent = { x: ground.normal.y, y: -ground.normal.x }
    const pos = this.body.translation()
    const groundSpeed = dot(ground.velocity, tangent)
    const wanted = clamp(-params.seekGain * dot(pos, tangent), -params.walkSpeed, params.walkSpeed)
    const wantedRelative = clamp(wanted - groundSpeed, -params.walkSpeed, params.walkSpeed)
    const relative = dot(this.body.linvel(), tangent) - groundSpeed
    const maxDeltaV = params.grip * support * dt
    const deltaV = clamp(wantedRelative - relative, -maxDeltaV, maxDeltaV)
    const impulse = this.body.mass() * deltaV
    const lever = RIDE_HEIGHT * params.gripLean
    this.body.applyImpulseAtPoint(
      { x: tangent.x * impulse, y: tangent.y * impulse },
      { x: pos.x - up.x * lever, y: pos.y - up.y * lever },
      true,
    )
  }

  // A capped spring-damper towards "up", so big enough shoves still topple it.
  private applyUprightTorque(dt: number, up: Vec, strength: number) {
    const error = this.tiltError(up)
    const max = params.uprightMaxAccel * strength
    const accel = clamp(
      strength * (-params.uprightStiffness * error - params.uprightDamping * this.body.angvel()),
      -max,
      max,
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
