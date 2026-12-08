---
status: done
base: e1a1c9c
rigor:
  tests: tdd
  review: code
  review_at: end
  rereview: always
  execution: inline
  triggers_fired: []
---

# Shiny Rock Man, the first rock creature (and rare creatures are never starters)

## Intent
- **Problem:** A kid drew a gold rock creature, Shiny Rock Man, on the drawing
  screen (🪨 picked). VanMon has no rock creature yet, and the first creature of
  a type becomes a buddy on the New Game screen. A rare shiny must not be a
  starter: every new game could begin with it, and the screen is full at four.
- **Behavior change:**
  - **Rare creatures are never starters** (decided by the user, 2026-12-08). The
    buddies offered on the New Game screen are the first creature of each type
    that is neither prize-only (`"wild": false`) nor rare (`"rare": true`). A
    type whose only creatures are rare has no starter, the same as a type with
    no creatures.
  - **Shiny Rock Man** (`shiny-rock-man`, rock, Sparkle Pond, rare; decided by
    the user, 2026-12-08): hp 50 / attack 45 / defense 60, moves `bonk` +
    `pebble-toss`. There is no plain Rock Man, so the stats are new (tough, like
    a rock) and the picture is drawn from the kid's drawing, not recoloured from
    an original: a round gold rock body, one arm each side (a fist on the left,
    a bigger raised arm on the right), black angry eyebrows over two big round
    eyes, a small mouth, and the three gold twinkles every shiny has (the kid
    drew sparkles around it).
  - It shows up in the tall grass at Sparkle Pond, half as likely as a normal
    creature there, and in the Book like any other creature.
- **Out of scope:**
  - A plain Rock Man. The first rock creature that is not rare still becomes the
    5th starter when it arrives, and the starter screen's second row is that
    change's work (decided 2026-12-07, unchanged).
  - The starter screen's layout, and who the four starters are today.
  - Save format, existing creature ids, move ids and stats, type match-ups.
  - New moves, areas or NPCs. Wind creatures.
  - Franchise names: the repo, tests and commit messages use only VanMon names.
- **Done when:**
  - `npm run build` passes (type check, all tests, production build, offline-cache check).
  - A test shows a rare creature that is the first of its type is not offered,
    and the next creature of that type that is not rare is offered instead; a
    type with only rare creatures is left out.
  - The test that pins the shipped starters still reads Emberpup, Puddlefin,
    Sproutle and Zappit, with Shiny Rock Man in the shipped data.
  - In the preview, New Game offers the same four buddies as before.
  - In the preview, a forced meeting at Sparkle Pond is with `shiny-rock-man`,
    its picture looks right at battle size, Pebble Toss can be used, both
    creatures lose HP, and the Book counts one more creature.
  - After the push, `https://fvangor4.github.io/vanmon/data/creatures.json`
    contains `"shiny-rock-man"`.

## Open Questions
None. The two decisions (shiny only and not a starter; lives at Sparkle Pond)
were made by the user on 2026-12-08.

## Unknowns
- [x] Which code or tests, other than `pickStarters`, decide or assume who the starters are, or that no rock species exists?
      → None decide it: both screens call `pickStarters`
      (`src/scenes/TitleScene.ts:49`, `src/scenes/StarterScene.ts:38`), and
      `scripts/check-dist.mjs:23-24` has no starter logic. The order of
      `CREATURE_TYPES` is the starters' order, rock fifth
      (`src/logic/creatures.ts:7-11`, pinned at `src/logic/creatures.test.ts:67-68`).
      The title screen places starters at a fixed 260 px spacing
      (`src/scenes/TitleScene.ts:51`), so a fifth would run off both edges: one
      more reason the count stays at four here. The buddy screen sizes from
      `starterLayout(starters.length)` (`src/scenes/StarterScene.ts:39`).
      Nothing requires that no rock species exists; the shipped-data test asks
      only for fire, water, leaf and electric (`src/logic/creatures.test.ts:58-63`).
- [x] Which docs, skill files and comments state the "first creature of each type is a starter" rule or that rock has no creature yet?
      → Skill: `.claude/skills/add-creature/SKILL.md:40-41` (rock and wind have
      none today), `:86` (starters are the first of each type). Guide:
      `docs/ADDING_CREATURES.md:5`, `:48`, `:52`. Comments:
      `src/logic/starters.ts:1`, `src/logic/creatures.ts:8`,
      `src/logic/starters.test.ts:15`, `:22-23`, `:39`, `:74`,
      `src/logic/creatures.test.ts:67`. The README has none. (Recon read the
      matching lines only, not the text around them.)
- [x] Which tests or build checks are pinned so that one more rare pond species and one more SVG would break them or need a hand edit?
      → Only one: `src/logic/starters.test.ts:26` pins the shipped starters, and
      `pickStarters` takes the first wild species of each type
      (`src/logic/starters.ts:8`), so the new creature would be a fifth starter
      until the rare rule exists. Nothing else is pinned: species count is only
      `>= 3` (`src/logic/creatures.test.ts:60`); shipped pond tests check named
      ids, and exact pools and weights use fixtures
      (`src/logic/encounters.test.ts:29-30`, `:52-63`, `:119-127`); the Book
      total is `rows.length` (`src/logic/menus.ts:23`); the offline cache takes
      pictures by glob (`vite.config.ts:34`) and `scripts/check-dist.mjs:24-25`
      reads its list from creatures.json. Art checks: the image file exists
      (`src/logic/art.test.ts:10-14`) and the SVG starts with `<svg` with
      numeric `width`/`height` and ends with `</svg>` (`:21-25`). The pool is
      built by `speciesForArea` (`src/logic/encounters.ts:29-31`); rare weighs
      0.5 against 1 (`encounters.ts:12`, `:35`).

## Tasks
- [x] 1. `pickStarters` never offers a rare creature: the first of its type that
      is rare is skipped for the next one that is not, and a type with only rare
      creatures is left out. Tests first. Update the rule's wording in the
      comments of the files below.
      files: src/logic/starters.ts, src/logic/starters.test.ts, src/logic/creatures.ts (comment at :8 only)
      commits: [8386d46]
- [x] 2. Add Shiny Rock Man: the picture `public/creatures/shiny-rock-man.svg`
      (house style and shiny twinkles from `.claude/skills/add-creature/SKILL.md`
      step 2, checked at 340 px against the kid's drawing) and its entry at the
      end of `species` (values in Intent). Correct the test comments that say
      rock has no creature. Then the skill's step 5 preview check, and its
      step 6: show the user the picture beside the drawing and wait for a
      go-ahead before anything is pushed. Depends on task 1: without it the
      starters test fails.
      files: public/creatures/shiny-rock-man.svg, public/data/creatures.json, src/logic/starters.test.ts (comments at :22-23, :39, :74 only)
      commits: [2879e7a]
- [x] 3. Docs say the rule as it now is: a starter is the first creature of a
      type that is neither prize-only nor rare; rock has a creature but no
      starter, so the first rock creature that is not rare (and the first wind
      creature) still needs code.
      files: docs/ADDING_CREATURES.md, .claude/skills/add-creature/SKILL.md
      commits: [d8aa80e, 21d01d8, bc33c72, 2af01c9]

Ship: after the user's go-ahead in task 2 and the end review, push to `main`,
watch the deploy run, and check the live `creatures.json` for `"shiny-rock-man"`.

## Log
- 2026-12-08: draft created. The `add-creature` skill does not cover the first
  creature of a type, so this goes through dev-workflow.
- 2026-12-08: approved by the user ("Send it !"). The picture check-in in task 2 still comes before any push.
- task 1: implemented. Two new tests failed first (`expected [ 'shiny-f', 'w1' ] to deeply equal [ 'f1', 'w1' ]`), then 50 passed in the starter and creature test files. Review is at the end.
- task 2: implemented. `npm run build` passed (397 tests, 35 files saved for offline play). Preview on port 5174: New Game offered Emberpup, Puddlefin, Sproutle and Zappit; a forced meeting at Sparkle Pond (pick 9.25 / 9.5) was with `shiny-rock-man`; it used Pebble Toss; after one turn it had 11 of 16 HP and Puddlefin 19 of 20; the Book read 1/26 and showed it as seen. The preview pane was hidden and ran at one frame a second, so the game was stepped by hand (`__game.step`) for the waits. The test save was removed (there was none before). The user's go-ahead on the picture is still to come.
- task 3: implemented. The guide and the `add-creature` skill state the rule with rare creatures left out, and that rock has a creature but no starter.
- noticed, not fixed (outside the tasks): the `add-creature` skill's step 5 says to wait with `setTimeout` in a hidden pane. At one frame a second that was not enough for the battle's reading waits; stepping the game by hand (`__game.step(t, 16.67)` in a loop) was. The skill also has no word for a shiny with no original (stats and picture have nothing to copy).
- end review (code): 2 findings, both low and both wording. (1) The skill's "a second, third... creature of that type is back to this skill" was wrong for rock, whose first creature is rare. (2) Notes naming Shiny Rock Man as rock's only creature would go stale when a second rare rock creature is added with no code change. Both fixed in 21d01d8: the skill counts from the type's first starter, and the notes name no creature and give no count. No findings on the logic, the tests, the picture or the entry.
- re-review of 21d01d8: 2 findings, both low and both wording. (1) The opening sentence of the skill and of the guide still said "the first creature of a type that has no starter yet", which rock's rare first creature has already used up. (2) The lines about wind ("the first wind creature", "wind has none") would go stale the same way if a rare wind creature is added. Both fixed in the next commit: the exception is "a creature that would be its type's first starter", and the notes say "the first rock or wind creature that is not rare".
- re-review of bc33c72: 2 findings, both low and both wording. "The first rock or wind creature that is not rare" left out prize-only creatures, which `pickStarters` also skips, in the guide, two test comments and one sentence of the skill. Fixed in the next commit: all four say "neither prize-only nor rare", and the comment in starters.ts covers both kinds.
- re-review of 2af01c9: pass, no findings. All three tasks marked done. The three fix commits are listed on task 3; they also touch comments in the files of tasks 1 and 2.
- ship gate so far: `npm run build` passes on the final commit; `git diff e1a1c9c..HEAD` touches only the tasks' files and this work file. Still to do, after the user's go-ahead on the picture: archive this file, push to `main`, watch the deploy, check the live creatures.json.
- 2026-12-08: the user gave the go-ahead ("Yes, publish") after seeing the picture beside the drawing. Archived; pushed with the six creatures added the same day.
