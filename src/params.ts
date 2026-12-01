// The handful of values worth tuning on the phone; the tuning panel builds
// itself from this list. Everything else is a constant next to the code that
// uses it. Units are metres and seconds.
export type Definition =
  | { label: string; value: number; min: number; max: number }
  | { label: string; value: boolean }

export const definitions = {
  gravity: { label: 'Gravity', value: 20, min: 5, max: 60 },
  // Speed at which air resistance (still relative to the screen) balances
  // gravity. Stops sudden pans and shoves from flinging the character away.
  topSpeed: { label: 'Top speed', value: 8, min: 2, max: 30 },
  // How much a sudden pan rocks the character, up to knocking it over.
  wobble: { label: 'Wobble', value: 0.45, min: 0, max: 1 },
  walkSpeed: { label: 'Walk speed', value: 2.5, min: 0.5, max: 8 },
  flickStrength: { label: 'Flick strength', value: 5, min: 0, max: 20 },
  panGlide: { label: 'Glide after swipe', value: true },
  music: { label: 'Music volume', value: 0.5, min: 0, max: 1 },
} satisfies Record<string, Definition>

export type Params = {
  -readonly [K in keyof typeof definitions]: (typeof definitions)[K]['value'] extends boolean
    ? boolean
    : number
}

export function defaults(): Params {
  const out: Record<string, number | boolean> = {}
  for (const [key, def] of Object.entries(definitions)) out[key] = def.value
  return out as Params
}

export const params: Params = defaults()
