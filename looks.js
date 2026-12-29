// Things to show off: bike colors, hats and the trophy wall. Looks only, nothing here makes anyone faster or stronger.
// Each is bought once and kept in owned. The one in use is equip.paint and equip.hat; other players hear only its place in these lists, counted from 1
// The player who made the game. Only this player can ride as Erick, on the gold bike and with the Creator tag. The database rules hold the same id and refuse that rider from anyone else
const CREATOR = 'TqH57r2YPuUQtjzVH6eWT8Qz7dt2';
// Titles shown with a name. Creator goes with the Erick rider. The others go by player name, small letters: a name belongs to one player, whatever the capitals
const CREATOR_TITLE = { n: 'CREATOR', name: '#ffd23e', c: ['#ffc21e', '#ffe88a', '#c98a10'], ink: '#141224' };
const TITLES = { jeff: { n: 'FISHING LEGEND', name: '#7ff0e0', c: ['#0f8f8a', '#3fd0c0', '#0a5f62'], ink: '#ffffff', fish: 1 } };
const titleOf = (name, av) => { const k = String(name).normalize('NFKC').replace(/^◀ | ▶$/g, '').toLowerCase(); return av === 'erick' ? CREATOR_TITLE : Object.hasOwn(TITLES, k) ? TITLES[k] : null };
const PAINTS = [
  { id: 'p-red', name: 'Fire Red', cost: 120, c: '#ff3b3b' }, { id: 'p-orange', name: 'Pumpkin Orange', cost: 120, c: '#ff8f2b' }, { id: 'p-yellow', name: 'School Bus Yellow', cost: 120, c: '#ffd92e' }, { id: 'p-lime', name: 'Lime Green', cost: 150, c: '#7dea3c' },
  { id: 'p-green', name: 'Forest Green', cost: 150, c: '#2fae5a' }, { id: 'p-teal', name: 'Lake Teal', cost: 150, c: '#2fd3e0' }, { id: 'p-blue', name: 'Royal Blue', cost: 150, c: '#3f78ff' }, { id: 'p-purple', name: 'Grape Purple', cost: 200, c: '#a657ff' },
  { id: 'p-pink', name: 'Bubblegum Pink', cost: 200, c: '#ff7ac8' }, { id: 'p-white', name: 'Snow White', cost: 250, c: '#ffffff' }, { id: 'p-gold', name: 'Solid Gold', cost: 1500, c: '#ffc61a' }, { id: 'p-rainbow', name: 'Rainbow', cost: 2500, c: 'rainbow' },
  // won with stars, see stars.js. More than one color goes along the bike. The garage has room to share 14 colors and 14 hats (gar2 in garage.js), so another color needs more room there first
  { id: 'p-aurora', name: 'Northern Lights', cost: 0, star: 1, c: ['#2bf5a0', '#19d3d3', '#3f78ff', '#a657ff'] }, { id: 'p-galaxy', name: 'Galaxy', cost: 0, star: 5, c: ['#ff5ad2', '#8a3cff', '#2f3cff', '#19c8ff', '#ff5ad2'] }
];
// f: the hat's file in img/wear, see wardrobe.js. free: everyone has it. New ones go last, because the others hear a hat's place in this list
const HATS = [
  { id: 'h-party', f: 'party_hat', name: 'Party Hat', cost: 80 }, { id: 'h-bucket', f: 'bucket_hat', name: 'Bucket Hat', cost: 120 }, { id: 'h-straw', f: 'straw_hat', name: 'Straw Hat', cost: 180 }, { id: 'h-cowboy', f: 'cowboy_hat', name: 'Cowboy Hat', cost: 350 },
  { id: 'h-top', f: 'top_hat', name: 'Top Hat', cost: 500 }, { id: 'h-viking', f: 'viking_helmet', name: 'Viking Helmet', cost: 700 }, { id: 'h-wizard', f: 'wizard_hat', name: 'Wizard Hat', cost: 900 }, { id: 'h-crown', f: 'gold_crown', name: 'Gold Crown', cost: 3000 },
  { id: 'h-santa', f: 'santa_hat', name: 'Santa Hat', cost: 0, free: 1 }, { id: 'h-cap', f: 'baseball_cap', name: 'Baseball Cap', cost: 100 }, { id: 'h-helmet', f: 'cycling_helmet', name: 'Bike Helmet', cost: 150 }, { id: 'h-visor', f: 'golf_visor', name: 'Golf Visor', cost: 90 }
];
// each plaque hangs one more of your best fish on the wall in your profile, where everyone can see it
const PLAQUES = [60, 150, 300, 500, 800, 1200];

// the best fish to hang up: the biggest for their kind first. f: { fish: best lb }
const wallFish = (f, n) => Object.entries(f).filter(([k, lb]) => lb > 0).map(([k, lb]) => ({ k, lb, q: (lb - FISH[k].lb[0]) / (FISH[k].lb[1] - FISH[k].lb[0]) + (FISH[k].rare <= 2 ? .5 : 0) + (k === 'legend' ? 9 : 0) })).sort((a, b) => b.q - a.q).slice(0, n);
