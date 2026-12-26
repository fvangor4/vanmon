---
status: proposed
base: 01cf357
---

# The second gym: fire, on the Grassy Route

## Intent
- **Problem:** the Splash Gym is live, and once it is beaten there is nothing new to aim for.
- **Picks waiting for W's OK (easy to swap):**
  1. **Type: fire.** The leaf and electric creatures that beat Marina are poor here (leaf loses
     to fire), so the kids change their team to 💧 water or 🪨 rock. Fire also has the most
     creatures to choose from (13). Swap: leaf (7 creatures, beaten by fire or wind). Electric,
     rock and wind have only 2 or 3 each.
  2. **Place: a building at the top right of the Grassy Route,** next to the way to the pond.
     Zoomhog (water) and Hammerpuff (rock) live in the grass there, and the pond next door has
     more. Swap: the bottom left of Alien Valley.
  3. **Way in: the Splash Badge.** The route is the first place a new player reaches, so the
     gym's helper only battles someone who has the Splash Badge, and otherwise kindly says to
     come back with it. Swap: open to everyone.
  4. **Math: sums up to 20** (8 + 5). Three questions. Swap: take-aways up to 20 (harder), or
     plus and minus mixed within 10 (easier).
- **The rest, as in the first gym:** a helper in the only gap, then the leader; three leader
  creatures; a badge on the Badges screen; the leader rematches with new questions and no
  second badge; a loss heals everyone on the spot; drawn by Claude, named by the kids.
- **Levels:** helper 9/9, leader 10/10/11 (Splash: 6/6, 7/7/8). Creatures stop at 20, so the
  leaders' strongest over six gyms can be 8, 11, 13, 15, 17, 19.
  - Checked with the game's own battle rules, 2000 battles per team and level. Marina-beating leaf and
    electric teams win 6% at level 8 and 83% at 9 when they pick the best move; a mixed team
    wins every time at level 8 even with random moves, and a water or rock team at level 6.
  - Practice for it: a rematch with Marina is worth about a level.
- **Placeholders for the kids to rename:** Ember Gym, Ember Kid, Leader Blaze, Ember Badge 🔥.
  Teams: Toastle 9, Scorcho 9; Blazepuff 10, Cindertail 10, Punchidna 11.
- **How it fits (proposed):**
  - `quiz: "addition20"`: a third QuizKind with sums from 11 to 20, both numbers from 1 to 10,
    and guesses within 3 of the answer and never over 20. The two kinds that exist keep giving
    exactly the same questions (the fingerprint test stays).
  - Trainer fields `needsBadge` (the id of the leader who gives it) and `notYetGreeting`: both
    or neither. Without the badge the trainer says the line and nothing starts. No save change.
  - Three tile kinds, drawn for both seasons: ember floor, ember wall, and lava (blocks, like water).
  - A sign can have a color, so this one is fire red. The Splash Gym's stays blue.
  - Building: route x19-22, y2-4, door (20,4), out at (20,5). One row lower than the very top, so
    the menu buttons don't cover the sign. It takes 3 trees and 9 plain path tiles, no tall grass.
    A game saved on one of those 9 tiles wakes up at home, as with the first gym.
  - Room: a new 16 × 12 map, `ember-gym`, with its own layout.
- **Must not change:** saved games (no version change), the Splash Gym, the Gold Kid, wild creatures.
- **Out of scope:** a new area, new creatures, a save backup, renaming the first gym's people.
- **Done when:**
  1. Walking onto the door goes in; the way out lands just below the door.
  2. Without the Splash Badge, Ember Kid says to come back and no battle starts. With it, the
     battle is Toastle 9 and Scorcho 9.
  3. Leader Blaze can't be reached until Ember Kid is beaten and steps aside, also after a reload.
  4. Leader Blaze asks three sums up to 20, then battles with 10/10/11. The first win shows the
     Ember Badge, and Badges shows 2 of 2. A rematch gives XP and no second badge.
  5. Old saves load unchanged. The stuck-check passes for every order of wins.
  6. `npm run build` passes, and README and ADDING_CREATURES cover the new gym and fields.

## Tasks
- [ ] 1. Sums up to 20: src/logic/mathQuiz.ts, trainers.ts + tests, MathScene.ts if the wider sum needs room
- [ ] 2. Needs a badge: src/logic/trainers.ts + tests, src/scenes/OverworldScene.ts
- [ ] 3. Ember tiles and sign color: src/logic/map.ts + tests, src/scenes/textures.ts, OverworldScene.ts
- [ ] 4. The gym: maps.ts, trainers.json, public/trainers/ember-kid.svg and leader-blaze.svg, map and trainer tests
      (the first gym's tests run for both gyms)
- [ ] 5. Guides, review, full build
- [ ] 6. Live only when W says so

## Log
- 2026-12-26: planned.
