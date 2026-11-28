// Android only allows locking orientation in fullscreen, and both need a user
// gesture, so the title screen's tap doubles as the request. Failures are
// ignored so the game still runs on desktop.
// Must match the media query in index.html that swaps "Tap to play" for
// "Turn your phone sideways".
const PORTRAIT_PHONE = '(orientation: portrait) and (pointer: coarse)'

import type { Level } from './level'

function instruction(level: Level) {
  if (level.rule === 'flee') return 'Midge flees the screen centre. Nudge her right, then draw the flag into her path.'
  if (level.rule === 'memory') return 'Rest on mint stone. When its echo lights up, slide the next bank under Midge before it fades.'
  return 'Drag the ground left. Midge walks toward the screen centre. Bring the flag to her feet.'
}

export function showTitleScreen(levels: Level[], current: () => number, choose: (index: number) => void) {
  const overlay = document.createElement('section')
  overlay.className = 'title'
  overlay.innerHTML = `
    <header><p>Experiments in perspective</p><h1>Midge</h1></header>
    <div class="course">
      <select aria-label="Choose an experiment"></select>
      <p class="instruction"></p>
      <button class="tap">Enter the world <span aria-hidden="true">→</span></button>
      <p class="turn">Turn your phone sideways</p>
    </div>
  `
  const picker = overlay.querySelector('select')!
  levels.forEach((level, i) => {
    const chapter = level.rule ? 'Thought experiment' : 'Frames of reference'
    picker.add(new Option(`${chapter} · ${level.name}`, String(i)))
  })
  const hint = overlay.querySelector('.instruction')!
  function open() {
    picker.value = String(current())
    hint.textContent = instruction(levels[current()])
    document.body.appendChild(overlay)
  }
  picker.onchange = () => { hint.textContent = instruction(levels[Number(picker.value)]) }
  overlay.querySelector('button')!.onclick = async () => {
    if (matchMedia(PORTRAIT_PHONE).matches) return
    if (Number(picker.value) !== current()) choose(Number(picker.value))
    overlay.remove()
    await enterLandscapeFullscreen()
  }
  const library = document.createElement('button')
  library.className = 'library'
  library.textContent = 'Experiments'
  library.onclick = open
  document.body.appendChild(library)
  open()
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && !overlay.isConnected) open()
  })
  return () => overlay.isConnected
}

async function enterLandscapeFullscreen() {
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
