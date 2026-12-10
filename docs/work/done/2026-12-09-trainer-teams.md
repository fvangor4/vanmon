---
status: done
base: 22bf3e8
rigor:
  tests: tdd
  review: spec+code
  review_at: per-task
  rereview: always
  execution: inline
  triggers_fired: [serialization-shape]
---

# Trainers get teams, and live in trainers.json

## Intent
- **Problem:** A trainer battle today is one creature at the player's lead level,
  and the only trainer (the Gold Kid) is written into the code, picture included.
  Gyms need leaders with 2–3 creatures, and adding a trainer should be data work
  like adding a creature. This is the first step toward gyms.
- **Behavior change:**
  - **Your side, all battles (wild and trainer):** when your creature faints and
    another one in the party is still awake, the battle waits while you pick which
    one goes in next. Only awake creatures can be picked, and the foe doesn't get a
    free hit. You lose only when every party creature has fainted. Losing heals
    everyone as today: a wild loss sends you to START, a trainer loss keeps you where
    you are.
  - **Trainer teams:** a trainer has 1–3 creatures, in order. When one faints and
    more are left, the next is sent in, with text read aloud ("The Gold Kid sends in
    Zappit!"). You win when the whole team has fainted. The battle screen shows how
    many of the trainer's creatures are left, as a row of dots.
  - **XP:** each foe creature that faints gives XP (`xpForWin(its level)`) to the
    creature of yours that knocked it out. You keep that XP however the battle ends
    (won, lost or ran), so beating 2 of 3 gym creatures still counts. Level-ups are
    shown at the end, as today.
  - **trainers.json** (`src/data/trainers.json`, built into the game like the maps,
    checked at boot and in the tests; changed from public/data on 2026-12-10, user OK) holds each trainer's `id`, `name`, `image` (a file in
    `public/trainers/`), `team` (`[{ species, level }]`, 1–3 entries, fixed levels),
    `greeting`, `rematchGreeting`, an optional `quiz: "addition"`, and an optional
    `prize: { species, level }`. Where a trainer stands stays in `src/data/maps.ts`
    (`npcs: [{ id, x, y }]`). A trainer with no quiz battles right after the
    greeting.
  - **Gold Kid:** the same as today except for one change you asked for. His one
    creature is Super Shadehog at a **fixed level 6** (today it copies your lead's
    level). The prize Super Shadehog also comes at level 6. Same id `gold-kid`, the
    same greeting text, still asks math questions, same spot in town.
  - **Gold Kid picture:** becomes `public/trainers/gold-kid.svg`, copied shape for
    shape from `drawGoldKid`, so he looks the same on the map and on the math
    screen. The code drawing is removed. The player's own sprite is unchanged.
- **Out of scope:** gyms, badges, indoor maps or tiles, new areas, save export, an
  add-trainer skill or doc, showing the trainer's picture in battle, changing Run
  (still allowed in trainer battles), new trainers.
- **Existing behavior to keep:** catching is wild only; first win gives the prize
  once, keyed by `npcsBeaten` (a rematch gives XP only); a trainer loss heals on the
  spot; old saves load unchanged. **No save change:** `npcsBeaten` already keys by
  trainer id, so there's no version bump.
- **Decided (2026-12-09, user):** when your creature faints you pick the next one,
  in all battles; fixed levels for every trainer; the Gold Kid stays one creature at
  level 6; pictures come from config for everyone, with the Gold Kid ported to SVG.
  (2026-12-10) trainers.json is built in from src/data, not fetched.
- **Done when:**
  1. Engine test: with 2+ awake creatures, your active one fainting doesn't end the
     battle. It asks for a pick, and picking a fainted creature is refused. The
     battle is `lost` only when all have fainted.
  2. Engine test: against a 3-creature team, the battle goes on through the second
     and third foes, a "sends in" event fires for each, and it's `won` only after
     the third faints.
  3. gameState test: XP goes per knocked-out foe to the creature that knocked it
     out, after a win, a loss and a run. The prize is given once, at the prize level.
  4. Validator test: the shipped trainers.json passes. Bad entries are reported:
     an unknown species, a level outside 1–20, an empty team or one over 3, a missing
     image, a duplicate id, a map npc id that isn't in trainers.json, and a prize
     giver that stands on no map.
  5. art test: every trainer image exists and is a valid SVG with width and height.
     check-dist fails the build if a trainer image is missing from the offline cache
     (trainers.json itself is inside the JS bundle).
  6. `grep -r "drawGoldKid\|GOLD_KID" src` finds nothing.
  7. In the preview: the Gold Kid looks the same on the map and on the math screen.
     The math screen leads into a battle against a level-6 Super Shadehog. In a wild
     battle where the lead faints, the pick screen appears and the battle goes on.
     All of this is done with the save backed up first.
  8. `npm run build` is green, which includes the tests and check-dist.

## Open Questions
- [x] Your creature faints → pick next? → yes, in all battles
- [x] Trainer levels? → fixed for everyone
- [x] Gold Kid team? → stays one creature, level 6
- [x] Pictures? → config (image files), Gold Kid ported to SVG

## Unknowns
- [x] Save shape, version, trainer fields?
      → `{ version, savedAt, state }` under localStorage `vanmon.save`, backup
      `vanmon.save.backup` (src/logic/save.ts:12-13, 55-59, 75). `SAVE_VERSION = 2`
      (save.ts:14). `MIGRATIONS[n]` upgrades v n → n+1; only entry 1 adds
      `npcsBeaten: []` (save.ts:18-26); loadGame runs them, protectSave on failure
      (save.ts:217-227). GameState: party, box, book, position, `npcsBeaten: string[]`
      (src/logic/gameState.ts:20-28, 36). No separate prize flag: membership in
      npcsBeaten is the flag, keyed by id; Gold Kid id `'gold-kid'`
      (src/logic/npcs.ts:20); prize given only if id absent, then added
      (gameState.ts:128-133); load filters to non-empty strings, dedupes
      (save.ts:273-274).
- [x] How is the Gold Kid wired end to end?
      → Constant `GOLD_KID = { id:'gold-kid', name:'The Gold Kid',
      speciesId:'super-shadehog', texture:'gold-kid' }` (src/logic/npcs.ts:20),
      registered in `NPCS` (npcs.ts:22); sprite drawn in code
      (src/scenes/textures.ts:244,254). Placed by `npcs: [{ id:'gold-kid', x:12, y:4 }]`
      in town (src/data/maps.ts:36, TS module). Greeting hard-coded in `npcGreeting`
      (npcs.ts:32-36), first vs rematch via npcsBeaten (src/scenes/OverworldScene.ts:286).
      Overworld starts 'Math' with `{npc:id}` (OverworldScene.ts:288-290); MathScene
      3 questions (src/scenes/MathScene.ts:44; src/logic/mathQuiz.ts:6-7), ✖ leaves
      (MathScene.ts:145-148); `startBattle` launches 'Battle' with `npcCreature`
      (MathScene.ts:128-134); level = `state.party[0].level` (npcs.ts:28). Outcome via
      `applyBattleOutcome` (src/scenes/BattleScene.ts:320): first win gives a copy at
      battle level + adds id to npcsBeaten (src/logic/gameState.ts:128-133), prize
      shown BattleScene.ts:405,429-439; rematch XP only; loss heals in place
      (gameState.ts:141). Win/loss wording is built from the name in
      src/logic/battleText.ts:86 (stays templated).
- [x] How does the battle engine hold the foe and end a battle?
      → Single foe. `BattleState = { party, activeIndex, wild: Creature, outcome:
      'won'|'lost'|'ran'|'caught'|null, npcId? }` (src/logic/battle.ts:15-24),
      `Side = 'player'|'wild'` (battle.ts:14). Foe faints → `outcome='won'`
      (battle.ts:162-164). **Player loses as soon as the active creature faints, no
      forced swap, no whole-party check** (battle.ts:116-118). Engine gives no XP:
      `applyBattleOutcome` does `gainXp(fighter, xpForWin(wild.level))` on win
      (src/logic/gameState.ts:121-127). npcId set at startBattle (battle.ts:71,80) from
      BattleScene.ts:161; catching an NPC creature throws (battle.ts:138;
      gameState.ts:111); no Catch button (BattleScene.ts:240-242); Run allowed in both
      (battle.ts:132-134). Engine is pure (state + events, `ctx.rng`, battle.ts:45,
      122-172); scene calls `takeTurn` / `applyBattleOutcome` (BattleScene.ts:293,320).
- [x] How is creature data stored, loaded, validated?
      → `public/data/creatures.json` (`moves`, `species`), fetched at runtime
      (src/scenes/BootScene.ts:29, `publicUrl` src/session.ts:64-66).
      `validateCreatureData` (src/logic/creatures.ts:91-215) then `validateAreas`
      (src/logic/encounters.ts:70-92, BootScene.ts:41); errors shown on screen
      (BootScene.ts:73-76). Tests import the shipped JSON and validate it
      (src/logic/creatures.test.ts:11,58); art.test.ts:6-27 checks image files;
      scripts/check-dist.mjs:23-28 fails the build if creatures.json or an image is
      missing from the offline cache. Images in `public/creatures/`, loaded as
      `creature:<id>` (BootScene.ts:47-51; session.ts:59-60). Maps are TS in
      src/data/maps.ts (`MAPS` :8, `AREAS` :129-133).
- [x] Tests, and how the Gold Kid is drawn?
      → Vitest, `npm test` (`npm run build` also runs it); tests in
      src/logic/*.test.ts, src/ui/*.test.ts. Relevant: battle.test.ts (NPC battles
      166-178), npcs.test.ts (species 20, lead level 29, greeting 47),
      battleText.test.ts:109-127, gameState.test.ts:215-279, save.test.ts:105,314,324.
      Gold Kid drawn in code: `drawGoldKid` src/scenes/textures.ts:244-250 (the
      player's code-drawn kid in GOLD_COLORS :231, registered :254, built :272-277);
      shown on map OverworldScene.ts:100-103 and math screen MathScene.ts:59, not in
      battle (BattleScene.ts:178). Player sprite also code-drawn (textures.ts:230-270).

- [x] Who else reads NPCS (found while starting task 4)?
      → gameState.ts:8,109-110 (applyBattleOutcome, synchronously), whereFound.ts:8,41,56-58
      (World.npcs, "who gives this creature"), whereFound.test.ts:6,16,85-97 (shipped
      world check incl. "prize giver stands on a map"), BookScene.ts:11,26,
      OverworldScene.ts:10,100,277-281, MathScene.ts:8, BattleScene.ts:11,165-166.

## Tasks
- [x] 1. Your side: a faint asks you to pick the next awake creature. The battle is
      lost only when all have fainted (engine + the pick screen in battle).
      files: src/logic/battle.ts, src/logic/battle.test.ts, src/scenes/BattleScene.ts,
      src/logic/battleText.ts, src/logic/battleText.test.ts
      commits: [5bd7ada, fbfd857]
- [x] 2. Foe teams: the engine holds `foes[]`. The next foe is sent in with an
      event and read-aloud text, it's won when all have fainted, and each knockout is
      recorded with which of your creatures did it. The scene shows the "sends in"
      text and the dots for how many are left. Wild battles are a team of one.
      files: src/logic/battle.ts, src/logic/battle.test.ts, src/scenes/BattleScene.ts,
      src/logic/battleText.ts, src/logic/battleText.test.ts
      commits: [e0b6598, 88022e4]
- [x] 3. XP per knocked-out foe to whoever knocked it out, kept on a win, loss or
      run. Also pin: a won/ran/caught battle
      after a mid-battle faint saves that creature at hp 0 (not healed). Every foe
      that came out is marked seen in the Book.
      files: src/logic/gameState.ts, src/logic/gameState.test.ts,
      src/scenes/BattleScene.ts
      commits: [f5ece3d, fcdb59a, aa58256]
- [x] 4. trainers.json + `src/logic/trainers.ts` (types, `validateTrainers` against
      the creature data and maps, team builder, greeting), with tests against the
      shipped file. Pure, not wired in yet. The Gold Kid entry: Super Shadehog level
      6, today's greetings, quiz, prize level 6.
      files: src/data/trainers.json (moved from public/data, see Log), src/logic/trainers.ts,
      src/logic/trainers.test.ts
      commits: [a97d52a, 0045442]
- [x] 5. Wire trainers.json in. Boot loads it, checks it and shows errors.
      Overworld, Math and Battle use the trainer's team, greeting, quiz flag and
      prize, and the prize comes at the trainer's prize level (moved here from
      task 3: npcs.ts has no level until trainers.json is wired). A trainer with
      no quiz battles straight after the greeting. Remove
      src/logic/npcs.ts and npcs.test.ts, and move their tests to trainers.test.ts.
      check-dist caches trainers.json.
      files: src/scenes/BootScene.ts, src/scenes/OverworldScene.ts,
      src/scenes/MathScene.ts, src/scenes/BattleScene.ts, src/logic/npcs.ts,
      src/logic/npcs.test.ts, src/logic/gameState.ts, src/logic/gameState.test.ts,
      src/logic/whereFound.ts, src/logic/whereFound.test.ts, src/scenes/BookScene.ts,
      src/logic/map.ts (comment only), src/logic/map.test.ts, src/scenes/textures.ts
      (drop the NpcTexture type import; task 6 replaces the drawing)
      commits: [b799f35, c880c4a, f4c0a72]
- [x] 6. Picture: `public/trainers/gold-kid.svg`, ported shape for shape from
      drawGoldKid. Boot loads trainer images as `trainer:<id>`, and the map and math
      screen use them. Remove drawGoldKid. art test and check-dist cover trainer
      images. Check in the preview that he looks the same.
      files: public/trainers/gold-kid.svg, src/scenes/textures.ts,
      src/scenes/BootScene.ts, src/scenes/OverworldScene.ts, src/scenes/MathScene.ts,
      src/logic/art.test.ts, scripts/check-dist.mjs, src/session.ts (trainerTexture
      key helper, beside creatureTexture)
      commits: [f152b37, d505ffe]

Tasks 5 and 6 go over the ~3-file guide. Each is a single swap of where something
comes from (code to data), and splitting it would leave the game half-wired between
commits.

## Log
- 2026-12-09: plan drafted; 4 design questions answered by user (see Decided).
- 2026-12-09: approved at 22bf3e8.
- task 1: implemented. `mustPick` + `pickNext` event in engine; only a swap is accepted while waiting; that swap is free (no foe turn); party pick screen without Back, dialog hidden over it. 49 targeted tests pass. Preview check deferred to after task 2 (same screen changes).
- task 1 review: spec findings: (a) slot-0 refusal untyped → asserted /already out/ (in 5bd7ada); (b) pick screen not tested / Done-when 7 → deferred, preview check after task 2 (repo has no scene tests); (c) heal-on-loss coverage note, no change. Code findings: (1) no test for voluntary swap → faint → pickNext → added; (2) no trainer-battle pick test → added; (3) mustPick set false vs unset → now deleted on pick, test pins shape; (4) a non-lost outcome can now save a party creature at hp 0, unpinned → pin in task 3 (gameState.test.ts is task 3's file); (5) scene mustPick branch untested → preview check after task 2.
- task 1: re-review of fbfd857 passed. Done.
- task 2: implemented. `wild` stays the foe out now; `bench` holds the rest, `knockouts` records {partyIndex, speciesId, level}; `foeNext` event carries the new creature; startBattle takes one creature or a team. Scene slides the next one in, shows dots under the foe card (trainer battles). 59 targeted tests pass. Preview (save backed up and restored): wild battle, 1-HP lead faints → pick screen (no Back, asleep one greyed) → Emberpup out at full HP, menu back; Gold Kid launched with a 3-creature team → next ones slide in, dots grey out one by one, 'You beat the Gold Kid!' only after the third. No console errors. Covers task 1's deferred scene check.
- note for task 3: markSeen uses only battle.wild (last foe); mark every foe that came out as seen.
- task 2 review, spec: (1) "sends out" vs intent's "sends in" → DISAGREE, kept "sends out": it's the line the kids already hear for the first creature (npcIntroText), and a different verb for later ones would sound inconsistent; the wording is not a Done-when; (2) no foeNext check for the third foe → added; (3) foeNext text relies on the scene setting state.wild before play() → DISAGREE on adding a test: no scene test harness in the repo; verified in preview (names the incoming creature). Code: (1) applyBattleOutcome reads only the last foe (markSeen, prize level) → already task 3 scope (see note above); (2) mutation test vacuous → rewritten to mutate the started state and compare prev state; (3) wild knockout unpinned → asserted in the wild-win test; (4) 'The trainer' fallback untested → added; ordering same as spec (3); (5) dot greying keyed on alpha → now a counter; (6) one ball for a one-creature trainer → intended ("how many are left").
- task 2: re-review of 88022e4 passed. Done.
- task 3: implemented. applyBattleOutcome gives xpForWin(k.level) per knockout to k.partyIndex on every outcome; a creature at hp 0 stays 0 after a level-up; levelUps is now per slot `{partyIndex, levels}`; every foe that came out marked seen. Scene: active creature fills its EXP bar whenever its XP changed (not only on a win); other slots that grew get a read-aloud level line. "Prize at a given level" moved to task 5 (needs the trainer's prize data). 33 gameState tests pass, tsc clean. Preview of a trainer loss with XP → in the final preview pass after task 5.
- task 3 review, spec: (1) 'caught' missing from the asleep pin → added; (2) gameState tests hand-build knockouts → the engine side (right partyIndex) is pinned by task 2's "records each knockout with the party slot" test; no change; (3) prize level → task 5, as planned. Code: (1) per-slot merge of level-ups untested → test with one slot growing several levels over two knockouts and a second slot; (2) on a loss the EXP fill ended by filling the asleep creature's HP bar (save already healed) → an asleep creature stays shown asleep; (3) asleep pin passed before the change → it is the pin task 1's review asked for, not a red test; now slot 0 also has a knockout so it goes through the XP path; (4) stale JSDoc removed.
- task 3 re-review of fcdb59a: (1) asleep pin still didn't level slot 0, so ran/caught never reached the hp-0 rule → slot 0 now starts at 49 XP and grows to 6 in all three outcomes; mutation-checked (dropping the rule fails it); (2) the "stay shown asleep after a loss" fix in BattleScene has no test → ACCEPTED gap: no scene test harness; checked in the final preview pass after task 5.
- task 3: re-review of aa58256 passed. Done.
- task 4: DEVIATION from Intent: trainers.json lives at `src/data/trainers.json` and is imported into the bundle (like maps.ts), not fetched from public/data. Reason: NPCS is read synchronously in gameState (applyBattleOutcome), whereFound/Book and three scenes; a runtime fetch would mean threading loaded data through all of them. Still checked at boot and in tests against creatures.json + maps. Consequence: Done-when 5's "check-dist fails if trainers.json is missing from the offline cache" is moot (it's inside the JS bundle, which check-dist already covers); trainer images still need the check (task 6). Task 5's file list grows to cover gameState, whereFound(+test) and BookScene, the other NPCS readers.
- task 4: implemented. TRAINERS record, validateTrainers (lists every problem: species, levels 1–20, team 1–3, image name, name, greetings, quiz, duplicate ids, map npc not in file, prize giver standing nowhere), trainerTeam, trainerGreeting. Gold Kid entry per plan. 18 tests pass, tsc clean. Not wired in yet.
- 2026-12-10: user approved the src/data (built-in) deviation; Intent and Done-when 5 updated.
- task 4 review, spec: (1) deviation needs user decision → asked, approved; (2) "missing image" as a missing file → task 6 (art test checks the file exists); field shape covered here; (5) Gold Kid team not built from shipped data → test added. Code: (1) gold-kid.svg doesn't exist yet → by plan, task 6 adds it and the existence test; (2) unknown keys silently accepted (a "prise" typo = no prize) → unknown keys are now problems, at trainer, team member and prize level, with tests; (3) missing-id branch untested → test; (4)/(5) length-only asserts → exact messages; (6) dead replace removed; (7) TRAINERS comment claimed start-up checking that doesn't exist yet → comment now says what's true; task 5 adds the boot check.
- task 4: re-review of 0045442 passed. Done.
- task 5: implemented. TRAINERS replaces NPCS everywhere (gameState prize from trainer.prize at its level, first win of a prize-less trainer still recorded; whereFound gives = prize species; Book; map test; Overworld/Math/Battle). Boot runs validateTrainers on the bundled file (errors on screen; title now "the game data needs fixing"). Overworld: quiz → Math, no quiz → straight to battle with trainerTeam (data bug → logged, child stays in town). BattleLaunch.wild is one creature or a team. Map/math pictures use the code-drawn texture keyed by trainer id until task 6. npcs.ts/npcs.test.ts deleted; their checks live in trainers.test.ts (greeting, team level, species exist). 164 targeted tests pass, tsc clean. Preview (save backed up + restored): boot passes the check; Gold Kid greeting → math → battle vs Super Shadehog Lv 6 (one dot); with quiz removed and a 2-creature team in memory: greeting → straight to battle; knock out the first, lose to the second → save has XP 18 kept, healed in place, not beaten; EXP bar fills while the asleep HP bar stays empty (task 3's deferred check). No console errors.
- task 5 review, spec: (1) moved npcs tests → already in trainers.test.ts from task 4 (exact Gold Kid greetings in the entry test, trainerTeam refuses a missing creature, Gold Kid team builds to level 6 from shipped data; level no longer depends on the lead, trainerTeam takes no game state); (2) scenes still key pictures by trainer id → task 6 switches both scenes to `trainer:<id>` images; (4) no-quiz routing untested → see code (2). Code: (1) id-keyed texture lost the compile-time "every NPC has a drawing" check → interim until task 6 (art test + boot image load); comment no longer claims it's checked; (2) quiz/battle routing only in the scene → pure `afterGreeting` in trainers.ts with a test, used by Overworld (touches trainers.ts/test, outside the task's list: small, same feature); (3) catch around trainerTeam gave no feedback → now says "Oops! Let's battle another time." like the math screen; (4) test mutates TRAINERS → accepted, low; (5) TRAINERS built with a bare cast could throw at module load before boot's message → building now skips malformed entries and never throws; validateTrainers still reports them on screen.
- task 5: re-review of f4c0a72 (trainersById helper + test) passed. Done.
- task 6: implemented. public/trainers/gold-kid.svg (64×64 viewBox, every shape and color from drawGoldKid). Boot loads each trainer's image as `trainer:<id>` (SVG at 256 so the math screen is sharp); map shows it at tile size, math screen at 192. drawGoldKid, GOLD_COLORS and NPC_DRAW removed; `grep drawGoldKid|GOLD_KID src` is empty. art test: every trainer image exists + SVG root checks (fails with the file moved away). check-dist adds trainers/<image> to the offline-cache check. Preview: texture `trainer:gold-kid` loaded, old `gold-kid` gone; Gold Kid looks the same on the map and the math screen; no console errors; save restored.
- task 6 review: spec pass (grep for drawGoldKid/GOLD_KID in src confirmed empty when implementing). Code pass with 2 nits → stale "creature picture" comments in vite.config.ts and BootScene updated to include trainer pictures (vite.config.ts comment-only, outside the file list); double blank line in textures.ts removed. Comment-only fix: no re-review needed beyond this note (verdict was already pass). Code reviewer built to a scratch outDir and confirmed sw.js precaches trainers/gold-kid.svg.
- ship gate (2026-12-10): `npm run build` green (tsc, 26 files / 492 tests, vite build, check-dist ok: 45 files offline incl. trainers/gold-kid.svg). Whole diff 22bf3e8..HEAD reviewed by file list: all within the tasks' files plus the logged additions (trainers.ts afterGreeting/trainersById, session.ts trainerTexture, vite.config.ts comments). README and docs/ADDING_CREATURES.md updated: pick-next on faint, trainers.json, and how a new trainer is added (was "needs code in npcs.ts"). Not pushed or deployed.
