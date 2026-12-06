import type { Level } from './level'

// Android only allows locking orientation in fullscreen, and both need a user
// gesture, so the first tap doubles as the request. Failures are ignored so the
// game still runs on desktop.
// Must match the media query in index.html that swaps the enter button for
// "Turn your phone sideways".
const PORTRAIT_PHONE = '(orientation: portrait) and (pointer: coarse)'

// A level by its index, or null for the intro.
export type Choice = number | null

export interface Menus {
  // The title screen, with `selected` picked.
  openTitle(selected: Choice): void
  // A bare prompt over the intro, to get the tap that unlocks fullscreen and
  // sound without showing the title before Midge has walked out of the cave.
  openStart(): void
  isOpen(): boolean
}

export function createMenus(intro: Level, levels: Level[], current: () => Choice, choose: (c: Choice) => void): Menus {
  const levelOf = (c: Choice) => (c === null ? intro : levels[c])

  const title = overlay(`
    <header><h1>Midge</h1></header>
    <div class="course">
      <select aria-label="Choose a level"></select>
      <p class="instruction"></p>
      <button class="tap">Enter the world <span aria-hidden="true">→</span></button>
      <p class="turn">Turn your phone sideways</p>
    </div>
  `)
  const picker = title.querySelector('select')!
  picker.add(new Option('The cave (intro)', 'intro'))
  levels.forEach((level, i) => picker.add(new Option(`${i + 1}. ${level.name}`, String(i))))
  const picked = (): Choice => (picker.value === 'intro' ? null : Number(picker.value))
  const hint = title.querySelector('.instruction')!
  picker.onchange = () => { hint.textContent = levelOf(picked()).hint }
  onEnter(title, () => choose(picked()))

  const start = overlay(`
    <header></header>
    <div class="course">
      <p class="instruction">${intro.hint}</p>
      <button class="tap">Begin <span aria-hidden="true">→</span></button>
      <p class="turn">Turn your phone sideways</p>
    </div>
  `)
  onEnter(start, () => {})

  const menus: Menus = {
    openTitle(selected) {
      start.remove()
      picker.value = selected === null ? 'intro' : String(selected)
      hint.textContent = levelOf(selected).hint
      document.body.appendChild(title)
    },
    openStart() {
      document.body.appendChild(start)
    },
    isOpen: () => title.isConnected || start.isConnected,
  }

  const library = document.createElement('button')
  library.className = 'library'
  library.textContent = 'Levels'
  library.onclick = () => menus.openTitle(current())
  document.body.appendChild(library)
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && !menus.isOpen()) menus.openTitle(current())
  })
  return menus
}

function overlay(html: string): HTMLElement {
  const section = document.createElement('section')
  section.className = 'title'
  section.innerHTML = html
  return section
}

function onEnter(section: HTMLElement, then: () => void) {
  section.querySelector('button')!.onclick = async () => {
    if (matchMedia(PORTRAIT_PHONE).matches) return
    then()
    section.remove()
    await enterLandscapeFullscreen()
  }
}

async function enterLandscapeFullscreen() {
  if (document.fullscreenElement) return
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
  } catch {
    return
  }
  try {
    // Locked to one way round, so turning the phone upside down tips the world
    // instead of flipping the screen. Whichever way it's already held, so the
    // lock itself doesn't flip it.
    const current = screen.orientation.type
    await (screen.orientation as ScreenOrientation & { lock(o: string): Promise<void> }).lock(
      current.startsWith('landscape') ? current : 'landscape-primary',
    )
  } catch {
    // Not supported here; the player can rotate the phone themselves.
  }
}
