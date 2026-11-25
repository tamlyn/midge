# 04: Play on Android

**What to build:** The prototype runs on an Android phone. Opening the app shows a tap-to-start screen; tapping enters fullscreen and locks landscape. One-finger touch drag pans the world exactly as the mouse does on desktop. Document how to load it on the phone via USB port forwarding. See `.scratch/prototype/design.md`.

**Blocked by:** 01 (Pan the world on desktop)

**Status:** done (not yet verified on a real device)

- [ ] Tap-to-start requests fullscreen then locks orientation to landscape; gracefully continues if either fails (e.g. on desktop)
- [ ] Touch drag pans the world; browser gestures (scroll, pull-to-refresh, pinch zoom, long-press menus) are suppressed
- [ ] Extra fingers beyond the first are ignored
- [ ] Canvas is sharp on high-DPI screens
- [ ] README explains phone testing with `adb reverse` or `chrome://inspect` port forwarding to `localhost`
- [ ] Verified on a real Android device at a steady frame rate
