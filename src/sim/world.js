import { PROPS } from '../config.js';
import { createGrid } from './collision.js';

const SIDES = {
  north: { axis: 'z', sign: -1 }, south: { axis: 'z', sign: 1 },
  west: { axis: 'x', sign: -1 }, east: { axis: 'x', sign: 1 },
};

const box = (x, z, w, d, top, ramp = null) => ({
  round: false, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top, ramp,
});
const circle = (x, z, r, top) => ({ round: true, x, z, r, top, x0: x - r, x1: x + r, z0: z - r, z1: z + r, ramp: null });

/** Turns the city data into world positions, solid shapes and roads. */
export function buildWorld(city) {
  const pitch = city.blockSize + city.roadWidth;
  const halfX = (city.cols * pitch + city.roadWidth) / 2;
  const halfZ = (city.rows * pitch + city.roadWidth) / 2;
  const roadsX = Array.from({ length: city.cols + 1 }, (_, i) => -halfX + city.roadWidth / 2 + i * pitch);
  const roadsZ = Array.from({ length: city.rows + 1 }, (_, i) => -halfZ + city.roadWidth / 2 + i * pitch);

  const solids = [];
  const props = [];
  const blocks = city.blocks.map((block) => {
    const x = roadsX[block.col] + pitch / 2;
    const z = roadsZ[block.row] + pitch / 2;

    for (const b of block.buildings ?? []) solids.push(box(x + b.x, z + b.z, b.w, b.d, b.h));
    for (const r of block.ramps ?? []) {
      const { axis, sign } = SIDES[r.up];
      const alongX = axis === 'x';
      solids.push(box(x + r.x, z + r.z, alongX ? r.length : r.w, alongX ? r.w : r.length, r.h, { axis, sign }));
    }
    for (const t of block.trees ?? []) solids.push(circle(x + t.x, z + t.z, 0.45 * t.size, 6));
    for (const c of block.parkedCars ?? []) {
      const sideways = Math.abs(Math.sin(c.turn)) > 0.5;
      solids.push(box(x + c.x, z + c.z, sideways ? 4.3 : 1.9, sideways ? 1.9 : 4.3, 1.3));
    }
    if (block.fountain) solids.push(circle(x + block.fountain.x, z + block.fountain.z, block.fountain.r, 1.1));

    const place = (p) => props.push({ type: p.type, x: x + p.x, z: z + p.z, turn: p.turn ?? 0, level: p.level ?? 0 });
    block.props?.forEach(place);
    const edge = city.blockSize / 2 - 1.2;
    for (const o of city.lampOffsets) {
      place({ type: 'lamp', x: o, z: -edge, turn: Math.PI });
      place({ type: 'lamp', x: o, z: edge });
      place({ type: 'lamp', x: -edge, z: o, turn: -Math.PI / 2 });
      place({ type: 'lamp', x: edge, z: o, turn: Math.PI / 2 });
    }
    return { ...block, x, z };
  });

  // The railing at the edge of the city.
  const limitX = halfX + city.verge;
  const limitZ = halfZ + city.verge;
  const THICK = 6;
  for (const s of [-1, 1]) {
    solids.push(box(s * (limitX + THICK / 2), 0, THICK, 2 * limitZ + 2 * THICK, 100));
    solids.push(box(0, s * (limitZ + THICK / 2), 2 * limitX + 2 * THICK, THICK, 100));
  }

  return {
    city, blocks, solids, props, roadsX, roadsZ, halfX, halfZ, limitX, limitZ,
    spawn: city.spawn,
    grid: createGrid(solids, limitX + THICK, limitZ + THICK),
  };
}

/** The closest point on a road, with a heading along that road. Writes to `out`. */
export function nearestRoad(world, x, z, heading, out) {
  const closest = (roads, v) => roads.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  const rx = closest(world.roadsX, x);
  const rz = closest(world.roadsZ, z);
  const limit = (v, half) => Math.max(-half + 10, Math.min(half - 10, v));
  if (Math.abs(rx - x) <= Math.abs(rz - z)) {
    out.x = rx;
    out.z = limit(z, world.halfZ);
    out.heading = Math.cos(heading) >= 0 ? 0 : Math.PI;
  } else {
    out.x = limit(x, world.halfX);
    out.z = rz;
    out.heading = Math.sin(heading) >= 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  return out;
}

export const propHeight = (type) => PROPS[type].h;
