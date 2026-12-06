import type { Game } from '../game'
import type { Vec } from '../level'
import type { View } from '../view'
import { Bells } from './bells'
import { Cave } from './cave'
import { Dark } from './dark'
import { Flee } from './flee'
import { FreeFall } from './freefall'
import { Lodestones } from './lodestones'
import { Memory } from './memory'
import { Rain } from './rain'
import { Recurrence } from './recurrence'
import { SunStones } from './sunstones'
import { Clockwork } from './time'
import { Transporter } from './transporter'
import { Watchers } from './watchers'

// A level's idea, beyond the basic rules. Each step, Midge's goal is first
// reset to the screen centre, then `before` runs ahead of the physics and
// `after` behind it. Drawing is in screen metres: `drawBehind` goes under
// Midge, `drawFront` over her.
export interface Mechanic {
  before?(dt: number): void
  after?(dt: number): void
  drawBehind?(ctx: CanvasRenderingContext2D, view: View): void
  drawFront?(ctx: CanvasRenderingContext2D, view: View): void
  // Which way is down at a point in level coordinates, as a unit vector (or
  // zero when weightless), if this mechanic decides it there.
  gravityAt?(at: Vec): Vec | null
  // Takes what it wants of a drag or glide, returning the rest for the world.
  pan?(delta: Vec): Vec
  // Reshapes the push Midge feels from the phone accelerating.
  jolt?(accel: Vec, dt: number): Vec
  // Midge moves with the level, air and all, rather than with the screen.
  sharesLevelFrame?: boolean
  // Reaching a flag is enough, for levels where Midge can't settle by one.
  winsOnTouch?: boolean
}

export function createMechanics(game: Game): Mechanic[] {
  const level = game.level
  const mechanics: Mechanic[] = []
  if (level.rule === 'flee') mechanics.push(new Flee(game))
  if (level.rule === 'freefall') mechanics.push(new FreeFall())
  if (level.rule === 'memory') mechanics.push(new Memory(game))
  if (level.rule === 'recurrence') mechanics.push(new Recurrence(game))
  if (level.rule === 'time') mechanics.push(new Clockwork(game))
  if (level.zones) mechanics.push(new Lodestones(level.zones))
  if (level.discs) mechanics.push(new SunStones(level.discs))
  if (level.watchers) mechanics.push(new Watchers(game))
  if (level.bells) mechanics.push(new Bells(game))
  if (level.transporter) mechanics.push(new Transporter(game))
  if (level.cloud) mechanics.push(new Rain(game))
  // These cover the scene, so they come last.
  if (level.rule === 'dark') mechanics.push(new Dark(game))
  if (level.rule === 'cave') mechanics.push(new Cave(game))
  return mechanics
}
