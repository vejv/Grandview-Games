// The golf course: a pool of 100 short holes, nine for each round, the rules of a round and the pictures. Everything here is drawn by the code, so there are no image files.
// Distances are in dots, two to a yard. On the map a hole runs up: tee at the bottom, flag at the top. The big picture looks down the hole from behind the golfer.
// A shot is one button: hold it and the power climbs, let go in the green part of the dial. In the green the ball goes where the line points; early comes up short and to the left, late goes long and to the right. The middle of the green is a perfect one.
// Putts work the same way. Greens slope, so a long putt bends and has to be aimed to the high side.
const Golf = (() => {
const YD = 2, W = 960, BOT = 170, TOP = 170, OVER = 4;    // OVER: how far over par before the ball is picked up, so a bad hole ends too
// path: the middle of the fairway, in yards [right of the tee, up from it], the last one is the flag. wide: half the fairway, in yards. green: its half width and half height. sand, water: [x, y, half width, half height]. trees: extra ones in play
const HOLES = [
  { n: 'Front Porch', par: 3, path: [[0, 0], [0, 128]], wide: 17, green: [25, 20], sand: [[-32, 118, 11, 9]] },
  { n: 'Paper Route', par: 4, path: [[0, 0], [0, 165], [38, 272]], wide: 20, green: [22, 18], sand: [[8, 262, 9, 11], [-27, 172, 9, 13]], water: [[70, 262, 16, 22]] },
  { n: 'Duck Crossing', par: 3, path: [[0, 0], [-6, 142]], wide: 18, green: [23, 18], water: [[-4, 80, 50, 28]], sand: [[29, 146, 9, 12], [-39, 138, 9, 10]] },
  { n: 'Biscuit\'s Backyard', par: 4, path: [[0, 0], [-14, 150], [-10, 296]], wide: 20, green: [22, 18], sand: [[20, 186, 11, 9], [-44, 200, 10, 9], [21, 292, 9, 12], [-42, 290, 8, 12]] },
  { n: 'The Long Way Home', par: 5, path: [[0, 0], [22, 160], [-16, 300], [6, 408]], wide: 21, green: [23, 18], water: [[-54, 226, 34, 20], [6, 362, 34, 13]], sand: [[38, 250, 11, 10], [-26, 404, 9, 11]] },
  { n: 'Lily Pad', par: 3, path: [[0, 0], [0, 104]], wide: 15, green: [24, 20], water: [[0, 98, 52, 42]], isle: 1 },
  { n: 'Tall Timber', par: 4, path: [[0, 0], [0, 150], [-46, 246]], wide: 19, green: [22, 18], trees: [[-44, 146], [-56, 152], [-38, 160]], sand: [[-20, 236, 9, 10], [-76, 244, 8, 12]] },
  { n: 'Two Traps', par: 3, path: [[0, 0], [8, 158]], wide: 17, green: [22, 18], sand: [[-24, 150, 10, 12], [40, 150, 10, 12]] },
  { n: 'Last Light', par: 4, path: [[0, 0], [10, 170], [-8, 318]], wide: 21, green: [23, 19], water: [[42, 298, 24, 36]], sand: [[-41, 312, 9, 13]] },
  // the rest of the pool. Add new ones at the end: a hole's slope and trees come from its place in this list
  { n: 'Short Cut', par: 3, path: [[0, 0], [-13, 123]], wide: 17, green: [23, 19], sand: [[-48, 123, 8, 10]], water: [[-3, 67, 38, 22]] },
  { n: 'Lemonade Stand', par: 3, path: [[0, 0], [-1, 158]], wide: 16, green: [24, 19], sand: [[-38, 155, 9, 11], [37, 152, 10, 9]] },
  { n: 'Mailbox', par: 3, path: [[0, 0], [9, 132]], wide: 17, green: [22, 19], sand: [[-26, 123, 10, 12], [45, 133, 9, 12], [7, 96, 10, 7]] },
  { n: 'Lunch Break', par: 3, path: [[0, 0], [4, 137]], wide: 18, green: [26, 20], sand: [[43, 128, 10, 9]] },
  { n: 'Porch Swing', par: 3, path: [[0, 0], [-7, 117]], wide: 17, green: [22, 20], sand: [[28, 112, 9, 11]], water: [[-54, 104, 17, 22]] },
  { n: 'Skipping Stone', par: 3, path: [[0, 0], [7, 109]], wide: 17, green: [22, 17], sand: [[43, 103, 9, 9]], water: [[-1, 59, 37, 16]] },
  { n: 'Bird Bath', par: 3, path: [[0, 0], [12, 131]], wide: 18, green: [24, 18], sand: [[-26, 137, 8, 10]] },
  { n: 'Doorstep', par: 3, path: [[0, 0], [12, 102]], wide: 17, green: [26, 17], water: [[12, 97, 55, 42]], isle: 1 },
  { n: 'Garden Gate', par: 3, path: [[0, 0], [-1, 147]], wide: 18, green: [26, 17], sand: [[39, 142, 9, 13]], water: [[-5, 82, 45, 23]] },
  { n: 'Paper Plane', par: 3, path: [[0, 0], [14, 123]], wide: 16, green: [26, 18], sand: [[53, 130, 9, 13], [-25, 112, 9, 9], [8, 93, 11, 8]] },
  { n: 'Tadpole', par: 3, path: [[0, 0], [8, 117]], wide: 16, green: [22, 19], sand: [[-26, 111, 8, 10]], water: [[57, 114, 17, 28]] },
  { n: 'Bobber', par: 3, path: [[0, 0], [11, 166]], wide: 17, green: [26, 19], sand: [[-29, 173, 10, 11], [51, 156, 10, 9]], water: [[5, 92, 49, 18]] },
  { n: 'Kickstand', par: 3, path: [[0, 0], [11, 131]], wide: 16, green: [23, 19], sand: [[47, 121, 9, 11]] },
  { n: 'Welcome Mat', par: 3, path: [[0, 0], [-6, 118]], wide: 17, green: [21, 18], sand: [[-40, 126, 8, 13], [29, 117, 9, 10], [-3, 86, 9, 7]] },
  { n: 'Sprinkler', par: 3, path: [[0, 0], [2, 147]], wide: 16, green: [24, 18], sand: [[-35, 136, 8, 10], [39, 138, 9, 9], [12, 114, 11, 8]] },
  { n: 'Hopscotch', par: 3, path: [[0, 0], [10, 139]], wide: 15, green: [22, 17], sand: [[-25, 138, 9, 13]], water: [[58, 122, 17, 25]] },
  { n: 'Night Light', par: 3, path: [[0, 0], [10, 132]], wide: 18, green: [23, 19], sand: [[46, 133, 8, 11]], water: [[4, 78, 33, 16]] },
  { n: 'Popsicle', par: 3, path: [[0, 0], [-4, 108]], wide: 16, green: [25, 18], water: [[-4, 102, 56, 40]], isle: 1 },
  { n: 'Picket Fence', par: 3, path: [[0, 0], [-4, 167]], wide: 16, green: [22, 19], sand: [[-40, 172, 10, 10], [31, 164, 9, 9]], water: [[-5, 91, 46, 15]] },
  { n: 'Tire Swing', par: 3, path: [[0, 0], [11, 124]], wide: 17, green: [22, 20], sand: [[46, 118, 8, 10], [-24, 121, 9, 9], [16, 91, 12, 8]] },
  { n: 'Cannonball', par: 3, path: [[0, 0], [4, 140]], wide: 16, green: [23, 18], sand: [[37, 129, 8, 9]], water: [[-44, 142, 18, 34]] },
  { n: 'Snack Time', par: 3, path: [[0, 0], [9, 114]], wide: 17, green: [26, 20], sand: [[-30, 106, 9, 10], [48, 107, 9, 10]], water: [[-5, 62, 47, 16]] },
  { n: 'Little Dipper', par: 3, path: [[0, 0], [-12, 165]], wide: 16, green: [24, 17], sand: [[24, 154, 9, 11]] },
  { n: 'Chalk Line', par: 3, path: [[0, 0], [-9, 100]], wide: 17, green: [23, 18], sand: [[-46, 105, 8, 9], [28, 98, 8, 11], [-8, 68, 13, 6]] },
  { n: 'Puddle Jump', par: 3, path: [[0, 0], [-10, 120]], wide: 17, green: [24, 18], sand: [[-47, 110, 9, 11]] },
  { n: 'Bell Ringer', par: 3, path: [[0, 0], [-6, 164]], wide: 15, green: [26, 18], sand: [[32, 156, 8, 10]], water: [[-61, 159, 18, 31]] },
  { n: 'Flower Pot', par: 3, path: [[0, 0], [12, 163]], wide: 16, green: [26, 18], sand: [[-26, 154, 9, 10]], water: [[4, 97, 44, 20]] },
  { n: 'Training Wheels', par: 3, path: [[0, 0], [-1, 111]], wide: 17, green: [23, 20], sand: [[36, 118, 10, 10], [-38, 113, 8, 13], [-13, 79, 12, 7]] },
  { n: 'Sandbox', par: 3, path: [[0, 0], [11, 107]], wide: 18, green: [25, 17], water: [[11, 102, 49, 42]], isle: 1 },
  { n: 'Window Seat', par: 3, path: [[0, 0], [12, 128]], wide: 16, green: [22, 19], sand: [[-23, 119, 8, 12], [48, 124, 9, 10]], water: [[5, 69, 39, 22]] },
  { n: 'Dandelion', par: 3, path: [[0, 0], [-3, 105]], wide: 16, green: [24, 20], sand: [[-39, 95, 9, 11], [34, 105, 8, 12]] },
  { n: 'First Star', par: 3, path: [[0, 0], [-3, 165]], wide: 18, green: [26, 19], sand: [[37, 161, 10, 11]], water: [[-54, 167, 15, 22]] },
  { n: 'Marshmallow', par: 3, path: [[0, 0], [-5, 166]], wide: 17, green: [23, 19], sand: [[30, 156, 9, 11], [-42, 170, 8, 13]], water: [[-1, 71, 51, 24]] },
  { n: 'Slow Leak', par: 4, path: [[0, 0], [15, 147], [59, 296]], wide: 19, green: [23, 17], sand: [[96, 288, 9, 12], [-17, 153, 10, 13]], water: [[9, 296, 19, 20]], trees: [[48, 143], [56, 149], [48, 156]] },
  { n: 'Old Oak', par: 4, path: [[0, 0], [21, 160], [55, 273]], wide: 20, green: [22, 19], sand: [[90, 262, 9, 13], [20, 262, 11, 11], [49, 174, 10, 12]], water: [[-29, 180, 20, 20]], trees: [[63, 149], [70, 154], [64, 165]] },
  { n: 'Dog Walk', par: 4, path: [[0, 0], [16, 165], [-25, 301]], wide: 19, green: [24, 19], sand: [[-62, 306, 9, 10], [-10, 175, 10, 11]] },
  { n: 'Cul-de-Sac', par: 4, path: [[0, 0], [10, 161], [33, 254]], wide: 21, green: [22, 18], sand: [[68, 260, 9, 11], [-2, 247, 8, 11], [-23, 162, 12, 11]], trees: [[50, 157], [60, 165], [49, 169]] },
  { n: 'Loose Gravel', par: 4, path: [[0, 0], [-21, 175], [14, 271]], wide: 19, green: [22, 20], sand: [[49, 268, 9, 9], [-21, 276, 9, 10], [24, 236, 10, 6]], water: [[-71, 196, 23, 26]], trees: [[19, 170], [28, 179], [20, 182]] },
  { n: 'Corner Store', par: 4, path: [[0, 0], [2, 153], [-16, 267]], wide: 18, green: [26, 19], sand: [[-54, 261, 8, 9], [33, 182, 10, 10], [-28, 178, 9, 11]], water: [[38, 259, 18, 31]], trees: [[-37, 139], [-44, 147], [-40, 150]] },
  { n: 'Garage Sale', par: 4, path: [[0, 0], [8, 173], [32, 311]], wide: 19, green: [24, 18], sand: [[-6, 317, 10, 10], [40, 178, 9, 12]], water: [[20.48, 244.76, 40, 9]] },
  { n: 'Fence Line', par: 4, path: [[0, 0], [-5, 150], [-21, 306]], wide: 20, green: [25, 19], sand: [[-58, 308, 8, 13], [17, 314, 10, 12], [27, 164, 10, 10]], water: [[-13.32, 231.12, 44, 12]] },
  { n: 'School Bus', par: 4, path: [[0, 0], [4, 158], [13, 284]], wide: 19, green: [25, 19], sand: [[-25, 273, 10, 13], [30, 191, 11, 9], [-30, 184, 9, 11]] },
  { n: 'Snow Day', par: 4, path: [[0, 0], [5, 163], [-8, 275]], wide: 21, green: [26, 20], sand: [[-47, 270, 9, 10], [-23, 189, 10, 10], [42, 168, 10, 9]], water: [[-1.7599999999999998, 221.24, 42, 11]] },
  { n: 'Tackle Box', par: 4, path: [[0, 0], [-12, 153], [19, 276]], wide: 20, green: [21, 19], sand: [[-15, 279, 8, 13], [21, 175, 9, 13], [-47, 170, 10, 10]] },
  { n: 'Handlebars', par: 4, path: [[0, 0], [-19, 169], [-44, 306]], wide: 21, green: [23, 18], sand: [[-8, 302, 8, 11]] },
  { n: 'Neighborhood Watch', par: 4, path: [[0, 0], [-23, 165], [1, 315]], wide: 19, green: [25, 20], sand: [[39, 320, 9, 10], [-38, 315, 9, 11]] },
  { n: 'Bass Alley', par: 4, path: [[0, 0], [23, 172], [14, 238]], wide: 21, green: [23, 18], sand: [[-23, 238, 10, 13], [52, 173, 11, 10]] },
  { n: 'Squirrel Run', par: 4, path: [[0, 0], [21, 147], [37, 314]], wide: 21, green: [26, 20], sand: [[76, 320, 10, 10], [-12, 178, 11, 12]], water: [[29.32, 233.84, 36, 12]] },
  { n: 'Speed Bump', par: 4, path: [[0, 0], [-19, 148], [-36, 284]], wide: 19, green: [22, 18], sand: [[0, 277, 8, 12], [-70, 292, 9, 10], [10, 155, 11, 9]], trees: [[-58, 139], [-68, 147], [-59, 152]] },
  { n: 'Stop Sign', par: 4, path: [[0, 0], [18, 170], [2, 311]], wide: 21, green: [23, 19], sand: [[38, 313, 8, 13], [51, 165, 11, 13]], water: [[9.68, 243.32, 42, 12]], trees: [[-20, 162], [-30, 170], [-23, 175]] },
  { n: 'Clothesline', par: 4, path: [[0, 0], [8, 161], [-20, 241]], wide: 20, green: [24, 19], sand: [[17, 247, 9, 13]], trees: [[-32, 149], [-39, 157], [-34, 165]] },
  { n: 'Fire Hydrant', par: 4, path: [[0, 0], [7, 166], [-37, 274]], wide: 18, green: [22, 20], sand: [[-1, 273, 9, 11], [-72, 281, 9, 12], [35, 159, 9, 9]], water: [[-15.880000000000003, 222.16, 28, 12]] },
  { n: 'Tree House', par: 4, path: [[0, 0], [-22, 158], [-59, 284]], wide: 21, green: [26, 18], sand: [[-20, 291, 9, 12], [-98, 288, 8, 10], [10, 187, 12, 12]] },
  { n: 'Rake and Leaves', par: 4, path: [[0, 0], [-20, 170], [-45, 265]], wide: 20, green: [26, 20], sand: [[-6, 261, 9, 9], [-84, 262, 9, 11], [-43, 229, 11, 7]] },
  { n: 'Sidewalk Bend', par: 4, path: [[0, 0], [-12, 171], [9, 284]], wide: 18, green: [23, 18], sand: [[44, 292, 9, 12], [-28, 282, 9, 11]], water: [[-59, 172, 19, 27]] },
  { n: 'Back Alley', par: 4, path: [[0, 0], [4, 145], [43, 254]], wide: 19, green: [26, 18], sand: [[4, 245, 8, 9]], water: [[50, 176, 21, 27]] },
  { n: 'Muddy Boots', par: 4, path: [[0, 0], [-7, 158], [36, 250]], wide: 20, green: [26, 20], sand: [[-1, 241, 8, 10], [75, 240, 10, 13]], water: [[-59, 164, 20, 19]] },
  { n: 'Four-Way Stop', par: 4, path: [[0, 0], [19, 157], [59, 255]], wide: 20, green: [25, 17], sand: [[98, 249, 10, 11]], water: [[69, 156, 22, 22]] },
  { n: 'Driveway', par: 4, path: [[0, 0], [-20, 168], [-68, 297]], wide: 21, green: [21, 17], sand: [[-33, 303, 10, 10], [-102, 292, 9, 13]], water: [[-44.96, 235.07999999999998, 29, 11]] },
  { n: 'Broken Rod', par: 4, path: [[0, 0], [-20, 164], [-55, 307]], wide: 20, green: [23, 18], sand: [[-91, 302, 9, 12], [-21, 296, 9, 9], [-52, 273, 12, 8], [8, 168, 12, 11]], water: [[-72, 173, 20, 26]] },
  { n: 'Quiet Street', par: 4, path: [[0, 0], [-4, 167], [6, 302]], wide: 19, green: [23, 18], sand: [[41, 306, 8, 13], [-30, 307, 8, 11], [-3, 269, 13, 6], [27, 185, 12, 10]], water: [[-52, 193, 28, 23]] },
  { n: 'Catfish Curve', par: 4, path: [[0, 0], [-14, 170], [22, 273]], wide: 20, green: [26, 19], sand: [[-17, 268, 9, 11]] },
  { n: 'Ice Cream Truck', par: 4, path: [[0, 0], [-7, 149], [-53, 253]], wide: 19, green: [23, 20], sand: [[-89, 258, 9, 11], [-17, 260, 9, 9], [22, 175, 10, 12], [-39, 178, 11, 10]] },
  { n: 'Side Yard', par: 4, path: [[0, 0], [-14, 149], [-33, 266]], wide: 19, green: [26, 19], sand: [[6, 258, 8, 11], [-73, 263, 10, 10], [-42, 157, 11, 10]] },
  { n: 'Chain Link', par: 4, path: [[0, 0], [-16, 163], [-39, 257]], wide: 19, green: [22, 19], sand: [[-75, 253, 8, 12]], water: [[36, 174, 20, 18]] },
  { n: 'Moving Day', par: 4, path: [[0, 0], [-9, 166], [-53, 260]], wide: 19, green: [26, 18], sand: [[-92, 260, 8, 9], [22, 162, 11, 10]], trees: [[-43, 155], [-54, 162], [-39, 170]] },
  { n: 'Flat Tire', par: 4, path: [[0, 0], [-4, 158], [41, 316]], wide: 20, green: [24, 17], sand: [[78, 319, 9, 10], [-31, 158, 10, 11]], trees: [[37, 150], [48, 155], [33, 164]] },
  { n: 'Pine Lane', par: 4, path: [[0, 0], [19, 161], [63, 253]], wide: 18, green: [23, 18], sand: [[27, 248, 8, 13], [99, 247, 9, 13]], water: [[-30, 201, 26, 19]] },
  { n: 'Detour', par: 4, path: [[0, 0], [-13, 152], [-50, 264]], wide: 18, green: [25, 17], sand: [[-12, 259, 9, 11], [-42, 159, 12, 12], [16, 147, 9, 12]] },
  { n: 'Woodpecker', par: 4, path: [[0, 0], [13, 168], [-17, 262]], wide: 18, green: [23, 19], sand: [[-53, 251, 11, 11], [-17, 173, 11, 12], [43, 204, 11, 12]] },
  { n: 'Block Party', par: 4, path: [[0, 0], [-9, 174], [9, 280]], wide: 18, green: [23, 18], sand: [[-26, 279, 8, 13], [-41, 179, 11, 12]] },
  { n: 'The Long Haul', par: 5, path: [[0, 0], [-6, 169], [30, 284], [0, 393]], wide: 21, green: [23, 18], sand: [[-37, 401, 10, 10], [28, 195, 11, 11]], water: [[49, 395, 20, 27], [81, 320, 26, 22]] },
  { n: 'Around the Block', par: 5, path: [[0, 0], [26, 166], [64, 295], [45, 381]], wide: 19, green: [24, 19], sand: [[82, 377, 9, 11], [-4, 197, 11, 11], [96, 291, 11, 10]], water: [[54.12, 339.72, 37, 13]], trees: [[66, 160], [75, 165], [63, 176]] },
  { n: 'Summer Vacation', par: 5, path: [[0, 0], [-26, 168], [-6, 295], [-30, 387]], wide: 20, green: [25, 19], sand: [[-68, 376, 9, 9], [7, 384, 8, 12], [2, 188, 11, 9]], water: [[-18.48, 342.84000000000003, 41, 11]] },
  { n: 'Scenic Route', par: 5, path: [[0, 0], [10, 162], [-16, 292], [-38, 384]], wide: 20, green: [22, 20], sand: [[-73, 375, 9, 12], [-23, 194, 9, 12], [43, 146, 10, 10], [13, 315, 9, 13], [-46, 327, 9, 11]] },
  { n: 'Sunday Drive', par: 5, path: [[0, 0], [-8, 157], [14, 292], [5, 384]], wide: 21, green: [25, 17], sand: [[-33, 374, 8, 13], [-19, 308, 10, 13]], water: [[-62, 158, 25, 28]], trees: [[28, 154], [39, 160], [31, 170]] },
  { n: 'River Bend', par: 5, path: [[0, 0], [-6, 169], [-37, 295], [-72, 409]], wide: 20, green: [22, 20], sand: [[-37, 400, 9, 9], [23, 190, 12, 11], [-71, 323, 10, 9], [-7, 324, 10, 12]], water: [[-123, 393, 19, 26]] },
  { n: 'Are We There Yet', par: 5, path: [[0, 0], [-11, 154], [-41, 289], [-66, 384]], wide: 22, green: [22, 19], sand: [[-101, 391, 9, 10], [20, 167, 10, 10], [-43, 184, 10, 11], [-73, 303, 12, 10]], water: [[-20, 385, 19, 28]], trees: [[-53, 150], [-61, 156], [-50, 162]] },
  { n: 'Big Fish Story', par: 5, path: [[0, 0], [-5, 158], [-21, 282], [-42, 378]], wide: 20, green: [24, 18], sand: [[-77, 368, 8, 12], [29, 192, 12, 11], [-35, 174, 10, 12], [8, 286, 12, 12]] },
  { n: 'Lost Mitten', par: 5, path: [[0, 0], [-12, 162], [14, 283], [32, 380]], wide: 20, green: [25, 17], sand: [[69, 369, 8, 10], [-43, 171, 9, 10], [21, 200, 11, 12]], water: [[65, 306, 20, 24]], trees: [[25, 157], [35, 164], [27, 172]] },
  { n: 'Full Tank', par: 5, path: [[0, 0], [-11, 170], [21, 288], [28, 385]], wide: 19, green: [21, 19], sand: [[-6, 376, 11, 9], [52, 305, 11, 12], [-12, 327, 10, 10]], water: [[37, 198, 28, 27]] },
  { n: 'Cross Town', par: 5, path: [[0, 0], [17, 163], [-12, 299], [-40, 410]], wide: 22, green: [26, 20], sand: [[-1, 399, 9, 11], [-15, 182, 10, 11], [-47, 305, 9, 13]] },
  { n: 'The Big Dipper', par: 5, path: [[0, 0], [-11, 161], [-42, 279], [-66, 389]], wide: 19, green: [25, 20], sand: [[-30, 380, 8, 12], [-105, 383, 9, 10], [-39, 156, 11, 10], [22, 150, 10, 9], [-74, 282, 12, 10]] },
  { n: 'Marathon', par: 5, path: [[0, 0], [17, 166], [36, 299], [24, 410]], wide: 21, green: [23, 19], sand: [[-12, 414, 9, 10], [47, 170, 10, 12]], water: [[-11, 307, 22, 18]] },
  { n: 'Home Stretch', par: 5, path: [[0, 0], [5, 166], [-32, 298], [-42, 388]], wide: 20, green: [25, 17], sand: [[-80, 390, 9, 11], [-62, 294, 12, 12]], water: [[-37.2, 344.8, 33, 10]] },
  { n: 'All Day Long', par: 5, path: [[0, 0], [7, 165], [-30, 291], [-50, 397]], wide: 21, green: [25, 19], sand: [[-11, 405, 10, 10], [39, 167, 10, 11]] },
  { n: 'Winding Road', par: 5, path: [[0, 0], [-29, 151], [-50, 272], [-84, 376]], wide: 21, green: [23, 19], sand: [[-120, 381, 9, 12], [2, 152, 12, 10]], water: [[-99, 307, 29, 26]] },
  { n: 'Bike Route 5', par: 5, path: [[0, 0], [-17, 156], [-49, 286], [-16, 394]], wide: 22, green: [21, 18], sand: [[18, 383, 9, 9], [-51, 171, 10, 9]] },
  { n: 'Out of Bait', par: 5, path: [[0, 0], [-8, 151], [-35, 278], [-58, 377]], wide: 19, green: [23, 20], sand: [[-94, 381, 8, 11], [-24, 367, 8, 10], [21, 164, 10, 12], [-68, 288, 10, 12]] },
  { n: 'Far Side', par: 5, path: [[0, 0], [-24, 164], [-69, 304], [-51, 412]], wide: 20, green: [25, 19], sand: [[-13, 418, 9, 12], [-90, 413, 9, 10], [6, 197, 9, 13], [-53, 188, 9, 11], [-40, 297, 10, 12]], water: [[-59.64, 360.16, 41, 13]], trees: [[-65, 157], [-73, 163], [-65, 172]] },
  { n: 'Sundown Road', par: 5, path: [[0, 0], [25, 158], [-16, 295], [-2, 399]], wide: 21, green: [25, 18], sand: [[37, 389, 8, 11], [-40, 402, 8, 9], [-9, 185, 11, 11]] }
];
const MIX = [3, 3, 3, 3, 4, 4, 4, 4, 5], LEAST = MIX.length, PAR = MIX.reduce((a, n) => a + n, 0);      // every round has these pars, in some order, so scores can be compared
// max: yards on a full swing. carry: how much of that is in the air. up: how high it goes
const CLUBS = [{ n: 'Driver', max: 225, carry: .88, up: 62 }, { n: 'Iron', max: 165, carry: .92, up: 78 }, { n: 'Wedge', max: 100, carry: .95, up: 84 }, { n: 'Chip', max: 45, carry: .62, up: 26 }, { n: 'Putter', max: 0, carry: 0, up: 0 }], PUTT = 4;
const LIE = { tee: ['Tee', 1, .029], fair: ['Fairway', 1, .029], green: ['Green', 1, .06], fringe: ['Fringe', 1, .06], rough: ['Rough', .82, .025], sand: ['Sand', .66, .0225], water: ['Water', 1, .06] };      // name, how much of the power is left, how wide the green part of the dial is
const CLIMB = 1.02, CUP = 2.2, WIND = 9;                   // seconds from no power to full, the size of the hole, and how hard the wind pushes
const climb = () => CLIMB;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 };

// how far a point is from the middle of the fairway
function off(h, x, y) { let d = 1e9; for (let i = 1; i < h.pts.length; i++) { const [a, b] = h.pts[i - 1], [c, e] = h.pts[i], t = clamp(((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1); d = Math.min(d, Math.hypot(x - a - t * (c - a), y - b - t * (e - b))) } return d }
const oval = ([a, b, w, v], x, y, m = 0) => { const X = (x - a) / (w + m), Y = (y - b) / (v + m), n = Math.atan2(Y, X); return Math.hypot(X, Y) * (1 + .06 * Math.sin(n * 3 + a) + .04 * Math.sin(n * 5 + b)) };       // under 1 is inside, with a wobbly edge
function ground(h, x, y) {
  const [px, py] = h.pin, [tx, ty] = h.tee, g = Math.hypot((x - px) / h.g[0], (y - py) / h.g[1]);
  if (g < 1) return 'green'; if (Math.hypot((x - px) / (h.g[0] + 8), (y - py) / (h.g[1] + 8)) < 1) return 'fringe';
  if (Math.abs(x - tx) < 34 && Math.abs(y - ty) < 19) return 'tee';
  for (const q of h.sands) if (oval(q, x, y) < 1) return 'sand'; for (const q of h.waters) if (oval(q, x, y) < 1) return 'water';
  const d = off(h, x, y); return d < h.w * (1 + .1 * Math.sin(y * .035 + h.i)) && (h.par > 3 || y < ty - 90 && !h.isle) && y < ty - 60 ? 'fair' : 'rough';
}
// the trees: thick outside, thinner toward the fairway, none where they'd be in the way of a good shot
function grow(h, extra) {
  const out = extra.map(([x, y], i) => [x, y, i % 3]), S = 46;
  for (let j = -4; j < h.H / S + 5; j++) for (let i = -14; i < W / S + 14; i++) {
    const r = hash(i + h.i * 101, j * 7 + 3), x = i * S + (j % 2) * S / 2 + (r - .5) * 26, y = j * S + (hash(j, i + h.i * 31) - .5) * 26, d = off(h, x, y), edge = h.w + 62 + hash(i, j + h.i) * 34;
    if (d < edge || Math.hypot(x - h.pin[0], y - h.pin[1]) < h.g[0] + 50 || y > h.tee[1] + 30 && Math.abs(x - h.tee[0]) < 150 || [...h.sands, ...h.waters].some(q => oval(q, x, y, 22) < 1.05 || oval(q, x, y - 40, 14) < 1) || r < .16 && d < edge + 90) continue; out.push([x, y, Math.floor(hash(i * 3, j * 5 + h.i) * 6)]);
  }
  return out.sort((a, b) => a[1] - b[1]);
}
// a hole of the pool, ready to play: everything in dots. Built when it's first needed
function hole(i) {
  const h = HOLES[i]; if (h.pts) return h; h.i = i; h.H = TOP + BOT + h.path.at(-1)[1] * YD; const X = x => W / 2 + x * YD, Y = y => h.H - BOT - y * YD;
  h.pts = h.path.map(([x, y]) => [X(x), Y(y)]); h.tee = h.pts[0]; h.pin = h.pts.at(-1); h.w = h.wide * YD; h.g = h.green.map(v => v * YD);
  for (const k of ['sand', 'water']) h[k + 's'] = (h[k] || []).map(([x, y, a, b]) => [X(x), Y(y), a * YD, b * YD]);
  { const a = hash(h.i * 17 + 3, 71) * Math.PI * 2, w = .07 + .1 * hash(9, h.i * 5 + 1); h.tilt = [Math.cos(a) * w, Math.sin(a) * w] }      // which way the green slopes, and how much
  h.wood = grow(h, (h.trees || []).map(([x, y]) => [X(x), Y(y)])); extras(h); return h;
}
// things to go for on the longer holes: a boost pad on one side of the fairway, which shoots a rolling ball on toward the flag, and three coins on the other
function extras(h) {
  h.pads = []; h.coins = []; for (let i = 1; i < h.pts.length - 1; i++) {
    const [x, y] = h.pts[i], q = h.pts[i + 1], d = Math.hypot(q[0] - x, q[1] - y), u = [(q[0] - x) / d, (q[1] - y) / d], side = hash(h.i * 7 + i, 41) < .5 ? -1 : 1, at = (n, m) => [x + u[0] * n - u[1] * m, y + u[1] * n + u[0] * m], [a, b] = at(22, side * h.w * .28), D = Math.hypot(q[0] - a, q[1] - b), dir = [(q[0] - a) / D, (q[1] - b) / D];
    let go = Math.min(110, D - 30); for (let n = 0; n < go + 14; n += 4) { const X = a + dir[0] * n, Y = b + dir[1] * n, g = ground(h, X, Y); if (g === 'water' || g === 'sand' || inWood(h, X, Y)) { go = n - 14; break } } if (go > 44 && ground(h, a, b) === 'fair') h.pads.push({ x: a, y: b, dir, go });
    for (let k = -1; k < 2; k++) { const c = at(10 + k * 17, -side * h.w * .4); if (['fair', 'rough'].includes(ground(h, ...c))) h.coins.push(c) }
  }
}
// where a round goes: three places, three holes each. And two of its holes are wild: a giant cup, triple coins or a big wind
const WORLDS = { home: 'Grandview', beach: 'Sunny Shores', desert: 'Red Canyon', volcano: 'Hot Rocks', night: 'Starlight', candy: 'Sugar Hills' }, WILD = { cup: 'Giant cup!', gold: 'Triple coins!', wind: 'Big wind!' };
function tour(seed) { const w = Object.keys(WORLDS), worlds = [0, 1, 2].map(i => w.splice(Math.floor(hash(seed, 501 + i * 7) * w.length), 1)[0]), a = 1 + Math.floor(hash(seed, 611) * 4), b = 5 + Math.floor(hash(seed, 617) * 4), k = Object.keys(WILD), n = Math.floor(hash(seed, 619) * 3); return { worlds, wild: { [a]: k[n], [b]: k[(n + 1 + Math.floor(hash(seed, 621) * 2)) % 3] } } }
const world = s => s.worlds[s.i / 3 | 0], wild = s => s.wild[s.i], cup = s => wild(s) === 'cup' ? CUP * 2.4 : CUP;
// the nine holes of a round, out of the pool. The same seed gives the same nine in the same order, so everyone in a match plays the same course
function course(seed) {
  let n = 0; const pick = l => l.splice(Math.floor(hash(seed, 97 + n++ * 31) * l.length), 1)[0], pars = [...MIX], pool = {}; HOLES.forEach((h, i) => (pool[h.par] ||= []).push(i)); return MIX.map(() => pick(pool[pick(pars)]));
}
const inWood = (h, x, y) => h.wood.find(t => Math.abs(t[1] - y) < 13 && Math.hypot(t[0] - x, t[1] - y) < 13);

// ---------- a round ----------
// st: intro (a look at the hole), aim, power (holding the button), swing, fly, roll, rest, sunk, done
// hs: the holes of this round. seed: everyone in a match gets the same holes and the same wind. hold: the others are still on this hole, so wait. team: a scramble, where after each shot everyone waits (st wait, with s.got: how mine came out) and then plays from the best ball, see together
function start(rnd = Math.random, seed = Math.floor(rnd() * 1e6), list = course(seed)) { const s = { hs: list.map(hole), ...tour(seed), i: 0, card: [], ev: [], rnd, seed, hold: false, team: false, best: null }; tee(s); return s }
function tee(s) {
  const h = s.hs[s.i]; s.st = 'intro'; s.t = 0; s.shots = 0; s.base = 0; s.got = 0; s.h = 0; [s.x, s.y] = h.tee; s.p = 0; s.look = false; s.trail = []; s.took = [];
  const a = hash(s.seed, s.i * 13 + 5) * Math.PI * 2, w = Math.round((wild(s) === 'wind' ? 12 : s.i ? 1 + hash(s.i * 29 + 7, s.seed) * 7 : 1) * 10) / 10; s.wind = { a, w, x: Math.cos(a) * w, y: Math.sin(a) * w }; plan(s);
}
const far = (s, c) => CLUBS[c].max * YD * LIE[s.lie][1], toPin = s => Math.hypot(s.hs[s.i].pin[0] - s.x, s.hs[s.i].pin[1] - s.y);
// where a good shot from here would come down: is the way clear?
function clear(s, tx, ty, c) {
  const h = s.hs[s.i], d = Math.hypot(tx - s.x, ty - s.y), carry = CLUBS[c].carry; for (let t = .06; t <= 1; t += .02) { const x = lerp(s.x, tx, t), y = lerp(s.y, ty, t), u = t / carry, z = u < 1 ? high(c, d) * 4 * u * (1 - u) : 0; if (z < 58 && d * t > 24 && inWood(h, x, y)) return false; if (u >= 1 && ground(h, x, y) === 'water') return false } return true;
}
const high = (c, d) => CLUBS[c].up * clamp(d / (CLUBS[c].max * YD), .35, 1) * 1.15;
// picks a club and a line. The player can change both
function plan(s) {
  const h = s.hs[s.i]; s.lie = ground(h, s.x, s.y); if (s.lie === 'water') s.lie = 'rough'; const D = toPin(s);
  if (s.lie === 'green' || s.lie === 'fringe' && D < 60) return line(s, h.pin, PUTT);
  const best = d => { for (const c of [3, 2, 1, 0]) if (far(s, c) * .96 >= d) return c; return 0 }, spots = [h.pin, ...h.pts.slice(1, -1).reverse().filter(p => p[1] < s.y - 50)];
  for (const p of spots) { const d = Math.hypot(p[0] - s.x, p[1] - s.y), c = best(d); if (d <= far(s, 0) * .96 && clear(s, p[0], p[1], c)) return line(s, p, c) }
  const p = spots.at(-1), d = Math.hypot(p[0] - s.x, p[1] - s.y); for (const k of [.96, .8, .65, .5, .35]) { const D = Math.min(d, far(s, 0) * k), c = best(D), x = s.x + (p[0] - s.x) * D / d, y = s.y + (p[1] - s.y) * D / d; if (clear(s, x, y, c)) return line(s, [x, y], c) }
  line(s, p, best(Math.min(d, far(s, 0))));
}
function line(s, [x, y], c) { s.club = c; s.a = Math.atan2(y - s.y, x - s.x); s.D = Math.hypot(x - s.x, y - s.y); dial(s) }
// sets the green part of the dial for this club and distance
function dial(s) {
  if (s.club === PUTT) { s.need = clamp(.3 + s.D * .0055, .3, .84); s.tap = s.D <= 8; s.band = s.tap ? 1 : clamp(.06 - s.D * .0004, .03, .056) } else { s.D = Math.min(s.D, far(s, s.club) * .96); s.need = Math.max(.1, s.D / far(s, s.club)); s.band = LIE[s.lie][2] }
}
const target = s => [s.x + Math.cos(s.a) * s.D, s.y + Math.sin(s.a) * s.D];
// the next club, for a shot as near the flag as it can get
function club(s, by = 1) { if (s.st !== 'aim') return false; const l = s.lie === 'green' ? [PUTT] : s.lie === 'fringe' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]; if (l.length < 2) return false; s.club = l[(l.indexOf(s.club) + by + l.length) % l.length]; s.D = s.club === PUTT ? toPin(s) : Math.min(toPin(s), far(s, s.club) * .96); dial(s); return true }
// a putt bends downhill, a little at first and more as it slows. Where it is after rolling n of its d
function rolled(s, [x, y], a, d, n) { const c = Math.cos(a), e = Math.sin(a), [tx, ty] = s.hs[s.i].tilt, side = -tx * e + ty * c, b = side * d * (n / d) ** 1.8; return [x + c * n - e * b, y + e * n + c * b] }
const bends = s => { const [tx, ty] = s.hs[s.i].tilt; return (-tx * Math.sin(s.a) + ty * Math.cos(s.a)) * s.D };       // how far to the right a putt ends up, in dots
const bell = s => (s.rnd() + s.rnd() + s.rnd()) * 2 / 3 - 1;       // from -1 to 1, mostly near 0
// now and then a full swing just goes wrong, however good it was: about 1 in 7, never two in a row, and never a putt. curve: how far it bends off to the right, as a part of its distance
const OOPS = 1 / 6, WRONG = { slice: ['Sliced it!', .96, .19], hook: ['Hooked it!', .96, -.17], shank: ['Shanked it!', .6, 0], top: ['Topped it!', .5, 0], chunk: ['Chunked it!', .6, 0] };
function mishap(s) { if (s.club === PUTT) return ''; if (s.bad || s.rnd() >= OOPS) { s.bad = ''; return '' } const r = s.rnd(); return s.bad = s.club === 3 ? r < .6 ? 'chunk' : 'shank' : r < .4 ? 'slice' : r < .65 ? 'hook' : r < .82 ? 'shank' : 'top' }
function hit(s) {
  const o = s.pow - s.need, over = Math.max(0, Math.abs(o) - s.band), good = !over, putt = s.club === PUTT; let d = putt ? s.D * s.pow / s.need : far(s, s.club) * s.pow, a = s.a;
  const pure = good && Math.abs(o) < s.band * .4;
  if (good) { d = putt ? s.D + 3 : s.D * (1 + (pure ? 0 : bell(s) * .07)); if (!putt && !pure) a += o / s.band * .07 + bell(s) * .04 } else if (!putt) a += Math.sign(o) * Math.min(.26, .09 + over * 1.1) + bell(s) * .05;      // a putt always starts where it's aimed
  const bad = mishap(s), w = WRONG[bad]; if (bad === 'shank') a += .5 + s.rnd() * .25; if (w) d *= w[1]; s.curve = w ? d * w[2] * (.8 + s.rnd() * .4) : 0;
  s.shots++; s.from = [s.x, s.y, s.lie]; s.dir = [Math.cos(a), Math.sin(a)]; s.dist = d; s.good = good; s.pure = pure; s.face = a; s.n = 0; s.u = 0; s.boost = false; s.trail = []; s.ev.push({ k: putt ? 'putt' : 'hit', good, pure, late: o > 0, bad: w?.[0] });
  if (putt) { s.st = 'roll'; s.left = d; s.v = d * 1.25 + 16 } else { s.st = 'fly'; s.carry = d * CLUBS[s.club].carry; s.air = .55 + s.carry / 420; s.top = high(s.club, d) * (bad === 'top' ? .12 : bad === 'shank' ? .4 : 1) } s.t = 0;
}
// inp: lean (-1 to 1, turns the line), held (the button), look (show the flag)
function step(s, inp, dt) {
  const h = s.hs[s.i]; s.t += dt; 
  if (s.st === 'intro') { if (s.t > 2.6 || inp.held && s.t > .3) { s.st = 'aim'; s.t = 0; s.wait = inp.held } }
  else if (s.st === 'aim') { if (!inp.held) s.wait = false; if (inp.lean) { s.turn = Math.min(1, (s.turn || .25) + dt * 1.6); s.a += inp.lean * dt * s.turn * (s.club === PUTT ? .2 : .42) } else s.turn = 0; if (inp.held && !s.wait && s.t > .45) { s.st = 'power'; s.t = 0; s.p = 0 } }
  else if (s.st === 'power') { const u = s.t / climb(s) % 2; s.p = u < 1 ? u : 2 - u; if (!inp.held) { if (s.t < .1) { s.st = 'aim'; s.p = 0 } else { s.pow = Math.max(.04, s.p); s.st = 'swing'; s.t = 0 } } }
  else if (s.st === 'swing') { if (s.t > .22) hit(s) }
  else if (s.st === 'fly') {
    s.u = Math.min(1, s.t / s.air); const u = s.u, [fx, fy] = s.from, push = s.carry / 400 * WIND * u * u; s.x = fx + s.dir[0] * s.carry * u + s.wind.x * push - s.dir[1] * s.curve * u * u; s.y = fy + s.dir[1] * s.carry * u + s.wind.y * push + s.dir[0] * s.curve * u * u; s.h = s.top * 4 * u * (1 - u); s.trail.push([s.x, s.y, s.h]); if (s.trail.length > 26) s.trail.shift(); coins(s);
    if (s.h < 58 && s.h > 0 && Math.hypot(s.x - fx, s.y - fy) > 24 && inWood(h, s.x, s.y)) { s.ev.push({ k: 'tree' }); s.h = 0; s.left = 10; s.v = 40; s.dir = [-s.dir[0] * .6, -s.dir[1] * .6]; s.st = 'roll'; s.t = 0 }
    else if (u >= 1) { s.h = 0; const g = ground(h, s.x, s.y); if (g === 'water') return splash(s); s.ev.push({ k: 'land', g }); const m = { sand: 0, rough: .35, green: .9 }[g] ?? 1; s.left = (s.dist - s.carry) * m; s.v = s.left * 2 + 12; s.st = 'roll'; s.t = 0; if (g === 'sand') { s.ev.push({ k: 'sand' }) } }
  } else if (s.st === 'roll') {
    const putt = s.club === PUTT, v = Math.max(16, Math.min(s.v, s.left * (s.boost ? 3 : 1.9) + 12)); let n = Math.min(s.left, v * dt); s.left -= n;
    for (; n > 0; n -= 1) { const q = Math.min(1, n); if (putt) { s.n = Math.min(s.dist, s.n + q); [s.x, s.y] = rolled(s, s.from, s.face, s.dist, s.n) } else { s.x += s.dir[0] * q; s.y += s.dir[1] * q; coins(s); const b = !s.boost && h.pads.find(b => Math.hypot(b.x - s.x, b.y - s.y) < 19); if (b) { s.boost = true; s.dir = b.dir; s.left = b.go; s.v = 300; s.ev.push({ k: 'boost' }); break } } if (Math.hypot(s.x - h.pin[0], s.y - h.pin[1]) < (putt ? cup(s) : cup(s) * .6) && (putt ? s.dist - s.n < 6 : s.left < 9)) return sink(s) }
    const g = ground(h, s.x, s.y); if (g === 'water') return splash(s); if (g === 'sand' && s.from[2] !== 'sand' && s.left > 3) { s.left = 3; s.ev.push({ k: 'sand' }) } if (g === 'rough' && s.left > 12 && !putt) s.left -= s.left * dt * 2.5;
    if (s.left <= .01) { s.st = 'rest'; s.t = 0; if (h.par === 3 && s.shots === 1 && toPin(s) < NEAR) s.ev.push({ k: 'near' }); if (putt) { const [fx, fy] = s.from, d = Math.hypot(h.pin[0] - fx, h.pin[1] - fy) || 1, c = (h.pin[0] - fx) / d, e = (h.pin[1] - fy) / d, on = (s.x - fx) * c + (s.y - fy) * e - d, side = -(s.x - fx) * e + (s.y - fy) * c; s.ev.push({ k: 'miss', how: on < -2 ? 'Too soft' : on > 7 ? 'Too hard' : side > 0 ? 'Missed right' : 'Missed left' }) } }
  } else if (s.st === 'splash') { if (s.t > .9) { [s.x, s.y] = s.drop; if (s.team) return teamWait(s, 3); s.shots++; settle(s) } }
  else if (s.st === 'rest') { if (s.t > .45) s.team ? teamWait(s, 1) : settle(s) }
  else if (s.st === 'sunk') { if (!s.hold && (s.t > 2.1 || inp.held && s.t > .7 && !s.wait)) { if (s.i + 1 < s.hs.length) { s.i++; tee(s) } else { s.st = 'done'; s.ev.push({ k: 'done' }) } } if (!inp.held) s.wait = false }
}
const NEAR = 19;                                          // the ring round the flag on a par 3, for coins if the first shot stops in it
function coins(s) { if (s.club !== PUTT && s.h < 30) s.hs[s.i].coins.forEach(([x, y], i) => { if (!s.took[i] && Math.hypot(x - s.x, y - s.y) < 13) { s.took[i] = 1; s.ev.push({ k: 'coin' }) } }) }
function splash(s) {                                       // one more stroke, and a drop on dry ground behind the water
  const h = s.hs[s.i], [fx, fy] = s.from, d = Math.hypot(s.x - fx, s.y - fy) || 1, dx = (fx - s.x) / d, dy = (fy - s.y) / d; let x = s.x, y = s.y, n = 0; while (n++ < 400 && (ground(h, x, y) === 'water' || ground(h, x + dx * 9, y + dy * 9) === 'water')) { x += dx * 3; y += dy * 3 } if (n > d / 3) [x, y] = s.from; else { x += dx * 9; y += dy * 9 }
  s.drop = [x, y]; s.wet = [s.x, s.y]; s.h = 0; s.st = 'splash'; s.t = 0; s.ev.push({ k: 'water' });
}
function settle(s) {
  const h = s.hs[s.i]; if (s.shots >= h.par + OVER) return end(s, h.par + OVER, true);
  const d = off(h, s.x, s.y), max = h.w + 84; if (d > max && Math.hypot(s.x - h.pin[0], s.y - h.pin[1]) > h.g[0] + 40) {       // lost in the woods: back to the edge of them, free
    let best = null; for (let i = 1; i < h.pts.length; i++) for (let t = 0; t <= 1; t += .05) { const x = lerp(h.pts[i - 1][0], h.pts[i][0], t), y = lerp(h.pts[i - 1][1], h.pts[i][1], t), q = Math.hypot(x - s.x, y - s.y); if (!best || q < best[0]) best = [q, x, y] } const k = (h.w + 14) / best[0]; s.x = lerp(best[1], s.x, k); s.y = lerp(best[2], s.y, k); if (ground(h, s.x, s.y) === 'water') [s.x, s.y] = [best[1], best[2]]; s.ev.push({ k: 'woods' }) }
  s.st = 'aim'; s.t = 0; s.p = 0; s.h = 0; s.base = s.shots; s.got = 0; plan(s);
}
// ---- a scramble. base: how many strokes the team had before this shot. got: 1 at rest, 2 in the hole, 3 in the water
function teamWait(s, got) { s.st = 'wait'; s.t = 0; s.h = 0; s.got = got }
// everyone's ball is down: [{ x, y, got, id }], in the same order for everyone, so they all pick the same one. Returns whose it was
function together(s, balls) {
  const h = s.hs[s.i], bad = b => b.got === 2 ? -1 : Math.hypot(b.x - h.pin[0], b.y - h.pin[1]) + (b.got === 3 ? 1e5 : { sand: 70, rough: 24 }[ground(h, b.x, b.y)] || 0), best = balls.reduce((a, b) => bad(b) < bad(a) ? b : a); s.shots = s.base + 1; [s.x, s.y] = [best.x, best.y];
  if (best.got === 2) { [s.x, s.y] = h.pin; end(s, s.shots, false) } else { if (best.got === 3) s.shots++; settle(s) } return best.id;
}
// the others have already moved on: go to where they are
function catchUp(s, i, turn, x, y, card) { if (i !== s.i || card.length !== s.card.length) { s.card = card.slice(0, 9); s.i = i; tee(s) } s.shots = s.base = turn; s.got = 0; s.h = 0; if (turn) { s.x = x; s.y = y } s.st = 'aim'; s.t = 0; s.p = 0; s.wait = true; plan(s) }
function holed(s, n) { const h = s.hs[s.i]; [s.x, s.y] = h.pin; s.shots = n; s.h = 0; end(s, n, n >= h.par + OVER) }          // the others say the team finished this hole in n
function sink(s) { const h = s.hs[s.i]; [s.x, s.y] = h.pin; s.h = 0; if (s.team) return teamWait(s, 2); end(s, s.shots, false) }
function end(s, n, up) { s.card.push(n); s.last = { n, par: s.hs[s.i].par, up, name: up ? 'Picked up' : name(n, s.hs[s.i].par) }; s.st = 'sunk'; s.t = 0; s.wait = true; s.ev.push({ k: up ? 'up' : 'in', n, par: s.hs[s.i].par, name: s.last.name }) }
const name = (n, par) => n === 1 ? 'Hole in one!' : ({ '-3': 'Albatross!', '-2': 'Eagle!', '-1': 'Birdie!', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' })[n - par] || `${n - par} over`;
// ---------- the computer ----------
// plays a round of its own, one input at a time. err: how far off its timing is, in seconds. wise: how much of the wind and the slope it allows for
const LEVELS = [{ n: 'Easy', err: .13, wise: .2 }, { n: 'Medium', err: .08, wise: .65 }, { n: 'Hard', err: .05, wise: .9 }];
function bot(s, l, m) {
  if (s.st !== 'aim' && s.st !== 'power') { m.at = 0; return { lean: 0, held: false } }
  if (s.st === 'aim') {
    if (!m.at) { m.at = (m.quick ? .02 : 1.1 + s.rnd() * 1.6); const k = l.wise * (1 + bell(s) * .35), c = Math.cos(s.a), e = Math.sin(s.a), off = s.club === PUTT ? bends(s) : (-s.wind.x * e + s.wind.y * c) * s.D * CLUBS[s.club].carry / 400 * WIND; s.a -= Math.atan2(off * k, s.D); m.go = Math.max(.12, s.need * CLIMB + bell(s) * 3 * l.err) }
    return { lean: 0, held: s.t > m.at };
  }
  return { lean: 0, held: s.t < m.go };
}
// coins for a hole, and for a whole round at even par or better. More at higher levels, and half in a scramble, where low scores come easy
const pay = (n, par, lvl, team) => { const each = 3 + lvl * .3, d = n - par, k = n === 1 ? 10 : d <= -3 ? 8 : d === -2 ? 3 : d === -1 ? 1 : 0; return Math.ceil(each * k * (team ? .5 : 1)) }, prize = (n, lvl, team) => n > PAR ? 0 : Math.ceil((5 + 2 * lvl + (PAR - n) * 2) * (team ? .5 : 1));
const total = s => s.card.reduce((a, n) => a + n, 0), over = s => total(s) - s.card.reduce((a, _, i) => a + s.hs[i].par, 0), vs = n => n ? (n > 0 ? '+' : '-') + Math.abs(n) : 'even';

// ---------- the pictures ----------
// Drawn dot by dot, the first time each is needed, in the season's colors. One dot of the picture is two on the hole
const LOOK = {
  beach: { rough: ['#8fc25a', '#84b650', '#9ccc66'], fair: ['#b8e070', '#acd464'], green: ['#d6f486', '#caea7a'], fringe: '#c2e678', sand: ['#fff0c0', '#f2dfa4', '#fff8dc'], lip: '#d0b070', water: ['#22b8c8', '#1ca8ba', '#5fdce4'], bank: '#f6e4ac', dark: '#5f9440', trees: [['#1f6a3a', '#2f8a48', '#4fb058', '#8fdc6a'], ['#1f6a3a', '#2f8a48', '#4fb058', '#8fdc6a'], ['#1f6a3a', '#2f8a48', '#4fb058', '#8fdc6a'], ['#2a8a9a', '#2f9ab0', '#4fb058', '#8fdc6a']], speck: ['#ff8a6b', '#fff3d6'] },
  desert: { rough: ['#c9824a', '#bd7640', '#d48f56'], fair: ['#93b44c', '#87a844'], green: ['#b8d860', '#acca54'], fringe: '#a0c052', sand: ['#f8e4b0', '#e8cd8e', '#fff0c8'], lip: '#8f5a30', water: ['#2f9ab0', '#288a9e', '#5fc4d4'], bank: '#8a5a34', dark: '#95562c', trees: [['#2a5a30', '#3a7a3c', '#55984a', '#8ac468'], ['#2a5a30', '#3a7a3c', '#55984a', '#8ac468'], ['#2a5a30', '#3a7a3c', '#55984a', '#8ac468'], ['#8f4426', '#a8552e', '#55984a', '#8ac468']], speck: ['#e6b27a', '#8f5a30'] },
  volcano: { rough: ['#3f3742', '#362f39', '#4a414d'], fair: ['#64863f', '#5a7a38'], green: ['#96c84e', '#8abc46'], fringe: '#749a46', sand: ['#a59ca8', '#928896', '#bab2bc'], lip: '#2a232e', water: ['#ff7a1e', '#f0601a', '#ffd04a'], bank: '#1d161f', dark: '#231c26', trees: [['#1a1218', '#2c2028', '#443440', '#ff7a1e'], ['#1a1218', '#2c2028', '#443440', '#ff7a1e'], ['#1a1218', '#2c2028', '#443440', '#ff7a1e'], ['#5a2a24', '#7a3426', '#443440', '#ff7a1e']], speck: ['#ff7a1e', '#5a4f5e'] },
  night: { rough: ['#1f3a4a', '#1a3342', '#264454'], fair: ['#2f7060', '#296656'], green: ['#52b880', '#49ac76'], fringe: '#3d8c6c', sand: ['#b8b0d0', '#a49cc0', '#ccc6e0'], lip: '#5a5480', water: ['#2a3f9a', '#24378a', '#6a88ee'], bank: '#14263a', dark: '#122534', trees: [['#0f2836', '#173a48', '#22525c', '#ffd23e'], ['#0f2836', '#173a48', '#22525c', '#ff6ab0'], ['#0f2836', '#173a48', '#22525c', '#7ad0f0'], ['#1c2a5a', '#1f3358', '#22525c', '#ffd23e']], speck: ['#ffe98a', '#8fd0ff'] },
  candy: { rough: ['#f4a6cc', '#ec98c0', '#fab6d8'], fair: ['#a8e6b8', '#9adcac'], green: ['#d8faac', '#ccf09e'], fringe: '#bcf0b4', sand: ['#fff6e4', '#f4e6cc', '#ffffff'], lip: '#c89a6a', water: ['#8a4a2a', '#7c4024', '#b87850'], bank: '#fff3f8', dark: '#d87aa8', trees: [['#b81e4a', '#ff4a6b', '#ffffff', '#ffd0dc'], ['#1e7ab8', '#4ab8ff', '#ffffff', '#d0ecff'], ['#b87a1e', '#ffb82e', '#ffffff', '#fff0c8'], ['#a05ac8', '#c884e8', '#ffffff', '#f0dcff']], speck: ['#ffffff', '#7ad0f0'] },
  fall: { rough: ['#4d7a2a', '#446e25', '#578632'], fair: ['#7fae3c', '#74a236'], green: ['#a4d052', '#98c64a'], fringe: '#8aba42', sand: ['#ead9a0', '#dcc688', '#f4e8bc'], lip: '#b79a5c', water: ['#2b78b8', '#256ca9', '#3f8fce'], bank: '#8a7a45', dark: '#2f4f1d', trees: [['#2f5a22', '#437a2a', '#5f9a36', '#86bd4a'], ['#8a3a18', '#b8541e', '#e07a2a', '#f7a944'], ['#8a6a14', '#b8921e', '#e0bb2e', '#f8de62'], ['#24502a', '#316a32', '#4a8a3c', '#6fae4e']], speck: ['#e07a2a', '#e0bb2e'] },
  winter: { rough: ['#dfe8f4', '#d2deed', '#eef4fb'], fair: ['#a9c78a', '#9ebd80'], green: ['#8fc75c', '#83bc52'], fringe: '#bcd3a2', sand: ['#e6d3a0', '#d6bf88', '#f2e5be'], lip: '#a9946a', water: ['#2f6d9e', '#29628f', '#5b9ac4'], bank: '#9fb3cc', dark: '#a5b8d1', dot: '#ccd8e8', trees: [['#5f7896', '#9db3cc', '#d5e2f0', '#ffffff'], ['#546d8c', '#8ea5c2', '#c9d8ea', '#f7fbff'], ['#2a5a48', '#3f7a5c', '#c9d8ea', '#ffffff'], ['#6a82a0', '#a9bcd4', '#dfe9f5', '#ffffff']], speck: ['#c3d1e4', '#ffffff'] },
  spring: { rough: ['#55963a', '#4b8a33', '#62a444'], fair: ['#8ac84a', '#7fbd42'], green: ['#b2e05e', '#a6d656'], fringe: '#97d050', sand: ['#eeddA6', '#e0cb8e', '#f8ecc2'], lip: '#b99d60', water: ['#3187c6', '#2a7ab6', '#4fa0dc'], bank: '#8f8a4a', dark: '#336b25', trees: [['#2f7a35', '#48984a', '#6bbf5a', '#9adf7e'], ['#b04f80', '#d977a6', '#f5a6c9', '#ffd6e8'], ['#3a8a3f', '#58a94f', '#7fcb64', '#b0e888'], ['#2a6b33', '#3f8a42', '#5fae54', '#8ed074']], speck: ['#ffc4dd', '#ffe98a'] },
  summer: { rough: ['#3f7f2c', '#377426', '#4a8c34'], fair: ['#6fb03a', '#65a433'], green: ['#97d04e', '#8bc546'], fringe: '#7cbc40', sand: ['#f0dfa4', '#e2cc8a', '#faeec0'], lip: '#b99d5c', water: ['#2a80c4', '#2473b3', '#4a9adb'], bank: '#8a8444', dark: '#275a1c', trees: [['#1f5a2a', '#2f7a34', '#459a40', '#6fbd54'], ['#24683a', '#358545', '#4fa552', '#7cc76a'], ['#4a8a20', '#69a82c', '#8fc93e', '#bbe660'], ['#1c5030', '#2a6b3a', '#3f8a48', '#62ab5c']], speck: ['#ffe98a', '#ffffff'] }
};
const made = {}, look = id => LOOK[id] || LOOK.fall, rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
function keep(key, season, draw) { const k = key + season; if (made[k]) return made[k]; const old = Object.keys(made).filter(q => /^(hole|soil)/.test(q)); if (/^(hole|soil)/.test(k) && old.length > 7) delete made[old[0]]; return made[k] = draw() }      // only the last few holes' ground is kept, it's big
// the ground of a hole
function turf(h, season) {
  return keep('hole' + h.i, season, () => {
    const L = look(season), w = W / 2, H = h.H / 2 | 0, c = sheet(w, H), q = c.getContext('2d'), D = q.createImageData(w, H), a = D.data, is = new Array(w * H), C = {}, col = s => C[s] ??= rgb(s); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < w; x++, i++) is[i] = ground(h, x * 2, y * 2);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < w; x++, i++) {
      const t = is[i], up = is[i - w] ?? t, dn = is[i + w] ?? t, side = x && is[i - 1] !== t || x < w - 1 && is[i + 1] !== t, r = hash(x, y), big = hash(x >> 2, y >> 2); let k;
      if (t === 'green') k = h.par === 3 && Math.abs(Math.hypot(x * 2 - h.pin[0], y * 2 - h.pin[1]) - NEAR) < 1.2 ? '#ffffff' : L.green[((x + y >> 3) + (x - y >> 3)) & 1]; else if (t === 'fringe') k = L.fringe; else if (t === 'tee') k = L.green[x >> 3 & 1];
      else if (t === 'fair') k = r < .012 ? L.fringe : L.fair[(y + Math.round((x - w / 2) * .35)) / 11 & 1];
      else if (t === 'sand') k = up !== 'sand' || is[i - 2 * w] !== 'sand' ? L.lip : r < .1 ? L.sand[1] : r > .93 ? L.sand[2] : L.sand[0];
      else if (t === 'water') k = up !== 'water' || is[i - 2 * w] !== 'water' ? L.dark : is[i - 4 * w] !== 'water' ? L.water[1] : r > .985 ? L.water[2] : L.water[(y >> 3) + (big > .5) & 1];
      else k = r < .012 ? L.speck[x & 1] : hash(x >> 1, y >> 1) < .05 ? L.dot || L.dark : big < .22 ? L.rough[1] : big > .84 ? L.rough[2] : L.rough[0];
      if (t !== 'sand' && t !== 'water' && (up === 'water' || dn === 'water' || side && (is[i - 1] === 'water' || is[i + 1] === 'water'))) k = L.bank;
      else if (t === 'rough' && (up === 'fair' || up === 'tee')) k = L.dark; else if ((t === 'rough' || t === 'fair') && up === 'fringe') k = L.rough[1];
      const [R, G, B] = col(k); a[i * 4] = R; a[i * 4 + 1] = G; a[i * 4 + 2] = B; a[i * 4 + 3] = 255;
    }
    q.putImageData(D, 0, 0); for (const b of h.pads) { q.fillStyle = '#141224'; q.beginPath(); q.arc(b.x / 2, b.y / 2, 9.5, 0, 7); q.fill(); q.fillStyle = '#7a3ff0'; q.beginPath(); q.arc(b.x / 2, b.y / 2, 8.2, 0, 7); q.fill() } return c;      // the arrows on the pads move, see draw
  });
}
// the trees of the other places: palms, cactuses, burnt trunks and rocks, firs with lights, lollipops and gumdrops
const GROVE = {
  beach(n, R) { const h = 62 + n % 3 * 7, w = 62, c = sheet(w, h), q = c.getContext('2d'), lean = (n % 2 ? 1 : -1) * (5 + n), top = 20, X = y => w / 2 - lean / 2 + lean * ((h - y) / (h - top)) ** 1.6; for (const [m, k] of [[4, '#141224'], [3, '#8a5a2c']]) for (let y = top; y < h; y++) { q.fillStyle = k === '#141224' ? k : y % 5 ? k : '#6d4020'; q.fillRect(Math.round(X(y)) - m, y, m * 2, 1) }
    const t = X(top); for (const o of [2, 0]) for (let i = 0; i < 7; i++) { const a = -2.9 + i * .46, L = 25; for (let u = 0; u < 1; u += .05) { const x = t + Math.cos(a) * L * u, y = top + Math.sin(a) * L * .6 * u + 19 * u * u, s = 5 * (1 - u * .6); q.fillStyle = o ? '#16261c' : R[(i + (u * 5 | 0)) % 2 + (Math.sin(a) < -.5 ? 2 : 1)]; q.fillRect(Math.round(x - s / 2) - o / 2, Math.round(y - s / 2) - o / 2, s + o, s + o) } } q.fillStyle = '#5b3418'; q.fillRect(t - 4, top + 2, 4, 4); q.fillRect(t + 1, top + 3, 4, 4); return c },
  desert(n, R) { const w = 44, h = 44 + n % 3 * 9, c = sheet(w, h), q = c.getContext('2d'); if (n > 3) { for (const o of [1, 0]) for (let y = 14; y < h; y++) { const e = 10 + (y - 14) * .42 + (y > 26 ? 3 : 0) + (y > 38 ? 2 : 0); q.fillStyle = o ? '#4a2216' : y % 9 < 2 ? '#c8703c' : y / 7 & 1 ? '#a8552e' : '#9a4a28'; q.fillRect(w / 2 - e / 1.6 - o * 1.5, y - o, e * 1.25 + o * 3, 1 + o) } return c }
    const P = [[w / 2 - 6, 4, 12, h - 4], [w / 2 - 17, 20, 7, 16], [w / 2 - 17, 31, 14, 7], [w / 2 + 10, 13, 7, 17], [w / 2 + 3, 25, 14, 7]]; q.fillStyle = '#16261c'; for (const [x, y, a, b] of P) { q.beginPath(); q.roundRect(x - 1.5, y - 1.5, a + 3, b + 3, 5); q.fill() } for (const [x, y, a, b] of P) { q.fillStyle = R[1]; q.beginPath(); q.roundRect(x, y, a, b, 4); q.fill() } q.fillStyle = R[2]; for (const [x, y, a, b] of P) if (b > 9) q.fillRect(x + 2, y + 2, 2, b - 4); q.fillStyle = R[3]; q.fillRect(w / 2, 7, 1, h - 10); q.fillStyle = '#ff6ab0'; q.fillRect(w / 2 - 3, 1, 6, 4); return c },
  volcano(n, R) { const w = 50, h = 48 + n % 3 * 8, c = sheet(w, h), q = c.getContext('2d'), m = w / 2; if (n % 2) { for (let y = 6; y < h; y++) { const e = (y - 6) * .4 + 2 + hash(y >> 2, n) * 4; q.fillStyle = '#0d090c'; q.fillRect(m - e - 2, y, e * 2 + 4, 1); q.fillStyle = R[2]; q.fillRect(m - e, y, e * .7, 1); q.fillStyle = R[1]; q.fillRect(m - e * .3, y, e * 1.3, 1); const k = Math.sin(y * .5 + n) * e * .5; q.fillStyle = y % 7 ? '#ff7a1e' : '#ffd04a'; if (y > 16) q.fillRect(Math.round(m + k), y, 2, 1) } return c }
    q.lineCap = 'round'; const B = [[m, h, m - 1, 8], [m, 34, m - 15, 17], [m, 27, m + 14, 10], [m - 9, 24, m - 17, 6], [m + 8, 18, m + 18, 20]]; for (const [k, a] of [['#0d090c', 9], [R[2], 5]]) { q.strokeStyle = k; B.forEach(([x, y, X, Y], i) => { q.lineWidth = Math.max(2, a - (i ? 3 : 0)); q.beginPath(); q.moveTo(x, y); q.lineTo(X, Y); q.stroke() }) } q.fillStyle = '#ff7a1e'; for (const [, , x, y] of B) q.fillRect(x - 1, y - 1, 3, 3); q.fillStyle = '#ffd04a'; q.fillRect(m - 1, h - 8, 2, 5); return c },
  night(n, R) { const w = 46, h = 58 + n % 3 * 8, c = sheet(w, h), q = c.getContext('2d'), m = w / 2; q.fillStyle = '#0a1420'; q.fillRect(m - 4, h - 12, 8, 12); q.fillStyle = '#4a3040'; q.fillRect(m - 2, h - 12, 4, 12); for (const o of [2, 0]) for (let j = 0; j < 4; j++) { const t = 3 + j * (h - 24) / 4.6, H = (h - 24) / 2.6; for (let y = 0; y < H; y++) { const e = (6 + j * 4) * y / H + 1 + o; q.fillStyle = o ? '#0a1420' : R[1]; q.fillRect(m - e, t + y, e * 2, 1); if (!o) { q.fillStyle = R[2]; q.fillRect(m - e, t + y, e * .7, 1) } } } for (let i = 0; i < 9; i++) { const y = 14 + i * (h - 32) / 9, e = (y / h) * 15; q.fillStyle = ['#ffd23e', '#ff6ab0', '#7ad0f0'][(i + n) % 3]; q.fillRect(Math.round(m + Math.sin(i * 2.4 + n) * e) - 1, Math.round(y), 3, 3) } q.fillStyle = '#fff6c8'; q.fillRect(m - 1, 0, 3, 6); q.fillRect(m - 3, 2, 7, 2); return c },
  candy(n, R) { const w = 46, r = 15 + n % 3 * 2, h = n > 3 ? 32 : 58 + n * 3, c = sheet(w, h), q = c.getContext('2d'), m = w / 2; if (n > 3) { for (const o of [2, 0]) for (let y = 2; y < h; y++) { const e = Math.min(18, Math.sqrt(Math.max(0, y - 1)) * 5.5) + o; q.fillStyle = o ? '#5a1e3a' : hash(y, n) < .2 ? R[2] : R[1]; q.fillRect(m - e, y - (o ? 1 : 0), e * 2, 2); if (!o && y > 6 && y < 18) { q.fillStyle = R[3]; q.fillRect(m - e + 4, y, 4, 1) } } return c }
    q.fillStyle = '#5a1e3a'; q.fillRect(m - 4, r * 2, 8, h); q.fillStyle = '#ffffff'; q.fillRect(m - 2, r * 2, 4, h); for (let y = r * 2; y < h; y++) if ((y >> 2) % 3 === 0) { q.fillStyle = R[1]; q.fillRect(m - 2, y, 4, 1) } for (let y = -r - 2; y <= r + 2; y++) for (let x = -r - 2; x <= r + 2; x++) { const d = Math.hypot(x, y); if (d > r + 2) continue; q.fillStyle = d > r ? '#5a1e3a' : Math.sin(Math.atan2(y, x) * 2 + d * .55) > 0 ? R[1] : R[2]; q.fillRect(m + x, r + 2 + y, 1, 1) } q.fillStyle = '#ffffffcc'; q.fillRect(m - r * .55, r * .5, 5, 3); return c }
};
// six trees: lumps of leaves lit from the upper left, with a dark edge and a trunk
const SHAPE = [[40, 44, 0, 0], [34, 58, 3, 1], [44, 40, 1, 0], [30, 50, 0, 1], [38, 46, 2, 0], [42, 52, 3, 0]];
function wood(n, season) {
  return keep('tree' + n, season, () => {
    if (GROVE[season]) return GROVE[season](n, look(season).trees[SHAPE[n][2]]);
    const [w, h, ramp, tall] = SHAPE[n], T = 9, c = sheet(w + 4, h + T + 2), q = c.getContext('2d'), R = look(season).trees[ramp], cx = w / 2 + 2, cy = h / 2 + 1, S = 6, lumps = [];
    for (let j = 0; j * S < h + S; j++) for (let i = -1; i * S < w + S; i++) lumps.push([i * S + (j % 2) * 3 + hash(i + n * 9, j) * 3, j * S * .82 + hash(j, i + n * 5) * 3]);
    const inside = (x, y) => { const X = (x - cx) / (w / 2), Y = (y - cy) / (h / 2), m = tall ? Math.abs(X) ** 1.7 * (Y < 0 ? 1.25 : 1) + Math.abs(Y) ** 2.4 : X * X + Y * Y; return m < 1 - .16 * hash(Math.round(Math.atan2(Y, X) * 3.4) + 40, n) };
    q.fillStyle = '#141224'; q.fillRect(cx - 4, h - 3, 8, T + 2); q.fillStyle = '#6d4020'; q.fillRect(cx - 3, h - 3, 6, T + 1); q.fillStyle = '#8a5a2c'; q.fillRect(cx - 3, h - 3, 2, T + 1);
    for (let y = 0; y < h + 3; y++) for (let x = 0; x < w + 4; x++) {
      if (!inside(x, y)) { if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) { q.fillStyle = season === 'winter' ? '#3a4a66' : '#16261c'; q.fillRect(x, y, 1, 1) } continue }
      let b = 1e9, l; for (const p of lumps) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < b) { b = d; l = p } } const lit = 1.9 - (y - cy) / h * 2.5 - (x - cx) / w * 1.1 + ((l[1] - y) + (l[0] - x) * .6) * .2 - (b > 11 ? .8 : 0) + (hash(x, y + n) - .5) * .5;
      q.fillStyle = R[clamp(Math.round(lit), 0, 3)]; q.fillRect(x, y, 1, 1);
    } return c;
  });
}
function clubhouse(season) {
  return keep('house', season, () => {
    const c = sheet(74, 52), q = c.getContext('2d'), p = (x, y, w, h, k) => { q.fillStyle = k; q.fillRect(x, y, w, h) }, snow = season === 'winter';
    p(6, 22, 62, 29, '#141224'); p(7, 22, 60, 28, '#ead9b8'); for (let i = 0; i < 7; i++) p(7, 25 + i * 4, 60, 1, '#cdb78e'); p(7, 44, 60, 6, '#8d8f96'); for (let i = 0; i < 10; i++) p(8 + i * 6, 44 + i % 2 * 3, 5, 2, '#a9abb3');
    for (let i = 0; i < 22; i++) { const w = 48 + i; p(37 - w / 2 - 1, 2 + i, w + 2, 1, '#141224'); p(37 - w / 2, 2 + i, w, 1, snow ? i < 13 ? i % 5 ? '#eef4fb' : '#d5e2f0' : i % 4 ? '#2f7a5c' : '#24604a' : i % 4 ? '#2f7a5c' : '#24604a') } p(13, 1, 48, 1, '#141224'); p(1, 24, 72, 2, '#141224');
    p(31, 30, 12, 20, '#141224'); p(32, 31, 10, 19, '#7a4a26'); p(36, 31, 2, 19, '#5b3418'); p(39, 40, 2, 2, '#ffd23e'); for (const x of [12, 49]) { p(x, 30, 13, 11, '#141224'); p(x + 1, 31, 11, 9, '#ffe98a'); p(x + 6, 31, 1, 9, '#141224'); p(x + 1, 35, 11, 1, '#141224') }
    p(28, 10, 18, 11, '#141224'); p(29, 11, 16, 9, '#fff3d6'); p(36, 12, 1, 7, '#141224'); p(37, 12, 5, 3, '#dd1322'); p(33, 18, 7, 1, '#2f9e2c'); return c;
  });
}
// the course seen from the map: a little of everything, behind a hedge of trees. 224 by 152 dots, two to one on the map
function mapArt(season) {
  return keep('map', season, () => {
    const L = look(season), w = 224, h = 152, c = sheet(w, h), q = c.getContext('2d'), inside = (x, y) => { const X = (x - 112) / 111, Y = (y - 78) / 73; return X ** 4 + Y ** 4 < 1 }, blob = (x, y, a, b, A, B) => { const X = (x - a) / A, Y = (y - b) / B; return X * X + Y * Y < 1 + .16 * Math.sin(Math.atan2(Y, X) * 3 + a) };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue; const r = hash(x, y); let k = r < .05 ? L.dark : hash(x >> 2, y >> 2) > .8 ? L.rough[2] : L.rough[0];
      const bend = 126 + Math.sin(y * .035) * 26; if (Math.abs(x - bend - 14) < 20 && y > 40 && y < 128) k = L.fair[y / 7 & 1]; if (blob(x, y, 150, 40, 30, 18)) k = L.fringe; if (blob(x, y, 150, 40, 26, 14)) k = L.green[(x >> 3) + (y >> 3) & 1]; if (blob(x, y, 198, 92, 18, 13)) k = L.fringe; if (blob(x, y, 198, 92, 15, 10)) k = L.green[(x >> 3) + (y >> 3) & 1];
      for (const [a, b, A, B] of [[112, 46, 10, 7], [184, 60, 9, 6]]) if (blob(x, y, a, b, A, B)) k = blob(x, y - 2, a, b, A, B) ? r < .12 ? L.sand[1] : L.sand[0] : L.lip; if (blob(x, y, 176, 120, 24, 13)) k = L.bank; if (blob(x, y, 176, 120, 21, 10)) k = blob(x, y - 2, 176, 120, 21, 10) ? r > .97 ? '#dff2ff' : L.water[y >> 2 & 1] : L.dark;
      if (x > 62 && x < 80 && y < 66) k = r < .12 ? '#cdbd98' : '#dfd0ac'; if (y > 54 && y < 68 && x > 62 && x < 96) k = r < .12 ? '#cdbd98' : '#dfd0ac'; q.fillStyle = k; q.fillRect(x, y, 1, 1);
    }
    for (const [x, y] of [[150, 40], [198, 92]]) { q.fillStyle = '#141224'; q.fillRect(x - 1, y - 21, 4, 23); q.fillStyle = '#fff3d6'; q.fillRect(x, y - 20, 2, 21); q.fillStyle = '#141224'; q.fillRect(x + 1, y - 22, 14, 11); q.fillStyle = '#dd1322'; q.fillRect(x + 2, y - 21, 12, 9) }
    const put = [[16, 44, 0], [38, 36, 3], [97, 40, 4], [116, 34, 0], [190, 34, 0], [208, 54, 5], [215, 124, 3], [11, 82, 4], [12, 118, 1], [32, 140, 0], [58, 148, 2], [86, 150, 4], [114, 150, 5], [142, 152, 0], [204, 152, 3], [98, 112, 2], [122, 132, 3]]; q.imageSmoothingEnabled = true;
    q.drawImage(clubhouse(season), 14, 48); for (const [x, y, n] of put.sort((a, b) => a[1] - b[1])) { const t = wood(n, season), k = .74; q.drawImage(t, Math.round(x - t.width * k / 2), Math.round(y - t.height * k), Math.round(t.width * k), Math.round(t.height * k)) } return c;
  });
}

// where the head is in the cheering pictures, for the hats: middle and top from the foot, and how wide
const TOPS = {jagger: {shot26: [27, -159, 69], ready2: [1, -166, 59], ready3: [2, -173, 60], block2: [2, -172, 62], cheer0: [2, -166, 62], cheer4: [0, -164, 62]}, cj: {shot26: [20, -154, 61], ready2: [3, -172, 63], ready3: [2, -173, 63], block2: [2, -182, 66], cheer0: [2, -169, 66], cheer4: [0, -168, 68]}, cole: {shot26: [4, -172, 73], ready2: [5, -175, 66], ready3: [-5, -175, 66], block2: [-3, -172, 62], cheer0: [2, -173, 68], cheer4: [0, -172, 68]}, jeff: {shot26: [20, -170, 67], ready2: [8, -176, 66], ready3: [2, -176, 65], block2: [5, -171, 58], cheer0: [2, -175, 60], cheer4: [0, -167, 58]}, keegan: {shot26: [31, -161, 54], ready2: [3, -173, 54], ready3: [2, -181, 54], block2: [0, -192, 52], cheer0: [2, -177, 52], cheer4: [0, -178, 50]}, erick: {shot26: [23, -166, 66], ready2: [14, -166, 72], ready3: [-8, -166, 66], block2: [-10, -168, 60], cheer0: [2, -166, 62], cheer4: [0, -165, 64]}};
// ---------- the golfers ----------
// Address and swing are built from each rider's own standing picture: their head and legs are cut out of it, and the body, arms and club are drawn between them so they can move.
// neck: the lowest rows of the head, at the back and at the chin, and where one becomes the other. hip: the row where the legs begin, and the middle of the waist. All in dots of that picture. long: long sleeves
const BUILD = {
  jagger: { neck: [44, 49, 29], hip: [90, 26], wide: 27, top: ['#c40d12', '#ee1d20', '#ff4a42'], skin: ['#d98a63', '#ffb890'], long: 1 }, cj: { neck: [56, 61, 30], hip: [105, 23], wide: 35, top: ['#1d1d1f', '#303032', '#444448'], skin: ['#de8d62', '#ffb88c'] },
  cole: { neck: [56, 62, 28], hip: [105, 30], wide: 34, top: ['#1a2f86', '#2444bd', '#3d62df'], skin: ['#e08a6a', '#ffba98'] }, jeff: { neck: [53, 58, 18], hip: [98, 25], wide: 36, top: ['#1c1c1c', '#2d2d2c', '#434342'], skin: ['#cf7f47', '#f9b57c'] },
  keegan: { neck: [51, 59, 17], hip: [99, 21], wide: 28, top: ['#1f2026', '#303138', '#484a54'], skin: ['#c5805c', '#eeb08a'], long: 1 }, erick: { neck: [55, 60, 20], hip: [97, 26], wide: 32, top: ['#8d855a', '#b8b082', '#d2cb9f'], skin: ['#dd9376', '#ffc0a4'] }
};
const REACH = 70, INK = '#141224', cuts = {};            // REACH: how far in front of their feet the ball is
// the head and the legs, cut out once
function cut(av, o) {
  const B = BUILD[av], [sx, sy, w, h] = o.r, part = f => { const c = sheet(w, h), q = c.getContext('2d'); q.beginPath(); f(q); q.clip(); q.drawImage(o.img, sx, sy, w, h, 0, 0, w, h); return c }, [a, b, m] = B.neck;
  return cuts[av] ||= { h, head: part(q => { q.moveTo(0, 0); q.lineTo(w, 0); q.lineTo(w, b); q.lineTo(m + 6, b); q.lineTo(m, a); q.lineTo(0, a) }), legs: part(q => { q.rect(0, B.hip[0], B.hip[1] + B.wide * .48, 12); q.rect(0, B.hip[0] + 12, w, h) }) };
}
const along = (K, t) => { let i = 1; while (i < K.length - 1 && t > K[i][0]) i++; const a = K[i - 1], b = K[i], u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), e = u * u * (3 - 2 * u); return a.map((v, j) => lerp(v, b[j], j ? e : u)) };
// a full swing: [how far back, how far they lean, hands from the shoulder x and y, which way the club points, how much of its length shows, the hips' shift, the head's tilt]. Under 0 is after the ball
const SWING = [[-1, -.06, 30, -30, -1.9, .8, 5, -.1], [-.5, .12, 40, 10, .1, .9, 3, .06], [0, .34, 0, 0, 0, 0, -5, .24], [.3, .33, 17, 34, 2.5, .75, -5, .22], [.62, .3, 2, 16, 3.7, .95, -4, .18], [1, .24, -7, -7, 4.75, .85, -3, .14]];
// back: how far through it they are. putt: only the shoulders rock, and the club head stays low
function rig(q, av, o, back, putt, iron, breathe = 0) {
  const B = BUILD[av], C = cut(av, o), body = B.hip[0] - B.neck[0], K = along(SWING, putt ? 0 : back), lean = putt ? .46 : K[1], hx = K[6], hy = B.hip[0] - C.h, S = [hx + Math.sin(lean) * (body - 7), hy - Math.cos(lean) * (body - 7) + breathe], w = B.wide;
  const ball = [REACH - 9, -1 - (o.up || 0)]; let G, E; if (putt) { const b = back; G = [S[0] + 13 - b * 5, S[1] + 40 + b * 1.5]; E = [ball[0] - b * 15, ball[1] + b * 7] } else {
    const u = clamp(1 - Math.abs(back) / .3, 0, 1), e = u * u * (3 - 2 * u), g = [S[0] + 13, S[1] + 41]; G = [lerp(S[0] + (Math.abs(back) < .3 ? along(SWING, back < 0 ? -.5 : .3)[2] : K[2]), g[0], e), lerp(S[1] + (Math.abs(back) < .3 ? along(SWING, back < 0 ? -.5 : .3)[3] : K[3]), g[1], e)];
    const L = Math.hypot(ball[0] - g[0], ball[1] - g[1]), a0 = Math.atan2(ball[1] - g[1], ball[0] - g[0]), T = Math.abs(back) < .3 ? along(SWING, back < 0 ? -.5 : .3) : K, a = lerp(T[4], a0, e), l = L * lerp(T[5], 1, e); E = [G[0] + Math.cos(a) * l, G[1] + Math.sin(a) * l] }
  const line = (P, c, n) => { q.strokeStyle = c; q.lineWidth = n; q.beginPath(); P.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.stroke() }, ca = Math.atan2(E[1] - G[1], E[0] - G[0]);
  const club = () => { const d = [Math.cos(ca), Math.sin(ca)]; q.lineCap = 'round'; const H = [G[0] - d[0] * 7, G[1] - d[1] * 7]; line([H, E], INK, 5.5); line([G, E], '#c9d0dc', 2.4); line([H, [G[0] + d[0] * 9, G[1] + d[1] * 9]], '#2a2c36', 4); q.save(); q.translate(...E); q.rotate(ca - Math.PI / 2 + (iron ? .1 : 0)); const W = putt ? 13 : iron ? 13 : 17, h = putt ? 6 : iron ? 9 : 12; q.fillStyle = INK; q.beginPath(); q.roundRect(-5, -h + 1, W + 5, h + 4, 4); q.fill(); q.fillStyle = putt ? '#c9d0dc' : iron ? '#dfe5f0' : '#dd1322'; q.beginPath(); q.roundRect(-3, -h + 3, W + 1, h, 2.5); q.fill(); q.fillStyle = '#ffffff88'; q.fillRect(-1, -h + 4, W - 4, 2); q.restore() };
  const arm = (s, near) => {                             // from the shoulder to the grip, bent at the elbow when they're close together
    const U = 23, d = Math.max(6, Math.hypot(G[0] - s[0], G[1] - s[1])), m = Math.sqrt(Math.max(0, U * U - d * d / 4)), n = [(G[0] - s[0]) / d, (G[1] - s[1]) / d], x = [(s[0] + G[0]) / 2 - n[1] * m, (s[1] + G[1]) / 2 + n[0] * m], t = B.top[near ? 1 : 0], k = B.skin[near ? 1 : 0], z = B.long ? 11 : 12; q.lineCap = q.lineJoin = 'round';
    if (B.long) { const c = [lerp(x[0], G[0], .72), lerp(x[1], G[1], .72)]; line([s, x, G], INK, z + 5); line([x, G], k, z - 2); line([s, x, c], t, z); if (near) line([[s[0] - 1, s[1] - 2], [x[0] - 1, x[1] - 2]], B.top[2], 3) } else { const c = [lerp(s[0], x[0], .7), lerp(s[1], x[1], .7)]; line([s, x, G], INK, z + 5); line([s, x, G], k, z); line([s, c], INK, z + 8); line([s, c], t, z + 3); if (near) line([[s[0] - 1, s[1] - 3], [c[0] - 1, c[1] - 2]], B.top[2], 3) }
  };
  const fist = (d, c) => { const x = G[0] + Math.cos(ca) * d, y = G[1] + Math.sin(ca) * d; q.fillStyle = INK; q.beginPath(); q.arc(x, y, 8.6, 0, 7); q.fill(); q.fillStyle = c; q.beginPath(); q.arc(x, y, 6.2, 0, 7); q.fill() };
  q.save(); q.transform(1, 0, -hx / Math.max(1, -hy), 1, 0, 0); q.drawImage(C.legs, -B.hip[1], -C.h); q.restore();
  const over = !putt && back > .45, far = [S[0] + 7, S[1] + 5], near = [S[0] - 3, S[1] + 6]; if (over) club(); arm(far, false); if (!over) club();
  q.save(); q.translate(hx, hy); q.rotate(lean); q.lineJoin = 'round'; const shape = () => { q.beginPath(); q.moveTo(-w * .46, 5); q.quadraticCurveTo(-w * .6, -body * .5, -w * .46, -body + 6); q.quadraticCurveTo(-w * .3, -body - 2, 0, -body - 1); q.quadraticCurveTo(w * .42, -body, w * .44, -body + 10); q.quadraticCurveTo(w * .54, -body * .4, w * .46, 5); q.closePath() };
  shape(); q.strokeStyle = INK; q.lineWidth = 5; q.stroke(); q.fillStyle = B.top[1]; q.fill(); q.save(); shape(); q.clip(); q.fillStyle = B.top[0]; q.beginPath(); q.moveTo(w * .16, 8); q.quadraticCurveTo(w * .1, -body * .5, w * .3, -body); q.lineTo(w, -body); q.lineTo(w, 8); q.fill(); q.fillRect(-w, 0, w * 2, 2); q.fillStyle = B.top[2]; q.fillRect(-w * .42, -body + 8, 3, body * .5); q.restore();
  if (B.long) { q.fillStyle = INK; q.beginPath(); q.ellipse(-w * .3, -body + 7, 11, 9, -.3, 0, 7); q.fill(); q.fillStyle = B.top[1]; q.beginPath(); q.ellipse(-w * .3, -body + 7, 8.6, 6.6, -.3, 0, 7); q.fill() }
  q.restore();
  q.save(); const t = putt ? .34 : K[7], N = [hx + Math.sin(lean) * (body + 1), hy - Math.cos(lean) * (body + 1) + breathe]; q.translate(...N); q.rotate(t); q.translate(-B.hip[1] - 2, -B.neck[0] - 1); q.drawImage(C.head, 0, 0); o.wear?.(q); q.restore();
  arm(near, true); fist(6, B.skin[0]); fist(-2, B.skin[1]);
}
// what: aim, power (p how far back), swing (t seconds), after, putt, yay. x, y: the ball at their feet, or where it was. spr draws a whole rider, for the finish and the cheer. o: { hat, img, r, wear }, see golfKit in game.js, and up: how high the ball sits on its tee
const FINISH = { jagger: [52, -124], cj: [46, -132], cole: [42, -134], jeff: [54, -124], keegan: [52, -124], erick: [52, -126] };
function golfer(q, spr, av, x, y, k, what, p, t, iron, o = {}) {
  const X = x - REACH * k, Y = y + 4 * k, putt = what.endsWith('putt'), hop = what === 'yay' ? Math.abs(Math.sin(t * 7)) * 12 * k : 0; q.fillStyle = '#14122455'; q.beginPath(); q.ellipse(X + 2 * k, Y - 1, (34 - hop * .3) * k, 8 * k, 0, 0, 7); q.fill();
  if (what === 'yay') return spr(q, av, Math.floor(t * 5) % 2 ? 'cheer0' : 'cheer4', X, Y - hop, { hat: o.hat, k, head: TOPS[av]?.[Math.floor(t * 5) % 2 ? 'cheer0' : 'cheer4'] });
  if (what === 'after' && t > .17) {                     // turned to watch it, with the club over the shoulder
    const [a, b] = FINISH[av] || FINISH.jagger, e = clamp((t - .17) / .12, 0, 1), c = lerp(-1.5, -3.5, e), L = 62 * k, hx = X + a * k, hy = Y + b * k, ex = hx + Math.cos(c) * L, ey = hy + Math.sin(c) * L; q.save(); q.lineCap = 'round'; for (const [s, w] of [[INK, 5.5], ['#c9d0dc', 2.4]]) { q.strokeStyle = s; q.lineWidth = w * k; q.beginPath(); q.moveTo(hx, hy); q.lineTo(ex, ey); q.stroke() } q.translate(ex, ey); q.rotate(c - Math.PI / 2); q.scale(k, k); q.fillStyle = INK; q.beginPath(); q.roundRect(-5, -9, 21, 15, 4); q.fill(); q.fillStyle = iron ? '#dfe5f0' : '#dd1322'; q.beginPath(); q.roundRect(-3, -7, 17, 11, 2.5); q.fill(); q.restore(); return spr(q, av, 'throw3', X, Y, { hat: o.hat, k });
  }
  const back = what === 'power' ? Math.min(1, p * 1.25) : what === 'swing' ? 1 - clamp(t / .2, 0, 1) ** 1.6 : what === 'after' ? -clamp(t / .17, 0, 1) : what === 'pputt' ? p : what === 'sputt' ? 1 - clamp(t / .2, 0, 1) * 1.35 : what === 'aputt' ? -.35 : 0;
  q.save(); q.translate(X, Y); q.scale(k, k); if (k < 1) { q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high' }
  if (what === 'swing' && t > .09 || what === 'after' && t < .12) { q.strokeStyle = '#ffffff99'; q.lineWidth = 8; q.beginPath(); what === 'swing' ? q.ellipse(26, -74, 62, 84, .2, .7, 2.5) : q.ellipse(26, -74, 58, 84, .2, -1, .7); q.stroke() }
  rig(q, av, o, back, putt, iron, what === 'aim' ? Math.sin(t * 2.4) * .8 : 0); q.restore();
}
// what the player on this round is doing, as golfer wants it
const act = s => { const putt = s.club === PUTT; return s.st === 'power' ? [putt ? 'pputt' : 'power', s.p, 0] : s.st === 'swing' ? [putt ? 'sputt' : 'swing', 0, s.t] : s.st === 'fly' ? ['after', 0, s.t] : s.st === 'sunk' ? s.last.n <= s.last.par ? ['yay', 0, s.t] : ['aim', 0, 0] : s.st === 'wait' && s.got === 2 ? ['yay', 0, s.t] : s.st === 'roll' || s.st === 'rest' || s.st === 'splash' || s.st === 'wait' ? [putt ? 'aputt' : 'after', 0, 9] : ['aim', 0, s.t] };

const AWAY = ['fly', 'roll', 'rest', 'splash', 'wait'];      // the ball has been hit, and they're still where they hit it from
const aims = s => ['aim', 'power', 'swing'].includes(s.st);
// ---------- the view from behind the golfer ----------
// cam: x, y: where the camera stands. a: which way it looks. B: how far behind the ball. f: how wide it sees. hz: the horizon on the screen, foot: where a ball at their feet is
const place = (s, season) => world(s) === 'home' ? season : world(s);      // what the hole looks like: at home it's the season outside
const BACK = 90, turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function view(s, cam, dt, VW, VH, top, foot) {
  const h = s.hs[s.i], putt = s.club === PUTT; cam.f = .93 * Math.min(VW, 620); cam.cx = VW / 2; cam.hz = Math.round(VH * (VH > VW ? .37 : .36)); cam.foot = VH - foot - (VH > VW ? 24 : 34);
  let a = s.a, B = putt ? clamp(34 + s.D * .22, 34, 52) : BACK, x = s.x, y = s.y, k = 8;
  if (s.st === 'intro') {                                // back from the flag to the tee, over the hole
    const t = clamp((s.t - .5) / 1.7, 0, 1), e = t * t * (3 - 2 * t), n = h.pts.length - 1, u = (1 - e) * n, i = Math.min(n - 1, u | 0), p = h.pts[i], q = h.pts[i + 1]; x = lerp(p[0], q[0], u - i); y = lerp(p[1], q[1], u - i); B = lerp(150, BACK, e); a = e > .85 ? s.a : Math.atan2(h.pin[1] - h.tee[1], h.pin[0] - h.tee[0]); k = s.t < .06 ? 1e3 : 7;
  } else if (s.st === 'fly') { a = s.face; B = 125; k = s.t < .18 ? 0 : 5 }
  else if (s.st === 'roll' || s.st === 'rest' || s.st === 'splash' || s.st === 'wait') { a = s.face; if (putt) { x = lerp(s.from[0], s.x, .55); y = lerp(s.from[1], s.y, .55); k = 4 } else { B = 105; k = 4 } }
  else if (s.st === 'sunk') { a = s.face ?? s.a; B = 58; k = 3 }
  const m = cam.x == null ? 1 : Math.min(1, dt * k); if (cam.x == null) { cam.a = a; cam.B = B; cam.x = x; cam.y = y }
  cam.a = turnTo(cam.a, a, aims(s) && s.t > .8 ? Math.min(1, dt * 14) : m); cam.B = lerp(cam.B, B, m); const X = x - Math.cos(cam.a) * cam.B, Y = y - Math.sin(cam.a) * cam.B; cam.x = lerp(cam.x, X, aims(s) && s.t > .8 ? Math.min(1, dt * 14) : m); cam.y = lerp(cam.y, Y, aims(s) && s.t > .8 ? Math.min(1, dt * 14) : m); cam.H = (cam.foot - cam.hz) * cam.B / cam.f; return cam;
}
// where a point on the hole, h high, is on the screen: [x, y, dots away]
const seen = (c, x, y, h = 0) => { const dx = x - c.x, dy = y - c.y, C = Math.cos(c.a), S = Math.sin(c.a), z = dx * C + dy * S, k = c.f / Math.max(z, 1); return [c.cx + (dy * C - dx * S) * k, c.hz + (c.H - h) * k, z] };
// the ground of a hole as numbers, in three shades, so it can be laid out flat in front of the camera
function soil(h, season) {
  return keep('soil' + h.i, season, () => { const c = turf(h, season), d = new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer), tint = n => { const o = new Uint32Array(d.length); for (let i = 0; i < d.length; i++) { const v = d[i], p = b => clamp((v >> b & 255) + n, 0, 255); o[i] = (255 << 24 | p(16) << 16 | p(8) << 8 | p(0)) >>> 0 } return o }; return { w: c.width, h: c.height, t: [tint(-9), d, d, tint(8)], out: look(season).rough.map(c => { const [r, g, b] = rgb(c); return (255 << 24 | b << 16 | g << 8 | r) >>> 0 }) } });
}
const NOISE = Uint8Array.from({ length: 4096 }, (_, i) => hash(i, 77) * 256); let floor = null;
function lay(q, h, cam, VW, VH, season) {
  const G = soil(h, season), R = 2, w = Math.ceil(VW / R), H = Math.ceil((VH - cam.hz) / R); if (!floor || floor.c.width !== w || floor.c.height !== H) { const c = sheet(w, H), x = c.getContext('2d'), d = x.createImageData(w, H); floor = { c, x, d, p: new Uint32Array(d.data.buffer) } }
  const { p } = floor, C = Math.cos(cam.a), S = Math.sin(cam.a), [t0, t1, t2, t3] = G.t, T = [t0, t1, t2, t3];
  for (let j = 0, i = 0; j < H; j++) {
    const z = cam.f * cam.H / (j * R + 1), st = z * R / cam.f, x0 = cam.x + C * z + S * cam.cx * z / cam.f, y0 = cam.y + S * z - C * cam.cx * z / cam.f; let x = x0, y = y0; const near = z < 420, big = z > 700 ? 3 : z > 420 ? 1 : 0;
    for (let k = 0; k < w; k++, i++, x -= S * st, y += C * st) {
      let u = x * .5, v = y * .5, n = 128; if (near) { n = NOISE[(x * 1.6 & 63) + (y * 1.6 & 63) * 64]; u += (n & 3) * .4 - .6; v += (n >> 2 & 3) * .4 - .6 } u = Math.floor(u) & ~big; v = Math.floor(v) & ~big;
      p[i] = u < 0 || v < 0 || u >= G.w || v >= G.h ? G.out[NOISE[(u >> 1 & 63) + (v >> 1 & 63) * 64] % 3] : T[n >> 6][v * G.w + u];
    }
  }
  floor.x.putImageData(floor.d, 0, 0); q.imageSmoothingEnabled = false; q.drawImage(floor.c, 0, cam.hz, w * R, H * R);
}
const SKY = { beach: ['#2fa8ee', '#5cc2f4', '#94dcf8', '#d8f6fb'], desert: ['#4a8ad0', '#8ab4dc', '#f0c890', '#ffd9a0'], volcano: ['#2a1424', '#561e2c', '#98321e', '#e8641e'], night: ['#0b1036', '#141c52', '#24307a', '#3f4a9e'], candy: ['#8ad4f4', '#b8e2f8', '#f8d0e8', '#ffe4f0'], fall: ['#6aa5d8', '#8fbfe2', '#b9d8ea', '#ecdcc0'], winter: ['#7fa6cc', '#a3c0dc', '#c4d8ea', '#e4eef6'], spring: ['#62b0ee', '#8ac8f4', '#b4dff8', '#e2f3fb'], summer: ['#3f97e6', '#6cb4f0', '#9dd0f6', '#d6eefb'] };
function sky(q, cam, VW, season, T) {
  const L = look(season), K = SKY[season] || SKY.fall, hz = cam.hz; K.forEach((c, i) => { q.fillStyle = c; q.fillRect(0, Math.floor(hz * [0, .38, .64, .84][i]), VW, hz) });
  for (let i = 0; i < 7; i++) { const a = ((i * .9 + T * .004 - cam.a) % 6.283 + 9.425) % 6.283 - 3.142; if (Math.abs(a) > 1.1) continue; const x = Math.round(cam.cx + Math.tan(a) * cam.f), y = Math.round(hz * (.3 + .3 * hash(i, 4))), w = 50 + hash(i, 9) * 60; q.fillStyle = { volcano: '#1c1018b0', night: '#5a68c040', candy: '#ffb8dcd0' }[season] || '#ffffffb0'; q.fillRect(x - w / 2, y, w, 10); q.fillRect(x - w / 3, y - 8, w * .55, 8); q.fillRect(x - w * .7, y + 6, w * 1.2, 6) }
  const at = a => { a = Math.atan2(Math.sin(a - Math.PI / 2 - cam.a), Math.cos(a - Math.PI / 2 - cam.a)); return Math.abs(a) > 1.2 ? -999 : cam.cx + Math.tan(a) * cam.f }, disc = (x, y, r, c) => { q.fillStyle = c; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill() };      // a: how far to the right of straight up the hole
  if (season === 'night') { for (let i = 0; i < 90; i++) { const x = at(hash(i, 61) * 6.283), y = hz * .92 * hash(61, i); q.fillStyle = `rgba(255,255,255,${.35 + .6 * Math.abs(Math.sin(T * (.5 + hash(i, 2)) + i))})`; q.fillRect(x, y, i % 7 ? 2 : 3, i % 7 ? 2 : 3) } const x = at(.34); disc(x, hz * .4, 27, '#fff6c8'); disc(x + 11, hz * .4 - 6, 23, '#141c52'); const u = T * .11 % 1; if (u < .09) { const p = at(-.5) + u * 1900; q.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { q.globalAlpha = 1 - i / 9; q.fillRect(p - i * 6, hz * .22 + u * 420 - i * 2, 4, 2) } q.globalAlpha = 1 } }
  if (season === 'beach' || season === 'desert') { const x = at(.36); disc(x, hz * .46, 30, '#fff3b060'); disc(x, hz * .46, 21, season === 'beach' ? '#fff3a0' : '#ffe07a') }
  if (season === 'volcano') { const x = at(.2), H = hz * .6, w = H * 1.15; for (let i = 0; i < 7; i++) { const u = (T * .16 + i / 7) % 1; q.globalAlpha = .55 * (1 - u); disc(x + Math.sin(i * 2 + T * .3) * 9 + u * 40, hz - H - u * hz * .42, 9 + u * 20, '#4a3038') } q.globalAlpha = 1; for (let y = 0; y < H; y += 4) { const e = w * (.13 + .87 * (y / H) ** 1.5); q.fillStyle = '#2a1a24'; q.fillRect(x - e, hz - H + y, e * 2, 4); q.fillStyle = '#ff7a1e'; const k = Math.sin(y * .09) * e * .22; if (y < H * .8) q.fillRect(x + k - 4, hz - H + y, 7 - y / H * 4, 4) } q.fillStyle = '#ffd04a'; q.fillRect(x - w * .13, hz - H - 3, w * .26, 5); for (let i = 0; i < 9; i++) { const u = (T * .7 + hash(i, 5)) % 1, d = (hash(5, i) - .5) * 90; q.fillStyle = i % 2 ? '#ff7a1e' : '#ffd04a'; q.fillRect(x + d * u, hz - H - 130 * u * (1 - u) + u * 20, 4, 4) } }
  if (season === 'candy') for (const [c, r] of [['#ff6a8a', 0], ['#ffb84a', 1], ['#fff07a', 2], ['#8ae48a', 3], ['#7ac4ff', 4]]) { q.strokeStyle = c + 'b0'; q.lineWidth = 7; q.beginPath(); q.arc(at(-.12), hz + 12, hz * .74 - r * 7, Math.PI, 0); q.stroke() }
  if (season === 'desert') { for (const [a, w, H] of [[-.55, 90, 46], [-.1, 60, 62], [.62, 120, 40], [1.4, 100, 54], [2.6, 110, 48], [4, 90, 58]]) { const x = at(a); for (let y = 0; y < H; y += 2) { const e = w / 2 + (y > H * .4 ? (y - H * .4) * .9 : 0); q.fillStyle = y % 14 < 4 ? '#d47c4a' : '#b8603a'; q.fillRect(x - e, hz - H + y, e * 2, 2) } } }
  if (season === 'beach') { q.fillStyle = '#1ca8ba'; q.fillRect(0, hz - 13, VW, 14); for (let i = 0; i < 16; i++) { q.fillStyle = '#c8f6f8'; q.fillRect(((i * 97 + T * 6) % (VW + 40)) - 20, hz - 11 + i % 4 * 3, 16, 1) } const x = at(-.42 + Math.sin(T * .02) * .1); q.fillStyle = '#ffffff'; for (let y = 0; y < 22; y++) q.fillRect(x, hz - 34 + y, y * .7, 1); q.fillStyle = '#dd1322'; q.fillRect(x - 9, hz - 12, 24, 4); return }
  for (const [c, b, s, n] of [[L.trees[3][1], 20, 2, 9], [L.dark, 9, 5, 23]]) { q.fillStyle = c; for (let x = 0; x < VW; x += 6) { const a = cam.a + Math.atan((x - cam.cx) / cam.f), e = Math.round((b + 7 * Math.sin(a * s) + 4 * Math.sin(a * n) + (s > 2 ? hash(Math.floor(a * 60), 5) * 7 : 0)) / 2) * 2; q.fillRect(x, hz - e, 6, e + 2) } }
}
const flagPole = (q, x, y, k, T) => { q.fillStyle = '#141224'; q.fillRect(x - 2 * k, y - 52 * k, 4 * k, 52 * k); q.fillStyle = '#fff3d6'; q.fillRect(x - k, y - 51 * k, 2 * k, 51 * k); q.fillStyle = '#141224'; q.fillRect(x, y - 54 * k, 28 * k, 20 * k); q.fillStyle = '#dd1322'; q.fillRect(x + 2 * k, y - 52 * k, 24 * k, 16 * k); q.fillStyle = '#ff5a5a'; q.fillRect(x + 2 * k + (T * 20 % 20) * k, y - 52 * k, 4 * k, 16 * k); return [x + 14 * k, y - 38 * k] };
const orb = (q, x, y, r, c = '#ffffff') => { q.fillStyle = '#141224'; q.beginPath(); q.arc(x, y, r + 1.5, 0, 7); q.fill(); q.fillStyle = c; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill() };
// Erick's golf ball, made by golfball.py: seven boxes side by side, roll 1 to 4, on a tee, in sand, and the sand by itself. s: a box, mid: the ball's middle in it, r: half as wide as the ball
const BALLART = { s: 92, mid: [46, 30], r: 28 }, tints = {};
// the same pictures for a friend, in their color, or the sand in the bunker's
function tinted(c, how) { return tints[c + how] ||= (() => { const m = Golf.img(), o = sheet(m.width, m.height), q = o.getContext('2d'); q.drawImage(m, 0, 0); q.globalCompositeOperation = how; q.fillStyle = c; q.fillRect(0, 0, o.width, o.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(m, 0, 0); return o })() }
// x, y: where it touches the ground. n: which roll picture. lie: 'tee', 'sand' or ''. c: a friend's color. sand: the bunker's color, when it isn't the usual. Far away it's a plain ball, which is easier to see
function ball(q, x, y, r, n, lie, c, sand) {
  const m = Golf.img(); if (r < 4 || !m?.width) return orb(q, x, y - r * .6, r, c); const { s, mid, r: R } = BALLART, k = (r + .5) / R, put = (img, i, b, h = s) => q.drawImage(img, i * s, 0, s, h, x - mid[0] * k, b - mid[1] * k, s * k, h * k), b = y - r * (lie === 'tee' ? 1.7 : .6), art = c ? tinted(c, 'multiply') : m;
  q.save(); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; if (lie === 'tee') put(m, 4, b, 76); q.fillStyle = '#141224'; q.beginPath(); q.arc(x, b, r + 1.5, 0, 7); q.fill(); put(art, lie === 'tee' ? 0 : lie === 'sand' ? 5 : n, b, 59); if (lie === 'sand') put(sand ? tinted(sand, 'color') : m, 6, b); q.restore();
}
// which roll picture a ball shows: it turns as far as it moves, the way it's going on the screen, and stops when it stops. e: what's remembered of it between frames
function rolling(e, x, y, cam, dt) {
  const dx = x - (e.x ?? x), dy = y - (e.y ?? y), d = Math.hypot(dx, dy), right = dy * Math.cos(cam.a) - dx * Math.sin(cam.a); e.x = x; e.y = y; if (Math.abs(right) > d * .1 && d > .01) e.way = right > 0 ? -1 : 1;
  e.n = ((e.n || 0) + (e.way || -1) * Math.min(d / 4, dt * 16) + 4) % 4; return e.n | 0;
}
// q: the canvas. others: friends on this hole, [{ x, y, bx, by, bh, c, draw }], their feet, their ball and their color. me: draws the player. words: (text, x, y, size, color). Returns where my ball is on the screen
function draw({ q, s, cam, VW, VH, T, dt, season, words, me, others = [], top, foot }) {
  season = place(s, season);
  const h = s.hs[s.i]; view(s, cam, dt, VW, VH, top, foot); const P = (x, y, e) => seen(cam, x, y, e), f = cam.f, putt = s.club === PUTT, aiming = aims(s), m = cam.B / BACK, list = [], K = VH > VW ? .92 : .86; sky(q, cam, VW, season, T); lay(q, h, cam, VW, VH, season);
  for (const [a, b, w, v] of h.waters) for (let i = 0; i < 16; i++) { const t = (T * .35 + hash(i, a)) % 1, x = a + (hash(i, 3) - .5) * w * 1.7, y = b + (hash(4, i) - .5) * v * 1.7; if (ground(h, x, y) !== 'water') continue; const [X, Y, z] = P(x, y); if (z < 12) continue; const k = f / z; q.fillStyle = `rgba(${season === 'volcano' ? '255,226,110' : '230,246,255'},${Math.sin(t * Math.PI) * .75})`; q.fillRect(X - 6 * k, Y, 12 * k, Math.max(1, 1.2 * k)) }
  if (putt) for (let i = 0; i < 46; i++) {               // specks sliding down the slope
    const t = (T * .3 + hash(i, 21)) % 1, r = Math.sqrt(hash(i, 8)) * .92, n = hash(3, i) * 6.283, l = Math.hypot(...h.tilt), go = (t - .5) * 260 * l, x = h.pin[0] + Math.cos(n) * r * h.g[0] + h.tilt[0] / l * go, y = h.pin[1] + Math.sin(n) * r * h.g[1] + h.tilt[1] / l * go; if (ground(h, x, y) !== 'green') continue; const [X, Y, z] = P(x, y); if (z < 14) continue; const w = clamp(.9 * f / z, 2, 7); q.fillStyle = `rgba(255,255,255,${Math.sin(t * Math.PI) * .75})`; q.fillRect(X - w / 2, Y - w / 4, w, Math.max(1.5, w / 2));
  }
  { const [X, Y, z] = P(...h.pin); if (z > 10) { const r = Math.max(3, cup(s) * f / z), e = Math.max(1.6, r * cam.H / Math.hypot(z, cam.H) * .95); q.fillStyle = '#ffffff'; q.beginPath(); q.ellipse(X, Y, r + 1.5, e + 1, 0, 0, 7); q.fill(); q.fillStyle = '#141224'; q.beginPath(); q.ellipse(X, Y, r, e, 0, 0, 7); q.fill(); list.push([z + .2, () => { const k = clamp(30 * m * f / z / 52, .34, 1.7), [a, b] = flagPole(q, X, Y, k, T); if (k > .3) words(s.i + 1 + '', a, b, Math.max(11, 17 * k), '#fff3d6') }]) } }
  for (const b of h.pads) for (let i = 0; i < 3; i++) { const t = (T * 1.5 + i / 3) % 1, n = (t - .5) * 22, [ux, uy] = b.dir, pt = (a, c) => P(b.x + ux * a - uy * c, b.y + uy * a + ux * c), V = [pt(n + 5, 0), pt(n - 3, 7), pt(n - 6, 7), pt(n + 1, 0), pt(n - 6, -7), pt(n - 3, -7)]; if (V.some(v => v[2] < 14)) continue; q.globalAlpha = Math.sin(t * Math.PI); q.fillStyle = '#ffd23e'; q.beginPath(); V.forEach((v, j) => j ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])); q.fill(); q.globalAlpha = 1 }
  if (!putt) h.coins.forEach(([x, y], i) => { const [X, Y, z] = P(x, y); if (z < 16 || s.took[i]) return; list.push([z, () => { const k = clamp(1.7 * f / z, .9, 5), w = Math.abs(Math.cos(T * 3 + i)) * 3.2 * k + .6, e = Y - 5.5 * k - Math.sin(T * 3 + i) * k; q.fillStyle = '#14122444'; q.beginPath(); q.ellipse(X, Y, 3 * k, 1.2 * k, 0, 0, 7); q.fill(); for (const [c, a] of [['#141224', 1.2], ['#ffb02e', 0], ['#ffe98a', -1.1 * k]]) { if (w + a < .3) continue; q.fillStyle = c; q.beginPath(); q.ellipse(X, e, w + a, 3.6 * k + a, 0, 0, 7); q.fill() } }]) });
  if (aiming && !(putt && s.tap)) {                      // the line. A putt's shows how it starts to bend, and the rest has to be read
    const d = putt ? s.D + 3 : s.D, n = putt ? 26 : Math.max(8, s.D / 13 | 0), run = T * 1.5 % 1, end = putt ? clamp(26 / s.D, .5, 1) : 1; for (let i = 1; i <= n; i++) { const t = (i - 1 + run) / n; if (t > end) break; const [x, y] = putt ? rolled(s, [s.x, s.y], s.a, d, d * t) : [lerp(s.x, target(s)[0], t), lerp(s.y, target(s)[1], t)], [X, Y, z] = P(x, y); if (z < 14) continue; const w = clamp((putt ? .7 : 1.6) * f / z, 2, 6); q.globalAlpha = putt ? 1 - .75 * t / end : 1; q.fillStyle = '#141224aa'; q.fillRect(X - w / 2 - 1, Y - w / 2 - 1, w + 2, w + 2); q.fillStyle = '#ffffff'; q.fillRect(X - w / 2, Y - w / 2, w, w) } q.globalAlpha = 1;
    if (!putt) { const [X, Y, z] = P(...target(s)), r = Math.max(9, (13 + Math.sin(T * 5) * 1.5) * f / z); for (const [c, w] of [['#141224', 6], ['#ffd23e', 3]]) { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.ellipse(X, Y, r, Math.max(3.5, r * cam.H / z), 0, 0, 7); q.stroke() } }
  }
  for (const t of h.wood) {
    const [X, Y, z] = P(t[0], t[1]); if (z < 34 || z > 1200 || Math.abs(X - cam.cx) > cam.cx + 40 * f / z) continue; const side = Math.abs(X - cam.cx) * z / f, close = z < cam.B + 80 && side < 46; if (close && z < cam.B + 6) continue;
    list.push([z, () => { const M = wood(t[2], season), k = 1.12 * f / z, w = M.width * k, H = M.height * k; if (close && aiming) q.globalAlpha = .4; q.fillStyle = '#14122444'; q.beginPath(); q.ellipse(X, Y, w * .42, w * .42 * Math.min(.5, cam.H / z), 0, 0, 7); q.fill(); q.drawImage(M, Math.round(X - w / 2), Math.round(Y - H + 3 * k), Math.ceil(w), Math.ceil(H)); q.globalAlpha = 1 }]);
  }
  const lies = (x, y, e) => e > 0 ? '' : Math.hypot(x - h.tee[0], y - h.tee[1]) < 1.5 ? 'tee' : ground(h, x, y) === 'sand' ? 'sand' : '', dune = ['volcano', 'night', 'candy'].includes(season) ? look(season).sand[0] : '', up = (x, y) => lies(x, y, 0) === 'tee' ? 9 : 0;      // how a ball is lying, and how much higher the club meets it on a tee
  others.forEach((o, i) => {                             // someone standing where I am steps aside, so we can both be seen
    let [x, y] = [o.x, o.y]; const [sx, sy] = AWAY.includes(s.st) ? s.from : [s.x, s.y]; if (Math.hypot(x - sx, y - sy) < 26 * m && s.st !== 'intro') { const u = [62, 50, 110][i % 3] * m, d = [-34, 62, -70][i % 3] * m, c = Math.cos(cam.a), e = Math.sin(cam.a); x = sx + c * u - e * d; y = sy + e * u + c * d } const [X, Y, z] = P(x, y); if (z > 26 * m && Math.abs(X - cam.cx) < cam.cx + 120) list.push([z, () => o.draw(X, Y, clamp(K * cam.B / z, .16, 1.1), up(o.x, o.y))]);
    if (o.bx != null) { const [a, b, w] = P(o.bx, o.by), [, e] = P(o.bx, o.by, o.bh || 0), r = clamp(2.1 * m * f / w, 2.5, 7.5); const n = rolling((cam.balls ||= {})[o.c] ||= {}, o.bx, o.by, cam, dt); if (w > 14) list.push([w - .1, () => { q.fillStyle = '#14122466'; q.beginPath(); q.ellipse(a, b, r, r * .5, 0, 0, 7); q.fill(); ball(q, a, e, r, n, lies(o.bx, o.by, o.bh), o.c, dune) }]) }
  });
  const stand = s.from && AWAY.includes(s.st) ? s.from : s.st === 'sunk' ? h.pin : [s.x, s.y], [mx, my, mz] = P(stand[0], stand[1]); if (s.st !== 'intro' && mz > cam.B * .45) list.push([mz + (aiming ? .1 : 0), () => me(mx, my, clamp(K * cam.B / mz, .16, 1.3), up(...stand))]);
  const [bx, by, bz] = P(s.x, s.y), [, bt] = P(s.x, s.y, s.h), br = clamp(2.1 * m * f / bz, 3, 8.5);
  const turn = rolling(cam.ball ||= {}, s.x, s.y, cam, dt);
  if (s.st !== 'sunk' && s.st !== 'splash' && s.st !== 'intro' && bz > 8) list.push([s.st === 'fly' ? 0 : bz - .2, () => { q.fillStyle = '#14122477'; q.beginPath(); q.ellipse(bx, by + 1, br, br * .5, 0, 0, 7); q.fill(); s.trail.forEach(([a, b, c], i) => { if (i % 2) return; const [X, Y, z] = P(a, b, c); if (z < 20) return; q.fillStyle = `rgba(255,255,255,${i / 34})`; q.fillRect(X - 2, Y - 2, 4, 4) }); ball(q, bx, bt, br, turn, lies(s.x, s.y, s.h), undefined, dune) }]);
  for (const [, g] of list.sort((a, b) => b[0] - a[0])) g();
  if (s.st === 'splash') { const t = s.t / .9, [x, y, z] = P(...s.wet), k = clamp(f / z, .8, 5); q.globalAlpha = 1 - t; q.strokeStyle = '#dff2ff'; q.lineWidth = 3; for (const r of [8, 18]) { q.beginPath(); q.ellipse(x, y, r * k * (.5 + t), r * k * .4 * (.5 + t), 0, 0, 7); q.stroke() } for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; q.fillStyle = '#ffffff'; q.fillRect(x + Math.cos(a) * 18 * t * k - 2, y - Math.sin(a) * 110 * t * (1 - t) * Math.min(k, 2.4) - 2, 5, 5) } q.globalAlpha = 1 }
  if (aiming) { const [x, , z] = P(...h.pin); if (z < 20 || x < 14 || x > VW - 14) { const r = Math.sin(Math.atan2(h.pin[1] - s.y, h.pin[0] - s.x) - cam.a) > 0, X = r ? VW - 26 : 26, Y = cam.hz + 40, d = r ? 1 : -1; for (const [c, k] of [['#141224', 15], ['#dd1322', 10]]) { q.fillStyle = c; q.beginPath(); q.moveTo(X + d * k, Y); q.lineTo(X - d * k * .7, Y - k); q.lineTo(X - d * k * .7, Y + k); q.fill() } words('Flag', X, Y + 28, 15, '#fff3d6') } }
  return [bx, by];
}
// the map: the whole hole from above, with the flag, the line, my ball and everyone else's. x, y, w, h: the box it goes in
function chart(q, s, x, y, w, hh, season, others = []) {
  season = place(s, season);
  const h = s.hs[s.i], xs = h.pts.map(p => p[0]), putt = s.club === PUTT && aims(s); let l = Math.min(...xs) - h.w - 60, r = Math.max(...xs) + h.w + 60, t = h.pin[1] - h.g[1] - 34, b = h.tee[1] + 30; if (putt) { l = h.pin[0] - h.g[0] - 14; r = h.pin[0] + h.g[0] + 14; t = h.pin[1] - h.g[1] - 14; b = h.pin[1] + h.g[1] + 14 }
  const k = Math.min(w / (r - l), hh / (b - t)), W2 = w / k, H2 = hh / k, L = clamp((l + r - W2) / 2, 0, Math.max(0, W - W2)), O = clamp((t + b - H2) / 2, 0, Math.max(0, h.H - H2)), X = v => x + (v - L) * k, Y = v => y + (v - O) * k;
  q.save(); q.fillStyle = '#141224'; q.fillRect(x - 5, y - 5, w + 10, hh + 10); q.fillStyle = '#fff3d6'; q.fillRect(x - 3, y - 3, w + 6, hh + 6); q.beginPath(); q.rect(x, y, w, hh); q.clip(); q.fillStyle = look(season).rough[0]; q.fillRect(x, y, w, hh); q.imageSmoothingEnabled = true; q.drawImage(turf(h, season), X(0), Y(0), W * k, h.H * k);
  if (!putt) for (const p of h.wood) { q.fillStyle = look(season).trees[SHAPE[p[2]][2]][1]; const n = Math.max(3, 34 * k); q.beginPath(); q.arc(X(p[0]), Y(p[1]) - n * .4, n / 2, 0, 7); q.fill() }
  if (!putt) h.coins.forEach(([a, b], i) => { if (!s.took[i]) { q.fillStyle = '#141224'; q.fillRect(X(a) - 2, Y(b) - 2, 4, 4); q.fillStyle = '#ffd23e'; q.fillRect(X(a) - 1, Y(b) - 1, 2.5, 2.5) } });
  const px = X(h.pin[0]), py = Y(h.pin[1]); q.fillStyle = '#141224'; q.fillRect(px - 1.5, py - 13, 3, 14); q.fillStyle = '#dd1322'; q.fillRect(px, py - 14, 9, 7);
  if (aims(s)) { const [a, c] = target(s); q.lineCap = 'round'; for (const [e, n] of [['#141224', 5], ['#ffffff', 2.5]]) { q.strokeStyle = e; q.lineWidth = n; q.beginPath(); q.moveTo(X(s.x), Y(s.y)); q.lineTo(X(a), Y(c)); q.stroke() } if (!putt) { q.strokeStyle = '#ffd23e'; q.lineWidth = 2.5; q.beginPath(); q.arc(X(a), Y(c), 5, 0, 7); q.stroke() } }
  for (const o of others) orb(q, X(o.bx ?? o.x), Y(o.by ?? o.y), 3, o.c); orb(q, X(s.x), Y(s.y), 3.5); q.restore();
}
// the dial: power goes round it, and the green part is where to let go
// the dial itself, which basketball uses too. lo, hi: the green part, from 0 to 1. near: how much amber on each side of it. p: where the needle is, 0 for none
function dialAt(q, x, y, r, lo, hi, near, p) {
  const at = p => Math.PI * (.75 + p * 1.5), arc = (a, b, c, w) => { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.arc(x, y, r, at(a), at(b)); q.stroke() }, mid = (lo + hi) / 2; q.save(); q.lineCap = 'butt'; arc(-.02, 1.02, '#141224', 24); arc(0, 1, '#3a4a70', 16);
  lo = clamp(lo, 0, 1); hi = clamp(hi, 0, 1); arc(clamp(lo - near, 0, 1), clamp(hi + near, 0, 1), '#ffb02e', 16); arc(lo, hi, '#4fd04a', 16); arc(clamp(mid - .008, 0, 1), clamp(mid + .008, 0, 1), '#e9ffe4', 16);
  if (p) { const a = at(p); if (p > .02) { q.globalAlpha = .45; arc(0, p, '#ffffff', 6); q.globalAlpha = 1 } for (const [c, w] of [['#141224', 9], ['#ffffff', 5]]) { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.moveTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13)); q.lineTo(x + Math.cos(a) * (r + 13), y + Math.sin(a) * (r + 13)); q.stroke() } }
  q.restore();
}
function gauge(q, s, x, y, r, words) {
  dialAt(q, x, y, r, s.need - s.band, s.need + s.band, .07, s.st === 'power' ? s.p : s.st === 'swing' ? s.pow : 0);
  const putt = s.club === PUTT; words(putt && s.tap ? 'Tap in' : CLUBS[s.club].n, x, y - 4, 17, '#ffd23e'); words(putt ? Math.round(s.D / YD * 3) + ' ft' : Math.round(s.D / YD) + ' yd', x, y + 15, 17, '#fff3d6');
}
return { mapArt, turf, wood, clubhouse, golfer, act, draw, chart, gauge, bot, LEVELS, bends, rolled, together, catchUp, holed, AWAY, WIND, dialAt, WORLDS, WILD, world, wild, HOLES, hole, course, PAR, LEAST, YD, W, CLUBS, PUTT, LIE, CLIMB, CUP, climb, start, step, club, plan, target, toPin, pay, prize, total, over, vs, name, ground, off, oval, hash, OVER };
})();
if (typeof module !== 'undefined') module.exports = Golf;
