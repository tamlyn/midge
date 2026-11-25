# 06: Flick the phone to throw

**What to build:** Moving the phone pushes the character the opposite way, as if it's a passenger in the phone. A sharp upward flick throws it into the air; dropping the phone quickly leaves it hanging briefly. Combined with panning mid-air, this gets it across a gap. On desktop, space applies a scripted upward flick. See `.scratch/prototype/design.md`.

**Blocked by:** 02 (Tuning panel and pan glide), 05 (Tilt changes gravity)

**Status:** done (gain needs tuning on a real device)

- [ ] Phone linear acceleration (gravity excluded) is mapped into screen coordinates and applied to the character as `-mass × acceleration × gain`
- [ ] Input is low-pass filtered, has a dead zone so normal hand movement and walking do nothing, and is clamped
- [ ] Rotating the phone for tilt doesn't produce spurious throws
- [ ] Gain, filter, dead zone and clamp are in the tuning panel
- [ ] Space on desktop gives a representative upward flick
- [ ] Verified on device: flick-and-pan crosses a gap in the sandbox
