// Android only allows locking orientation in fullscreen, and both need a user
// gesture, so the title screen's tap doubles as the request. Failures are
// ignored so the game still runs on desktop.
export function showTitleScreen() {
  const overlay = document.createElement('div')
  overlay.innerHTML = `
    <h1>Midge</h1>
    <div>
      <p>You move the world. Midge heads for the middle.</p>
      <p class="tap">Tap to play</p>
    </div>
  `
  overlay.className = 'title'
  overlay.addEventListener('click', async () => {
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
    // Primary only, so turning the phone upside down tips the world instead of
    // flipping the screen.
    await (screen.orientation as ScreenOrientation & { lock(o: string): Promise<void> }).lock(
      'landscape-primary',
    )
  } catch {
    // Not supported here; the player can rotate the phone themselves.
  }
}
