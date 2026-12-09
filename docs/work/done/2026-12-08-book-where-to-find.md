---
status: done
base: 634bbe5
rigor:
  tests: tdd
  review: code
  review_at: end
  rereview: always
  execution: inline
  triggers_fired: []
---

# The Book tells you where each VanMon can be found

## Intent
- **Problem:** The Book (VanBook) shows the VanMon, but it does not say where
  you can go to find each one. The kids (5 and 7) have to remember or guess.
- **Behavior change** (decided by the user, 2026-12-08):
  - **Every VanMon tells its place, even the ❓ ones never met.** A ❓ stays
    nameless and pictureless; only its place (and rare mark) is given away, as
    a hint for where to go hunting.
  - **On each tile:** a small place picture for every area the VanMon lives in
    (one picture per area, e.g. 🌿 Grassy Route, 💧 Sparkle Pond, 👽 Alien
    Valley), so a non-reader can scan a page. A prize VanMon shows a prize
    picture (🏆) in place of an area. Rare ones also show ✨.
  - **On the big pop-up:** the place is written under the name and read aloud
    with it, e.g. "Lives at Sparkle Pond", or "Lives at Grassy Route and
    Sparkle Pond" for more than one. Rare ones add "Rare!".
  - **Super Shadehog** (never in the grass) says who gives it: "A prize from
    the Gold Kid on Grassy Route". The giver and the place are worked out from
    the game's own NPC and map data, not typed by hand.
  - **Rare ones** (the shinies and Ghost Zappit) carry the ✨ rare note on the
    tile and "Rare!" on the pop-up.
  - Everything is worked out from `creatures.json`, the maps and the NPCs, so
    a new creature still needs no code to get its place in the Book.
- **My defaults, not asked (say so at approval if wrong):**
  - ❓ tiles become tappable: the pop-up shows a big ❓, no name, and the place
    written and read aloud ("A mystery VanMon. Lives at Sparkle Pond.").
    Without this a non-reader could not hear what the place picture means.
  - The rare mark shows on ❓ ones too (it tells the kids to keep looking).
  - A VanMon with no `areas` list lives in every area with tall grass, and the
    Book lists them all, in map order.
- **Out of scope:**
  - Where any VanMon lives, how often it shows up, creature ids, stats, moves.
  - The save format, and what counts as seen or caught.
  - The Party and Box cards, the title screen, the overworld.
  - A map screen, or showing the way to a place.
  - Franchise names: the repo, tests and commit messages use only VanMon names.
- **Done when:**
  - `npm run build` passes (type check, all tests, production build,
    offline-cache check).
  - A test shows: a species with `areas: ["pond"]` is found at Sparkle Pond; one
    with two areas lists both in map order; one with no `areas` lists every
    area that has wild meetings; a `"wild": false` species given by an NPC
    reports that NPC's name and the name of the map the NPC stands on, and no
    area; a `"rare": true` species is marked rare.
  - A test over the shipped data shows every species gets a place or a prize
    giver (never an empty answer), and every area with wild meetings has a
    name and a place picture.
  - A test pins the written lines: one place, two places, three places, a
    prize, and each of those with the rare note.
  - In the preview: every tile on every Book page shows its place picture(s)
    without covering the picture or the name; a ❓ tile shows its place and no
    name; tapping a caught, a seen and a ❓ tile each opens the pop-up with the
    place written; Super Shadehog's pop-up names the Gold Kid and Grassy
    Route; a shiny shows ✨ on the tile and "Rare!" on the pop-up.
  - In the preview, the words handed to the speech call on a tap include the
    place.
  - After the push, the live site's Book shows the place pictures.

## Open Questions
- [x] Where does the place show? → Both: a place picture on each tile, and the
      place written and read aloud on the big pop-up (user, 2026-12-08).
- [x] Which VanMon tell their place? → Every one, even the ❓ ones never met
      (user, 2026-12-08).
- [x] Super Shadehog? → Say who gives it: a prize from the Gold Kid on Grassy
      Route (user, 2026-12-08).
- [x] Rare ones? → Yes, a ✨ rare note (user, 2026-12-08).

## Unknowns
- [x] What does the Book show per creature today, and is there a detail view?
      → 4x2 grid, 8 per page, 200x220 tiles on a 1024x768 canvas
      (`src/scenes/BookScene.ts:13,46-47,61`, `src/config.ts:2-3`), all species
      in creatures.json order (`src/logic/menus.ts:14-15`). Never seen: ❓ only,
      not tappable (`BookScene.ts:62-66`). Seen: grey silhouette + "Name?"
      (`BookScene.ts:68-70`). Caught: picture, name, type-coloured border.
      Tapping a seen/caught tile opens `showBig`, a 600x560 modal with a 340x340
      picture, a label and spoken text; no stats, no place
      (`BookScene.ts:72-96`). `CreatureCard.ts` is not used by the Book.
- [x] Where is "which creature lives in which area" defined, and what are the
      areas' kid-facing names?
      → Optional per-species `"areas"` list in `public/data/creatures.json`,
      typed at `src/logic/creatures.ts:41`, validated at `:149-156`. Filter is
      `speciesForArea` (`src/logic/encounters.ts:29-30`): no `areas` = lives in
      every area; `wild: false` = nowhere. Area id = map id
      (`encounters.ts:77`); names are the map def's `name` (`src/logic/map.ts:48`):
      `route` "Grassy Route" (`src/data/maps.ts:38-39`), `pond` "Sparkle Pond"
      (`:68-69`), `valley` "Alien Valley" (`:95-96`). `town` "Home Town"
      (`:10-11`) has no `AREAS` entry (`:125-129`), so no wild meetings.
- [x] What pure logic and tests back the Book, and what text sizes do menus use?
      → `bookEntries`, `bookProgress`, `pageCount`, `pageOf` in
      `src/logic/menus.ts:14-31`, tested in `src/logic/menus.test.ts:13-40`.
      Tile positions are inline in the scene (`BookScene.ts:13,46-47`), no pure
      layout function. `FONT` is system-ui (`src/ui/Button.ts:8`), ink `#1d2b3a`.
      Menu title 48px bold (`src/scenes/menuBase.ts:18`); Book tile name 26px
      bold, big label 48px bold (`BookScene.ts:71,89`). The save keeps
      `'seen' | 'caught'` per species (`src/logic/gameState.ts:14,24,42,49`,
      validated at `src/logic/save.ts:262-268`).
- [x] Which creatures are not met in the grass, and who gives them?
      → Only `super-shadehog` is `"wild": false` and it is the only species
      with no `areas` (`public/data/creatures.json:108-114`); it is the Gold
      Kid's prize (`GOLD_KID.speciesId`, `src/logic/npcs.ts:20`, placed on the
      route at `src/data/maps.ts:35`; won at `src/logic/gameState.ts:128-133`).
      Ten species are `"rare": true` (the shinies and `ghost-zappit`,
      `creatures.json:117-322`); all have `areas`, so they are still met in the
      grass, half as often (`src/logic/encounters.ts:30,35`). Starters are
      ordinary wild species (`src/logic/starters.ts:8-9`). No other way to get
      a creature exists.

## Tasks
- [x] 1. Every area with wild meetings has a place picture next to its name
      (an `icon` on the map def), and a test over the shipped maps checks each
      one has both.
      files: src/logic/map.ts, src/data/maps.ts, src/logic/map.test.ts
      commits: [cd3c036]
- [x] 2. Pure `whereFound(species, ...)`: from a species, the maps/areas and
      the NPCs (passed in, no scene code) it returns the places (id, name,
      icon, in map order), or the prize giver and the giver's map, plus the
      rare flag. Tests for the cases in Done when, and one over the shipped
      data that no species comes back empty.
      files: src/logic/whereFound.ts, src/logic/whereFound.test.ts
      commits: [99c12c3]
- [x] 3. Pure `whereText(found)`: the line written and spoken on the pop-up
      ("Lives at …", "A prize from … on …", with "Rare!" when rare), with a
      test pinning each wording.
      files: src/logic/whereFound.ts, src/logic/whereFound.test.ts
      commits: [6117dbb]
- [x] 4. Book tiles show the place picture(s), 🏆 for a prize and ✨ for rare,
      on caught, seen and ❓ tiles alike, clear of the picture and the name.
      Uses task 2's `whereFound`.
      files: src/scenes/BookScene.ts
      commits: [e9a7f53]
- [x] 5. The big pop-up writes the place line under the name and adds it to
      the spoken words; ❓ tiles become tappable and open a nameless pop-up
      (big ❓ + place line). Uses task 3's `whereText`.
      files: src/scenes/BookScene.ts
      commits: [f03d2ee]
- [x] 6. Check every Book page in the preview against Done when, then say in
      the creature guide that the Book's place comes from `areas` on its own.
      files: docs/ADDING_CREATURES.md
      commits: [efc126e, 231b78d, 1df9fa5, 7103cb3]

## Log
- approved by the user 2026-12-08 ("Approve, build it"); base 634bbe5.
- task 1: implemented. `icon` on MapDef; 🏠 town, 🌿 route, 💧 pond, 👽 valley.
- correction to the plan: the Gold Kid stands in Home Town (`src/data/maps.ts`,
  town `npcs`), not on Grassy Route as the recon answer and the question put to
  the user said. The line is worked out from the data, so it will read "A prize
  from the Gold Kid in Home Town". Told the user at hand-back.
- task 2: implemented. `whereFound(species, { maps, areas, npcs })`; the wild
  rule is `speciesForArea` itself, so the Book cannot drift from the grass.
- task 3: implemented. `whereText(found)`. Slip: task 2's commit 99c12c3 also
  carries task 3's tests (red at that commit, green from task 3's commit on).
- task 4: implemented. Tile: picture 140 (was 150) moved up, name moved up, a
  30px row of pictures along the bottom. Outside the task's file list: added
  pure `whereIcons(found)` + tests to `src/logic/whereFound.ts` (which pictures
  a tile shows is logic, so it is tested there, not drawn ad hoc in the scene).
- task 5: implemented. Pop-up: picture 290 (was 340) moved up, name at 478, a
  44px row of the same pictures, then the 30px line. ❓ tiles open a nameless
  pop-up with a grey frame (the type stays secret) and say "A mystery
  creature!" ("creature" is the game's own word, as in "Creature Book").
  Outside the task's file list: Grassy Route is now 🌾 and Sparkle Pond 🌊
  (`src/data/maps.ts`), because 🌿 and 💧 looked like the leaf and water type
  pictures beside a name; `src/logic/map.test.ts` now forbids a place picture
  that is also a type picture.
- preview (dev server, book filled in memory, save left untouched): all 5 pages
  show the pictures clear of the picture and name; pop-ups checked for a
  caught, a seen, a ❓, Super Shadehog (🏆, "A prize from the Gold Kid in Home
  Town.") and shinies (✨, "Rare!"); words handed to speech, e.g. "You saw
  Shiny Zoomhog. Can you catch one? Lives at Sparkle Pond. Rare!" and "A
  mystery creature! Lives at Grassy Route and Sparkle Pond."; no console errors.
- noticed, not fixed (already so before this change): long names such as
  "Shiny Shadehog?" run nearly the full width of a tile.
- task 6: implemented. Guide says the Book's place comes from `areas` on its own.
- review (code, whole change 634bbe5..efc126e): findings, 7.
  1. fallback-picture test passed on `undefined` → fixed: asserts `PLACE_ICON`
     for none, empty and spaces.
  2. pop-up words and the "name stays secret" rule were untested in the scene →
     fixed: pure `bookBigView(row, where)` in `src/logic/menus.ts` with tests;
     the scene only draws it.
  3. guide over-promised for `"wild": false`, and the build's message did not
     say what to fix → fixed: guide reworded; the test's message names the
     species and the file to change.
  4. mirror test → fixed: the Book is compared with `speciesForArea` over the
     shipped data per area, in order, plus a shipped two-home creature in
     walking order.
  5. no guard on how much fits → fixed: the tile's row and the pop-up line
     shrink to their box. Checked in the preview with a made-up creature living
     in all three places and rare (4 pictures = 140px of 176; line = 2 lines).
  6. a place picture could equal 🏆 / ✨ / 📍 → fixed: the test forbids those too.
  7. first NPC / first map wins silently → disagree, not changed: there is one
     NPC and one spot; which giver the Book should name when two give the same
     creature is a design question for the day a second one exists, and a rule
     invented now would be untested guesswork.
- review fixes committed in 231b78d. Full build after them: 444 tests pass,
  production build and offline-cache check ok.
- re-review of 231b78d: findings, 6. Originals 2, 3, 4, 6 confirmed resolved.
  1. the two shrink guards were untested → fixed: pure `fitScale(size, room)`
     in `src/logic/menus.ts` with tests; the scene calls it.
  2. a prize giver standing on no map passed the shipped check → fixed: the
     shipped test requires the giver to stand on a map and says where to add them.
  3. `PLACE_ICON = ''` would pass → fixed: the three Book pictures are pinned.
  4. the shipped "two homes" test could not tell map order from list order and
     threw a bare error → removed; the made-up-world test pins the order.
  5. the guard compared the untrimmed picture → fixed: trims as the Book does.
  6. the tile's name row has no fit guard ("Shiny Accelerator?") → not changed
     here: already so before this change and outside its scope (see "noticed,
     not fixed" above). Offered to the user as a follow-up.
- second-round fixes committed in 1df9fa5. Full build: 446 tests pass.
- re-review of 1df9fa5: findings, 1. Originals 1, 2, 3, 5 confirmed resolved.
  1. deleting the shipped order test left the order of the real maps unpinned →
     fixed: a made-up creature listing its homes backwards is run against the
     shipped maps and must come out Grassy Route, Sparkle Pond, Alien Valley.
     Also (reviewer's aside) the "no two places share a picture" check trims.
- re-review of 7103cb3: pass. All six tasks reviewed and done.
- ship gate: `npm run build` passes at 7103cb3 (type check, 447 tests,
  production build, offline-cache check). Whole diff 634bbe5..HEAD touches only
  the files named in the tasks and in the Log entries above.
- not done: the push. The last Done-when line (the live site's Book shows the
  place pictures) waits for the user's go-ahead to push to `main`.
