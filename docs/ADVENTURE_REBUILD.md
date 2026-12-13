# Active adventure rebuild

Case 01 uses movement, observation and a flight experiment to let children prove what happened to the missing passenger.

## Whole-case loop

1. **Bramble Bay harbor.** Tap the ticket to chase it or swipe up to jump over the crates. Hold Jump to glide. The lens reveals secret paw prints on buildings. Knock, whistle and shake the pine to find Pip and borrow his receiver. Ring the lunch bell three times for a flying snack chase. Its lights and pitch rise near the hidden broadcast. Echo the moon, star and wave tones to hear Wren’s reply.
2. **The lake.** Draw a route on the chart or steer around rocks to the triangle and circle buoys. Tap the lake with Helping hand enabled for a route around obstacles. Find a floating letter for a bonus note and gather five fireflies to light the lantern. Surf the mint arrows and tickle the three glowing fish. Send a sonar pulse near the crescent island and take the duckling home.
3. **The lighthouse.** Climb the stone ledges, find the rope, hold or spin the winch, cross the bridge and reach the mirror. Sweep the beam toward the sparkle by dragging, tapping or using the arrow controls. Stitch the three patches onto Wren’s torn wing.
4. **The flight model.** Choose Paper, Bumblebee or Bat. Adjust the wing and fan and watch the short blue practice trail. Use one gust in midair. Fly through three stars or replay a miss in slow motion. Launch the glider to demonstrate how Wren reached the lighthouse.

5. **The case seal.** Pull the blue thread to the evidence or tap a picture. Match all three facts. Find a missing stamp with the compass. Follow Wren’s parcel into Paperwood whenever you like.

The Go button walks toward the next clue. Steer to take over or tap Stop. A pointing hand shows where to try the current hint. Look for the puffin picnic on the roof and a constellation fish in the lighthouse sky. Pull back to dash across the lake, dive to save Pip’s underwater friends or flick the model through the air. Sky Post lets children bank the wing through the mail route themselves.

Large touch controls, keyboard alternatives, free retries and a default Helping hand setting are available. The sound effects and speech have independent switches. The game saves discoveries, buoy progress and flight settings separately for each detective on the current device. Settings and the casebook pause the action. Returning from the flight model places the detective near the glider.

## Other ways to play

Open Clues to match cards or play Pip’s echo. The music box adds one note after each successful round and uses light as well as sound. A separate 3D island game lets one child set a picture-code treasure hunt for someone else. It works with one shared device, two devices or a solo player.

In Inkling Workshop, draw one or more strokes and hatch a winged companion. The shape and colors come from the marks on the page. The workshop stores the drawing and friendship stars separately for each detective. In the Paperwood pilot, test a repeating trail with ribbons, climb to the lookout, fix the tracks and deliver a clue for Case 03.

## Why this level of 3D

The harbor and lighthouse use genuine modeled 3D scenery, characters, lighting, shadows, animated water, and an angled orthographic camera. Walking and jumping follow a clear left/right route. The lake allows steering across a plane, and the flight model has dimensional objects with a fixed view. This is deliberately guided movement in a 3D world. Children do not have to operate a camera while solving the mystery.

`World3D.js` and `WorldModels.js` create the exploration scenes. `Boat3D.js` renders the lake. Their presentation shares coordinates with the movement and navigation simulations, so a visible crate, buoy, or bridge corresponds to an actual gameplay object. Canvas rendering remains available if WebGL cannot initialize. No downloaded model service, external asset CDN, or game account is required.

This remains a browser game and can use Safari's Add to Home Screen flow after permanent family hosting is configured. Three-dimensional graphics do not require an App Store install. Desktop browser verification is not a substitute for testing the children's actual iPads, including performance, narration and Home Screen launch.

## Glider experiment

`src/adventure/GliderExperiment.jsx` supplies the physical proof at the end of the first mystery. The player rolls a tabletop fan, tilts a paper glider's nose, and launches it from a model airship over Bramble Bay. A continuous trajectory responds to initial pitch, gravity, drag, and the fan's localized breeze. The woods, pier C, lake, and lighthouse are visible possible landing places.

A lake landing creates a splash and a gull retrieves the glider. A picture hint helps with the next attempt. The closest previous flight remains as a faded trace, so a changed control produces a result the player can compare. Optional assistance gently carries a near miss onto the lighthouse lawn; it does not turn every launch into a success. Every drag has large arrow-button and keyboard alternatives. Pause stops flight progress and the final reveal timer.

Reaching the lighthouse joins pictures of ticket 08, the glider, and the lighthouse into a causal sequence: he boarded, he glided, he arrived. The story shell then narrates Mr. Wren's reveal. This is a demonstrated journey rather than a multiple-choice conclusion.

## Dimensional presentation

The glider experiment now uses an actual Three.js WebGL scene in `src/adventure/Glider3D.js`. A fixed, angled orthographic camera looks across a miniature lake on a thick wooden tabletop. The airship, folded glider, raised islands, trees, pier, striped lighthouse, brass fan cart, rotating fan blades, and landing markers are three-dimensional meshes with lighting and cast shadows. The flight line and faded previous glider occupy the same scene as the live model.

The physics and controls remain unchanged. Raycasting identifies the fan and glider; pointer motion is projected onto the appropriate scene plane before updating the same fan-position and wing-angle controls used by the buttons. The 3D view therefore changes the presentation without introducing a second set of puzzle rules. No free-camera manipulation is required. Button Enter/Space behavior remains native, and keyboard events from focused controls do not leak into the surrounding walking game.

The renderer caps device pixel ratio at 1.7, updates trail draw ranges without recreating geometry each frame, and disposes geometry, materials, textures, animation frames, observers, and its WebGL context on unmount. Reduced-motion preferences stop decorative rotation, breeze particles, and water movement; the deliberate launch remains visible. If WebGL is unavailable or its context is lost, the illustrated SVG model remains playable as a fallback.

## Component contract

`GliderExperiment({ onComplete, onExit, assist = true, paused = false, resume, onProgress })` fills its parent's available space. The optional resume object restores fanX, angle, tries and bestStars. The onProgress callback saves these values after button changes, completed drags and launches. Completion fires once, after the short successful evidence animation or when the player chooses “We proved it!” The host provides the surrounding story, character movement, inventory, and Wren dialogue.

The root exposes `data-flight-state` (`ready`, `flying`, `missed`, `success`), `data-landed` (`none`, `woods`, `pier`, `lake`, `lighthouse`), and `data-renderer` (`webgl`, `svg`) for end-to-end checks. `data-flight-x`, `data-flight-y`, and `data-flight-frame` expose the actual simulation position for pause and progression assertions regardless of renderer. The component exports `calculateFlight` for inspecting the continuous model separately from animation.

## Component verification

The component bundled successfully and was exercised in headless Chromium at 1024 × 768 and 768 × 1024. A default launch missed into the lake, moving the fan left twice produced a lighthouse landing, and completion fired exactly once when both the button and automatic reveal timer ran. Pause froze the glider's position and resume continued the same flight. The portrait layout had no horizontal or vertical overflow, and every visible button was at least 48 pixels high. Separate trajectory checks confirmed reachable woods, pier, and unassisted lighthouse landings with finite coordinates.

## Current scope

This rebuild is work on the first playable case, **The Passenger Who Wasn't There**. The ten-case campaign remains designed in `GAME_DESIGN.md`; this work does not make cases 2–10 playable. The longer-term design pairs exploration and character interactions with a different active investigation mechanic in each mystery. The integrated browser journey, local persistence, offline reload, and rendering fallback are now verified as described in `VALIDATION.md`. Physical iPad Safari performance, Home Screen installation, device narration, and child playtesting still need checking.
