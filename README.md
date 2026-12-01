# Tower Defense — Kethra Incursion

Playable browser alpha of a deterministic tower-defense duel. Build your fortress, repel evolving Kethra incursions, and reach Wave 60 before the enemy overruns the sector.

## Current alpha

- Matches against a bot with four selectable profiles.
- 60-wave deterministic combat loop with delayed physical Rounds.
- Three upgrade branches: **Offense**, **Mutation**, and **Utility**.
- Matches start with 0 Flux, the first three Offense ranks free, and one upgrade point shared by Mutation and Utility.
- All trees have 5/3/1 ranks per upgrade. Each category allows up to two Tier I families (10 ranks total), two Tier II specializations, and one Ultimate. Tier II requires matching Tier I rank 3 in Offense and rank 2 in Mutation or Utility. Ultimates require a maxed specialization.
- Core Strain sets the fortress limit. Mutation builds pressure in the rival arena. Utility expands firing coverage, provides strain relief, or unlocks abilities and recon.
- Lightweight Canvas visual layer: animated bioforms, fortress reactor, portals, projectiles, status effects, and a responsive PC-first HUD.

After three free Offense ranks, Tier I costs 55 Flux plus 35 per paid rank. Tier II costs 95 Flux plus 65 per purchased specialization rank. Offense Ultimates cost 3,000 Flux plus 125 per Tier II rank above three. First-lap kills yield 7, 7, 10, 22, 24, and 26 Flux across successive ten-wave bands. Interest applies to a balance of up to 500 Flux.

After the free starting point, additional points require 27, 32, 39, 47, 54, 60, 66, and then 72 weighted kills each. A standard Kethra is worth one, fusions combine their constituent weights, and a Boss Incursion adds 50%. Mutation and Utility Ultimates cost three points. Both sides can bank unspent points.

The base firing sector covers 37.5% of the track. Base shot damage starts at 19–30 and grows with Offense ranks. Each incursion deploys 20 Kethra slots across 6.9 seconds.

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
