# Battle Cannon: Tactical Wars studio review

## Approval and scope

Begin the studio review and its in-scope improvement pass when the project owner approves this brief. The orchestrator then assigns the work below to specialist agents. Combine roles when agent capacity is limited and keep a cross-review for changes.

Review the playable HTML5 build against the expectations of polished browser artillery games. Use the current build as the baseline and compare it with a small set of relevant games for readability, pacing, audiovisual feedback, and ease of play. Translate those observations into changes that suit Tactical Wars and preserve its original art direction.

Keep the Retro Wave opening and the visible Flashback toggle. Preserve the archived Flashback files. Support desktop Edge and mobile landscape, including direct-file launch on Windows. Keep changes local for this review. Publishing requires separate authorization.

## Production art and controls

- Use original generated raster artwork for production sprites, vehicle portraits, mission art, props, and gameplay icons. Prepare sprite atlases or isolated alpha cutouts with consistent lighting, scale, and mount points. Procedural rendering can animate or composite the art and provide particles, lighting, and terrain masks. Block quality sign-off if a production art slot still relies on a geometric placeholder or a text glyph.
- Give every mission a recognizable background encounter with generated silhouettes, environment plates, or layered sprites. Combine them with parallax, flight passes, searchlights, muzzle flashes, sparks, tracers, lit smoke, and distant hits as appropriate to the location. A static plate can work when the animated lighting reveals activity in it. Check that action is visible in the first few seconds and continues through a normal turn.
- Target the owner's 8/10 background intensity. Fighters should cross the arena in roughly 3–4 seconds, with overlapping flights and impacts across several mountain and sky regions. Vary the location and timing of the distant bursts throughout the turn. Cargo and patrol craft retain a distinct heavier pace.
- Build the knockout in separate layers. Use a ground-free, alpha-transparent blast centered on the destroyed tank. Occlude it against current terrain, and sample the live slope for light, dust, and debris. Check both sides on a crest, a steep slope, and a crater edge after terrain deformation. A horizontal floor baked into a blast sprite fails review.
- Keep scenery and playable threats visually distinct. Control contrast, flash intensity, and cadence so aiming, crates, and marked impact zones stay readable. Preserve hazard legibility in reduced-motion mode and measure frame pacing on mobile.
- Keep available weapons and defenses in one visible, directly selectable row of generated item icons. Show selection and stock at a glance and make the item name and effect available on focus or selection. Support touch in landscape and keyboard selection in Edge. With a full inventory, allow inline horizontal scrolling where needed. Space fires on desktop and touch users have a separate fire control.
- Desktop starts each player turn in Aim mode. Up/Down set the angle and Left/Right set power, or move the orbital marker for Orbital Strike. M and a visible button switch Left/Right to Drive mode. Finishing movement, exhausting fuel, or selecting a weapon returns to Aim without consuming the turn. A held steering arrow must be released before it adjusts power. Check that arrows and Space work immediately after using a weapon slot by mouse or keyboard, and that game shortcuts stay inactive during pauses, settings, and the opponent's turn. Keep this mode switch out of the mobile landscape controls.

## Studio assignments

| Role | Assignment |
| --- | --- |
| Studio orchestrator and creative director | Set the quality bar, assign owners and reviewers, sequence dependent changes, resolve cross-discipline tradeoffs, and sign off on the final report. |
| Gameplay and level designer | Review vehicle scale, starting distance, turn length, fuel, crate routes, weapon roles, terrain damage, wind, rain, gravity, and AI. Play against the computer across missions and judge whether players have meaningful choices between reaching a crate, preserving cover, and lining up a shot. |
| Visual and UI art director | Own generated art, sprite prep, legible item icons, and map-specific background asset sheets. Verify vehicles at several aim angles and on slopes. |
| UX and controls designer | Own the persistent weapon row, keyboard and touch interactions, selection and ammo feedback, and the full-inventory layout. Test that selection never consumes a turn. |
| VFX and animation designer | Own the background encounter choreography as well as recoil, trails, impacts, debris, and terrain deformation. Check that foreground gameplay remains readable and effects respect reduced-motion settings. |
| Audio director | Give the menu a rotating score and each location its own arcade soundtrack. Review the arrangements for contrast, sectional development, and loop quality. Check that shots, impacts, and knockout have distinct signatures and that the mix works on laptop and phone speakers where available. Test cue routing, activation, pause and resume, mute, and volume controls. |
| QA and performance engineer | Own reproducible bug reports and regression verification. Test the installed Edge file and an HTTP preview. Cover landscape touch controls, fullscreen, orientation handling, loading, asset weight, frame pacing under heavy effects, and the Flashback round trip. Record device or browser gaps. |

## Workflow and handoffs

1. **Kickoff and baseline.** The orchestrator identifies one shared build and assigns each specialist a review area. QA captures the reported Siege Tank menu issue with the selected vehicle, browser, and viewport, then checks the other two vehicles under the same conditions. Gameplay plays a complete match and spot-checks wind, rain, and low gravity on the relevant maps.
2. **Parallel review.** Specialists inspect the shared build and hand findings to the orchestrator. Each finding includes player impact, evidence or reproduction steps, severity, a proposed fix, and a verification check.
3. **Triage and assignments.** The orchestrator consolidates findings, prioritizes broken or misleading interactions, and selects the highest-impact polish changes supported by the playtest. Each selected change gets one owner, a reviewer, and clear acceptance criteria. Sequence edits that touch the same files. Align gameplay and art on vehicle size, camera framing, movement, and pickup placement before either changes those values. Coordinate VFX and audio around the timing of the final knockout.
4. **Implementation and cross-review.** Each owner implements their assigned changes and sends the reviewer evidence against the acceptance criteria. The orchestrator integrates the reviewed changes and regenerates the offline bundle with `node bundle-game.mjs` when Tactical Wars modules change.
5. **QA and sign-off.** QA checks the integrated build in Edge, verifies the Flashback files are unchanged, and reopens failed checks for their owners. Label emulated touch results separately from physical-device results. The orchestrator signs off on the verified changes and delivers the fixes, before-and-after evidence where available, test coverage, and ranked remaining work. Escalate scope changes and unresolved product decisions to the project owner.
