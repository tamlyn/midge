import type { Game } from '../game'
import type { Surface, Vec } from '../level'
import type { View } from '../view'
import { Bells } from './bells'
import { Cave } from './cave'
import { Dark } from './dark'
import { Expectation } from './expectation'
import { Flee } from './flee'
import { FreeFall } from './freefall'
import { Gadflies } from './gadflies'
import { Lodestones } from './lodestones'
import { Memory } from './memory'
import { Percept } from './percept'
import { Rain } from './rain'
import { Recurrence } from './recurrence'
import { SunStones } from './sunstones'
import { Thorns } from './thorns'
import { BlockUniverse } from './time'
import { Transporter } from './transporter'
import { Waking } from './waking'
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
  // Midge moves with the level, air and all, rather than with the screen.
  sharesLevelFrame?: boolean
  // Reaching a flag is enough, for levels where Midge can't settle by one.
  winsOnTouch?: boolean
  // Seconds after finishing before the message covers the scene.
  messageDelay?: number
}

export function createMechanics(game: Game): Mechanic[] {
  const level = game.level
  const blocks = [...level.blocks, ...(level.movers ?? []).map((m) => m.block)]
  const has = (surface: Surface) => blocks.some((b) => b.surface === surface)
  const mechanics: Mechanic[] = []
  if (level.rule === 'flee') mechanics.push(new Flee(game))
  if (level.rule === 'freefall') mechanics.push(new FreeFall())
  if (level.rule === 'memory') mechanics.push(new Memory(game))
  if (level.rule === 'expectation') mechanics.push(new Expectation(game))
  if (level.rule === 'recurrence') mechanics.push(new Recurrence(game))
  if (level.rule === 'time') mechanics.push(new BlockUniverse(game))
  if (level.zones) mechanics.push(new Lodestones(level.zones))
  if (level.discs) mechanics.push(new SunStones(level.discs))
  if (has('percept')) mechanics.push(new Percept(game))
  if (has('thorns')) mechanics.push(new Thorns(game))
  if (level.watchers) mechanics.push(new Watchers(game))
  if (level.bells) mechanics.push(new Bells(game))
  if (level.transporter) mechanics.push(new Transporter(game))
  if (level.gadflies) mechanics.push(new Gadflies(game))
  if (level.cloud) mechanics.push(new Rain(game))
  if (level.rule === 'waking') mechanics.push(new Waking(game))
  // These cover the scene, so they come last.
  if (level.rule === 'dark') mechanics.push(new Dark(game))
  if (level.rule === 'cave') mechanics.push(new Cave(game))
  return mechanics
}
