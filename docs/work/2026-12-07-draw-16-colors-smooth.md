---
status: approved
base: 22a271c
rigor:
  tests: tdd
  review: code
  review_at: end
  rereview: always
  execution: inline
  triggers_fired: []
---

# Drawing screen: 16 crayons and smooth lines

The 🎨 drawing screen has only eight crayons (no brown, grey, white, gold, navy,
tan, light blue or light green), and fast scribbles come out angular.

## Intent
- **Problem:** Kids can't pick several colours their creatures need, and the
  layout refuses more than eight crayons. Each finger move draws one straight
  segment, so quick curves look jagged.
- **Behavior change:**
  - **16 crayons**, full size (68px), four rows of four. The eight today keep
    their exact colours. Proposed order and values:

    | Row | 1 | 2 | 3 | 4 |
    |---|---|---|---|---|
    | 1 | black `222222` | grey `9e9e9e` | white `ffffff` | brown `795548` |
    | 2 | red `e53935` | orange `fb8c00` | yellow `fdd835` | gold `e0a800` |
    | 3 | green `43a047` | light green `9ccc65` | blue `1e88e5` | light blue `4fc3f7` |
    | 4 | navy `1a3a8a` | purple `8e24aa` | pink `f06292` | tan `d7b28a` |

    The white crayon's button gets a dark outline so it shows on the cream
    panel. Paper stays white; black stays the starting colour.
  - **Type picking moves to the Done step.** The tool panel has no type
    buttons. Tapping ✅ Done! shows the picture with the six type buttons and a
    "no type" button beside it, and asks "What type is it?" out loud. Tapping a
    type (or "no type") swaps the buttons for today's finished picture: the big
    type emoji beside the drawing (or the drawing centred, for no type) and the
    screenshot hint. Tapping Done! again asks again, with the last pick ringed.
    Tapping the picture during the question goes back to drawing with the type
    unchanged. Clear still forgets the type.
  - **🔊 help moves beside Done:** Done is three columns wide, 🔊 takes the
    fourth. Its words no longer list the types; it says to tap Done and then
    pick the type.
  - **Smooth lines:** crayon and eraser strokes are drawn as curves through the
    finger's path. A single tap still makes a dot, and the line still ends
    exactly where the finger lifted.
- **Out of scope:** Any-colour picker, stamps, mirror mode, redo, vector
  strokes, Apple Pencil pressure, brush sizes, the fill bucket's behaviour, the
  stored drawing format (`vanmon.drawing` v1 stays as it is), creature art.
- **Done when:**
  - `drawLayout(16)` gives 16 colour boxes of 68×68 in four rows of four; no
    button or its ring touches another; everything is inside the panel (test).
  - Asking the layout for 17 colours throws (test).
  - `CRAYONS` has 16 entries, the first-generation eight unchanged in value,
    and no two crayons closer than a set colour distance (test).
  - The type-step layout places six type buttons and "no type" beside the
    picture with no overlap and nothing off screen, for 0 to 6 types (test).
  - Stroke smoothing (pure logic, tested): each curve starts where the last
    ended, the first starts at the touch point, the last ends at the lift
    point, a tap gives no curve, and points on a straight line stay on it.
  - In the preview: 16 swatches and no type buttons on the panel; the white
    swatch is outlined; drawing with brown leaves brown pixels on the canvas.
  - In the preview: Done! → tap 💧 → big 💧 beside the picture and the stored
    drawing's type is `water`; Done! again shows 💧 ringed; "no type" gives a
    centred picture and stored type `null`.
  - A drawing stored before this change (v1, with a type) still loads with its
    picture and type.
  - `npm test` and `npm run build` pass.
- **If it goes wrong:** a kid can't pick a type, gets stuck on the Done step,
  or the screenshot has no type emoji. The kids notice first (they can't
  finish a drawing); a missing emoji is caught when the screenshot is added.

## Open Questions
- [x] How does picking a type work on the Done step? → ask each time Done! is
      tapped, with a "no type" button (user, 2026-12-07)
- [x] Which eight colours are added? → brown, grey, white, gold, navy, tan,
      light blue, light green (user, 2026-12-07)
- [x] Where does the 🔊 help button go? → beside Done, which becomes three
      columns wide (user, 2026-12-07)

## Unknowns
- [x] Would a white button show on the panel?
      → No. BigButton draws a shadow, the fill, and a 4px white 60% inner
      stroke (`src/ui/Button.ts:124-130`); the panel is `0xfffbea`
      (`src/ui/Button.ts:15`). White on cream is separated only by the shadow,
      so the scene must draw its own outline. ButtonOptions has no border
      option (`src/ui/Button.ts:27-36`).
- [x] Who else uses `drawLayout`, `CRAYONS`, `drawHelp`, `SWATCH`?
      → Nobody outside DrawScene.ts, drawLayout.ts and drawLayout.test.ts.
- [x] Which prose describes picking a type or the Done picture?
      → `README.md:38-41`, `docs/ADDING_CREATURES.md:11-16`,
      `.claude/skills/add-creature/SKILL.md:26-27,33`.
- [x] Can a BigButton live inside the Done overlay's container?
      → Yes. It is a `Phaser.GameObjects.Container` that adds itself to the
      scene (`src/ui/Button.ts:38,95`) and calls `onTap` last in its pointerup
      handler (`src/ui/Button.ts:89-94`), so it can be re-parented and can be
      destroyed from its own tap.
- [x] Any pointer smoothing or raw PointerEvent use already?
      → No. The only input setting is `activePointers: 2` (`src/main.ts:31`);
      nothing in `src/` reads coalesced events or pressure. Scale mode is FIT
      (`src/main.ts:27-30`).

## Tasks
- [~] 1. Type-step layout and its spoken question: where the six type buttons
      and "no type" sit beside the finished picture, for 0 to 6 types
      files: src/logic/drawLayout.ts, src/logic/drawLayout.test.ts
      commits: [f11e142]
- [~] 2. Type picking moves from the tool panel to the Done step; 🔊 sits
      beside a three-column Done; help words updated
      files: src/scenes/DrawScene.ts, src/logic/drawLayout.ts, src/logic/drawLayout.test.ts
      commits: [a6a5930]
- [~] 3. Sixteen crayons in four rows; white swatch outlined; crayons checked
      for being told apart
      files: src/logic/drawLayout.ts, src/logic/drawLayout.test.ts, src/scenes/DrawScene.ts
      commits: [a1b830e]
- [~] 4. Smooth strokes: a tested curve-smoothing module, used by crayon and
      eraser
      files: src/logic/stroke.ts, src/logic/stroke.test.ts, src/scenes/DrawScene.ts
      commits: [50c08d3]
- [~] 5. Docs say the type is picked after Done!
      files: README.md, docs/ADDING_CREATURES.md, .claude/skills/add-creature/SKILL.md
      rigor: (docs only; no test to write first)
      commits: [e7f81d8]

## Log
- 2026-12-07: user chose "16 colors + smooth" from four options (bigger fixed
  palette, better brush, any-colour picker, vector strokes).
- 2026-12-07: user answered the three open questions (all the recommended
  options). Recon answered four unknowns.
- task 1: implemented on branch `draw-16-colors-smooth`. `typeStepLayout`, `typeQuestion`, `FINISHED` added; layout tests 39 passed. Awaiting end review.
- task 2: implemented. Panel has no type buttons; Done is three columns with 🔊 beside it; Done! asks the type first. `drawLayout(colorCount)` and `drawHelp(hasTypes)` changed shape. Layout tests 30 passed, typecheck clean. Not yet seen in the preview.
- task 3: implemented. 16 crayons, four colour rows, white outlined via `needsOutline`. **Gold changed from the plan:** `e0a800` sat only 39 apart from orange `fb8c00` (the floor is 60, the same as the type colours), so gold is `b8860b` (68 from orange, 115 from yellow). Layout tests 38 passed.
- task 4: implemented. `SmoothStroke` (midpoint curves) drives crayon and eraser; a stroke cut off by Done! or closing is now drawn up to the finger before it is kept. Stroke tests 7 passed, typecheck clean.
- task 5: implemented. README, ADDING_CREATURES and the add-creature skill say the type is picked after Done!, and what a too-early screenshot looks like.
- preview check (dev server, 1024×768): panel shows 16 swatches, white outlined, no type buttons, 🔊 beside Done. Brown stroke left `795548` pixels; nine sparse points round a circle drew a smooth ring. Done! → six type buttons + No type; 💧 stored `water` and showed the big 💧; Done! again ringed 💧; No type stored `null` and centred the picture; backing out by tapping the picture left the type unchanged; after a reload the drawing and its type (`rock`, v1) came back and 🪨 was ringed. White crayon painted over brown. No console errors. Not checked on a real iPad.
- end review (code): verdict **findings**, eight of them.
  1. Double tap on a type button (or a near miss between buttons) dismissed the picture → fixed: `tapGoesBack` + `DOUBLE_TAP_MS` (tested); during the question only a tap on the picture goes back, and taps within 600 ms of a pick are ignored.
  2. Crayon test used a different measure from the fill bucket → fixed: `FILL_TOLERANCE` moved to `logic/fill.ts` (outside the tasks' named files, needed so the test can read it) and a test requires every pair to differ by more than it on some channel.
  3. Scene wiring (pick → keep, ring, finishStroke on Done/shutdown, outline drawn) has no unit test → **not fixed, by choice.** The repo has no scene-test harness and building one is outside this change; the testable decisions were pulled into `logic/` (layout, `tapGoesBack`, `needsOutline`, `SmoothStroke`) and the wiring was exercised in the preview (see the preview check above). Worth knowing: a future edit to the scene's wiring is caught only by a preview check.
  4. `needsOutline` named the wrong backdrop (cream; the tools sit on the frame's `eaf7ff`) → fixed in comment and test.
  5. FINISHED test restated the constant → replaced with checks on margins and position.
  6. "No type" spanning both columns was unasserted → test added.
  7. Zero-types layout barely checked → bounds and centring tests now include 0; doc says the screen skips the question.
  8. `clearAll` no longer refreshed the type ring → `refreshTypeStep?.()` added.
- preview check of the fixes: a double tap on 💧 left the picture and hint up; a tap in the gap between type buttons left the question up; a tap on the picture went back. Test drawing removed, saved game untouched.
- seen in the preview, not fixed: a tap that lands before the Done overlay's first frame is drawn goes to the tool button underneath (Phaser ranks objects by the last rendered frame, `node_modules/phaser/src/input/InputPlugin.js:2883-2899`). It only showed because the preview ran at ~6 fps and the automated tap came within one frame of Done!. The old Done overlay had the same property; at 60 fps the window is about 16 ms.
- re-review of the fix commit `efe4350`: verdict **findings**, seven.
  1. Double tap on Done!'s icon still closed the question → fixed: the 600 ms guard now starts whenever a step appears (question or picture), not only on a pick.
  2. Scene wiring untested → the whole tap decision moved into `logic/afterDone.ts` (`GoBackTaps`, 12 tests); the scene only forwards presses and lifts. The rest of the scene wiring stays preview-checked only, as logged for the first review.
  3. `pressed` latch shared by both fingers and never cleared → fixed: `GoBackTaps` tracks the finger's id, forgets it on a pick, and forgets a press that lifts elsewhere (scene-level `pointerup`).
  4. FINISHED test had no lower bound on size → added (at least 90% of the screen height).
  5. `needsOutline` used a copied literal and did not measure against the backdrop → `MENU_FILL` now lives in `src/config.ts` (used by `menuBase.ts` and the test; both outside the tasks' named files), and `needsOutline` is a distance from it.
  6. Near miss beside the left column still closed the question → the go-back zone stops `NEAR_MISS` (56 px) short of the picture's right edge, 72 px from the buttons.
  7. Two stale comments → rewritten.
  Also added while here: a second Done! can't stack a second overlay (`finishedOpen`); seen as a risk in the low-fps preview.
- preview check of round 2: double tap on Done!'s icon left one overlay with the question up; tap on the picture went back; double tap on 💧 kept the picture up with type `water`; a later tap beside it went back; a near miss 20 px left of 🔥 left the question up. No console errors.
- re-review of `9a25083`: verdict **findings**, six.
  1. The "measures against the screen" test could not tell screen from white → probes that differ added (`ffffc6`, `b4e6ff`).
  2. The outline threshold was a second copied `60` → `TELL_APART` exported, used by `needsOutline` and the crayon test, and pinned at its boundary.
  3. Scene wiring still untested (the `taps.show` calls, the release listeners, lift-before-release order) → **accepted, not fixed**, for the reason logged twice above: no scene-test harness. These lines were exercised in the preview (double taps, near miss, go back).
  4. `finishedOpen` guarded one symptom of the first-frame ordering → replaced by the cause's fix: taps are switched off until the after-Done view has been drawn once (`POST_RENDER`), which also covers the stray tap on the tool underneath logged earlier. `finishedOpen` removed.
  5. Untested defensive branch in `GoBackTaps.press` → removed; "newest press wins" is now specified by a test.
  6. A cancelled touch counted as a go-back tap → the background's handler ignores `p.wasCanceled`. Read from the Phaser source; not confirmed on a device.
- preview check of round 3: Done! then an immediate tap in the gap over the white crayon left the crayon black (it turned white before); double tap on Done! → one overlay; 🪨 picked and shown; tap beside the picture went back; input enabled afterwards. The preview ran at 9–27 fps this time, so the immediate tap may have landed after the first frame anyway: the one-frame wait is not proven by this run.
- re-review of `94eea5b`: verdict **findings**, six.
  1. The one-frame input pause dropped lifts for fingers already down; with a finger on Clear that could let the hold run out and wipe the drawing → **pause removed.** The first-frame window goes back to what the game on main does today (a tap within ~1/60 s of Done! lands on the tool underneath); the simple `finishedOpen` guard is back so Done! can't open a second view in that window.
  2. `p.wasCanceled` check untested → moved into `GoBackTaps.lift(finger, cancelled)` with a test.
  3. The guard against a second view is untested scene wiring → accepted, as before (no scene-test harness).
  4. Defensive `input.enabled = true` in `create()` → gone with the pause.
  5. `TELL_APART` not tied to the type colours' own `60` in `battleText.test.ts` → comment corrected to say they are separate; tying them is outside this change.
  6. **Outside this change, not fixed:** `BigButton` (`src/ui/Button.ts:89-93`) treats a cancelled touch as a tap, on every screen of the game. Worth its own small change.
- re-review of `ef41bf9`: verdict **findings**, five. No review round has returned "pass".
  1. `finishedOpen` and the `lift(p.id, p.wasCanceled)` call are untested scene wiring → accepted, as before.
  2. **Open, needs the human's decision:** with the pause gone, a tap between Done! and the next drawn frame can still land on a control underneath (Undo, the canvas, ❌, 🔊), not only on Done!. Same exposure as the game on main today; low probability. Not fixed.
  3. Defensive `finishedOpen = false` in `create()` → removed (the view's DESTROY always clears it).
  4. Informational: a throw between setting the flag and registering its reset would latch Done! off; no throwing path exists today. Not changed.
  5. A cancelled lift by a different finger was unpinned → test added.
- ship gate run on the final code: `npm run build` → typecheck clean, 25 test files, production build and `check-dist` ok. Whole diff touches, beyond the tasks' named files: `src/logic/afterDone.ts` + test (new), `src/logic/fill.ts`, `src/config.ts`, `src/scenes/menuBase.ts` (each explained above).
- tasks stay `[~]` and status stays `approved`: no "pass" verdict yet, so closing out is the human's call.
