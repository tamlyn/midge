# 05: Tilt changes gravity

**What to build:** Gravity follows real-world gravity. Rotating the phone turns walls into floors: the character falls towards whatever is physically down and its upright torque aims away from it. On desktop, arrow keys rotate the gravity direction. See `.scratch/prototype/design.md`.

**Blocked by:** 04 (Play on Android)

**Status:** done (sensor mapping not yet verified on a real device)

- [ ] Gravity direction comes from the accelerometer's gravity vector projected onto the screen plane, correctly mapped for the locked landscape orientation
- [ ] Gravity magnitude is constant regardless of phone pitch
- [ ] When the in-plane component is below a tunable threshold (phone near flat), the last direction is kept
- [ ] Sensor input is smoothed enough to avoid jitter without feeling laggy (tunable)
- [ ] Arrow keys rotate the gravity direction on desktop
- [ ] The upright torque and centre-seeking walk both use the current gravity direction
- [ ] The tall shaft in the sandbox can be climbed by rotating the phone
