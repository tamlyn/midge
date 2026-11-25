# 10: Pose-driven animation

**What to build:** The limbs act with intent depending on what the character is doing. Standing, arms counter-balance the body's lean. Walking, the legs step to foot targets on the ground and the arms counter-swing. Airborne, muscles relax so limbs flail, and the legs reach for the ground as it approaches. Landing, the knees bend to absorb the impact. Knocked down, limbs scramble while getting up. See `.scratch/prototype/design.md`.

**Blocked by:** 03 (Character seeks the screen centre), 08 (Knocked down and getting up), 09 (Floppy limbs and face)

**Status:** done (tunables are constants in pose.ts rather than panel settings, to keep the panel small)

- [ ] Poses are oriented relative to gravity, so they stay correct when the phone is tilted
- [ ] Walking feet are planted on the ground and stay planted relative to the world while the world moves (no foot sliding)
- [ ] Transitions between states blend muscle strength and targets rather than snapping
- [ ] Arms visibly counter the lean when the body is pushed off upright
- [ ] Landing compresses the legs in proportion to impact speed
- [ ] Key animation parameters are in the tuning panel
