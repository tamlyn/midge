// Android only allows locking orientation in fullscreen, and both need a user
// gesture, so the title screen's tap doubles as the request. Failures are
// ignored so the game still runs on desktop.
// Must match the media query in index.html that swaps "Tap to play" for
// "Turn your phone sideways".
const PORTRAIT_PHONE = '(orientation: portrait) and (pointer: coarse)'

export function showTitleScreen() {
  const overlay = document.createElement('div')
  overlay.innerHTML = `
    <h1>Midge</h1>
    <div>
      <p>You move the world. Midge heads for the middle.</p>
      <p class="tap">Tap to play</p>
      <p class="turn">Turn your phone sideways</p>
    </div>
  `
  overlay.className = 'title'
  overlay.addEventListener('click', async () => {
    // Starting in portrait would make the lock spin the screen under the player.
    if (matchMedia(PORTRAIT_PHONE).matches) return
    overlay.remove()
    await enterLandscapeFullscreen()
  })
  document.body.appendChild(overlay)

  // Leaving fullscreen also releases the orientation lock.
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && !overlay.isConnected) document.body.appendChild(overlay)
  })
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
