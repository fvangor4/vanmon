---
status: done
base: c0869a0
rigor:
  tests: tdd
  review: spec+code
  review_at: per-task
  rereview: always
  execution: inline
  triggers_fired: [serialization-shape]
---

# A clearer drawing screen, with eyes, a name and a Share button

## Intent
- **Problem:** On the drawing screen every color, brush size, tool and action is
  the same square button in one block, with nothing to say which is which. There
  are two brush sizes, no redo, and the only way to send a picture to a grown-up
  is an iPad screenshot.
- **Behavior change:** the screen in the mock-up the user tried on 2026-12-25
  ("way better", then "Build it"): https://claude.ai/artifact/9iB8NepVfi7TDAmXN2LyZ1
  - Colors on the left, paper in the middle, tools on the right. Undo, Redo and
    Hold to clear sit above the paper. Three numbered steps run along the top.
  - **1 Draw:** Brush, Fill and Eraser, each with its word. Six brush sizes, which
    the eraser uses too. 27 colors, three shades each of nine families.
  - **2 Eyes:** eight kinds. Pick one, drag it into place, make it bigger or
    smaller. Tapping the chosen kind again takes it off.
  - **3 Show it:** the finished picture, a name (typed, or Random), its type, and
    a big Share button.
  - **Share** opens the iPad's own share sheet with the picture attached (drawing,
    eyes, name and type). The child picks Messages and the chat. The game can't
    choose the chat itself, and sends nothing without the share sheet.
  - Where a browser can't share pictures, the button says how to take a
    screenshot instead. The finished picture can always be screenshotted.
  - Undo can bring a picture back after Hold to clear. Today it can't.
  - Every step can be read aloud.
- **How it is built (proposed):** the screen is HTML over the paused game, opened
  by the same 🎨 button. A typed name needs a real text box, and iPads only open
  the share sheet from a direct tap. The rest of the game stays in Phaser.
- **Must not change:** the saved game and its key; a drawing already kept on an
  iPad still opens, with its type; playing offline; the "turn your iPad sideways"
  screen; every other menu.
- **Out of scope:** guessing what the drawing is ("Looks like a Bee!"), adding a
  drawing to the game by itself, more than one saved drawing, a parent lock on
  Share.
- **Done when:**
  - A drawing kept by today's version opens in the new one with its type (test).
  - Drawing, eyes, name and type are all still there after closing the game (test
    on the store, and seen in a browser).
  - Every pair of colors passes the existing 60-apart and fill-bucket tests, and
    the first eight crayons are unchanged (tests).
  - At 1024x768, 1180x820 and 1366x1024 every button is on screen, not covered,
    and at least 44px (browser check).
  - Share is called with one PNG file, from the tap itself; a cancelled share
    shows no error; no sharing shows the screenshot help (tests).
  - The whole screen, its font included, works offline (`check-dist`, and seen in
    a browser with the network off).
  - `npm run build` passes, and the README and ADDING_CREATURES describe the new steps.
  - On a real iPad, the user shares a drawing to a chat. Only the user can check this.

## Open Questions
- None. The choices above are proposed for approval.

## Unknowns
- [x] What is stored today? → `{ v: 1, type, png }` under `vanmon.drawing`, apart
      from the saved game, at most 1,000,000 characters. `src/logic/drawingStore.ts:8-17`
- [x] What opens and closes the screen? → `openMenu` launches the scene and pauses
      the map; `close` saves, stops it and resumes. `src/scenes/menuBase.ts:28,36`
- [x] Can the painting code be reused? → Yes: strokes, fill and undo are plain
      functions. Undo has no redo. `src/logic/stroke.ts`, `fill.ts`, `undo.ts`
- [x] Do the mock-up's 27 colors pass the color tests? → No. Six pairs are closer
      than 60, and it lacks the old purple 8e24aa, so some shades must move.
      `src/logic/drawLayout.ts:59`
- [x] Would a new font work offline? → Not as it is: `.woff2` is not in the list
      of files kept. `vite.config.ts` (`globPatterns`)
- [x] Does anything else describe the old screen? → Yes, the repo's add-creature skill
      reads the type off the old screenshot. `.claude/skills/add-creature/SKILL.md:25`
- [x] Are there browser tests? → No, only Vitest without a page. Screen checks are
      done by driving the game, which `window.__game` allows in dev. `src/main.ts:44`

## Tasks
- [x] 1. Keep the drawing's eyes and name too, and still open today's drawings
      files: src/logic/drawingStore.ts, src/logic/drawingStore.test.ts
      commits: [ae63bf5, bda4b9f]
- [x] 2. Redo, and undo after clearing
      files: src/logic/undo.ts, src/logic/undo.test.ts
      commits: [3916ff7]
- [x] 3. The 27 colors and six sizes, in a file of their own
      files: src/logic/crayons.ts, src/logic/crayons.test.ts
      commits: [f9845bf]
- [x] 4. Eyes: the eight kinds, placing, dragging, resizing and removing
      files: src/logic/eyes.ts, src/logic/eyes.test.ts, src/ui/draw/eyeArt.ts
      commits: [6a95ee8, bda4b9f]
- [x] 5. Sharing: one PNG from the tap, cancel, and the fallback
      files: src/logic/share.ts, src/logic/share.test.ts
      commits: [3e49036, bda4b9f]
- [x] 6. The Draw step on screen, replacing the old one behind the same button
      files: src/ui/draw/, src/scenes/DrawScene.ts, vite.config.ts, scripts/check-dist.mjs, package.json, package-lock.json
      commits: [7414e45, 507b0fc, eebaf9c]
- [x] 7. The Eyes step on screen
      files: src/ui/draw/
      commits: [328adba, eebaf9c]
- [x] 8. The Show it step on screen: picture, name, type, Share
      files: src/ui/draw/
      commits: [c145554, 507b0fc, eebaf9c]
- [x] 9. Remove the old layout code and update the guides
      files: src/logic/drawLayout.ts, src/logic/afterDone.ts, their tests, README.md, docs/ADDING_CREATURES.md
      commits: [507b0fc, a49965f, eebaf9c]

## Log
- 2026-12-25: drafted from the mock-up. Six brush sizes and the clearer steps were
  added after the user tried the first version.
- 2026-12-25: approved by the user ("Approve the plan"), with no parent lock on Share.
- tasks 3, 4, 1, 2, 5: implemented in that order, because the store needs the eye kinds and the paper size. The
  store and undo changes each touched a line of DrawScene.ts to keep the build green; task 6 replaces that file.
- tasks 1-5 are reviewed together, by one spec and one code reviewer who each give a verdict per task.
- eyes: a creature has one set of eyes, as in the mock-up, so they are one value, not a list.
- colors: tan, peach, light orange and gray moved a little from the mock-up to pass the color tests.
- review of tasks 1-5: task 3 passed both reviews. Task 2, spec: undo after a clear was not wired up or tested; it
  is in ui/draw/sketch.ts (task 6), with tests. Task 4 and 5, code: gaps in the tests, closed. Task 1, code: the older
  game drops eyes and name when it saves a newer drawing; accepted, only after a rollback, and the comment now says so.
- task 1, disagreed: a stored name is not cut on save too. The name box is the only way in and has the same limit;
  the cut on load is for damaged data, where half an emoji does no harm.
- re-review of bda4b9f: no bugs, three smaller gaps left in the eye tests, closed in the next commit. Tasks 1-5 done;
  the undo-after-clear half of task 2 is reviewed with task 6.
- task 6: the drawing itself (picture, eyes, name, type, undo, saving) is ui/draw/sketch.ts, apart from the screen,
  so it has tests without a browser. The screen has none in the repo; it was driven in Chrome with real touches.
- task 8: found by the browser check and fixed: sliding a finger off Hold to clear did not cancel it.
- task 9: also updates the add-creature skill, not in the task's files, because it would misread a shared picture.
- review of tasks 6-9: spec, the screenshot help covered the rotate screen, and the README promised too much of Undo.
  Code, serious: from the second visit on the tools did nothing (listeners piled up on the kept canvas); closing with a
  finger on the paper used up one of Phaser's two touches; a held Clear still wiped after closing. All fixed at the
  cause in eebaf9c, with tests. Re-review passed.
- disagreed: no DOM library added for tests of the page wiring; it was checked in Chrome with real touches instead.
- ship gate: 599 tests, build and check-dist pass. Played offline from the built game in Chrome.
- still open, for the user: sharing to a chat from a real iPad. Not tried in Safari at all yet.
