import RAPIER from '@dimforge/rapier2d-compat'
import { wrapAngle, type Character } from './character'
import type { Block, Disc, Vec } from './level'
import { Pose } from './pose'
import { clamp, dot } from './vec'
import type { Solid, World } from './world'

// Arms and legs are visual only: chains of points simulated here, separate from
// Rapier, so they can flail freely without ever disturbing the character's
// physics. Each chain's root is pinned to the torso; "muscles" pull the other
// points towards pose targets.

const ITERATIONS = 4
// Per-step velocity retention, standing in for air resistance on the limbs.
const AIR_DAMPING = 0.995
const POINT_RADIUS = 0.04
// Rate at which friction stops hands and feet sliding on the level, per second.
const FRICTION = 20
// Muscle spring and damping at full strength, as accelerations.
const MUSCLE_STIFFNESS = 600
const MUSCLE_DAMPING = 25
// How far a leg can swing at the hip, from straight down the body, backwards
// and forwards; and how far the knee bends back. Without these a limp leg
// dangles straight down whichever way up the body is.
const HIP_RANGE: [number, number] = [-0.5, 2.1]
const KNEE_RANGE: [number, number] = [-2.6, 0.05]
// Fraction of a joint's overreach undone per iteration, so a turn of the body
// eases the legs round instead of snapping them.
const JOINT_STIFFNESS = 0.1

// Where a hand or foot pressed against the level, in its body's coordinates.
export interface Touch {
  solid: Solid
  at: Vec
}

export type LimbKind = 'arm' | 'leg'
// Far limbs are drawn behind the torso, near ones in front.
export type LimbSide = 'far' | 'near'

interface Point {
  pos: Vec
  prev: Vec
}

interface Joint {
  kind: LimbKind
  side: LimbSide
  // Root position in torso-local coordinates (y along the torso's up axis).
  anchor: Vec
  lengths: [number, number]
}

const SKELETON: Joint[] = [
  { kind: 'arm', side: 'far', anchor: { x: -0.04, y: -0.02 }, lengths: [0.2, 0.2] },
  { kind: 'leg', side: 'far', anchor: { x: -0.05, y: -0.3 }, lengths: [0.33, 0.33] },
  { kind: 'leg', side: 'near', anchor: { x: 0.05, y: -0.3 }, lengths: [0.33, 0.33] },
  { kind: 'arm', side: 'near', anchor: { x: 0.04, y: -0.02 }, lengths: [0.2, 0.2] },
]

export class Limb {
  readonly kind: LimbKind
  readonly side: LimbSide
  readonly anchor: Vec
  readonly lengths: [number, number]
  // Root, joint (elbow or knee), end (hand or foot).
  readonly points: [Point, Point, Point]
  // Muscle strength from 0 (limp) to 1, and where the muscles pull the joint
  // and end, in screen coordinates.
  strength = 0
  targets: [Vec, Vec]
  // When set, the joint and end are placed exactly at their targets instead of
  // being pulled there, e.g. a leg on the ground.
  placed = false

  constructor(joint: Joint, character: Character) {
    this.kind = joint.kind
    this.side = joint.side
    this.anchor = joint.anchor
    this.lengths = joint.lengths
    const root = toScreen(character, joint.anchor)
    const down = { x: Math.sin(character.body.rotation()), y: -Math.cos(character.body.rotation()) }
    const mid = { x: root.x + down.x * joint.lengths[0], y: root.y + down.y * joint.lengths[0] }
    const end = { x: mid.x + down.x * joint.lengths[1], y: mid.y + down.y * joint.lengths[1] }
    this.points = [point(root), point(mid), point(end)]
    this.targets = [mid, end]
  }
}

export class Limbs {
  readonly limbs: Limb[]
  // Everywhere a hand or foot touched the level in the last update.
  touches: Touch[] = []
  private readonly pose: Pose

  constructor(physics: RAPIER.World, character: Character) {
    this.limbs = SKELETON.map((joint) => new Limb(joint, character))
    this.pose = new Pose(physics, character)
  }

  get facing(): number {
    return this.pose.facing
  }

  get footfalls(): number {
    return this.pose.footfalls
  }

  // `accel` is what the limbs feel besides their muscles: gravity plus the
  // push from the phone moving.
  update(dt: number, character: Character, world: World, accel: Vec, gravity: Vec) {
    // Roots first, so poses are worked out from where the hips are now.
    for (const limb of this.limbs) {
      const root = limb.points[0]
      root.prev = root.pos
      root.pos = toScreen(character, limb.anchor)
    }
    this.pose.apply(dt, this.limbs, gravity)
    this.touches = []
    const torso = { angle: character.body.rotation(), facing: this.pose.facing }
    for (const limb of this.limbs) stepLimb(limb, dt, world, accel, torso, this.touches)
  }
}

// The torso's angle, and which way it faces, for the limits on the legs.
interface Torso {
  angle: number
  facing: number
}

function stepLimb(limb: Limb, dt: number, world: World, accel: Vec, torso: Torso, touches: Touch[]) {
  const [root, joint, end] = limb.points
  if (limb.placed) {
    joint.prev = joint.pos
    joint.pos = { ...limb.targets[0] }
    end.prev = end.pos
    end.pos = { ...limb.targets[1] }
    return
  }

  const free = [joint, end]
  const rootMove = { x: root.pos.x - root.prev.x, y: root.pos.y - root.prev.y }

  const k = MUSCLE_STIFFNESS * limb.strength
  const c = MUSCLE_DAMPING * limb.strength
  free.forEach((p, i) => {
    const target = limb.targets[i]
    // Muscles damp motion relative to the root, so a moving body isn't braked.
    const vx = p.pos.x - p.prev.x
    const vy = p.pos.y - p.prev.y
    const ax = accel.x + k * (target.x - p.pos.x) - (c * (vx - rootMove.x)) / dt
    const ay = accel.y + k * (target.y - p.pos.y) - (c * (vy - rootMove.y)) / dt
    p.prev = p.pos
    p.pos = {
      x: p.pos.x + vx * AIR_DAMPING + ax * dt * dt,
      y: p.pos.y + vy * AIR_DAMPING + ay * dt * dt,
    }
  })

  for (let i = 0; i < ITERATIONS; i++) {
    satisfyLength(root, joint, limb.lengths[0], 0, 1)
    satisfyLength(joint, end, limb.lengths[1], 0.5, 0.5)
    if (limb.kind === 'leg') limitLeg(limb, torso)
    collide(joint, world, dt, touches)
    collide(end, world, dt, touches)
  }
}

// Moves a and b to restore their distance, sharing the correction by weight.
function satisfyLength(a: Point, b: Point, length: number, aWeight: number, bWeight: number) {
  const dx = b.pos.x - a.pos.x
  const dy = b.pos.y - a.pos.y
  const d = Math.hypot(dx, dy) || 1e-6
  const diff = (d - length) / d
  a.pos = { x: a.pos.x + dx * diff * aWeight, y: a.pos.y + dy * diff * aWeight }
  b.pos = { x: b.pos.x - dx * diff * bWeight, y: b.pos.y - dy * diff * bWeight }
}

// Eases the knee back within the hip's range and the foot within the knee's,
// measured with positive angles forwards.
function limitLeg(limb: Limb, torso: Torso) {
  const [root, knee, foot] = limb.points
  const down = torso.angle - Math.PI / 2
  const hip = clamp(wrapAngle(angleOf(root.pos, knee.pos) - down) * torso.facing, ...HIP_RANGE)
  const kneeTo = along(root.pos, down + hip * torso.facing, limb.lengths[0])
  const shift = { x: (kneeTo.x - knee.pos.x) * JOINT_STIFFNESS, y: (kneeTo.y - knee.pos.y) * JOINT_STIFFNESS }
  knee.pos = { x: knee.pos.x + shift.x, y: knee.pos.y + shift.y }
  foot.pos = { x: foot.pos.x + shift.x, y: foot.pos.y + shift.y }

  const thigh = angleOf(root.pos, knee.pos)
  const bend = clamp(wrapAngle(angleOf(knee.pos, foot.pos) - thigh) * torso.facing, ...KNEE_RANGE)
  const footTo = along(knee.pos, thigh + bend * torso.facing, limb.lengths[1])
  foot.pos = {
    x: foot.pos.x + (footTo.x - foot.pos.x) * JOINT_STIFFNESS,
    y: foot.pos.y + (footTo.y - foot.pos.y) * JOINT_STIFFNESS,
  }
}

function angleOf(from: Vec, to: Vec): number {
  return Math.atan2(to.y - from.y, to.x - from.x)
}

function along(from: Vec, angle: number, length: number): Vec {
  return { x: from.x + Math.cos(angle) * length, y: from.y + Math.sin(angle) * length }
}

// Pushes a point out of any level solid, with friction against the solid's
// motion so hands and feet drag along with the world. Returns where it touched,
// in the solid's body coordinates, if it did.
function collide(p: Point, world: World, dt: number, touches: Touch[]) {
  for (const solid of world.solids) {
    if (!solid.collider.isEnabled()) continue
    const o = solid.body.translation()
    const exit = solid.kind === 'block' ? blockExit(p.pos, solid.block, o) : discExit(p.pos, solid.disc, o)
    if (!exit) continue
    const { d, n } = exit
    p.pos = { x: p.pos.x + n.x * d, y: p.pos.y + n.y * d }
    touches.push({ solid, at: { x: p.pos.x - o.x, y: p.pos.y - o.y } })

    const wv = solid.body.linvel()
    const worldMove = { x: wv.x * dt, y: wv.y * dt }
    let rel = { x: p.pos.x - p.prev.x - worldMove.x, y: p.pos.y - p.prev.y - worldMove.y }
    const normal = dot(rel, n)
    if (normal < 0) rel = { x: rel.x - n.x * normal, y: rel.y - n.y * normal }
    const keep = Math.exp(-FRICTION * dt)
    rel = { x: rel.x * keep, y: rel.y * keep }
    p.prev = { x: p.pos.x - worldMove.x - rel.x, y: p.pos.y - worldMove.y - rel.y }
  }
}

// How far a point inside a solid must move, and in which direction, to get out.
interface Exit {
  d: number
  n: Vec
}

// The shortest way out of a block, if the point is inside it.
function blockExit(p: Vec, b: Block, o: Vec): Exit | null {
  const x0 = b.x + o.x - POINT_RADIUS
  const x1 = b.x + b.w + o.x + POINT_RADIUS
  const y0 = b.y + o.y - POINT_RADIUS
  const slope = (b.rise ?? 0) / b.w
  const normalLength = Math.hypot(1, slope)
  const y1 = b.y + b.h + o.y + slope * (p.x - b.x - o.x) + POINT_RADIUS * normalLength
  const { x, y } = p
  if (x <= x0 || x >= x1 || y <= y0 || y >= y1) return null
  const exits = [
    { d: x - x0, n: { x: -1, y: 0 } },
    { d: x1 - x, n: { x: 1, y: 0 } },
    { d: y - y0, n: { x: 0, y: -1 } },
    { d: (y1 - y) / normalLength, n: { x: -slope / normalLength, y: 1 / normalLength } },
  ]
  return exits.reduce((best, e) => (e.d < best.d ? e : best))
}

function discExit(p: Vec, disc: Disc, o: Vec): Exit | null {
  const dx = p.x - disc.x - o.x
  const dy = p.y - disc.y - o.y
  const r = Math.hypot(dx, dy)
  const reach = disc.r + POINT_RADIUS
  if (r >= reach) return null
  if (r === 0) return { d: reach, n: { x: 0, y: 1 } }
  return { d: reach - r, n: { x: dx / r, y: dy / r } }
}

export function toScreen(character: Character, local: Vec): Vec {
  const p = character.body.translation()
  const a = character.body.rotation()
  const c = Math.cos(a)
  const s = Math.sin(a)
  return { x: p.x + local.x * c - local.y * s, y: p.y + local.x * s + local.y * c }
}

function point(p: Vec): Point {
  return { pos: { ...p }, prev: { ...p } }
}
