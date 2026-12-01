import RAPIER from '@dimforge/rapier2d-compat'
import { RIDE_HEIGHT, type Character } from './character'
import type { Vec } from './level'
import type { Limb } from './limbs'
import { clamp, distance, dot, rotate, sub } from './vec'

// Decides what each limb's muscles aim for and how hard they pull, from the
// character's state.

// Time constant for blending muscle strength between poses.
const BLEND_TIME = 0.08

const LEG_STRENGTH = 1
const ARM_STRENGTH = 0.5
// Nearly limp in the air so limbs flail, but not quite, so they don't tangle.
const FLAIL_STRENGTH = 0.04
const REACH_STRENGTH = 0.35
const FALLING_ARMS_STRENGTH = 0.15
const SCRAMBLE_STRENGTH = 0.6
const BRACE_STRENGTH = 0.35
// How far out from the shoulder a bracing hand reaches for the ground.
const BRACE_REACH = 0.3
// Getting up, the feet come in this close to the hips.
const TUCK = 0.4
// Spinning or skidding faster than these after a knockdown, she's still falling.
const TUMBLE_SPIN = 2
const TUMBLE_SPEED = 1

const STEP_HEIGHT = 0.12
const MIN_SWING_TIME = 0.12
const MAX_SWING_TIME = 0.25
// How far the capture point may stray outside the feet before a step.
const SUPPORT_MARGIN = 0.05
// Steps land a little beyond the capture point so the next one isn't immediate.
const STEP_OVERSHOOT = 0.1
// Fraction of full leg length a step may reach, leaving the knee a little bent.
const STEP_REACH = 0.95
// Feet under a standing character sit this far either side of the hips.
const STANCE = 0.08
// Sitting, the feet rest this far in front of the hips and the hands this far
// behind the shoulders.
const SIT_FOOT_REACH = 0.45
const SIT_HAND_REACH = 0.15

const ARM_SWING_GAIN = 1.5
const ARM_BALANCE_GAIN = 2.5
const ARM_SPIN_GAIN = 0.15
const FALL_SPEED_FOR_ARMS_UP = 3
const LANDING_SPEED_FOR_REACH = 1
// Leaning further than this she may be going over, so her hands go out
// towards the ground rather than windmilling.
const BRACE_TILT = 1

interface Swing {
  from: Vec
  to: Vec
  t: number
  duration: number
}

// Foot positions are kept relative to the level, so planted feet move with the
// world rather than sliding.
interface Gait {
  planted: Vec | null
  swing: Swing | null
}

interface Frame {
  down: Vec
  up: Vec
  right: Vec
  g: number
  offset: Vec
}

export class Pose {
  // 1 when facing right, -1 when facing left.
  facing = 1
  // Steps completed so far, for anything that keeps time with her walking.
  footfalls = 0

  private groundBody = -1
  private readonly physics: RAPIER.World
  private readonly character: Character
  private readonly gaits = new Map<Limb, Gait>()
  private readonly desired = new Map<Limb, number>()

  constructor(physics: RAPIER.World, character: Character) {
    this.physics = physics
    this.character = character
  }

  apply(dt: number, limbs: Limb[], gravity: Vec) {
    const g = Math.hypot(gravity.x, gravity.y)
    // Weightless, the character's own feet are its down.
    const a = this.character.body.rotation()
    const down = g > 0 ? { x: gravity.x / g, y: gravity.y / g } : { x: Math.sin(a), y: -Math.cos(a) }
    // Planted feet are kept relative to whatever they stand on.
    const body = this.character.ground?.collider.parent() ?? null
    const handle = body ? body.handle : -1
    if (handle !== this.groundBody) this.clearGait()
    this.groundBody = handle
    const frame: Frame = {
      down,
      up: { x: -down.x, y: -down.y },
      right: { x: -down.y, y: down.x },
      g: g || 1,
      offset: body ? body.translation() : { x: 0, y: 0 },
    }
    this.updateFacing(frame)

    const legs = limbs.filter((l) => l.kind === 'leg')
    const arms = limbs.filter((l) => l.kind === 'arm')
    switch (this.character.state) {
      case 'standing':
        if (this.character.sitting) {
          this.clearGait()
          for (const limb of limbs) this.sit(limb, frame)
          break
        }
        // She keeps stepping however far she leans, to catch herself.
        this.walk(dt, legs, frame)
        for (const arm of arms) {
          if (Math.abs(this.tilt(frame)) > BRACE_TILT) this.brace(arm, frame, BRACE_STRENGTH)
          else this.swingArm(arm, legs, frame)
        }
        break
      case 'airborne':
        this.clearGait()
        for (const leg of legs) this.airborneLeg(leg, frame)
        for (const arm of arms) this.airborneArm(arm, frame)
        break
      case 'down':
        this.clearGait()
        for (const leg of legs) this.relax(leg)
        // Hands go out to break the fall, unless she's limp.
        for (const arm of arms) {
          if (this.character.limp || !this.tumbling(frame)) this.relax(arm)
          else this.brace(arm, frame, BRACE_STRENGTH)
        }
        break
      case 'gettingUp':
        this.clearGait()
        for (const leg of legs) this.tuck(leg, frame)
        for (const arm of arms) this.brace(arm, frame, SCRAMBLE_STRENGTH)
        break
    }

    const k = 1 - Math.exp(-dt / BLEND_TIME)
    for (const limb of limbs) {
      const target = this.desired.get(limb) ?? limb.strength
      limb.strength += (target - limb.strength) * k
    }
  }

  private updateFacing(frame: Frame) {
    const along = this.relativeSpeed(frame)
    if (Math.abs(along) > 0.3) this.facing = Math.sign(along)
  }

  // Speed along the ground relative to it.
  private relativeSpeed(frame: Frame): number {
    const v = this.character.body.linvel()
    const gv = this.character.ground?.velocity ?? { x: 0, y: 0 }
    return dot({ x: v.x - gv.x, y: v.y - gv.y }, frame.right)
  }

  private walk(dt: number, legs: Limb[], frame: Frame) {
    const hip = midpoint(legs[0].points[0].pos, legs[1].points[0].pos)
    const speed = this.relativeSpeed(frame)
    // Where the hips would have to be over a foot to stop dead: the step
    // placement that keeps a moving body from falling.
    const captureTime = Math.sqrt(RIDE_HEIGHT / frame.g)
    const capture = dot(hip, frame.right) + speed * captureTime

    const slide = this.slide(dt)
    const gaits = legs.map((leg, i) => {
      const gait = this.gait(leg)
      if (slide && gait.planted) gait.planted = add(gait.planted, slide)
      if (slide && gait.swing) {
        gait.swing.from = add(gait.swing.from, slide)
        gait.swing.to = add(gait.swing.to, slide)
      }
      if (!gait.planted && !gait.swing) {
        const spot = this.groundBelow(add(hip, scale(frame.right, i === 0 ? -STANCE : STANCE)), frame)
        if (spot) gait.planted = sub(spot, frame.offset)
      }
      if (gait.swing) {
        gait.swing.t += dt / gait.swing.duration
        if (gait.swing.t >= 1) {
          gait.planted = gait.swing.to
          gait.swing = null
          this.footfalls++
        }
      }
      return gait
    })

    // An overstretched leg steps at once; otherwise one foot steps at a time.
    const reach = legs[0].lengths[0] + legs[0].lengths[1]
    const stretched = gaits.findIndex(
      (gt, i) => gt.planted && distance(add(gt.planted, frame.offset), legs[i].points[0].pos) > reach,
    )
    // Slipping feet skate along rather than stepping.
    if (stretched >= 0 || (!slide && gaits.every((gt) => !gt.swing))) {
      const feet = gaits.map((gt) => (gt.planted ? dot(add(gt.planted, frame.offset), frame.right) : capture))
      const outside =
        capture < Math.min(...feet) - SUPPORT_MARGIN || capture > Math.max(...feet) + SUPPORT_MARGIN
      if (outside || stretched >= 0) {
        // Step with the foot furthest from where support is needed.
        const i = stretched >= 0 ? stretched : Math.abs(feet[0] - capture) > Math.abs(feet[1] - capture) ? 0 : 1
        const hipAlong = dot(hip, frame.right)
        const under = this.groundBelow(hip, frame)
        const hipHeight = under ? dot(sub(hip, under), frame.up) : reach
        const maxStep = Math.sqrt(Math.max(0, (reach * STEP_REACH) ** 2 - hipHeight ** 2))
        const along = clamp(capture + Math.sign(speed) * STEP_OVERSHOOT, hipAlong - maxStep, hipAlong + maxStep)
        const spot = this.groundBelow(add(hip, scale(frame.right, along - hipAlong)), frame)
        const from = gaits[i].planted
        if (spot && from) {
          gaits[i].swing = {
            from,
            to: sub(spot, frame.offset),
            t: 0,
            duration: clamp(MAX_SWING_TIME - Math.abs(speed) * 0.04, MIN_SWING_TIME, MAX_SWING_TIME),
          }
          gaits[i].planted = null
        }
      }
    }

    legs.forEach((leg, i) => {
      const gait = gaits[i]
      let foot: Vec | null = null
      if (gait.swing) {
        foot = add(swingPosition(gait.swing, frame), frame.offset)
      } else if (gait.planted) {
        foot = add(gait.planted, frame.offset)
      }
      if (foot) {
        // A foot left behind by a sudden lurch is dragged rather than letting
        // the leg stretch.
        foot = withinReach(leg.points[0].pos, foot, reach)
        leg.placed = true
        leg.targets = [solveKnee(leg, foot, scale(frame.right, this.facing)), foot]
        this.desired.set(leg, LEG_STRENGTH)
      } else {
        this.airborneLeg(leg, frame)
      }
    })
  }

  // How far the feet slide along the ground this step when it's too steep to
  // grip, in level coordinates.
  private slide(dt: number): Vec | null {
    const ground = this.character.ground
    if (!this.character.slipping || !ground) return null
    const tangent = { x: ground.normal.y, y: -ground.normal.x }
    const relative = sub(this.character.body.linvel(), ground.velocity)
    return scale(tangent, dot(relative, tangent) * dt)
  }

  // Legs stretch out from the hips, reaching for the ground when it's coming up
  // fast, otherwise flailing. They line up with the body rather than gravity,
  // so a tumbling character doesn't point its feet at the floor through itself.
  private airborneLeg(leg: Limb, frame: Frame) {
    leg.placed = false
    const root = leg.points[0].pos
    const reach = leg.lengths[0] + leg.lengths[1]
    const { down, forward } = this.body()
    const foot = add(root, add(scale(down, reach * 0.95), scale(forward, 0.05)))
    leg.targets = [solveKnee(leg, foot, forward), foot]
    const falling = dot(this.character.body.linvel(), frame.down) > LANDING_SPEED_FOR_REACH
    const groundNear = this.groundBelow(root, frame, 2) !== null
    this.desired.set(leg, falling && groundNear ? REACH_STRENGTH : FLAIL_STRENGTH)
  }

  // Arms swing opposite the legs and throw out against a lean to balance.
  private swingArm(arm: Limb, legs: Limb[], frame: Frame) {
    const root = arm.points[0].pos
    const opposite = legs.find((l) => l.side !== arm.side) ?? legs[0]
    const footOffset = dot(sub(opposite.points[2].pos, opposite.points[0].pos), frame.right)
    const tilt = this.tilt(frame)
    const splay = arm.side === 'near' ? 0.15 : -0.1
    const angle = clamp(
      splay + footOffset * ARM_SWING_GAIN + tilt * ARM_BALANCE_GAIN + this.character.body.angvel() * ARM_SPIN_GAIN,
      -2.6,
      2.6,
    )
    this.pointArm(arm, root, rotate(frame.down, angle))
    this.desired.set(arm, ARM_STRENGTH)
  }

  // Arms go up when falling, as if bracing; otherwise they flail.
  private airborneArm(arm: Limb, frame: Frame) {
    const falling = dot(this.character.body.linvel(), frame.down) > FALL_SPEED_FOR_ARMS_UP
    const angle = arm.side === 'near' ? 2.4 : -2.4
    this.pointArm(arm, arm.points[0].pos, rotate(frame.down, angle))
    this.desired.set(arm, falling ? FALLING_ARMS_STRENGTH : FLAIL_STRENGTH)
  }

  private relax(limb: Limb) {
    limb.placed = false
    this.desired.set(limb, 0)
  }

  // Legs stretched out in front, hands on the ground behind.
  private sit(limb: Limb, frame: Frame) {
    limb.placed = false
    const root = limb.points[0].pos
    const ground = this.groundBelow(root, frame) ?? add(root, scale(frame.down, 0.2))
    const forward = this.facing * (limb.kind === 'leg' ? SIT_FOOT_REACH : -SIT_HAND_REACH)
    const end = withinReach(root, add(ground, scale(frame.right, forward)), limb.lengths[0] + limb.lengths[1])
    const bend = limb.kind === 'leg' ? frame.up : scale(frame.right, -this.facing)
    limb.targets = [solveKnee(limb, end, bend), end]
    this.desired.set(limb, limb.kind === 'leg' ? LEG_STRENGTH : ARM_STRENGTH)
  }

  // Hands reach for the ground on the side the head is going, to break a fall
  // or push up from it. With nothing in reach they stretch out that way.
  private brace(arm: Limb, frame: Frame, strength: number) {
    arm.placed = false
    const root = arm.points[0].pos
    const reach = arm.lengths[0] + arm.lengths[1]
    const side = Math.sign(dot(this.body().up, frame.right)) || this.facing
    const out = scale(frame.right, side * (arm.side === 'near' ? BRACE_REACH : BRACE_REACH * 0.6))
    const ground = this.groundBelow(add(root, out), frame, reach)
    const hand = withinReach(root, ground ?? add(root, add(out, scale(frame.down, reach))), reach)
    arm.targets = [solveKnee(arm, hand, scale(frame.right, -side)), hand]
    this.desired.set(arm, strength)
  }

  // Feet pulled in under the hips, ready to stand, while getting up.
  private tuck(leg: Limb, frame: Frame) {
    leg.placed = false
    const root = leg.points[0].pos
    // Towards the centre of mass, which is what has to end up over the feet.
    const centre = dot(sub(this.character.position, root), frame.right)
    const under = add(root, scale(frame.right, centre * 0.5))
    const foot = withinReach(root, this.groundBelow(under, frame) ?? add(under, scale(frame.down, TUCK)), TUCK)
    leg.targets = [solveKnee(leg, foot, this.body().forward), foot]
    this.desired.set(leg, SCRAMBLE_STRENGTH)
  }

  // Still tumbling or skidding after a knockdown, rather than lying still.
  private tumbling(frame: Frame): boolean {
    const spin = Math.abs(this.character.body.angvel())
    return spin > TUMBLE_SPIN || Math.abs(this.relativeSpeed(frame)) > TUMBLE_SPEED
  }

  // The torso's own axes, with forward the way the character faces.
  private body(): { up: Vec; down: Vec; forward: Vec } {
    const a = this.character.body.rotation()
    const up = { x: -Math.sin(a), y: Math.cos(a) }
    return { up, down: scale(up, -1), forward: { x: Math.cos(a) * this.facing, y: Math.sin(a) * this.facing } }
  }

  private pointArm(arm: Limb, root: Vec, dir: Vec) {
    arm.placed = false
    const [a, b] = arm.lengths
    const elbow = add(root, scale(dir, a))
    // A slight forward bend at the elbow.
    const forearm = rotate(dir, 0.3 * this.facing)
    arm.targets = [elbow, add(elbow, scale(forearm, b))]
  }

  // Angle of the body from upright, positive when rotated anticlockwise.
  private tilt(frame: Frame): number {
    const upAngle = Math.atan2(-frame.up.x, frame.up.y)
    const a = this.character.body.rotation() - upAngle
    return Math.atan2(Math.sin(a), Math.cos(a))
  }

  private gait(leg: Limb): Gait {
    let gait = this.gaits.get(leg)
    if (!gait) {
      gait = { planted: null, swing: null }
      this.gaits.set(leg, gait)
    }
    return gait
  }

  private clearGait() {
    this.gaits.clear()
  }

  // Ground directly below a point (along gravity), searching from a little
  // above it so a point just inside a step still finds its top.
  private groundBelow(point: Vec, frame: Frame, maxDistance = RIDE_HEIGHT + 0.5): Vec | null {
    const lift = 0.5
    const origin = add(point, scale(frame.up, lift))
    const hit = this.physics.castRay(
      new RAPIER.Ray(origin, frame.down),
      maxDistance + lift,
      true,
      undefined,
      undefined,
      undefined,
      this.character.body,
    )
    return hit ? add(origin, scale(frame.down, hit.timeOfImpact)) : null
  }
}

// Places the knee for a two-segment leg reaching from its root to `foot`,
// bending towards `bend`.
function solveKnee(leg: Limb, foot: Vec, bend: Vec): Vec {
  const hip = leg.points[0].pos
  const [a, b] = leg.lengths
  const dx = foot.x - hip.x
  const dy = foot.y - hip.y
  const length = Math.hypot(dx, dy) || 1e-4
  const d = clamp(length, 1e-4, a + b - 1e-4)
  const ux = dx / length
  const uy = dy / length
  const along = (a * a - b * b + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, a * a - along * along))
  let px = -uy
  let py = ux
  if (px * bend.x + py * bend.y < 0) {
    px = -px
    py = -py
  }
  return { x: hip.x + ux * along + px * h, y: hip.y + uy * along + py * h }
}

// The foot rises early and moves across late, so stepping up onto a ledge
// clears its edge; it also arcs over the higher of the two ends.
function swingPosition(swing: Swing, frame: Frame): Vec {
  const { from, to, t } = swing
  const delta = sub(to, from)
  const rise = dot(delta, frame.up)
  const across = sub(delta, scale(frame.up, rise))
  const riseProgress = rise > 0 ? Math.sin((Math.PI / 2) * Math.min(1, t * 1.5)) : t * t
  const acrossProgress = rise > 0 ? t * t : t
  const arc = Math.sin(Math.PI * t) * STEP_HEIGHT
  return add(from, add(scale(across, acrossProgress), scale(frame.up, rise * riseProgress + arc)))
}

function withinReach(root: Vec, point: Vec, reach: number): Vec {
  const d = distance(root, point)
  return d <= reach ? point : lerp(root, point, reach / d)
}

function add(a: Vec, b: Vec): Vec {
  return { x: a.x + b.x, y: a.y + b.y }
}

function scale(v: Vec, k: number): Vec {
  return { x: v.x * k, y: v.y * k }
}

function lerp(a: Vec, b: Vec, t: number): Vec {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

function midpoint(a: Vec, b: Vec): Vec {
  return lerp(a, b, 0.5)
}
