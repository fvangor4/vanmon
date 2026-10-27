---
status: approved
base: e5439cf
rigor:
  tests: tdd
  review: code
  review_at: end
  rereview: on-nontrivial
  execution: inline
  triggers_fired: []
---

# Halloween look for the overworld

Problem: Halloween is Friday (2026-10-31) and the kids would love to open VanMon and find
the world gone spooky: jack-o'-lanterns, spooky trees, dusk colours, a pumpkin at home.

## Intent
- **Behavior change:**
  - From **Oct 20 to Nov 1** (inclusive, by the iPad's own local date) every map uses
    Halloween pictures. All other days look exactly as today. The date is read once
    when the game boots: a game left open past midnight on Nov 1 stays spooky until
    it is reopened.
  - Halloween pictures, all drawn in code like today's tiles (no art files):
    - **Flowers → jack-o'-lanterns**: little smiling (not scary) carved pumpkins.
    - **Trees → spooky trees**: bare, twisty purple-brown branches.
    - **Dusk colours, "cosy sunset"**: ground, paths, tall grass and water shift to
      warm evening purples and oranges. Still bright; tall grass must stay easy to
      tell apart from plain ground (the 5-year-old needs it).
    - **Home door gets a pumpkin** on the doorstep (the `D` tile in Home Town).
    - **Bats**: a few spooky trees have a small cartoon bat on a branch. Which trees
      is fixed by position (the same trees every visit), roughly 1 in 8.
  - **Title screen** says "Happy Halloween!" under the VanMon logo in those dates.
  - **Preview switch:** `?season=halloween` or `?season=normal` in the URL forces the
    look, so we can check it on any day. The Home Screen icon opens the plain URL, so
    the kids never hit it.
- **Out of scope:** battle screen, creature pictures, player and Gold Kid sprites, map
  layouts, sounds/voice, the save file. ("Just the map" was ticked alongside the two
  extras; read as "nothing beyond the map plus bats and the title line".)
- **Done when:**
  - Tests pin the dates: Oct 19 normal, Oct 20 Halloween, Oct 31 Halloween, Nov 1
    Halloween, Nov 2 normal, Halloween in another year too; and the URL switch wins
    over the date both ways; an unknown `?season=` value is ignored.
  - A test pins that bat trees are the same for the same spot and that there are some
    but not many (between 1 in 5 and 1 in 15 of tree spots across the shipped maps).
  - `npm run build` passes.
  - In the preview with `?season=halloween`: every map (Home Town, Grassy Route,
    Sparkle Pond, Alien Valley) shows jack-o'-lanterns, spooky trees, bats, sunset
    colours; the home door has its pumpkin; the title says Happy Halloween.
    Screenshots shared.
  - With `?season=normal` every map and the title look as they do today.
  - The user signs off on the screenshots before publishing.

## Open Questions
- [x] Dates → Oct 20 – Nov 1
- [x] How dark → cosy sunset, not real night
- [x] Extras → bats on some trees, Happy Halloween on the title

## Unknowns
- [x] Where tile pictures are made → once at boot: `BootScene.start` calls
      `makeTextures(this)` `src/scenes/BootScene.ts:61`; tiles keyed `tile:<kind>`
      `src/scenes/textures.ts:10`, skipped if the key exists `textures.ts:131`.
- [x] Where tiles are placed → `OverworldScene.drawMap` `src/scenes/OverworldScene.ts:83`
      (roof = top row of a house, `:87`).
- [x] Anything date-based already? → no; only save timestamps `src/logic/save.ts:75`.
- [x] Where boot results reach other scenes → `registry 'boot'` (`BootResult`)
      `src/scenes/BootScene.ts:66`, read by Title `src/scenes/TitleScene.ts:20`.

## Tasks
- [~] 1. Season picker: `seasonFor(date, search)` → `'halloween' | 'normal'`
      (Oct 20–Nov 1 local, URL switch wins), with tests
      files: src/logic/season.ts, src/logic/season.test.ts
      commits: [14f38bd]
- [~] 2. Halloween tile pictures, chosen at boot from the season (jack-o'-lanterns,
      spooky trees, sunset ground/path/grass/water, pumpkin door); season kept on
      `BootResult`
      files: src/scenes/textures.ts, src/scenes/BootScene.ts, src/session.ts
      commits: [b79a7a2]
- [~] 3. Bats on about 1 in 8 spooky trees, picked by position, with tests
      files: src/logic/season.ts, src/logic/season.test.ts, src/scenes/textures.ts,
      src/scenes/OverworldScene.ts
      commits: [b925419]
- [~] 4. "Happy Halloween!" on the title screen in the season
      files: src/scenes/TitleScene.ts
      commits: [b7ce4a6]

## Log
- task 1: implemented, 2 tests passing, 14f38bd
- task 2: implemented, checked in preview (Home Town, Grassy Route; tall grass still stands out), b79a7a2
- task 3: implemented, 4 season tests passing; bats made bigger and lighter purple after preview (first draw blended into the trunk), b925419
- task 4: implemented, checked on the title in preview, b7ce4a6
