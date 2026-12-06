import RAPIER from '@dimforge/rapier2d-compat'
import type { Vec } from './level'
import { params } from './params'
import { clamp, dot, sub } from './vec'

// The physics body is only the torso. It floats at RIDE_HEIGHT above the
// ground on a spring, with legs drawn in the gap. This climbs steps (the probe
// lands on the step and the spring lifts), absorbs landings and leaves the legs
// free to be animated.
export const CHARACTER_HEIGHT = 1.2
export const TORSO_RADIUS = 0.25
export const TORSO_HALF_HEIGHT = 0.125
export const RIDE_HEIGHT = CHARACTER_HEIGHT - TORSO_RADIUS - TORSO_HALF_HEIGHT
// Sitting, the torso rides just clear of the ground.
const SIT_HEIGHT = TORSO_RADIUS + TORSO_HALF_HEIGHT + 0.08

// The probe reaches this far below the ride height so the character stays
// planted over small drops instead of hopping.
const GROUND_TOLERANCE = 0.25

export interface Ground {
  collider: RAPIER.Collider
  point: Vec
  normal: Vec
  velocity: Vec
  friction: number
}

// Tilt below which a character getting up counts as back on its feet.
const RECOVERED_TILT = 0.3
// It must also have stopped swinging, or the momentum carries it over again.
const RECOVERED_SPIN = 1.5
const KNOCKDOWN_TILT = (70 * Math.PI) / 180
const DOWN_DURATION = 0.8
const GET_UP_DURATION = 0.6
// Knocked down on the ground, her sprawling limbs drag and stop her rolling,
// so she lands on her side rather than somersaulting onto her head.
const DOWN_SPIN_DAMPING = 8
// Steeper than this the legs can't stand on a surface at all; below it they
// stand but slip once the slope beats the surface's friction.
const MAX_WALKABLE_SLOPE = (60 * Math.PI) / 180

// Upright torque as a spring-damper on angular acceleration, capped so big
// shoves can still topple it. It is weaker in mid-air, where there's nothing
// to push against.
const UPRIGHT_STIFFNESS = 150
const UPRIGHT_DAMPING = 17
const UPRIGHT_MAX_ACCEL = 100
const AIR_UPRIGHT_SCALE = 0.3
// The feet push no harder than this fraction of what the upright muscles can
// resist. When the ground lurches harder, she stumbles along with quick steps
// instead of being dragged off her feet. Just under 1, the lean still builds up
// enough to knock her over after a sharp, fast pan (about 8 m/s); at 0.8
// panning never would.
const STUMBLE_MARGIN = 0.9

const RIDE_STIFFNESS = 350
const RIDE_DAMPING = 25

// Speed towards the centre per metre away.
const SEEK_GAIN = 3
// How quickly the character changes its own walking speed. Gentle enough that
// setting off can't topple it; the feet can still grip much harder than this
// when the ground lurches.
const WALK_ACCEL = 6
const TORSO_FRICTION = 0.5

// A cautious character looks this far ahead for the edge of what it's
// standing on, which is further than it takes to stop from walking speed.
const LOOK_AHEAD = 1
const LOOK_STEP = 0.1
// Ground ahead this much lower is still the same ground, give or take a step.
const STEP_DOWN = 0.5
// Further below than this is too far to hop down.
const MAX_DROP = 2.5
// Where it stops, from the torso's centre to the edge.
const EDGE_MARGIN = 0.12

// Slower than this relative to the ground, and turning slower than this, the
// character counts as standing still.
const REST_SPEED = 0.2
const REST_SPIN = 1

export type CharacterState = 'standing' | 'airborne' | 'down' | 'gettingUp'

export class Character {
  readonly body: RAPIER.RigidBody
  readonly collider: RAPIER.Collider
  ground: Ground | null = null
  state: CharacterState = 'standing'
  // True when the ground is too steep for its friction, so the feet slide.
  slipping = false
  // Angle the character holds itself at away from upright, for fidgeting.
  lean = 0
  // The point on screen the character walks towards (or away from, when it
  // flees), or null to stand still.
  goal: Vec | null = { x: 0, y: 0 }
  flees = false
  // Held limp, as if knocked down, for as long as this is set.
  limp = false
  // Sat down where she is, for as long as this is set.
  sitting = false
  // Won't walk off an edge with nothing below to drop onto. Only its own
  // walking is cautious: a lurch or a slide can still take it over.
  cautious = false

  private readonly physics: RAPIER.World
  private downTime = 0
  // Walking speed relative to the ground that the character is aiming for, or
  // null when it isn't walking.
  private stride: number | null = null

  constructor(physics: RAPIER.World, position: Vec) {
    this.physics = physics
    this.body = physics.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(position.x, position.y).setCcdEnabled(true),
    )
    this.collider = physics.createCollider(
      RAPIER.ColliderDesc.capsule(TORSO_HALF_HEIGHT, TORSO_RADIUS)
        .setDensity(1)
        .setFriction(TORSO_FRICTION),
      this.body,
    )
  }

  get position(): Vec {
    return this.body.translation()
  }

  get resting(): boolean {
    if (this.state !== 'standing' || this.slipping || !this.ground) return false
    const v = this.body.linvel()
    const g = this.ground.velocity
    return Math.hypot(v.x - g.x, v.y - g.y) < REST_SPEED && Math.abs(this.body.angvel()) < REST_SPIN
  }

  update(dt: number, gravity: Vec) {
    const g = Math.hypot(gravity.x, gravity.y)
    if (g === 0) {
      this.ground = null
      this.stride = null
      if (this.limp) this.state = 'down'
      else if (this.state !== 'down' && this.state !== 'gettingUp') this.state = 'airborne'
      return
    }
    const up = upFrom(gravity)
    const strength = this.updateState(dt, up)
    this.ground = this.probeGround(up)
    if (this.state === 'down' && this.ground)
      this.body.setAngvel(this.body.angvel() * Math.exp(-DOWN_SPIN_DAMPING * dt), true)
    const support = this.ground ? this.applyRideSpring(dt, up, g, strength, this.ground) : 0
    this.applyUprightTorque(dt, up, support > 0 ? strength : strength * AIR_UPRIGHT_SCALE)
    const recovering = this.state === 'down' || this.state === 'gettingUp'
    this.slipping = false
    if (this.ground && support > 0 && this.state !== 'down') this.walk(dt, up, gravity, this.ground, support)
    else this.stride = null
    if (!recovering) this.state = support > 0 ? 'standing' : 'airborne'
  }

  // Applies an acceleration to the whole character, e.g. from the phone moving.
  push(dt: number, accel: Vec) {
    const m = this.body.mass() * dt
    this.body.applyImpulse({ x: accel.x * m, y: accel.y * m }, true)
  }

  // Caps speed relative to the air, which moves at `air`.
  limitSpeed(max: number, air: Vec) {
    const v = sub(this.body.linvel(), air)
    const speed = Math.hypot(v.x, v.y)
    if (speed > max) this.body.setLinvel({ x: air.x + (v.x * max) / speed, y: air.y + (v.y * max) / speed }, true)
  }

  // Tipping past the knockdown angle leaves the character limp for a while,
  // then its muscles (upright torque and ride spring) ramp back in to stand it
  // up. Returns the current muscle strength from 0 to 1.
  private updateState(dt: number, up: Vec): number {
    const tilt = Math.abs(this.tiltError(up))
    if (this.limp) {
      this.state = 'down'
      this.downTime = 0
      return 0
    }
    if (this.state === 'down' || this.state === 'gettingUp') {
      this.downTime += dt
      const ramp = clamp((this.downTime - DOWN_DURATION) / GET_UP_DURATION, 0, 1)
      if (ramp === 1 && tilt < RECOVERED_TILT && Math.abs(this.body.angvel()) < RECOVERED_SPIN) {
        this.state = 'standing'
        return 1
      }
      this.state = ramp > 0 ? 'gettingUp' : 'down'
      return ramp
    }
    if (tilt > KNOCKDOWN_TILT) {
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
    if (dot(hit.normal, up) < Math.cos(MAX_WALKABLE_SLOPE)) return null
    return {
      collider: hit.collider,
      point: { x: origin.x - up.x * hit.timeOfImpact, y: origin.y - up.y * hit.timeOfImpact },
      normal: hit.normal,
      velocity: hit.collider.parent()?.linvel() ?? { x: 0, y: 0 },
      friction: hit.collider.friction(),
    }
  }

  // The legs push along the surface normal, like a real contact, so on a slope
  // they only bear the part of gravity pressing into it; the rest is left to
  // the feet's grip. Returns how much of that the legs are bearing, from 0 to
  // 1, which grip scales with, so a character taking off or barely touching
  // down can't steer.
  private applyRideSpring(dt: number, up: Vec, g: number, strength: number, ground: Ground): number {
    const pos = this.body.translation()
    const rideHeight = this.sitting ? SIT_HEIGHT : RIDE_HEIGHT
    const height = dot(sub(pos, ground.point), up)
    const speed = dot(sub(this.body.linvel(), ground.velocity), up)
    const cos = dot(ground.normal, up)
    const accel = Math.max(
      0,
      strength * cos * (g + RIDE_STIFFNESS * (rideHeight - height) - RIDE_DAMPING * speed),
    )
    const impulse = this.body.mass() * accel * dt
    this.body.applyImpulse({ x: ground.normal.x * impulse, y: ground.normal.y * impulse }, true)
    return Math.min(1, accel / (g * cos))
  }

  // Walks towards its goal, holding on with friction
  // against gravity's pull down the slope. The grip pushes at the feet, below
  // the centre of mass, so a lurch of the ground makes the body lean; how far
  // below is the wobble setting. Getting up, the feet only brace to stop her
  // sliding away from where she fell.
  private walk(dt: number, up: Vec, gravity: Vec, ground: Ground, support: number) {
    const tangent = { x: ground.normal.y, y: -ground.normal.x }
    const pos = this.body.translation()
    const groundSpeed = dot(ground.velocity, tangent)
    const relative = dot(this.body.linvel(), tangent) - groundSpeed
    const bracing = this.state === 'gettingUp'
    // Without a goal it stands still on the ground, wherever that goes.
    const wanted = this.goal && !this.sitting && !bracing
      ? clamp((this.flees ? 1 : -1) * SEEK_GAIN * dot(sub(pos, this.goal), tangent), -params.walkSpeed, params.walkSpeed)
      : groundSpeed
    let wantedRelative = clamp(wanted - groundSpeed, -params.walkSpeed, params.walkSpeed)
    if (this.cautious && wantedRelative !== 0) {
      const direction = Math.sign(wantedRelative)
      // Slow enough to stop before the edge at walking deceleration.
      const room = Math.max(0, this.edgeDistance(up, tangent, direction) - EDGE_MARGIN)
      wantedRelative = direction * Math.min(Math.abs(wantedRelative), Math.sqrt(2 * WALK_ACCEL * room))
    }
    const stride = this.stride ?? clamp(relative, -params.walkSpeed, params.walkSpeed)
    this.stride = stride + clamp(wantedRelative - stride, -WALK_ACCEL * dt, WALK_ACCEL * dt)

    const downhill = dot(gravity, tangent)
    const grip = -ground.friction * dot(gravity, ground.normal)
    this.slipping = Math.abs(downhill) > grip
    const maxDeltaV = grip * support * dt
    // Gravity will act during this step too, so allow for it now.
    const deltaV = clamp(this.stride - relative - downhill * dt, -maxDeltaV, maxDeltaV)
    // Standing still on a slope, the ground's push passes through the centre
    // of mass so it doesn't topple the character. Only the rest, which changes
    // its speed, pushes at the feet and rocks it.
    const hold = clamp(-downhill * dt, -maxDeltaV, maxDeltaV)
    const m = this.body.mass()
    this.body.applyImpulse({ x: tangent.x * m * hold, y: tangent.y * m * hold }, true)
    // Bracing pushes through the centre of mass so it doesn't fight the get-up.
    const lever = bracing ? 0 : RIDE_HEIGHT * params.wobble
    const steady = (STUMBLE_MARGIN * UPRIGHT_MAX_ACCEL * this.body.effectiveAngularInertia() * dt) / (m * lever)
    const push = m * clamp(deltaV - hold, -steady, steady)
    this.body.applyImpulseAtPoint(
      { x: tangent.x * push, y: tangent.y * push },
      { x: pos.x - up.x * lever, y: pos.y - up.y * lever },
      true,
    )
  }

  // How far along the ground, in `direction`, until there's nothing underfoot
  // but a fall into nothing. A drop onto other ground doesn't count, so it
  // will still hop down to somewhere lower.
  private edgeDistance(up: Vec, tangent: Vec, direction: number): number {
    const pos = this.body.translation()
    for (let d = LOOK_STEP; d <= LOOK_AHEAD; d += LOOK_STEP) {
      const origin = { x: pos.x + tangent.x * direction * d, y: pos.y + tangent.y * direction * d }
      const hit = this.physics.castRay(
        new RAPIER.Ray(origin, { x: -up.x, y: -up.y }), MAX_DROP, true,
        undefined, undefined, undefined, this.body,
      )
      if (!hit) return d - LOOK_STEP / 2
      if (hit.timeOfImpact > RIDE_HEIGHT + STEP_DOWN) return Infinity
    }
    return Infinity
  }

  private applyUprightTorque(dt: number, up: Vec, strength: number) {
    const error = this.tiltError(up) - this.lean
    const max = UPRIGHT_MAX_ACCEL * strength
    const accel = clamp(
      strength * (-UPRIGHT_STIFFNESS * error - UPRIGHT_DAMPING * this.body.angvel()),
      -max,
      max,
    )
    this.body.applyTorqueImpulse(accel * this.body.effectiveAngularInertia() * dt, true)
  }
}

// Opposite to gravity, or the screen's up when weightless.
export function upFrom(gravity: Vec): Vec {
  const g = Math.hypot(gravity.x, gravity.y)
  return g === 0 ? { x: 0, y: 1 } : { x: -gravity.x / g, y: -gravity.y / g }
}

export function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a))
}

