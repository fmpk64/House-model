// First floor structure: floors, walls, openings, wainscot, entry, main stair, room labels.
import { M, block, gablePanel, int1 } from './core.js';
import { F1, F1TOP, F2, casedOpening, floors, label, skin, stair, stairRail, wall } from './interior-parts.js';

/* ---- first floor -------------------------------------------------- */
// base + finished floors (garage slab sits 2' lower, at grade); dark walnut hardwood throughout
// the deck under the first floor; the basement stair comes up through it (x 31.1-34.7, z 14.7-25)
const F1_DECK = [[0, 20.4, 0, 14.5], [20.4, 26.5, 0, 35], [26.5, 31.1, 0, 31], [31.1, 34.7, 0, 14.7], [31.1, 34.7, 25, 31], [34.7, 35.1, 0, 31], [35.1, 47.7, 2, 31]];
F1_DECK.forEach(([x0, x1, z0, z1], i) =>
  block('f1_base_' + (i + 1), M.concrete, x0, x1, 1.3, F1 - 0.1, z0, z1, int1));
block('f1_garage_slab', M.concrete, 0, 20.4, -7, 0.2, 14.5, 35, int1);
floors(int1, 'f1_floor_wood', [
  [0, 20.4, 0, 14.5],        // family room
  [20.4, 35.1, 0, 12.5],     // kitchen
  [20.4, 26.5, 12.5, 17.6],  // refrigerator wall + closet
  [20.4, 26.5, 27, 29.6],    // coat closet + vestibule
  [26.5, 31.1, 12.5, 31],    // foyer + stair hall (open over the basement stair)
  [31.1, 34.7, 12.5, 14.7], [31.1, 34.7, 25, 31], [34.7, 35.1, 12.5, 31],
  [35.1, 47.7, 2, 31],       // dining + living
], M.wood, F1);
floors(int1, 'f1_floor_tile', [[20.4, 26.5, 17.6, 27], [20.4, 26.5, 29.6, 35]], M.floorTile, F1); // laundry, powder

const W1 = (n, axis, c0, c1, s0, s1, holes, opt) => wall(int1, 'f1_wall_' + n, axis, c0, c1, s0, s1, opt && opt.y0 !== undefined ? opt.y0 : F1, F1TOP, holes, opt);
const HOUSE_IN = (side) => ({ base: [{ y: F1, side }] });
// outside walls, inside face, with the shell's windows and doors
W1('rear', 'x', 0, 0.45, 0, 34.7, [[4.4, 10.0, 4.2, 9.0, true], [16.5, 22.5, F1, 9.2], [28.6, 31.0, 5.8, 9.0, true]], HOUSE_IN(1));   // French doors: their leaves hang in the outer face
W1('dining_rear', 'x', 2, 2.45, 35.1, 47.7, [[38.8, 43.8, 4.4, 9.0, true]], HOUSE_IN(1));
W1('east', 'z', 47.25, 47.7, 2.45, 31, [], HOUSE_IN(-1));
W1('front_living', 'x', 30.55, 31, 26.5, 47.25, [[27.25, 32.75, F1, 9.0, 'raw'], [38.3, 43.7, 4.4, 9.0, true]], HOUSE_IN(-1));
W1('front_garage', 'x', 34.55, 35, 0, 26.5, [[2.6, 18.6, 0.2, 8.2, 'raw'], [22.15, 24.45, 6.0, 9.0, true]], { y0: 0.2, base: [] });
W1('powder_porch', 'z', 26.05, 26.5, 29.6, 34.55, [], HOUSE_IN(-1));
W1('west_family', 'z', 0, 0.45, 0.45, 14.3, [], HOUSE_IN(1));
W1('west_garage', 'z', 0, 0.45, 14.3, 34.55, [], { y0: 0.2, base: [] });
// partitions
W1('kitchen_dining', 'z', 34.7, 35.1, 0.45, 11.1, []);
W1('garage_rear', 'x', 14.3, 14.7, 0.45, 26.3, [], { y0: 0.2, base: [{ y: F1, side: -1 }] });
W1('garage_side', 'z', 20.2, 20.6, 14.7, 34.55, [[18.8, 21.4, F1, 9.0]], { y0: 0.2, base: [{ y: F1, side: 1 }] });
W1('family_closet_front', 'x', 11.6, 12.0, 14.0, 20.2, [[15.4, 19.2, F1, 9.0, 'closet']]);
W1('family_closet_side', 'z', 14.0, 14.4, 12.0, 14.3, []);
W1('closet_laundry', 'x', 17.4, 17.8, 20.6, 26.3, [[21.6, 25.4, F1, 9.0, 'closet']]);
W1('laundry_foyer', 'z', 26.3, 26.7, 14.7, 27.2, [[19.0, 21.8, F1, 9.0]]);
W1('laundry_front', 'x', 26.8, 27.2, 20.6, 26.3, []);
W1('coat_closet', 'z', 22.6, 23.0, 27.2, 29.4, [[27.6, 29.2, F1, 9.0, 'closet']]);
W1('powder_rear', 'x', 29.4, 29.8, 20.6, 26.05, [[23.4, 25.6, F1, 9.0]]);
W1('stair_hall', 'z', 30.7, 31.1, 14.6, 19.3, []);     // under the upstairs hall
W1('stair_living', 'z', 34.7, 35.1, 14.6, 22.0, []);
W1('living_dining_w', 'x', 16.2, 16.6, 35.1, 36.9, []);
W1('living_dining_e', 'x', 16.2, 16.6, 45.9, 47.25, []);
W1('foyer_stub', 'z', 34.7, 35.1, 29.3, 30.55, []);
// cased openings: living/dining, foyer/living (at the foot of the stair), dining/back hall
casedOpening(int1, 'f1_opening_living_dining', 'x', 16.2, 16.6, 36.9, 45.9, F1, 9.4, F1TOP);
casedOpening(int1, 'f1_opening_foyer_living', 'z', 34.7, 35.1, 22.0, 29.3, F1, 9.4, F1TOP);
casedOpening(int1, 'f1_opening_dining_hall', 'z', 34.7, 35.1, 11.1, 14.6, F1, 9.0, F1TOP);

// picture-frame wainscot: dining room (chair rail at the window stools) and the foyer
const WS = 3.2;
skin(int1, 'f1_wainscot_dining_rear', M.wainscot, WS, 'x', 2.45, 1, 35.1, 47.25, F1, 4.4);
skin(int1, 'f1_wainscot_dining_east', M.wainscot, WS, 'z', 47.25, -1, 2.45, 16.2, F1, 4.4);
skin(int1, 'f1_wainscot_dining_west', M.wainscot, WS, 'z', 35.1, 1, 2.45, 11.1, F1, 4.4);
skin(int1, 'f1_wainscot_dining_front_w', M.wainscot, WS, 'x', 16.2, -1, 35.1, 36.9, F1, 4.4);
skin(int1, 'f1_wainscot_dining_front_e', M.wainscot, WS, 'x', 16.2, -1, 45.9, 47.25, F1, 4.4);
skin(int1, 'f1_wainscot_foyer_1', M.wainscot, WS, 'z', 26.7, 1, 14.7, 18.65, F1, 5.2);
skin(int1, 'f1_wainscot_foyer_2', M.wainscot, WS, 'z', 26.7, 1, 22.15, 27.2, F1, 5.2);
skin(int1, 'f1_wainscot_foyer_3', M.wainscot, WS, 'x', 30.55, -1, 26.5, 26.9, F1, 5.2);
// powder room beadboard
const BB = 1.0, BBTOP = F1 + 3.6;
skin(int1, 'f1_beadboard_powder_rear_w', M.beadboard, BB, 'x', 29.8, 1, 20.6, 23.05, F1, BBTOP);
skin(int1, 'f1_beadboard_powder_rear_e', M.beadboard, BB, 'x', 29.8, 1, 25.95, 26.05, F1, BBTOP);
skin(int1, 'f1_beadboard_powder_east', M.beadboard, BB, 'z', 26.05, -1, 29.8, 34.55, F1, BBTOP);
skin(int1, 'f1_beadboard_powder_front', M.beadboard, BB, 'x', 34.55, -1, 20.6, 26.05, F1, BBTOP);
skin(int1, 'f1_beadboard_powder_west', M.beadboard, BB, 'z', 20.6, 1, 29.8, 34.55, F1, BBTOP);

// entry door (teal both sides) + sidelights, garage door from inside
block('f1_entry_door', M.door, 28.5, 31.5, F1, 9.0, 30.7, 30.85, int1);
block('f1_entry_sidelight_w', M.sidelight, 27.25, 28.5, F1, 9.0, 30.75, 30.8, int1);
block('f1_entry_sidelight_e', M.sidelight, 31.5, 32.75, F1, 9.0, 30.75, 30.8, int1);
block('f1_entry_casing_w', M.itrim, 26.85, 27.25, F1, 9.0, 30.48, 31.0, int1);
block('f1_entry_casing_e', M.itrim, 32.75, 33.15, F1, 9.0, 30.48, 31.0, int1);
block('f1_entry_casing_head', M.itrim, 26.85, 33.15, 9.0, 9.45, 30.48, 31.0, int1);
block('f1_garage_door_panel', M.garage, 2.6, 18.6, 0.2, 8.2, 34.6, 34.8, int1);
block('f1_garage_step_1', M.concrete, 18.6, 20.2, 0.2, 1.55, 18.8, 21.4, int1);
block('f1_garage_step_2', M.concrete, 17.6, 18.6, 0.2, 0.9, 18.8, 21.4, int1);


// main stair: rises north from the foyer, open balusters on the hall side,
// short rail + newel on the living-room side at the bottom
// The basement stair runs under it, so its steps are 1.2' slabs with the stairwell below, closed
// off by walls that follow the stair's underside, and a door at its head facing the kitchen hall.
const MS_THICK = 1.2;
stair(int1, 'f1_stair', 31.1, 34.7, 25, 14.6, F1, F2, 14, MS_THICK);
{
  const run = (25 - 14.6) / 14, rise = (F2 - F1) / 14;
  const under = (z) => Math.max(F1, F1 + rise - MS_THICK + (25 - z) / run * rise);   // through the steps' lower corners
  const side = (n, plane, z0, z1) => gablePanel('f1_wall_' + n, 'x', plane, -1,
    [[z0, F1], [z1, F1], [z1, under(z1)], [z0, under(z0)]], M.paint, 0.4, int1);
  side('under_stair_w', 30.72, 19.3, 25);
  side('under_stair_e', 34.72, 22.0, 25);
}
W1('basement_head', 'x', 14.2, 14.6, 30.7, 35.1, [[31.5, 34.3, F1, 9.0]]);
stairRail(int1, 'f1_stair_rail_w', 31.25, 25, 14.6, F1, F2, 14, 0, 7);
stairRail(int1, 'f1_stair_rail_e', 34.55, 25, 14.6, F1, F2, 14, 0, 3);

const L1 = F1 + 6.8;
label(int1, 'family_room', 'Family Room', '20\'6" × 14\'', 9.5, L1, 7.0);
label(int1, 'kitchen', 'Kitchen', '14\' × 14\'', 27.5, L1, 10.6);
label(int1, 'dining_room', 'Dining Room', '12\'4" × 13\'3"', 41.4, L1, 9.0);
label(int1, 'living_room', 'Living Room', '12\'8" × 14\'8"', 41.4, L1, 23.5);
label(int1, 'foyer', 'Foyer', '8\' × 16\'', 28.7, L1, 22.0, 0.75);
label(int1, 'laundry', 'Laundry', '5\'4" × 9\'', 23.4, L1, 21.5, 0.7);
label(int1, 'powder_room', 'Powder Room', '5\'4" × 4\'7"', 23.5, L1, 32.4, 0.7);
label(int1, 'garage', 'Garage', 'Two-car', 10.2, 0.2 + 6.8, 25.0);

