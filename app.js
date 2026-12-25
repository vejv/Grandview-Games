// The phone side of the game: opened from a home screen icon, buzzing, and the pages of How to play.
const App = {
  // opened from an icon on the home screen, so there's no browser around it
  alone: navigator.standalone === true || ['fullscreen', 'standalone'].some(m => matchMedia(`(display-mode: ${m})`).matches),
  // iPads say they're Macs, but no Mac has a touch screen
  ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1,
  offer: null, onOffer() {},                             // Android and Chrome hand over their own install window, to open when the player asks
  // Android phones can buzz from a web page. No iPhone browser can
  buzzes: !!navigator.vibrate && matchMedia('(pointer: coarse)').matches, buzzOn: true,
  buzz(p) { if (this.buzzes && this.buzzOn) try { navigator.vibrate(p) } catch {} },
  // how far the notch, the rounded corners and the home bar reach in, as the page measured it
  safe: { top: 0, left: 0, bottom: 0, right: 0 },
  // with Safari's page zoom turned down, the page gets more pixels but an iPhone still gives those distances at full size, so they come out too small.
  // No iPhone is over 960 long (an open iPhone Duo is 951), so a longer page has been zoomed out, and --z in style.css makes up for it
  zoom() { const long = Math.max(innerWidth, innerHeight); return /iPhone/.test(navigator.userAgent) && long > 960 ? Math.min(2, Math.max(long / 951, innerWidth / (outerWidth || innerWidth))) : 1 },
  fit() { document.documentElement.style.setProperty('--z', this.zoom()); const r = document.body.getBoundingClientRect(); this.safe = { top: Math.max(0, r.top), left: Math.max(0, r.left), bottom: Math.max(0, innerHeight - r.bottom), right: Math.max(0, innerWidth - r.right) } }
};
try { App.buzzOn = localStorage.getItem('gg-buzz') !== 'off' } catch {}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); App.offer = e; App.onOffer() });
addEventListener('appinstalled', () => { App.offer = null; App.onOffer() });
addEventListener('resize', () => App.fit()); App.fit();
// where the game keeps its place between visits. A tab forgets when it's closed; the icon remembers, like any app on the phone
const placeKeeper = () => App.alone ? localStorage : sessionStorage;

// How to play: one card at a time. pic is drawn by helpPic in game.js. The first text is for a finger, the second for a keyboard
const HELP = [
  { t: 'Ride around', pic: 'ride', say: ['Push the round stick the way you want to ride. You can also drag anywhere on the map. The small map in the corner shows where everything is.', 'Ride with the arrow keys or WASD. The small map in the corner shows where everything is.'] },
  { t: 'Cast your line', pic: 'cast', say: ['Ride to Grandview Pond and tap Fish. Hold Cast, then let go. The longer you hold, the farther it goes, and the bigger the fish.', 'Ride to Grandview Pond and press Space. Hold Space, then let go. The longer you hold, the farther it goes, and the bigger the fish.'] },
  { t: 'Yank!', pic: 'yank', say: ['When the bobber goes under, tap Yank right away.', 'When the bobber goes under, press Space right away.'] },
  { t: 'Bring it in', pic: 'fight', say: ['Push the stick the same way the fish swims. That side of it lights up. Hold it there and keep yanking. If the bar turns red, ease off or the line snaps.', 'Hold the left or right arrow, the same way the fish swims, and keep yanking. If the bar turns red, ease off or the line snaps.'] },
  { t: 'Sell and shop', pic: 'market', say: ['Ride to the Market to trade your fish for coins. Buy better poles, reels and bait to land bigger fish. Each new level unlocks more.'] },
  { t: 'There\'s more to do', pic: 'more', say: ['The Today button has challenges, errands, tournaments and bike races. Ride up to a neighbor with a yellow ! and talk to them. Play basketball on the court out west, alone, one on one, or two on two with friends, or nine quick holes of golf in the southeast corner, alone or in a match with friends. Everything saves by itself, so you can stop any time.'] }
];
// the rest, for anyone who wants it
const TIPS = [
  ['Coins and levels', `Fish aren't the only way up. Bike races, runs at the bike park, basketball, darts and golf all pay coins and XP when you finish. Winning pays more, and so does a harder computer or playing with friends. The first ${Earn.FULL} of each every day pay in full, and after that they pay less until midnight. Neighbors pay well too, and once their story is done they need a small favor every day.`],
  ['Lures', 'A lure has no bobber. Cast it, hold Reel to bring it in, and steer it past a fish by going left and right (from Keegan\'s Cove on up you can\'t see them). Yank when one strikes. Your tackle box holds the bait and lures you can switch between at the water.'],
  ['How fish fight', 'Bass jump: let go until they land, or the hook tears out. Pike and gar run: go the same way and don\'t pull. Catfish dive: keep pulling. Carp just wear you down. Right after a jump or a run a fish is worn out, so that\'s the time to pull hard. Big fish take longer to land and pay more, and the three legends fight for three rounds.'],
  ['Snags', 'Fish like logs, weeds and trees, but your line can catch on them. A snag costs you the bait, and the more often you cast into them, the more it happens.'],
  ['When fish bite', 'Different fish bite at dawn, day, dusk and night, and in rain or fog. The Fish log says when each one bites best.'],
  ['Music and sounds', 'Every place has its own tune. The speaker button mutes everything, and the Menu turns the music or the sounds off on their own. If a phone stays silent, check its ring switch.'],
  ['Your aquarium', 'It\'s at the far end of your garage. Walk right to get there. Fish you put in the tank swim for everyone who visits, and you can take them out again any time.'],
  ['Fishing at night', 'Four fish only bite after dark, which comes for 8 minutes of every half hour. Buy the Lantern under Accessories at the Market: they come to its light three times as often, and one of them won\'t come without it.'],
  ['Nana\'s Pond', 'Take the road out the west side. It opens at level 3, has its own Market, and rare fish are easier to find there.'],
  ['Keegan\'s Cove', 'Take the short road in the southwest corner. It opens at level 6, has a Market too, the most rare fish, and no small ones. From here on, the shadows that show where the fish are vanish. The right bait, how far out you cast and the time of day all help, and the rest is luck. Now and then a small splash shows where fish may be, and casting near it soon after helps. If a cast comes up empty, read the tip and change something. With a lure, keep reeling until you feel a bump, then wiggle it.'],
  ['Heritage Lake', 'Take the dead end street at the bottom of the neighborhood, west of the pond. It opens at level 13 and has its own Market and a Garage. The pontoon boat at the dock by the ramp is free for everyone. It holds four, so friends can get on with you: one steers, and everyone can fish. The dark water in the middle is deep, and six kinds of fish live only there. Bowfin and sauger can be caught from the shore too. You can bring your own boat if you have one.'],
  ['Autumn Lake', 'Take the short road on the east side. It opens at level 15 and has the biggest fish anywhere, and some live nowhere else. Buy a boat at a Market, get in at the end of the dock, and head for the dark water in the middle. The deeper it is, the bigger they get. Bring a strong rod and reel. You can\'t see the fish there either, and they\'re harder to tempt than at the Cove.'],
  ['Bike tricks', 'Ride to the bike park north of the main road. Hold Jump on a ramp and let go to take off. In the air, hold the stick left or right to flip and tap Spin to spin. Sprint goes faster on the ground. Straighten out before you land. Every trick you land in a row is worth more, up to 5 times.'],
  ['Basketball', 'Ride to the court out west. Hold Shoot to jump, and let go when the needle on the dial is in the green, the same as in golf. Amber can still roll in. The green is bigger close to the hoop, and smaller when someone is guarding you or you shoot on the run.'],
  ['21 and HORSE', 'Two more games on the court, for two to four players. Friends can join, and the computer plays any empty spots. In 21, baskets count 2 or 3, and each one earns up to three free throws for 1 point each. A free throw has two fast meters. Tap to stop the needle in the green on the dial, then tap again to stop it in the green on the bar for left and right. Land on exactly 21 to win. Go over and you drop back to 15. In HORSE, make a shot from anywhere and the next player has to make it from the same spot. If they miss, they get a letter and the player after them can shoot from anywhere. Spell HORSE and you\'re out.'],
  ['Darts', 'Go into a garage that has a dart board on the wall, yours or a friend\'s, and tap Darts. The board is sold in your garage, under Decorate. Pick 301, 501 or Cricket 200, for two to four players. Friends get an invite that brings them over, and the computer plays any empty spots. Move the ring with the stick and tap Throw when the needle is in the green. In 301 and 501, get to exactly zero. In Cricket, close 15 to 20 and the bull with three hits each, then score on what the others left open.'],
  ['Golf', 'Ride to the bottom right corner of the neighborhood. A round is nine short holes, picked from 100, so every round is a new course. In a match everyone gets the same nine. A round visits three places, like a beach or a volcano, and two holes are wild. Purple pads shoot a rolling ball ahead, and there are coins to pick up along the way. The game picks a club and points you the right way, and the map in the corner shows the whole hole. Hold Swing and let go when the needle is in the green. The wind moves the ball, so aim a little against it with the stick. Tap Club to change clubs. About 1 swing in 7 goes wrong by bad luck, with a slice, a hook, a shank or worse, but never a putt. Putts work the same way, but greens slope: the white specks slide downhill, so aim to the high side. Water costs a stroke. Play alone, against the computer, or Start a match and up to three friends can join. In Regular everyone plays their own ball, and the next hole starts when everyone is done. In a Scramble you\'re one team, and everyone plays from the best ball. The fewest strokes win on the Leader Board, and your first full round each day earns coins. Birdies, eagles, holes in one and finishing at par or better pay coins too. Tap Leave to stop whenever you like. Your round waits for you until you quit the game.'],
  ['Hidden finds', 'Every day, 5 small things are hidden around the neighborhood, and one more each at Nana\'s Pond, Keegan\'s Cove, Heritage Lake and Autumn Lake. Ride over one to pick it up. The Today button, under Finds, says roughly where to look. There are 15 kinds to collect, and they go on a shelf in your garage.'],
  ['With friends', 'Up to 6 can ride together. Tap Invite in the menu to send the link. The hand button sends a wave, a cheer and more.'],
  ['Team up on a giant', 'When a friend hooks a giant, a Help button appears. Tap it to ride straight over, then lean the way the fish swims and yank along with them. If you hooked it, tap Wait for help and the fish holds still for a while. When it comes in, you both get the fish, the coins and the points.'],
  ['Show off', 'Hats, bike colors and a trophy wall are at the Market, under Show off.'],
  ['Your garage', 'Ride to the Garage in the middle of the neighborhood, or the one at Heritage Lake. It\'s the same garage inside. Your trophies, biggest fish, bikes and hats are on show there, and Decorate has more to buy. Walk with the stick. Tap Visit to look around a friend\'s, even when they\'re away.']
];

// iPhones don't always follow the page's no zoom setting, so stop the gestures too. The stick and the round buttons listen to pointers, so two thumbs at once still work
for (const e of ['gesturestart', 'gesturechange']) document.addEventListener(e, v => v.preventDefault(), { passive: false });
document.addEventListener('touchmove', v => { if (v.touches.length > 1 && v.cancelable) v.preventDefault() }, { passive: false });
{ let last = 0; document.addEventListener('touchend', v => { const again = v.timeStamp - last < 350; last = v.timeStamp; if (again && v.cancelable && !v.target.closest?.('button,input,a,select,label')) v.preventDefault() }, { passive: false }) }
