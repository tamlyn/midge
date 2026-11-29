import type { Game } from '../game'
import type { View } from '../view'
import { Bells } from './bells'
import { Cave } from './cave'
import { Cloud } from './cloud'
import { Dark } from './dark'
import { Expectation } from './expectation'
import { Gadflies } from './gadflies'
import { Memory } from './memory'
import { Percept } from './percept'
import { Recurrence } from './recurrence'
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
}

export function createMechanics(game: Game): Mechanic[] {
  const level = game.level
  const blocks = [...level.blocks, ...(level.movers ?? []).map((m) => m.block)]
  const has = (surface: string) => blocks.some((b) => b.surface === surface)
  const mechanics: Mechanic[] = []
  if (level.rule === 'memory') mechanics.push(new Memory(game))
  if (level.rule === 'expectation') mechanics.push(new Expectation(game))
  if (level.rule === 'recurrence') mechanics.push(new Recurrence(game))
  if (level.rule === 'time') mechanics.push(new BlockUniverse(game))
  if (has('percept')) mechanics.push(new Percept(game))
  if (has('thorns')) mechanics.push(new Thorns(game))
  if (level.watchers) mechanics.push(new Watchers(game))
  if (level.bells) mechanics.push(new Bells(game))
  if (level.transporter) mechanics.push(new Transporter(game))
  if (level.gadflies) mechanics.push(new Gadflies(game))
  if (level.cloud) mechanics.push(new Cloud(game))
  if (level.rule === 'waking') mechanics.push(new Waking(game))
  // These cover the scene, so they come last.
  if (level.rule === 'dark') mechanics.push(new Dark(game))
  if (level.rule === 'cave') mechanics.push(new Cave(game))
  return mechanics
}
