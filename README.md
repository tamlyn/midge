# Midge

A physics platformer prototype where you move the world, not the character, Midge. See `.scratch/prototype/design.md`.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:5173. On desktop, drag with the mouse to pan. The ⚙ button opens the tuning panel. Add `?level=3` to the URL to jump to a level.

## Testing on an Android phone

Motion sensors only work in a secure context. `localhost` counts as one, so forward the dev server's port to the phone over USB instead of setting up certificates.

1. On the phone, enable Developer options and USB debugging, then connect it to the Mac.
2. Forward the port, either:
   - `adb reverse tcp:5173 tcp:5173`, or
   - in desktop Chrome open `chrome://inspect/#devices`, click **Port forwarding…** and add `5173` → `localhost:5173`.
3. Open http://localhost:5173 in Chrome on the phone and tap the title screen. It goes fullscreen and locks to landscape (one way round only, so you can turn the phone upside down).

`chrome://inspect` also gives you DevTools for the phone's tab.
