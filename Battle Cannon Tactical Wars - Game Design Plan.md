# 02. Battle Cannon: Tactical Wars — Game Design Plan

**Status:** Living design and production context for the playable Tactical Wars build.

Tactical Wars is a side-view HTML5 artillery duel for mobile landscape and desktop. One player-controlled vehicle faces one computer-controlled vehicle across a wide, destructible battlefield. A typical battle should take 5–8 minutes. The signature play is shooting the ground out from under an opponent and watching the vehicle slide, fall, or lose its cover. The game rewards accurate shots, smart positioning, and accepting a real risk for better ammunition.

## Production art and UX direction

- Generate original raster assets for sprites, portraits, terrain art, set dressing, and iconography. Create readable item silhouettes and consistent vehicle facing, lighting, scale, and attachment points. Prepare transparent cutouts and atlases for production. Use the renderer to composite and animate the images, simulate terrain, and add lighting and particles.
- Give each battle a background story that plays throughout the match. Ridge Duel has fighter passes and bursts along the ridge. Supply Run has cargo traffic and escort fire. Rain Cut has gunships, moving searchlights, and rain-lit flashes. Orbital Signal has drone skirmishes around the relay. Far Side has alien patrols and saucers. Compose generated scenery and sprite layers, then animate movement, sparks, tracer runs, and brief light reveals across otherwise static layers. Keep the battlefield, the live aiming trace, and hazard warnings legible throughout.
- Put the available weapons and defenses in a single persistent row of generated icons, with the default attack first. Show stock and selected state on each slot. Show the active item name and effect near the row. Clicking, tapping, or confirming a slot selects it. Space commits the selected action on desktop. Touch uses the separate on-screen action button. Verify full-inventory access at narrow landscape widths.
- Aim for an 8/10 background battle intensity. Jet passes should take roughly 3–4 seconds across the full view. Let flights, tracer bursts, and distant detonations overlap across the width and depth of each map, including multiple parts of the mountain ranges. Vary burst locations and timing. Distant effects remain visually distinct from live ammo and marked hazards.
- The knockout follows the destroyed vehicle and the current ground shape. Layer an airborne, ground-free sprite over the scene, occlude it behind ridges, and light the actual crater walls. Emit dust at the current contact points and let debris fall onto the contour. Check both teams on a flat surface, slope, ridge, and cliff or crater edge. Preserve a clear view of the resulting scar.

## Opening and Flashback

- Keep the original **Retro Wave** starting screen intact, including its appearance, wording, and tape-start interaction. Verify its existing behavior before integrating new music or navigation.
- After the opening, enter the Tactical Wars menu by default. Put a visible **Flashback** toggle there so the original Battle Cannon is always one choice away.
- Flashback preserves the original gameplay, difficulty choices, classic and triple shells, and retro presentation. Give players a clear return to Tactical Wars, and keep match state separate between the two versions.
- Use the original Battle Cannon as the preservation baseline and Mountain Rescue as the reference for switching modes. [Battle Cannon](https://mjv1981-art.github.io/Battle-Cannon/) · [Mountain Rescue](https://mjv1981-art.github.io/App-Portal/mountain-rescue/)

## Battle rules and battlefield scale

1. At the start of a turn, show the active side, the available supplies, and the current wind direction and strength. Keep wind steady through the shot.
2. Let the active vehicle stay put or move within a limited allowance. Reversing consumes allowance. Driving over a crate collects it, and collected ammo is usable that turn.
3. Let the player choose an attack or defensive action. For aimed shots, show angle, power, and only the beginning of the expected arc. Firing or deploying a defense commits the turn.
4. Resolve flight, impact, damage, terrain change, and then movement caused by the changed terrain. Let vehicles and affected crates settle before staging the next turn or declaring the result. Keep the decisive impact and final result in view.
5. A vehicle loses at zero health or after falling into a clearly marked lethal hazard. Losing both vehicles in the same resolution is a draw. Ordinary craters should remain recoverable by driving out or reshaping a route with the default weapon.

Use the wide Rain Cut concept as the scale reference. Keep the in-world vehicle sprites small and the opening positions across a valley or ridgeline. Use a subtle marker or outline to identify the active vehicle without increasing its hit area. A contested crate should normally take more than one turn to reach from the starting position. Getting it should leave a long shot, an exposed position, or a climb back to cover. Check this on the finished map with each vehicle's movement allowance.

Show crate contents before the player commits. Most crates provide special ammo. Occasionally offer repairs or a defensive item. Put crates where the player weighs the reward against the route and the enemy has a chance to contest it. Each vehicle always has a default attack, so a battle can be won without collecting crates.

## Selectable vehicles

Offer one vehicle choice before battle. Show movement, armor, the default attack, and the main tradeoff in the selection screen. Start each class with an unlimited default attack and one limited special. Pickups give access to other options while class strengths remain visible.

| Vehicle | Strength | Tradeoff |
|---|---|---|
| Battle Tank | Accurate direct fire, balanced grip and armor | Average movement and a wider rocket spread than the Rocket Carrier |
| Rocket Carrier | A tighter volley for covering slopes and catching nearby targets | Light armor and weaker single hits |
| Siege Tank | Heavy armor and the strongest terrain removal | Slow movement makes routes and supply runs harder to change |

Prototype with the Battle Tank first. Add the Rocket Carrier and Siege Tank after the long-range duel works. Treat the number of default rockets, class modifiers, movement allowances, and health as playtest values.

## Arsenal and defenses

| Option | Role and visible effect |
|---|---|
| Direct Shell | Rewards an accurate hull hit. Strong direct damage and a small crater on dirt. |
| Crater Shell | Removes cover or a vehicle's footing. Makes a wide cut in dirt and a smaller chip in rock. |
| Push Shell | Knocks a tank away from the impact. Modest damage and little permanent terrain change. |
| Rocket Volley | Covers a slope with several visible trails and impacts. The Rocket Carrier groups its rockets more tightly. |
| Fire Gel | Leaves a visible patch of fictional burning liquid that damages a vehicle ending its turn inside it. Rain shortens the patch's lifespan. |
| Orbital Strike | Marks a target zone and spends the caller's attack. The opponent gets one movement opportunity before the strike lands. Show the target and timing on both turns. |
| Armor Kit | Fits a visible plate that absorbs part of the next hit before breaking. The impact can still remove the ground beneath the vehicle. |
| Deployable Shelter | Places temporary cover that blocks shots intersecting it. An arc can clear it and terrain damage can remove its footing. |

Use dirt and rock as the first surface materials. Make the collision surface match the visible ground after a hit. Dirt deforms readily and loses grip when wet. Rock holds its shape better and has a distinct hit sound and effect. Nearby terrain damage from a vehicle's destruction must remain visible at the result screen. Keep decorative fragments separate from damage so each outcome is readable.

## Weather, missions, and worlds

Wind affects shell flight and is shown before each shot. Rain visibly reduces grip on dirt and shortens Fire Gel duration. Rock offers firmer footing. The computer follows the same terrain, pickup, weather, and movement rules as the player. It should sometimes miss, correct its aim, or aim at terrain when removing support matters more than a direct hit.

| Earth mission | Lesson |
|---|---|
| Ridge Duel | Aimed shots, short arc preview, and a crater that changes cover |
| Supply Run | Crates, the cost of leaving cover, and where a rocket or push shot is useful |
| Rain Cut | Wet slopes, stable rock, knockback, and marked hazards |
| Later scenarios | Introduce Fire Gel, armor, shelter, and the orbital warning one at a time. |

Offer a quick rematch after every result. Add a low-gravity world after Earth plays well. Its longer arcs and slower falls should change aiming and positioning while preserving familiar controls and weapon roles.

## Sprites, shots, and impact

Use original stylized 2D vehicles with clean mechanical silhouettes. Keep eyes and facial features out of vehicle sprites, portraits, and HUD icons. Use colored trim and vehicle shape to distinguish sides and classes.

| Animation | Starting art budget |
|---|---|
| Track movement | 8 looping frames. Link playback speed to vehicle speed. |
| Turret and barrel | Separate rotating pieces so aim reads smoothly. |
| Recoil | 4–6 frames for kick and return. |
| Damage | Intact, damaged, and critical hull artwork. Use smoke and sparks as readable cues. |
| Destruction | 16 frames for the main burst and breakup, supported by separate sparks, smoke, and scattered parts. |

Every vehicle-fired shot emits muzzle smoke, and every projectile in flight has a readable trace or fading trail. Off-screen support strikes get a clear incoming effect. Every explosion gives the battlefield a camera jolt scaled to the impact, while the HUD stays stable. The knockout is the brightest blast and strongest shake, with a white-hot flash, bright sparks, fragments, dirt, and a persistent scar. Give the player a moment to see the blast before showing the result. Offer reduced shake and flash settings. Check the effects at actual phone size, where the shells and small sprites still need to read clearly.

## Music and sound

- **Retro Wave opening.** Preserve the original audio behavior around the tape-start interaction. Start the new menu track once the opening finishes and the player has enabled sound. Keep Flashback's original sound and music in its own mode.
- **Menu music.** Rotate complementary arcade themes with enough space for menu navigation. Resume the menu playlist when returning from a battle.
- **Battle music.** Give each mission three sequential original pieces and a separate urgent fourth cue. Use recorded acoustic instruments and percussion for the ensemble scores, with distinct rhythms, melodies, and arrangements across locations. Switch to the local danger cue at or below 25% of the human vehicle’s maximum health. After repair above the threshold, resume the regular sequence. Preserve effects and knockout tails during soundtrack changes.
- **Mix and feedback.** Give shots, incoming orbital warnings, pickups, and impact sounds distinct cues. Briefly lower music under the knockout so the finishing blast is unmistakable. Provide separate Music and Effects controls, plus mute, and remember those settings. Pause game audio when the player pauses or backgrounds the match.
- **Asset selection.** Audition generated or sourced options against the menu and a long battle capture. Choose tracks for loop quality, character, and clarity alongside effects. Record origin, usage terms, and any required attribution before selecting music for distribution. Listen on phone speakers and headphones before accepting the mix.

## Mobile landscape and fullscreen

Make landscape the play layout. Place movement under the left thumb and aim, power, weapon choice, and a separate Fire button on the right. Keep wind, active turn, ammo, and health readable. Pause in portrait with a rotate prompt, and resume the same match in landscape. Desktop offers pointer and keyboard controls for the same actions.

Desktop starts in Aim mode. Up and Down change the cannon angle. Left and Right change power or move the orbital marker when Orbital Strike is selected. M or the visible Drive mode button switches Left and Right to driving while fuel remains. Up and Down can still set the angle during driving. Finish driving with M or the button, or let the game return to Aim when fuel runs out. A and D also drive and W and S also change power. Selecting a weapon returns to Aim and leaves the game keyboard active. Space commits the selected action and Tab and Enter can select a slot. Release a held driving arrow before reusing it for aiming. Mobile landscape retains its separate touch controls.

Put a visible **Fullscreen** button on the start menu and pause screen. Request fullscreen from the player's tap when the browser supports it. Keep the landscape game fitted to the available viewport when fullscreen is unavailable. Offer iPhone players the option to add the game to the Home Screen and open it as a web app. Verify on real iPhone Safari and Android Chrome, including safe edges, entering and leaving fullscreen, and retaining a match through rotation. [MDN Fullscreen API guide](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API/Guide) · [Apple iPhone web app guide](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27)

## Milestones and acceptance checks

| Milestone | Acceptance checks |
|---|---|
| 1. Prove the duel | One wide Earth map, Battle Tank, and Direct, Crater, and Push shells. A phone player can aim precisely and fire deliberately. Repeating a shot in the same state gives the same outcome. Removing ground beneath a tank visibly changes where it settles. |
| 2. Prove the choices | Add crates, a second vehicle, rain, and material differences. A crate takes a real positional commitment. The same shot leaves visibly different marks on dirt and rock. Each starter weapon has a situation where it is the best choice. |
| 3. Finish Earth | Add the remaining vehicles, defenses and attacks, staged missions, finished sprites and effects, menu and battle music, fullscreen and Flashback. Most playtest duels reach the 5–8 minute target. Confirm that the original opening and Flashback match the original experience. |
| 4. Add low gravity | Verify that the new world changes shot selection and positioning while keeping controls familiar. |

**Scenario for the first playable build.** The player can aim over the ridge at an opponent or go downhill for a visible crate. Reaching the crate takes more than one turn from spawn and still leaves the opponent far away. A later Crater Shell removes dirt under the opponent and the tank visibly settles before the next turn. A terminal hit leaves a persistent crater, plays the full knockout effect, and then shows the result.

Still to tune in playtests: vehicle spacing and on-screen size, movement and damage values, crate schedule, rain strength, shake duration, and final audio tracks. Keep those values adjustable while testing.
