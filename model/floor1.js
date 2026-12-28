// First floor structure: the shell's walls, trim and stairs, the garage and entry doors from inside, labels.
import { M, block, int1 } from './core.js';
import { F1, F1TOP, label } from './interior-parts.js';
import { ENTRY_X, GARAGE_FLOOR } from './exterior.js';
import { addShell } from './shell.js';

addShell('int1', int1, { tread: M.wood, concrete: M.porch });            // the stairs are the same oak as the floors

// flush oak thresholds, 3/8" high and 5.3" deep
[[26.28, 26.72, 19.0, 21.8], [23.4, 25.6, 29.38, 29.82]].forEach(([x0, x1, z0, z1], i) => block('f1_threshold_' + i, M.wood, x0, x1, F1, F1 + 0.031, z0, z1, int1));
// entry door inside face, garage door from inside, steps down to the lowered garage floor
block('f1_entry_door', M.door, ENTRY_X - 1.5, ENTRY_X + 1.5, F1, 9.0, 30.72, 30.795, int1);
block('f1_garage_door_panel', M.garage, 2.6, 18.6, GARAGE_FLOOR, 8.2, 34.68, 34.78, int1);
block('f1_garage_slab', M.porch, 0.4, 20.3, -1.2, GARAGE_FLOOR, 14.7, 35.1, int1);
[1.53, 0.86, 0.19].forEach((y, i) => block('f1_garage_step_' + (i + 1), M.porch, 18.9 - i * 0.9, 20.2, GARAGE_FLOOR, y, 18.4, 21.8, int1));

const L1 = F1 + 6.8;
label(int1, 'family_room', 'Family Room', '20\'6" × 14\'', 9.5, L1, 7.0);
label(int1, 'kitchen', 'Kitchen', '14\' × 14\'', 27.5, L1, 10.6);
label(int1, 'dining_room', 'Dining Room', '12\'4" × 13\'3"', 41.4, L1, 9.0);
label(int1, 'living_room', 'Living Room', '12\'8" × 14\'8"', 41.4, L1, 23.5);
label(int1, 'foyer', 'Foyer', '8\' × 16\'', 28.7, L1, 22.0, 0.75);
label(int1, 'laundry', 'Laundry', '5\'4" × 9\'', 23.4, L1, 21.5, 0.7);
label(int1, 'powder_room', 'Powder Room', '5\'4" × 4\'7"', 23.5, L1, 32.4, 0.7);
label(int1, 'garage', 'Garage', 'Two-car', 10.2, GARAGE_FLOOR + 6.8, 25.0);
export { F1TOP };
