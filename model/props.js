// Yard props: the shed.
import { CONCRETE_TILE } from './textures.js';
import { LOT, M, block, gablePanel, grade } from './core.js';
import { gableRoof } from './exterior-parts.js';
import { S, drapeRect, site } from './site.js';

/* ---- shed: 10' (E-W) x 8' (N-S), 2' in from the west and rear lot lines; doors face south,
 * sided like the house (beige vinyl, white corner boards and trim) ------------------------- */
{
  const x0 = LOT.x0 + 2, x1 = x0 + 10, z0 = LOT.z0 + 2, z1 = z0 + 8;
  const by = grade((x0 + x1) / 2, (z0 + z1) / 2) + 0.45, wy = by + 7.0, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
  block('site_shed_blocks', M.concrete, x0 + 0.3, x1 - 0.3, by - 1.0, by, z0 + 0.3, z1 - 0.3, site);
  block('site_shed_walls', M.siding, x0, x1, by, wy, z0, z1, site);
  gableRoof('site_shed_roof', {
    parent: site, axis: 'x', uL: z0, yL: wy, uH: z1, yH: wy, pitchL: 6 / 12, oh: 0.6,
    range: [x0 - 0.5, x1 + 0.5], rakes: { L: [true, true], H: [true, true] },
  });
  gablePanel('site_shed_gable_w', 'x', x0, -1, [[z0, wy], [zc, wy + 2.0], [z1, wy]], M.siding, 0.3, site);
  gablePanel('site_shed_gable_e', 'x', x1, 1, [[z0, wy], [zc, wy + 2.0], [z1, wy]], M.siding, 0.3, site);
  [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, z], i) =>
    block(`site_shed_corner_${i}`, M.trim, x - 0.22, x + 0.22, by, wy, z - 0.22, z + 0.22, site));
  block('site_shed_door_l', M.leafL, xc - 1.8, xc, by + 0.1, by + 6.3, z1 + 0.02, z1 + 0.12, site);
  block('site_shed_door_r', M.leafR, xc, xc + 1.8, by + 0.1, by + 6.3, z1 + 0.02, z1 + 0.12, site);
  block('site_shed_door_head', M.trim, xc - 2.15, xc + 2.15, by + 6.3, by + 6.75, z1 + 0.01, z1 + 0.16, site);
  block('site_shed_door_jamb_w', M.trim, xc - 2.15, xc - 1.8, by, by + 6.3, z1 + 0.01, z1 + 0.16, site);
  block('site_shed_door_jamb_e', M.trim, xc + 1.8, xc + 2.15, by, by + 6.3, z1 + 0.01, z1 + 0.16, site);
  drapeRect('site_shed_pad', S.slab, CONCRETE_TILE, x0 + 1, x1 - 1, z1, z1 + 2.5, 0.1, 0.4);
}

