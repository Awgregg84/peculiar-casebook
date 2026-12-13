# Bramble Bay and beyond · version 0.6.0

Both 0.5.0 and 0.6.0 passed the 84 main journey checks. The last edits to the cover illustration and the cache list were checked with the gallery and offline tests. Compare four pairs of scenes at `update.html`, watch the six chapters of `watch-ember.html`, or read [the twenty changes](EMBER.md). Some of the focused checks below ran on development builds of 0.6.0 as the different scenes were completed. The individual reports and screenshots are under `artifacts/ember`.

## Playing through Case 01

The main adventure test starts with a new profile, uses the on-screen controls and keyboard, reaches the ending and switches detectives. It covers partial progress, mistakes, pausing, resuming, a missed flight and a successful flight. It examines 13 layouts with 1024 × 768, 768 × 1024 and 390 × 844 viewports. This long test uses a device scale of 0.5 on software WebGL. Separate artwork comparisons use a scale of 1.

Two issues surfaced on the full journey. Releasing a long whistle could coincide with the next Go button appearing. Go now checks that a pointer press began on that button, and keyboard activation still works. After a rotation the radio briefly held the previous screen width. CSS now sizes the canvas immediately while the 3D renderer updates its drawing buffer.

## New activities

Focused tests use saved checkpoints to reach the activity under review. Counts include error checks and some repeated actions across rendering modes.

- The harbor and lighthouse have six combined checks in WebGL, repeated in the canvas fallback. They cover an off-target berry, a moving puffin, start and stop, alternate ways to finish the fish constellation and the climb to the winch.
- Seven lake checks cover the underwater rescue, retracing the route after finding Mama too early, pausing, rotation, keeping the stamp and a physical pull to row.
- Six flight checks cover flick launches, collecting letters, missing a gate, a narrow screen and saving the wing and best score. A separate simulation tested 480 launches and 1,440 gusts.
- Eight checks cover a wrong answer, connecting evidence with a drag or tap, a saved seal, the last missing stamp, the pointing hand, solved-case replay and the forest invitation.
- Seven workshop checks cover undo, three hand-drawn strokes, hatching, feeding, renaming, saving, changing profiles, bringing the companion to the harbor and a flat fallback.
- Fifteen forest checks cover ribbons, returning to the original bench, two profiles, reloading, the moving sign, an incomplete railway, track repair, delivery, restarting and a simpler map. The tests check a 44-pixel minimum on the trail, lookout and train controls at the listed sizes.
- The gallery and parent guide have six checks at three widths. The tests open a planned case, search for the extra window, filter the playable choices and expand the parent prompts.

## Graphics and video

Four pairs of scene captures show the same saved moments at 1024 × 768 in 0.5.0 and 0.6.0. Seven additional positions cover both detectives, Pip, the glider, the bridge and the mirror. A separate camera test compares a frame after a pan with a settled frame at the same time and position. All 634,880 pixels matched in each of the harbor and lighthouse comparisons. This test isolates changes caused by camera history. Moving objects, different views and real iPad hardware may still produce different results.

The 63.125-second video uses six segments recorded with real game inputs from chosen checkpoints, a controlled animation clock, added touch indicators, captions and an original score. All 1,515 frames decoded. The video ran at 24 fps in the export. It cannot measure iPad performance. Chapter 5 at 0:33 reveals the forest puzzle. Chapter 6 at 0:49 shows the drawing workshop. The chapter player was checked at 1024 and 390 pixels on servers with and without byte ranges.

## Offline use and remaining tests

The hosted game test installs the production service worker, disconnects the browser and reloads the harbor. It also enters the island, ties a ribbon and reloads the forest, then hatches a companion offline. It checks the canvas fallback in a separate browser context. The game cache skips review pages, videos and retired artwork. Keep an internet connection for the parent materials and the movie.

The desktop backup test supplies the bytes of the standalone HTML file as the only page available to a disconnected Chromium browser. It checks both playable cases, the island and the drawing workshop. The managed browser blocks direct file navigation, so this does not verify opening a downloaded file from a particular file manager.

The tests use Chromium on Linux with emulated touch and software WebGL. Safari on the children’s iPads, Home Screen installation, narration, frame pacing and their independent understanding of the clues still need an in-person check. For the most useful observation, wait until a second red bench appears in Paperwood. Ask each child to show you what happened to the ribbon. See whether they can show you without anyone reading the next instruction.
