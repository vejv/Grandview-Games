# Working on Grandview Games

Plain HTML, CSS and JavaScript with no build step. `README.md` says what each file does. Whatever reaches `main` is live for players within a minute or two.

## Before you start and before you merge
- Several people work here. Fetch and merge the latest `main` first, keep everyone's work, and never force push. If a merge clashes, keep both sides.
- Work on a branch and open a pull request. Merge only when "Check the game" is green.
- Raise every `?v=` number in `index.html` whenever a file changes, so phones load the new version together.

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
- Each name sent through `Net.share` is one or two small letters and numbers, and **a letter comes first**: `uj` works, `0j` doesn't. One refused name stops everything that rider sends, so the others can't see them. Search the code first, so that no name is used twice.
- Values are numbers. Check whatever comes in from other players in `Net.others()` in `store.js`, because the database only checks sizes and types.

## Leave these alone
- `database.rules.json`: merging doesn't change Firebase. Only the owner can put new rules there, so ask them first, and only when an `x` id can't do the job, such as a new field beside `coins` and `xp` in a save.
- `CREATOR` and the `erick` rider.
- This code is public. Don't add email addresses, last names, photos of people or street names.
