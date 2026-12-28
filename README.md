# VanMon

A creature-catching adventure made for two young explorers (ages 5 and 7) to play
on their iPads. Walk through the tall grass, meet wild creatures, pick the move
that beats their color, and catch them for your team. Every message can be read
aloud with the 🔊 button, so you don't need to be able to read to play.

**Play:** https://fvangor4.github.io/vanmon/

## Put it on an iPad

1. Open the link above in **Safari** (not Chrome) on the iPad.
2. Tap the **Share** button, then **Add to Home Screen**, then **Add**.
3. Open VanMon from its new icon. It runs full-screen and works offline after the first launch.

Always play from the Home Screen icon. Safari and the Home Screen app keep
**separate** saved games on iPad, so progress made in a Safari tab won't carry over.

Each iPad keeps its own saved game. New versions (like a newly added creature)
download in the background and switch in at the title screen; if one doesn't show
up, close VanMon fully and open it again. To start over, hold **Hold for New** on the
title screen until the bar fills up. The old game is kept in a backup.

## How to play

- **Walk:** tap anywhere and your character walks there.
- **Tall grass:** this is where wild creatures hide.
- **Battles:** every type beats two others: 🔥 beats 🍃 and 💨, 💧 beats 🔥 and 🪨, 🍃 beats 💧 and ⚡,
  ⚡ beats 💧 and 💨, 🪨 beats 🔥 and ⚡, 💨 beats 🍃 and 🪨. A move button shows a badge when it is
  strong or weak against the other creature. Use ⚔️ Fight, 🎯 Catch, 🔄 Swap or 🏃 Run.
- **Getting tired:** if your creature gets sleepy, you pick who helps next. If everyone gets sleepy, everyone goes home for a nap. Nothing is lost.
- **✨ The Gold Kid** stands near home in Home Town. Tap them to answer three
  addition questions, then battle their level-6 Super Shadehog. Beat them once to win a
  Super Shadehog of your own (it never appears in the grass). Lose, and everyone is
  healed right there so you can try again.
- **💧 The Splash Gym** is the building with the 💧 GYM sign at the bottom of Alien Valley. Splash Kid
  blocks the way in (two level-6 water creatures); beat them and they step aside.
  Leader Marina asks three take-away questions, then battles with three water
  creatures (levels 7, 7 and 8). Win to get the **Splash Badge**. You can battle
  Leader Marina again for XP with new questions (no second badge). ⚡ and 🍃
  creatures from the route and the pond help a lot.
- **🔥 The Ember Gym** is the building with the 🔥 GYM sign at the top right of the Grassy
  Route. Win the Splash Badge first: until then Ember Kid only tells you to come back with it.
  With it, Ember Kid battles with two level-9 fire creatures, then steps aside. Leader Blaze
  asks three sums from 11 to 20 (like 8 + 5), then battles with three fire creatures (levels
  10, 10 and 11). Win to get the **Ember Badge**. You can battle Leader Blaze again for XP,
  with new questions. 💧 and 🪨 creatures from the route and the pond help a lot. 🍃 ones are
  weak here, and ⚡ ones are neither strong nor weak. Battling Leader Marina again is good practice for it.
- **🏅 Badges** shows every gym badge: the ones you've won shine, the rest are ❓.
- **Trainers** live in `src/data/trainers.json`. Each has:
  - a name, and a picture in `public/trainers/`
  - a team of 1 to 3 creatures with set levels
  - a `greeting`, plus one of these for after you've won:
    - `rematchGreeting`: they battle again
    - `doneGreeting`: they just say it
  - an optional `quiz` (three questions): `"addition"` or `"subtraction"` within 10, or
    `"addition20"` (sums from 11 to 20)
  - an optional `needsBadge`, the id of the gym leader whose badge you need before this trainer
    will battle, together with a `notYetGreeting`, what they say until you have it
  - an optional `prize`
  - an optional `badge`, `{ "name": ..., "icon": ... }`, for a gym leader. Give a
    badge only to a new trainer: a save that already beat them would show it as won
    without the celebration.

  Where they stand is the `npcs` list of a map in `src/data/maps.ts`. An
  `npcs` entry can have `beatenAt: { x, y }`: where that trainer stands once beaten,
  like Splash Kid stepping out of the gap. It can't be right beside their spot,
  where you stand to battle them. The tests check that no order of wins can wall
  anyone in. Give `beatenAt` only to new trainers on new maps, since an old save
  can't be checked against a changed map. A trainer sends out the next creature when one
  falls asleep (the dots under its card show how many are left), and every
  creature you put to sleep gives XP, even if you lose or run.
- **Maps** are at least 16 × 12 tiles (one screen). Indoors, `_` is floor and `W`
  is wall; a fire gym has its own floor `e` and wall `E`, and lava `L`, which nobody can
  walk on. A building can have a sign: a `signs` entry says which tiles of the
  building it goes across, its type (for the color), its icon and its word. Keep it below
  a map's top two rows, or the menu buttons cover it.
- **Gym levels:** creatures stop at level 20, so the strongest creature of each gym leader
  goes up slowly: 8 (Splash), 11 (Ember), then about 13, 15, 17 and 19 for later gyms.
- **Home:** step on your front door to heal everyone. The 📦 Box button (in Home Town) lets you change who is on your team.
- **🎒 Team** picks who goes first. **📖 Book** shows every creature you've met. **🏅 Badges** shows your gym badges.
- **🎨 Draw** a new creature in three steps, along the top of the screen. The picture is
  kept on that iPad until **Hold to clear**. Undo brings a cleared picture back too, if you tap it
  soon: it goes back 20 steps, and forgets them when the game is closed.
  1. **Draw:** 27 colors on the left; brush, fill, eraser and six brush sizes on the right.
  2. **Eyes:** pick one of eight kinds, drag it into place, and tap − or + for the size.
     Tap the same kind again to take the eyes off.
  3. **Show it:** type a name (or tap **Random**), pick a type if you like (tap it again for none),
     and tap **Share**. The iPad's own share sheet opens with the picture: pick Messages, then the
     chat. The game can't pick the chat and sends nothing by itself. There is no lock on it, so
     the share sheet offers every person and app the iPad does. A screenshot works too.

## Adding the kids' own creatures

See [docs/ADDING_CREATURES.md](docs/ADDING_CREATURES.md).

## For grown-ups who code

```bash
npm install
npm run dev      # play at http://localhost:5173 (and on the iPad via your Mac's IP)
npm test         # game rules, saves, maps, creature data
npm run build    # tests + production build into dist/
npm run preview  # try the production build at http://localhost:4173/vanmon/
```

Built with [Phaser 3](https://phaser.io), TypeScript and Vite. Game rules live in
`src/logic/` (all tested); screens live in `src/scenes/`. Pushing to `main`
deploys automatically with GitHub Actions (Node 24+). One-time setup: the GitHub
repo must be named `vanmon` (to match the `/vanmon/` base in `vite.config.ts`), and
**Settings → Pages → Source** must be set to **GitHub Actions**.
