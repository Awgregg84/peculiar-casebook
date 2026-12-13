# The Peculiar Casebook

A family mystery adventure for iPad. This source contains personalized detective names. Keep the repository private and protect access to any live deployment. Player saves and drawings stay on each device.

## Version 0.6.0 · Bramble Bay and beyond

The home page has separate saves for each detective. Use the three colored cards below the airship to open the forest, the drawing workshop and the island.

- Case 01 (`ember.html`) is a complete playable adventure with optional stamps and a final deduction. The long campaign script contains additional scenes for a later edition.
- The Case 02 pilot (`wood.html`) starts at a red bench. Mark it with a ribbon and try to find it again. Reach the lookout, fix a railway and drive a parcel to the next mystery. The pilot can be replayed.
- Inkling Workshop (`ink.html`) gives a doodle wings. Choose a color and brush, draw a shape and hatch a friend. Feed it stars, give it another name or bring it to the harbor. The drawing stays on this device.
- See [the twenty changes](docs/EMBER.md) and [test notes](docs/VALIDATION.md).

### Pip’s Secret Island

Open `pip.html`, use the island card at home or visit the island from the pause menu. The return arrow takes you back to the casebook or the last saved checkpoint.

- One detective taps **Hide a treasure**, chooses a gift and picks a hiding place.
- On a second device, tap **Enter a code** and copy the same three pictures in order. The code describes the whole hunt, so the two devices can work offline. Each device needs to have loaded the game first.
- On a shared iPad, tap **Pass the iPad** to cover the answer. The seeker taps **Start looking**.
- A solo player can choose **Play against Pip**. After a miss there’s a hint. After two misses follow the paw. Pip wears what you find.

This source snapshot contains game code, local assets, documentation, tests and build scripts. The production build goes in `dist/`. The original gameplay movies, comparison pages, test outputs and recordings are separate release artifacts. Scripts that assemble those extras require the corresponding recordings or screenshots. For a single-file desktop demo, run `node scripts/portable-ember.mjs` after installing dependencies. It writes `Peculiar-Casebook-0.6.0.html` beside the project folder. For iPad Home Screen installation use the hosted build.

The earlier save keys are still supported. Open a solved case to replay one of the four scenes and collect extra souvenirs. Replay of a single scene keeps the completed solution, optional discoveries and flight record. The separate **Play again** command offers a complete reset for the selected detective and asks for confirmation.

## Current delivery

- Original concept art and a responsive illustrated casebook.
- Ten connected case designs, including three-act investigations, fair evidence, active play, resolutions, and optional secrets. See `docs/GAME_DESIGN.md` (spoilers).
- **One playable first case, The Passenger Who Wasn't There.** Glide after a ticket, coax Pip out of hiding, answer Wren’s signal, chart a course, raise a bridge, repair a wing and test the escape in a flight model.
- Stylized 3D scenes with an automatic camera, animated characters, physical movement, and a simpler rendering fallback.
- Separate local saves for Declan and Cora, picture clues, optional device narration, a helping-hand setting, and touch/keyboard controls.
- Installable web-app manifest and a production-only offline service worker. Cases 03–10 have original illustrated covers and previews. Their playable stories are still to come.

The campaign document describes longer investigations and contains spoilers.

## Develop

Node 22+ recommended.

```sh
npm ci
npm run dev
```

## Production build

```sh
npm run build
npm run preview
```

The build includes locally hosted fonts, art, icons and a generated service worker. Serve `dist/` over HTTPS for installation on iPad. The Vite development server does not enable offline caching.

## iPad installation

Use a stable HTTPS address with separate access controls. This game has no built-in sign-in or family code. Repository privacy alone does not limit access to a published site.

1. Open the hosted game in Safari.
2. Share → Add to Home Screen → Add.
3. Launch online and let the initial assets finish downloading before going offline.

Progress stays on that iPad. There is no cross-device sync. Clearing website data removes local saves. Device text-to-speech may require installed voices and is optional. Every clue is readable. Actual iPad Safari and Home Screen testing is still needed before a family release.

## Original inspiration

D. B. Cooper contributes the investigative shape of an unexplained passenger disappearance and evidence-based competing theories. Minecraft mystery videos contribute unexplained places, repeating paths, hidden signals and discoveries that invite experiments. The setting, characters and detective adventure are original.

## Structure

- `src/App.jsx`: casebook, chapter previews, detective selection, guide and settings
- `src/Adventure.jsx`: active adventure, picture journal, saves, narration and stage progression
- `src/adventure/`: movement/rowing/flight systems and 3D renderers
- `src/ink/` contains the drawing workshop, its renderer and saved companions
- `src/paperwood/` contains the Case 02 trail and railway
- `src/Game.jsx`, `src/game.css`: retained earlier static prototype
- `src/cases.js`: spoiler-free campaign index
- `docs/GAME_DESIGN.md`: detailed campaign, narrative and production plan
- `scripts/build-sw.mjs`: versioned offline cache generation
- `docs/ADVENTURE_REBUILD.md`: child-friendly gameplay and 3D direction
- `public/`: locally served artwork, icons and fonts
