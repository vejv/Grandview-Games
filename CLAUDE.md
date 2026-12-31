# Working on Grandview Games

Plain HTML, CSS and JavaScript with no build step. `README.md` says what each file does. Whatever reaches `main` is live for players within a minute or two.

## Before you start and before you merge
- Several people work here. Fetch and merge the latest `main` first, keep everyone's work, and never force push. If a merge clashes, keep both sides.
- Work on a branch and open a pull request. Merge only when "Check the game" is green.
- Raise every `?v=` number in `index.html` whenever a file changes, so phones load the new version together.
- After adding or changing a picture in `img/`, run `node tools/stamp.js`. Phones keep each picture until its number in `picver.js` changes. If a merge clashes in `picver.js`, run it again.

## Adding a fish, bait, award, achievement or saved setting
You don't need Firebase. The database refuses names it doesn't know, but it already takes any id made of **`x` and one or two more small letters or numbers**, such as `x1`, `xg` or `xab`. Use one of those, and players can save it right away.

1. Pick an `x` id that isn't used anywhere yet. The id is only for the code: players see `name`. Never change or reuse an id later, because saves refer to it.
2. Add it to its table:
   - Fish: the end of `FISH` in `catalog.js`. Never in the middle, because saves count on the order.
   - Bait and lures: `BAITS` in `catalog.js`, at the end of its group. List the bait in the `bait` of each fish that takes it.
   - Achievements and awards: `MEDALS` and `AWARDS` in `board.js`.
   - Saved setting: `P.equip.x1`, always a string of 20 characters or fewer.
3. A fish needs a picture in `img/fish.webp` and its place in `fishart.js`. Bait needs one in `img/gear.webp` and `gearart.js`.
4. Run `node tools/check-rules.js`. It must say `ok` on every line.

Poles, reels, tackle boxes, boats, hats, garage things and other gear a player owns can have any id of 20 characters or fewer. Add them at the end of their table.

## Sharing something new between players online
- Each name sent through `Net.share` is one or two small letters and numbers, and **a letter comes first**: `yz` works, `0z` doesn't. One refused name stops everything that rider sends, so the others can't see them. No name may be used twice, and some are put together in code, so a search can miss them (`zx`, `kx`, `ux` and `vx` are basketball players). Names starting with `y` followed by `a` to `t` are pool (`pool.js`). `n` and a digit is roulette, and `m` and a digit is craps. `x` and a digit, or `xa` to `xq`, are the games at Pioneer Park (`fields.js`). On 2026-12-25 nothing used `yu` to `yz`.
- Values are numbers. Check whatever comes in from other players in `Net.others()` in `store.js`, because the database only checks sizes and types.

## Player names
Each name belongs to one player, kept under `names` in the database. Which names count as the same is written in `SAME` in `names.js` and spelled out twice in `database.rules.json`. Change all of them together, or new players can't save.

## Changing the database rules
Only needed when an `x` id can't do the job, such as a new field beside `coins` and `xp` in a save.

1. Change `database.rules.json`. Keep every old name in it, because players' saves still hold them, and a save with a name the rules don't know is refused.
2. Add what the new rule must allow and refuse to `tools/test-rules.js`, and run it (the command is at its top).
3. Merge the rules in **their own pull request first**. GitHub then puts them into Firebase, which takes a minute or two: "Publish the database rules" on the Actions page turns green. Only then merge the game change that needs them.
4. Never widen who can read or write just to make something work. Saves are private to each player.

If saves break after a rules change, put the old `database.rules.json` back the same way.

## Leave these alone
- `.github/workflows/rules.yml`: it holds the connection to Firebase. Ask the owner before changing it.
- `CREATOR` and the `erick` rider.
- This code is public. Don't add email addresses, last names, photos of people or street names.
