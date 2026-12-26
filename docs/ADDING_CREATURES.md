# Adding the kids' own creatures

Every creature in VanMon is one entry in `public/data/creatures.json` plus one
picture in `public/creatures/`. Adding a new one needs no code.

## The easy way: ask Claude

1. Your child draws a creature, either:
   - **in the game:** tap 🎨 and draw. In step 3, **Show it**, give it a name and a type,
     then tap **Share** and send the picture to yourself or a grown-up (Messages, Mail or
     Save Image). If Share doesn't work, take an iPad screenshot of step 3 instead
     (top button + volume up; on an iPad with a Home button, top button + Home).
     The picture shows the drawing on a colored card with its name and type underneath.
     "My creature" means it has no name yet, and "VanMon" where the type goes means no
     type was picked; ask for those, and for where it lives; or
   - **on paper** (bold markers on white paper work best). Take a photo of it,
     straight on, in good light.
2. Give Claude the picture and a few details:
   - **Name** (for example, "Sparkle Kitty")
   - **Type:** 🔥 fire, 💧 water, 🍃 leaf, ⚡ electric, 🪨 rock, or 💨 wind
   - **Where it lives:** the Grassy Route, Sparkle Pond, Alien Valley (south of
     the pond, for the alien heroes), or more than one
   - Optional: is it strong, tough, or speedy? Any move names your child made up?
3. Claude cleans up the drawing into a game picture, adds it to the game, runs
   the checks, and publishes it.

## Doing it by hand

First time only: install the tools with `npm install`.

> ⚠️ **Never change or remove an existing `id`.** Saved games remember creatures
> by their `id`, so renaming `sparkle-kitty` to `sparkly-kitty` would make every
> Sparkle Kitty the kids already caught disappear. To fix a spelling, change the
> `name` instead. The same goes for existing move ids.

### 1. Make the picture

- Crop the drawing to a **square**, with the creature filling most of it (from a shared picture,
  leave out the colored card and the words).
- Remove the background if you can (a transparent PNG looks best). A white background also works.
- Save it as a PNG of about **512×512**, named with lowercase letters and dashes, for example `sparkle-kitty.png`.
- Put it in `public/creatures/`.

### 2. Add the creature to `public/data/creatures.json`

Add an entry at the **end** of the `"species"` list. (The starters are the first
creature of each type in the list, so a new creature put higher up would replace
a starter. Creatures with `"wild": false` or `"rare": true` are never starters.)

> Every type has its starter already, so a creature added at the end never
> changes the New Game screen, whatever its type. (`npm run build` checks that
> the six starters are still the same.)

```json
{
  "id": "sparkle-kitty",
  "name": "Sparkle Kitty",
  "type": "fire",
  "image": "sparkle-kitty.png",
  "baseStats": { "hp": 50, "attack": 55, "defense": 45 },
  "moves": ["swipe", "spark"],
  "areas": ["route"]
}
```

| Field | What to put |
|---|---|
| `id` | Lowercase letters, numbers and dashes. Must be unique. |
| `name` | What the game shows and reads aloud. |
| `type` | `fire`, `water`, `leaf`, `electric`, `rock`, or `wind`. |
| `image` | The file name from step 1 (must match exactly, including capital letters). |
| `baseStats` | Whole numbers. Around 40–65 keeps things fair; higher is stronger. |
| `moves` | Exactly two: one **normal** move and one move of the creature's own type. |
| `areas` | Any of `"route"`, `"pond"` and `"valley"` (Alien Valley). Always include it (unless `wild` is `false`): leaving it out would put the creature everywhere, Alien Valley too, and `npm run build` stops that (Alien Valley is only for the alien heroes). |
| `wild` | Optional. `false` means it never appears in the tall grass. Leave out `areas` when you use it. Only a trainer can then give it to the kids, as their `prize` in `src/data/trainers.json` (Super Shadehog is the Gold Kid's prize). A new trainer needs an entry in `src/data/trainers.json`, a picture in `public/trainers/`, and a spot in a map's `npcs` in `src/data/maps.ts` (the README's **Trainers** bullet lists every field, including `quiz`, `doneGreeting`, `needsBadge`, `badge` and `beatenAt`). A creature can also be on a trainer's `team` (the Splash Gym uses Puddlefin, Bubbloo, Tidepop and Splashwing; the Ember Gym uses Toastle, Scorcho, Blazepuff, Cindertail and Punchidna), so check `trainers.json` before renaming or removing one. |
| `rare` | Optional. `true` makes it half as likely to show up as a normal creature in the same grass (Shiny Zoomhog is rare at Sparkle Pond). Leave it out for a normal creature. |

Moves you can use today:

- Normal: `bump`, `bonk`, `swipe`, `zoom-roll`, `tail-whirl`, `night-dash`
- Fire: `spark`, `flame-dash`, `ember-skate`
- Water: `splash-shot`, `bubble-pop`, `wave-dash`
- Leaf: `leaf-toss`, `vine-swing`, `leaf-twister`
- Electric: `zap`, `thunder-hop`
- Rock: `pebble-toss`, `boulder-roll`
- Wind: `gust`, `whirly-puff`

Which type beats which (a move does double against a type it beats, and half
against a type that beats it; the move buttons show a badge for both):

| Type | Beats | Loses to |
|---|---|---|
| 🔥 Fire | Leaf, Wind | Water, Rock |
| 💧 Water | Fire, Rock | Leaf, Electric |
| 🍃 Leaf | Water, Electric | Fire, Wind |
| ⚡ Electric | Water, Wind | Leaf, Rock |
| 🪨 Rock | Fire, Electric | Water, Wind |
| 💨 Wind | Leaf, Rock | Fire, Electric |

To invent a new move, add it to the `"moves"` list at the top of the file:

```json
{ "id": "sparkle-swipe", "name": "Sparkle Swipe", "type": "fire", "power": 50 }
```

Keep `power` between 35 and 50 so battles stay gentle.

### 3. Check it

```bash
npm run build
```

This runs the same checks as the website deploy: the creature rules, the game
tests, and a check that every picture can be saved for offline play (pictures
must be under 8 MB; about 512×512 is plenty). If anything is wrong, it says
exactly what to fix, for example
`species "sparkle-kitty": needs one normal move and one fire move`.

### 4. Publish it

Commit and push to `main`. GitHub Actions runs the same checks and updates the
site in a minute or two. The iPads pick up the new version the next time VanMon
is opened. If it doesn't appear yet, close the app fully and open it again.

**If the deploy fails**, the site simply stays on the old version (nothing
breaks for the kids). You'll see a red ✗ next to the commit on GitHub, and
GitHub emails you. Open the **Actions** tab, click the failed run, then the
`npm run build` step: the message there says what to fix, just like step 3.

The new creature shows up in the tall grass of its area, and in the 📖 Creature
Book as ❓ until someone meets it. The Book also shows where to find it, on its
own, from `areas`: a little picture of each place on its tile (🌾 Grassy Route,
🌊 Sparkle Pond, 👽 Alien Valley, plus ✨ if it is `rare`), and "Lives at ..."
written and read aloud when the tile is tapped. Nothing to type for any of
this. A `"wild": false` creature shows 🏆 and says who gives it, once an NPC has
it as its prize (see `wild` above); until then `npm run build` stops and says so.
