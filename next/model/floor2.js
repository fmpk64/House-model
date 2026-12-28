// Second floor structure: the shell's walls, trim and railings, room labels.
import { M, block, int2 } from './core.js';
import { F2, label } from './interior-parts.js';
import { addShell } from './shell.js';

addShell('int2', int2, { tread: M.wood });
[[29.4, 31.9, 10.98, 11.42], [11.98, 12.42, 22.6, 25.1]].forEach(([x0, x1, z0, z1], i) => block('f2_threshold_' + i, M.wood, x0, x1, F2, F2 + 0.031, z0, z1, int2));

const L2 = F2 + 6.8;
label(int2, 'master_bedroom', 'Master Bedroom', '14\' × 17\'', 19.5, L2, 22.5);
label(int2, 'master_bath', 'Master Bath', '11\'7" × 10\'6"', 8.0, L2, 24.0, 0.85);
label(int2, 'walk_in_closet', 'Walk-in Closet', '6\' × 7\'', 8.8, L2, 18.8, 0.7);
label(int2, 'bedroom_rear', 'Bedroom', '11\'5" × 14\'', 20.5, L2, 6.5);
label(int2, 'hall_bath', 'Bath', '8\' × 5\'', 29.5, L2, 3.0, 0.7);
label(int2, 'bedroom_rear_east', 'Bedroom', '12\'3" × 11\'4"', 41.2, L2, 6.0);
label(int2, 'bedroom_front_east', 'Bedroom', '12\'4" × 12\'', 41.2, L2, 23.0);
label(int2, 'open_to_below', 'Open to foyer', '', 29.5, L2, 26.0, 0.75);
