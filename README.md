# Tower Defense — Kethra Incursion

Playable browser alpha of a deterministic tower-defense duel. Build your fortress, repel evolving Kethra incursions, and reach Wave 60 before the enemy overruns the sector.

## Current alpha

- Matches against a bot with four selectable profiles.
- 60-wave deterministic combat loop with delayed physical Rounds.
- Three upgrade branches: **Offense**, **Mutation**, and **Utility**.
- Offense ranks in Tier I and II cost Flux. Mutation, Utility and all Ultimates share upgrade points earned from weighted Kethra kills.
- Offense has nine Tier I and five Tier II ranks. Mutation and Utility have three ranks per Tier I or II upgrade. Tier III costs three upgrade points (108 weighted kills) in every branch and requires the matching specialization at its maximum rank. Offense Ultimates become available at Wave 15.
- Core Strain sets the fortress limit. Mutation builds pressure in the rival arena. Utility expands firing coverage, provides strain relief, or unlocks abilities and recon.
- Lightweight Canvas visual layer: animated bioforms, fortress reactor, portals, projectiles, status effects, and a responsive PC-first HUD.

A point is earned for every 36 points of weighted kills. A standard Kethra is worth one, fusions combine their constituent weights, and a Boss Incursion adds 50%. Points can be banked. Both sides follow these rules.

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

After building, run `node scripts/point-progression-balance.mjs 6` to compare four progression plans against each bot profile. The argument sets the number of seeds per scenario.

## Portable tester build

```text
npm run package:web
```

This produces a self-contained browser package under `release-web/` for offline Windows playtesting. For a single HTML file that opens directly in a modern browser, run `npm run build` followed by `node scripts/package-preview.mjs`.

## Technical notes

The game runtime lives in `src/`; `npm run build` emits browser-compatible modules into `dist/`. The UI in `web/` is intentionally dependency-free Canvas, HTML and CSS. No player account, external engine, telemetry, or paid service is required by the alpha.
