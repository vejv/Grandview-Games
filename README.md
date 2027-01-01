# Grandview Games

A 16-bit style neighborhood game for up to 6 players: ride a bike, fish the lake, trade the catch at the Market.

Plain HTML, CSS and JavaScript with no build step. GitHub Pages serves this folder as it is.

| File | What it does |
| --- | --- |
| `game.js` | The game. Accessories and riders are tables at the top. |
| `pictures.js` | Fetches the pictures: what the sign-in screen needs first, then what riding needs, then each place. A new picture goes in the list of the place that draws it (`SETS`). |
| `picver.js` | A number for each picture that changes only when the picture does, made by `node tools/stamp.js`. Run that after changing a picture. |
| `sw.js` | Lets the game open without a connection. It keeps the pictures on the phone, so they're only fetched once, and a whole copy of the page and its code. The site is always asked first, and the copy only opens when it doesn't answer, so nobody gets stuck on an old version. The copy is made again when `index.html` changes, which is one more reason to raise the `?v=` numbers. |
| `catalog.js` | The fish, rods, reels, bait, lures and tackle boxes: sizes, how common, prices, levels, which bait each fish takes, and which fish each rod and reel suits. Levels go to `TOP` (40); `need` is the climb. `was` is the level an item opened at before 2026-12-23, and players from then keep what was open to them (`equip.old` in their save). `had` and `equip.xn` are the same for the rebalance of 2026-12-31, and cover fish, places, boats and errands too. |
| `fight.js` | The rules of the fight with a hooked fish, kept apart from drawing so they can be simulated. Each kind has its own moves (jump, dash, dive), set by `WAYS` in `catalog.js`; `goal` sets how long a fish of each weight takes. `join` and `pull` are a friend helping with a giant; how the two devices share it is under "team fishing" in `game.js`. |
| `lure.js` | Lure fishing: fish that swim in the lake, notice a moving lure, follow and strike. |
| `hoops.js` | Basketball, one on one, two on two, 21 and HORSE: shots, passes, steals, blocks, scoring and the computer players. The court screen, picking teams and online matches are under "basketball" in `game.js`. `hoop-art.js` holds the frames. |
| `bank.js` | The bank and what is in the water: where logs, weeds and trees are, and how often they snag a line. |
| `pond.js` | Nana's Pond: the water's edge and where a bike can go. The places to ride are listed in PLACES at the top of `game.js`. |
| `cove.js` | Keegan's Cove, the same for the third place to ride. It opens at level 6. |
| `autumn.js` | Autumn Lake, the big place for the best anglers, open at level 18: its size, the water's edge, where a bike and a boat can go, and where there's water. |
| `heritage.js` | Heritage Lake, the fifth place, open at level 13: the same kinds of tables as `autumn.js`. Anyone may take the pontoon out there, and up to four ride and fish in one (`PONTOON` in `boat.js`, and "the pontoon" in `game.js`). |
| `roundabout.js` | The roundabout west of the neighborhood, where the roads to Nana's Pond, Pioneer Park and Heritage Lake meet: its size and where a bike can go, made by `roundabout.py`. It has no Market and no water. The green road signs on every map are `roadSign()` in `game.js`. |
| `pioneer.js` | Pioneer Park, the sixth place, open to everyone: its size and where a bike can go, made by `pioneer.py`. It has no water (`dry` in `PLACES`), a Market, and three games. |
| `boat.js` | Boats: what's for sale, how deep the water is, and how a boat is drawn. Fish marked `at: 3` in `catalog.js` live only in Autumn Lake, and those with `boat: 1` only in its deep water. Those with `night: 1` bite only after dark, and `lamp: 1` only by a lantern. |
| `cover-art.js` | Where the cover pictures sit in `img/cover.webp`. |
| `board.js` | Leader Board: points, time periods, fun awards and achievements. |
| `daily.js` | Daily challenges: which three a player gets, what counts toward them (catches, and finished games through `dailyDid` in `game.js`), what they pay, and the days in a row. |
| `stars.js` | Stars for XP earned at the last level, and the gifts at levels that open nothing else. The prizes are the pieces marked `gift` or `star` in `wardrobe.js` and `looks.js`. |
| `earn.js` | What races, the bike park, basketball, darts and golf pay in coins and XP, and how many a day pay in full. Also the XP for each minute of really playing, at Coco's too (`playStep` in `game.js` counts it, and `equip.xm` keeps the day's minutes). Neighbors' pay is in `neighbors.js`. |
| `cup.js` | Fishing tournaments: scoring, standings, and what is accepted from other players. Any player starts one, the rest join, and the winner's trophies are on the Leader Board. |
| `race.js` | Bike races: the courses, who is ahead, and the shortest time that can be honest. |
| `sky.js` | Time of day and weather, from the shared clock, and which fish bite more in each. A day takes 30 minutes. |
| `sound.js` | The tune for each place, written out as notes, plus splashes, reel clicks, crowds and the mute button. Nothing is recorded: it is all made as the game runs. |
| `wardrobe.js` | The riders and their clothes: every top, pair of pants, shoes and glasses with its price and level, what each rider starts in, and how a rider's picture is put together from pieces. Everyone shares one body. Add a new piece at the end of its list, because players' pages tell each other its place in the list. Coach Abbott sells them all in the Market. |
| `wearart.js`, `img/wear/` | Erick's avatar and wardrobe art, one sheet for each piece and head, and where each pose is on them. Made by `wardrobe.py`, the bikes by `wearbikes.py` and the shop's small pictures by `wearicons.py`. The prizes in other colors are made after those by `prizewear.py`. |
| `looks.js` | Hats, bike colors and the trophy wall. `TITLES` gives a player a title by name. `CREATOR` is the one player who can ride as Erick, on the gold bike; `database.rules.json` holds the same id. |
| `rooms.js` | Rooms to walk in: how one is seen, what's solid, and what's within reach. The garage (`garage.js`), Coco's (`pool.js`) and the Market (at the end of this file) are each a table for it, described at its top. To move something, change its place there. Walking and the buttons are under "garages, and the rooms to walk in" in `game.js`: `USE` says what each spot does. |
| `garage.js` | Garages: what can go in them, how they're shared, and the room as a table for `rooms.js`. The windows are in `game.js`. |
| `roomart.js` | Where each garage wall and floor is in `img/room.webp`, both made by `room.py`. |
| `boatart.js` | Where the Jon Boat's views are in `img/boats.webp`, both made by `boats.py`. `bassart.js` and `img/bassboat.webp` are the same for the Bass Boat, made by `bassboat.py`. |
| `pontoonart.js` | Where the pontoon's views are in `img/pontoon.webp`, and where its four riders stand. |
| `tanksart.js`, `findsart.js` | Where the aquarium tanks, the hidden finds, the errand items, the reactions and the medals are in `img/tanks.webp` and `img/finds.webp`, made by `tanks.py`. |
| `roomthings.js` | Where the Market's counters, boards, lure display, doors and rug, and the pole rack and reel shelves are in `img/rooms.webp`, both made by `roomthings.py`. |
| `furnishart.js` | Where the garage furniture, trophies and parked bikes are in `img/furnish.webp`, both made by `furnish.py`. |
| `gearart.js` | Where each pole, reel and other piece of gear is in `img/gear.webp`, and each rod's colors, both made by `gear.py`. Gear that isn't in it is drawn by the game from `catalog.js`. |
| `fishart.js` | Where each fish is in `img/fish.webp`, both made by `fishsheets.py`. |
| `img/park.webp`, `img/parksky.webp` | The bike park's background: a strip that repeats, and the sky behind it. Made by `bikepark.py`. |
| `rampart.js` | Where each bike park obstacle is in `img/ramps.webp`, already fitted to the course in `tricks.js`. Made by `ramps.py`; run it again if the course changes. |
| `courtart.js` | How the basketball court's picture was seen, so the game's lines, feet and rim land on it. It, `img/court.webp` and `img/courthoop.webp` are made by `courtart.py`. |
| `decorart.js` | Where each garage decoration is in `img/decor.webp`, both made by `decor.py`. |
| `aquarium.js` | The aquarium in the middle of the garage: sizes, how the fish are saved and shared, and the picture. Its window is `tankScreen` in `game.js`. |
| `tricks.js` | The bike park: the course, the rules of a run and its picture. |
| `darts.js` | Darts in the garage: the board, the rules of 301, 501 and Cricket 200 (all the numbers to change are at the top), the computer players, and what is shared online. The screens and online games are under "darts" in `game.js`. `img/dartboard.webp` is made by `dartboard.py`, which fits the rings to the scoring, and `img/darts.webp` by `darts.py`. |
| `pool.js` | Pool at Coco's, and Coco's itself: how the balls roll, the rules of 8-ball, the computer player, what is shared online, and the pictures of the table and the room. Both players' phones roll each shot themselves, so nothing random may happen while balls roll. The screens are under "Coco's and pool" in `game.js`. `img/cocoroom.webp` has everything in the room, its floor, the lower wall and the Coco's lettering, all Erick's, made by `cocoinside.py`. The upper wall is the garage's blue boards from `img/room.webp`. `img/cocohouse.webp` is Erick's building on the map, cut by `mapbuildings.py`, `img/pooltable.webp` Erick's pool table from above, by `cocotop.py`, and `img/poolballs.webp` Erick's balls and cue, by `cocoballs.py`. |
| `slots.js` | The slot machines at Coco's: the odds, what they pay and the picture of the machine. The odds shown in the game are counted from the same numbers. The screen is under "the slot machines at Coco's" in `game.js`, and `img/slots.webp` has the machine, a small one for the room, its arm and what's on its reels, all Erick's, cut by `cocoslot.py`. |
| `fishslots.js` | The fishing slot machine next to it: five reels, 1, 5, 10 or 15 lines, the odds, what they pay and its picture. Its screen is right under the other one's in `game.js`. `img/fishslot.webp` is Erick's machine in teal with his lake and fish, made by `fishslot.py`. |
| `hoopslots.js` | The basketball slot machine next to that one: the same line rules, plus the Buzzer Beater game in the arena on top, its free spins, Hot Streak and 4th Quarter Comeback, the odds and its picture. Its screen is with the fishing one's in `game.js`. `img/hoopslot.webp` is Erick's machine, arena and pictures, made by `hoopslot.py`. |
| `blackjack.js` | Blackjack at Coco's, for up to four: the cards, the rules, what a hand pays, the computer players, what is shared online (names starting with `w`), and the pictures of the cards and chips. The screen, the bets and who runs the table are under "blackjack at Coco's" in `game.js`. Whoever sits down first runs the table and never shares the dealer's hidden card. `img/blackjack.webp` has the table, the dealer, the cards, the chips and the signs, all Erick's, cut by `blackjack.py`, which also adds the table's icons to `img/buttons.webp`. |
| `poker.js` | Texas Hold'em at Coco's, for up to six: the rules, side pots, what beats what, the computer players, what is shared online (names starting with `i`, all but `id`), and how each player's cards stay hidden from the others until a showdown. The numbers to change are at the top. At every table with computer players, what one wins for an offline player waits in the database under `won` (`cpuWon`, `cpuKeep` and `wonStep` in `game.js`), at most 3,000 coins in all until they collect it (`CPUMOST`). The screen, the coins and who runs the table are under "Texas Hold'em at Coco's" in `game.js`. The cards, chips, dealer and signs are blackjack's. `img/poker.webp` has the table and the dealer button, made by `poker.py` out of Erick's blackjack table until there is art of its own; it also adds two icons to `img/buttons.webp`. |
| `paigow.js` | Pai gow poker at Coco's, for up to six against the dealer: the joker, what beats what, how the dealer sets a hand (`house`, also what "Set for me" does), what a hand pays, what is shared online (names starting with `j`), and the picture of the joker. The numbers to change are at the top. It uses `poker.js` to rank five cards and `blackjack.js` for the cards and chips. The screen, the coins and who runs the table are under "pai gow poker at Coco's" in `game.js`. Whoever sits down first runs the table, and the dealer's cards are shared only at the end. `img/paigow.webp` has the table, the monkey in gold and the joker, stand-ins made by `paigow.py` from Erick's Texas Hold'em table and dealer; it also adds the last two icons to `img/buttons.webp`. |
| `roulette.js` | Roulette at Coco's, for everyone who's there: the board and every place a bet can go, what it pays (one zero, normal casino odds), how the ball rolls, the computer players' bets, what is shared online (names of `n` and a digit), and the pictures of the wheel, the table from above and the chips. The numbers to change are at the top. The screen, the coins and who runs the wheel are under "roulette at Coco's" in `game.js`. Each player's own page takes and pays their coins, saved as the ball starts rolling. `img/roulette.webp` has Erick's wheel and table and the monkey in green, cut by `roulette.py`, which also adds the last three icons to `img/buttons.webp`; the 37 pockets and the board are drawn by the code. |
| `craps.js` | Craps at Coco's, for everyone who's there: the bets, what they pay (normal casino odds, rounded to the nearest coin), what a roll does to them, the computer players' bets, what is shared online (names of `m` and a digit), and the pictures of the table and the dice. The numbers to change are at the top. Big screens show all of Erick's table, and small ones one end of it with the middle beside or below (`layout`). The screen, the coins and who runs the table are under "craps at Coco's" in `game.js`. Bets that wait for a number are taken out of a player's coins, and leaving the table rolls the dice until they're settled. `img/craps.webp` is made by `craps.py` from Erick's table; until there is art of its own, it also makes the dice in the air, the ON and OFF pucks, the table in the room, the monkey in orange, and the dice icon in `img/buttons.webp`. |
| `golf.js` | The golf course: the nine holes, the rules of a round, the computer player, the view from behind the golfer, the little map, how each rider swings, and the holes' ground, whose shapes and edges are drawn by the code and filled with Erick's `img/ground-*.webp` (`golfground.py`), or with the place's colors until the picture has loaded. The pictures are Erick's: `img/golfball.webp` (`golfball.py`), `golfart.js` and `img/golfart.webp` (trees, clubs, flag, coin and boost pad, `golfart.py`), `img/sky-*.webp` (`golfsky.py`) and `img/golfmap.webp`, the course on the neighborhood map (`golfmap.py`). The screens are under "golf" in `game.js`. |
| `fields.js` | The games at Pioneer Park: where they are on the map, the ground of each field (worked out from Erick's golf ground, `img/ground-home.webp`) and how it's seen, the bat, paddle and balls, and what players share online. The screens, buttons and online games are under "the games at Pioneer Park" in `game.js`. |
| `derby.js` | The home run derby: the pitches, the swing and how far the ball flies. All the numbers to change are at the top. Everyone bats on their own phone, and only the scores are shared. |
| `soccer.js` | Soccer, two on two: the ball, the goalkeepers and the computer players, with the numbers to change at the top. Whoever starts the game runs it, and the others share where they are and what they do. |
| `pickle.js` | Pickleball, one on one or two on two: the rules, how the ball flies and the computer players, with the numbers to change at the top. Whoever hits the ball shares the shot, and every phone works out the same flight. |
| `img/title.webp`, `img/frame.webp`, `img/btn.webp`, `img/btnalt.webp` | The sign-in screens, all from Erick's title picture: the scene with the logo, and the borders of the panel and its two kinds of button, which stretch to any size. Cut by `title.py`. The layout is at the end of `style.css`, and `titleArt` in `game.js` puts the scene on the screen. |
| `finds.js` | Hidden finds: the 15 kinds, and where the day's are. The same for everyone, from the date. |
| `neighbors.js` | The neighbors: who they are, their stories and errands, the daily ones, and how it is saved. Their pictures are `img/folk.webp`, cut by `folk.py`, with the places in `folkart.js`. Talking to them is under "the neighbors" in `game.js`. |
| `spotart.js` | Where the bike park and court are in `img/spots.webp`, and the sizes of the garage (`img/garagehouse.webp`, cut by `mapbuildings.py`) and the Market (`img/markethouse.webp`, cut by `mapmarket.py`). |
| `season.js` | The seasons, by date: how the maps are painted, what falls from the sky, holiday lights (the Christmas tree is `img/xmas.webp`, made by `xmas.py`, and drawn by `xmas()` in `game.js`), and the season's own fish. Add `?season=spring` to the address to look ahead. |
| `emotes.js` | The six quick emotes. There is still nothing to type. |
| `app.js`, `manifest.webmanifest` | The home screen icon (opens full screen and stays signed in), buzzing on phones that allow it, and the text of How to play. |
| `names.js` | Which names are refused, and how other players' names are shown. |
| `store.js` | Everything that talks to Firebase: signing in, saves, who is online. How many are playing, on the sign-in screen, counts `here/`: anyone can read it, so it holds only times, never names. |
| `firebase-config.js` | Which Firebase project to use. Public by design. |
| `database.rules.json` | Who can read and write what. GitHub puts it into Firebase when a change reaches `main`. `tools/test-rules.js` tests it. |
| `tools/check-rules.js` | Checks that the database will take every fish, bait, award, saved setting and shared name in the game, and that each fish and bait has a picture. GitHub runs it on every pull request (`.github/workflows/check.yml`). Run `node tools/check-rules.js` after adding one. |
| `data.js`, `img/` | Generated sprites, ride mask and pictures. |
| `art/` | `rider_from.py` makes a new rider out of Jagger's frames and a picture of five heads. It was for the riders before `wardrobe.js`, and nothing uses it now. |

When a file changes, raise the `?v=` numbers in `index.html` so phones pick up the new version together.

## Saves

What's packed in the tackle box is saved as `equip.t0`, `equip.t1` and so on, and the box itself as `equip.box`. Keep the ids in `catalog.js` when renaming things, because saves refer to them.

A player signs in with a name and PIN (4 to 8 numbers), which become a Firebase Email/Password account (the address is made up and never mailed). Each account can read and write only its own `players/<uid>` record. `turn` goes up each time a player starts on a device, and the rules refuse saves from an older turn, so a forgotten tab can't overwrite newer progress.

A name belongs to one player. `names/<key>` holds the `uid` it belongs to, where the key is the name without capitals, spaces, signs and accents, and with letters that look alike made the same (`Names.key` in `names.js`). A new player's first save takes the name in the same write, and the rules refuse a name that's taken, whatever the page does. If you delete a player in the Firebase console, delete their `names/<key>` too, or nobody can use that name again.

**Menu > Change PIN** asks for the current PIN, then changes the account's password. The save stays where it is, under the same `uid`.

A forgotten PIN can't be looked up. To rescue a save, have the player make a new name, then in the Firebase console copy the old record's `coins`, `xp`, `lvl`, `owned`, `equip` and `log` into the new record.

## Without a connection
Each player's newest save stays on their device under `gg-save-<uid>`, and `gg-base-<uid>` says which save in Firebase it goes on from. When Firebase can't be reached, `Store.load` uses that one and sets `Store.local`: nothing is sent, and there are no other players. `backStep` in `game.js` waits for the connection and then does one of three things (`_weigh` in `store.js`):

- Nobody played this player anywhere else: the save from this device goes to Firebase.
- They played somewhere else, and nothing was earned or spent here: the save in Firebase goes on.
- Both went on: the player picks one (`clashScreen`). Two saves are never put together, because that could double coins. The one that wasn't kept stays on that device as `gg-spare-<uid>`.

Someone who isn't signed in any more needs their PIN offline too. The device remembers one byte made from it, and Firebase checks the whole PIN before anything is saved. Anything new that asks Firebase something has to look at `Store.local` first.

## Leader Board
`board.js` holds the points, time periods, awards and achievements, and can be tested without a browser. Each player has one record at `board/<uid>` that everyone signed in can read and only its owner can change. The fish log in a player's save stays the source of truth, so a missing or damaged record is filled in from it at sign-in.

To keep a player off everyone else's Leader Board, such as one used for testing, set `board/<uid>/test` to `true` in Firebase > Realtime Database > Data. Players can't change it themselves. Remove it to rank them again.

## Safety
- **Adding a fish, bait, award, achievement or saved setting (`equip.something`)?** Give it an id of `x` and one or two more letters or numbers, such as `x1` or `xab`. The rules in Firebase already take those, so nothing else is needed. The rules refuse a save with any other name they don't know, and that player's progress stops saving. `CLAUDE.md` has the steps.
- **Changing `database.rules.json`?** Merge it to `main` on its own first. GitHub tests it and puts it into Firebase (`.github/workflows/rules.yml`), and the Actions page shows when that's done. Then merge the game change that needs it. Don't edit the rules in the Firebase console, because the next publish replaces them.
- What riders share online can use any new name of one or two small letters and numbers that starts with a letter.
- Names are the only words players can show each other. There is no chat, no links and no uploads. Names are always drawn as text, never as HTML. `names.js` refuses swearing and rude names when a player is made, and shows one that slips past as "Player" on everyone else's screen. Its words are scrambled: run `Names.code('word')` in the browser console to get the form to add.
- Everything read from other players is checked before use (`Net.others()` in `store.js`, `Board.clean()` in `board.js`). Check anything new there too, because the database rules only limit sizes and types. Look names up with `Object.hasOwn`, since a word like `constructor` exists on every plain object.
- The policy at the top of `index.html` lists the only places the page may load code from or talk to. A new outside service has to be added there.
