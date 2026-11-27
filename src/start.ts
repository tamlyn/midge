// Android only allows locking orientation in fullscreen, and both need a user
// gesture, hence a tap-to-start screen. Failures are ignored so the game still
// runs on desktop.
export function showStartScreen() {
  const overlay = document.createElement('div')
  overlay.textContent = 'Tap to start'
  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(0,0,0,0.6)',
    color: '#f2efe6',
    font: 'bold 32px system-ui, sans-serif',
    zIndex: '1002',
  })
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
    await (screen.orientation as ScreenOrientation & { lock(o: string): Promise<void> }).lock('landscape-primary')
  } catch {
    // Not supported here; the player can rotate the phone themselves.
  }
}
