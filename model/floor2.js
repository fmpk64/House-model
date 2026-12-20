// Second floor structure: floors, walls, railings, room labels.
import { M, PLATE1, int2 } from './core.js';
import { F2, F2TOP, floors, label, railing, wall } from './interior-parts.js';

/* ---- second floor ------------------------------------------------- */
// floor deck, minus the stair opening and the two-storey space over the foyer.
// Hardwood in the bedrooms and hall, grey plank tile in the baths.
floors(int2, 'f2_floor_wood', [
  [15, 26, 0, 15.1],          // bedroom (rear, middle) + closet
  [34.6, 47.7, 0, 11.9],      // bedroom (rear, east)
  [41, 47.7, 11.9, 14.2],     // its closet
  [41, 47.7, 14.2, 16.5],     // front bedroom closet
  [34.9, 47.7, 16.5, 29],     // bedroom (front, east)
  [12.2, 26, 15.1, 29],       // master bedroom
  [15, 26, 29, 32.4],         // master bedroom bay
  [5.4, 12.2, 15.1, 22.3],    // walk-in closet
  [26, 34.6, 11.2, 14.6],     // hall
  [34.6, 38.5, 11.9, 14.6],
  [38.5, 41, 11.9, 16.5],     // linen
  [26, 30.9, 14.6, 19.3],     // landing beside the stair
  [34.9, 38.5, 14.6, 16.5],
], M.wood, F2, PLATE1);
floors(int2, 'f2_floor_tile', [
  [26, 34.6, 0, 11.2],        // hall bath + vanity
  [0, 5.4, 15.1, 22.3],       // master bath: toilet room + vanity
  [0, 12.2, 22.3, 29],        // master bath: tub + shower
], M.plankTile, F2, PLATE1);

const W2 = (n, axis, c0, c1, s0, s1, holes, opt) => wall(int2, 'f2_wall_' + n, axis, c0, c1, s0, s1, F2, F2TOP, holes, opt);
const G2 = (a, b, lo, hi) => [a, b, lo, hi, true];
const D2 = (a, b) => [a, b, F2, 18.0];
const C2 = (a, b) => [a, b, F2, 18.0, 'closet'];
const IN2 = (side) => ({ base: [{ y: F2, side }] });
// outside walls
W2('rear', 'x', 0, 0.45, 15, 47.7, [G2(18.9, 24.1, 13.5, 18.1), G2(30.15, 31.85, 15.5, 18.1), G2(39.5, 44.5, 13.5, 18.1)], IN2(1));
W2('rear_west', 'z', 15, 15.45, 0.45, 15.1, [], IN2(1));
W2('master_rear', 'x', 15.1, 15.55, 0, 26.0, []);
W2('west', 'z', 0, 0.45, 15.55, 29, [G2(16.1, 17.9, 15.7, 18.1)], IN2(1));
W2('front_master_bath', 'x', 28.55, 29, 0, 15.45, [G2(7.6, 10.2, 13.7, 18.1)], IN2(-1));
W2('bay_west', 'z', 15, 15.45, 29, 32.4, [], IN2(1));
W2('bay_front', 'x', 31.95, 32.4, 15.45, 26.0, [G2(17.9, 23.1, 13.5, 18.1)], IN2(-1));
W2('hall_front', 'x', 30.55, 31, 26.45, 33.6, [G2(27.5, 31.7, 13.5, 18.1)], IN2(-1));
W2('hall_front_east', 'z', 33.15, 33.6, 28.55, 30.55, [], IN2(-1));
W2('front_bedroom', 'x', 28.55, 29, 33.15, 47.7, [G2(38.0, 43.2, 13.5, 18.1)], IN2(-1));
W2('east', 'z', 47.25, 47.7, 0.45, 28.55, [G2(19.25, 21.75, 14.1, 18.1)], IN2(-1));
// partitions
W2('master_hall', 'z', 26.0, 26.45, 0.45, 31.0, [D2(12.6, 14.9), D2(16.8, 19.2)]);
// the master bay's east side: master side of x 26 only (the hall bay's front is at z 31)
W2('bay_east', 'z', 25.55, 26.0, 31.0, 31.95, []);
W2('bedroom_closet', 'x', 12.4, 12.8, 15.45, 23.8, [C2(17.0, 21.6)]);
W2('bedroom_closet_end', 'z', 23.6, 24.0, 12.8, 15.1, []);
W2('bath_bedroom', 'z', 34.6, 35.0, 0.45, 12.1, []);
W2('bath_split', 'x', 5.4, 5.8, 26.45, 28.6, []);
W2('linen_rear', 'x', 5.4, 5.8, 32.1, 34.6, []);
W2('linen_bath', 'z', 31.9, 32.3, 5.8, 11.0, [C2(7.6, 9.6)]);
W2('bath_hall', 'x', 11.0, 11.4, 26.45, 34.6, [D2(28.6, 31.0)]);
W2('rear_bedroom_front', 'x', 11.7, 12.1, 35.0, 47.25, [D2(35.4, 37.8), C2(42.3, 46.2)]);
W2('closets_split', 'x', 14.0, 14.4, 38.5, 47.25, []);
W2('linen_hall', 'z', 38.3, 38.7, 12.1, 16.3, [C2(13.0, 15.3)]);
W2('linen_side', 'z', 40.8, 41.2, 12.1, 16.3, []);
W2('front_bedroom_rear', 'x', 16.3, 16.7, 34.9, 47.25, [D2(35.4, 37.9), C2(42.3, 46.2)]);
W2('front_bedroom_stair', 'z', 34.9, 35.35, 16.7, 28.55, []);
W2('master_closet_bath', 'z', 12.0, 12.4, 15.55, 28.55, [D2(17.8, 20.2), D2(23.5, 26.0)]);
W2('closet_bath', 'x', 22.1, 22.5, 5.4, 12.0, []);
W2('closet_vanity', 'z', 5.2, 5.6, 15.55, 22.1, []);
W2('toilet_room', 'x', 18.0, 18.4, 0.45, 5.2, [D2(2.4, 4.6)]);
W2('shower_side', 'z', 4.6, 5.0, 25.4, 28.55, []);

// balustrades around the stair opening and the balcony over the foyer
railing(int2, 'f2_rail_balcony', 'x', 19.3, 26.45, 30.9, F2);
railing(int2, 'f2_rail_stair_w', 'z', 30.9, 14.6, 19.3, F2);
railing(int2, 'f2_rail_stair_e', 'z', 34.9, 14.6, 16.3, F2);


const L2 = F2 + 6.8;
label(int2, 'master_bedroom', 'Master Bedroom', '14\' × 17\'', 19.5, L2, 22.5);
label(int2, 'master_bath', 'Master Bath', '11\'7" × 10\'6"', 8.0, L2, 24.0, 0.85);
label(int2, 'walk_in_closet', 'Walk-in Closet', '6\' × 7\'', 8.8, L2, 18.8, 0.7);
label(int2, 'bedroom_rear', 'Bedroom', '11\'5" × 14\'', 20.5, L2, 6.5);
label(int2, 'hall_bath', 'Bath', '8\' × 5\'', 29.5, L2, 3.0, 0.7);
label(int2, 'bedroom_rear_east', 'Bedroom', '12\'3" × 11\'4"', 41.2, L2, 6.0);
label(int2, 'bedroom_front_east', 'Bedroom', '12\'4" × 12\'', 41.2, L2, 23.0);
label(int2, 'open_to_below', 'Open to foyer', '', 29.5, L2, 26.0, 0.75);
