import { clamp, dot, type Character } from './character'
import type { Vec } from './level'
import type { World } from './world'

// Arms and legs are visual only: chains of points simulated here, separate from
// Rapier, so they can flail freely without ever disturbing the character's
// physics. Each chain's root is pinned to the torso; "muscles" pull the other
// points towards pose targets.

const ITERATIONS = 4
// Per-step velocity retention, standing in for air resistance on the limbs.
const AIR_DAMPING = 0.995
const POINT_RADIUS = 0.04
const FRICTION = 0.6
// Muscle spring and damping at full strength, as accelerations.
const MUSCLE_STIFFNESS = 600
const MUSCLE_DAMPING = 25

// A weak pull keeps limbs roughly in place without hiding their swing.
const STANDING_STRENGTH = 0.25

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
  { kind: 'arm', side: 'far', anchor: { x: -0.04, y: 0.06 }, lengths: [0.22, 0.22] },
  { kind: 'leg', side: 'far', anchor: { x: -0.05, y: -0.3 }, lengths: [0.27, 0.27] },
  { kind: 'leg', side: 'near', anchor: { x: 0.05, y: -0.3 }, lengths: [0.27, 0.27] },
  { kind: 'arm', side: 'near', anchor: { x: 0.04, y: 0.06 }, lengths: [0.22, 0.22] },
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
  strength = STANDING_STRENGTH
  targets: [Vec, Vec]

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
  // 1 when facing right, -1 when facing left.
  facing = 1

  constructor(character: Character) {
    this.limbs = SKELETON.map((joint) => new Limb(joint, character))
  }

  // `accel` is what the limbs feel besides their muscles: gravity plus the
  // push from the phone moving.
  update(dt: number, character: Character, world: World, accel: Vec, down: Vec) {
    this.updateFacing(character, down)
    for (const limb of this.limbs) {
      setStandingPose(limb, character, down, this.facing)
      stepLimb(limb, dt, character, world, accel)
    }
  }

  private updateFacing(character: Character, down: Vec) {
    const right = { x: -down.y, y: down.x }
    const groundVelocity = character.ground?.velocity ?? { x: 0, y: 0 }
    const v = character.body.linvel()
    const along = dot({ x: v.x - groundVelocity.x, y: v.y - groundVelocity.y }, right)
    if (Math.abs(along) > 0.3) this.facing = Math.sign(along)
  }
}

function setStandingPose(limb: Limb, character: Character, down: Vec, facing: number) {
  const root = limb.points[0].pos
  const right = { x: -down.y, y: down.x }
  const [a, b] = limb.lengths
  if (limb.kind === 'arm') {
    // Hanging, splayed slightly away from the body.
    const splay = limb.side === 'near' ? 0.25 : -0.25
    const dir = { x: down.x + right.x * splay, y: down.y + right.y * splay }
    const n = Math.hypot(dir.x, dir.y)
    limb.targets = [
      { x: root.x + (dir.x / n) * a, y: root.y + (dir.y / n) * a },
      { x: root.x + (dir.x / n) * (a + b), y: root.y + (dir.y / n) * (a + b) },
    ]
  } else {
    // Knees bent a little forwards, feet under the hips.
    const reach = clamp(a + b - 0.02, 0, a + b)
    const kneeForward = 0.08 * facing
    limb.targets = [
      {
        x: root.x + down.x * reach * 0.5 + right.x * kneeForward,
        y: root.y + down.y * reach * 0.5 + right.y * kneeForward,
      },
      { x: root.x + down.x * reach, y: root.y + down.y * reach },
    ]
  }
  limb.strength = character.state === 'down' ? 0 : STANDING_STRENGTH
}

function stepLimb(limb: Limb, dt: number, character: Character, world: World, accel: Vec) {
  const [root, ...free] = limb.points
  const rootTarget = toScreen(character, limb.anchor)
  const rootMove = { x: rootTarget.x - root.pos.x, y: rootTarget.y - root.pos.y }
  root.prev = root.pos
  root.pos = rootTarget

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
    satisfyLength(root, limb.points[1], limb.lengths[0], true)
    satisfyLength(limb.points[1], limb.points[2], limb.lengths[1], false)
    for (const p of free) collide(p, world, dt)
  }
}

function satisfyLength(a: Point, b: Point, length: number, aPinned: boolean) {
  const dx = b.pos.x - a.pos.x
  const dy = b.pos.y - a.pos.y
  const d = Math.hypot(dx, dy) || 1e-6
  const diff = (d - length) / d
  if (aPinned) {
    b.pos = { x: b.pos.x - dx * diff, y: b.pos.y - dy * diff }
  } else {
    a.pos = { x: a.pos.x + dx * diff * 0.5, y: a.pos.y + dy * diff * 0.5 }
    b.pos = { x: b.pos.x - dx * diff * 0.5, y: b.pos.y - dy * diff * 0.5 }
  }
}

// Pushes a point out of any level block, with friction against the block's
// motion so hands and feet drag along with the world.
function collide(p: Point, world: World, dt: number) {
  const o = world.offset
  const wv = world.body.linvel()
  for (const b of world.level.blocks) {
    const x0 = b.x + o.x - POINT_RADIUS
    const x1 = b.x + b.w + o.x + POINT_RADIUS
    const y0 = b.y + o.y - POINT_RADIUS
    const y1 = b.y + b.h + o.y + POINT_RADIUS
    const { x, y } = p.pos
    if (x <= x0 || x >= x1 || y <= y0 || y >= y1) continue

    const exits = [
      { d: x - x0, n: { x: -1, y: 0 } },
      { d: x1 - x, n: { x: 1, y: 0 } },
      { d: y - y0, n: { x: 0, y: -1 } },
      { d: y1 - y, n: { x: 0, y: 1 } },
    ]
    const { d, n } = exits.reduce((best, e) => (e.d < best.d ? e : best))
    p.pos = { x: x + n.x * d, y: y + n.y * d }

    const worldMove = { x: wv.x * dt, y: wv.y * dt }
    let rel = { x: p.pos.x - p.prev.x - worldMove.x, y: p.pos.y - p.prev.y - worldMove.y }
    const normal = dot(rel, n)
    if (normal < 0) rel = { x: rel.x - n.x * normal, y: rel.y - n.y * normal }
    rel = { x: rel.x * (1 - FRICTION), y: rel.y * (1 - FRICTION) }
    p.prev = { x: p.pos.x - worldMove.x - rel.x, y: p.pos.y - worldMove.y - rel.y }
  }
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
