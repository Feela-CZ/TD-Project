# Tower Defense — Kethra Incursion

Playable browser alpha of a deterministic tower-defense duel. Build your fortress, repel evolving Kethra incursions, and reach Wave 60 before the enemy overruns the sector.

## Current alpha

- Matches against a bot with four selectable profiles.
- 60-wave deterministic combat loop with delayed physical Rounds.
- Three upgrade branches: **Offense**, **Mutation**, and **Utility**.
- All Offense upgrades cost Flux. Mutation and Utility share upgrade points earned from weighted Kethra kills.
- Offense has nine Tier I and five Tier II ranks. Each Offense specialization requires rank 5 in its matching Tier I upgrade. Mutation and Utility have three ranks per Tier I or II upgrade. Each Ultimate requires its matching specialization at maximum rank.
- Core Strain sets the fortress limit. Mutation builds pressure in the rival arena. Utility expands firing coverage, provides strain relief, or unlocks abilities and recon.
- Lightweight Canvas visual layer: animated bioforms, fortress reactor, portals, projectiles, status effects, and a responsive PC-first HUD.

Offense Ultimates cost 2,250 Flux plus 65 per Offense Tier II rank above 13. They become affordable through kill income and require the matching Tier II specialization at rank 5. Tier I starts at 20 Flux and increases by 8 per purchase. Tier II starts at 80 Flux and increases by 10. First-lap kills yield 7, 8, 12, 17, 19, and 21 Flux across successive ten-wave bands. Interest applies to a balance of up to 500 Flux.

Upgrade points cost 36, 42, 55, 60, 68, 78, and then 90 weighted kills each. A standard Kethra is worth one, fusions combine their constituent weights, and a Boss Incursion adds 50%. Mutation and Utility Ultimates cost three points. Both sides can bank unspent points.

Live Kethra gain 10 base HP per wave until Wave 10 and 5 thereafter. Bot profiles continue building Offense through the late game.

Subterranean Relay and Containment Breach alternate from the menu onward. If playback requires a gesture, music starts on the first interaction. Settings contains the bot profile and separate switches and volumes for music and sound effects. Audio preferences are saved in the browser.

This is an early playtest build. Balance, the bot, effects, and the UI are actively being iterated.

## Play online

The public build is deployed with GitHub Pages after each push to `main`. Open the repository's **Deployments** or **Pages** section for the current playtest link.

## Run locally

Requires Node.js 20 or newer.

```text
npm run play
```

Open the displayed local URL and press **Start match** to play against the Balanced bot. Choose a different bot profile in Match settings.

## Verify

```text
npm run verify
```

For the full release gate, use `npm run verify:all`. It adds the live match,
upgrade matrix, Ultimates, and real desktop and touch Chromium purchase flows.
[The verification workflow](.github/workflows/verify.yml) installs the browser
dependencies and stores the screenshots and playtest package. For a local run,
make `playwright` available to Node or point `PLAYWRIGHT_MODULE` to an existing
installation. Install Chromium through Playwright or set `KETHRA_BROWSER`
to a local Chromium-based executable.

After building, run `node scripts/point-progression-balance.mjs 6` to compare saving for an Offense Ultimate with developing more Tower upgrades, or to compare Mutation and Utility. The argument sets the number of seeds per scenario.

## Portable tester build

```text
npm run package:web
```

This produces a self-contained browser package under `release-web/` for offline Windows playtesting. For a single HTML file that opens directly in a modern browser, run `npm run build` followed by `node scripts/package-preview.mjs`.

## Technical notes

The game runtime lives in `src/`; `npm run build` emits browser-compatible modules into `dist/`. The UI in `web/` is intentionally dependency-free Canvas, HTML and CSS. No player account, external engine, telemetry, or paid service is required by the alpha.
