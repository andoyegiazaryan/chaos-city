// Solid shapes are upright boxes and circles with a flat or sloped top, found through a grid.
const CELL = 10;

export function createGrid(solids, limitX, limitZ) {
  const cols = Math.ceil((2 * limitX) / CELL) + 1;
  const rows = Math.ceil((2 * limitZ) / CELL) + 1;
  const cells = Array.from({ length: cols * rows }, () => []);
  const grid = { cols, rows, limitX, limitZ, cells };
  // One extra metre, so that a small circle needs to look at its own cell only.
  const REACH = 1.2;
  for (const s of solids) {
    const c0 = column(grid, s.x0 - REACH);
    const c1 = column(grid, s.x1 + REACH);
    const r0 = row(grid, s.z0 - REACH);
    const r1 = row(grid, s.z1 + REACH);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) cells[r * cols + c].push(s);
  }
  return grid;
}

const limit = (v, max) => (v < 0 ? 0 : v > max ? max : v);
const column = (g, x) => limit(Math.floor((x + g.limitX) / CELL), g.cols - 1);
const row = (g, z) => limit(Math.floor((z + g.limitZ) / CELL), g.rows - 1);

export const solidsNear = (grid, x, z) => grid.cells[row(grid, z) * grid.cols + column(grid, x)];

/** Height of the top of a solid at a point inside it. */
export function topAt(solid, x, z) {
  if (!solid.ramp) return solid.top;
  const alongX = solid.ramp.axis === 'x';
  const t = alongX ? (x - solid.x0) / (solid.x1 - solid.x0) : (z - solid.z0) / (solid.z1 - solid.z0);
  return solid.top * (solid.ramp.sign > 0 ? t : 1 - t);
}

const contains = (s, x, z) => (s.round
  ? (x - s.x) ** 2 + (z - s.z) ** 2 <= s.r * s.r
  : x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1);

/** The highest ground at a point that something at height y can stand on. */
export function groundAt(grid, x, z, y) {
  let height = 0;
  const near = solidsNear(grid, x, z);
  for (let i = 0; i < near.length; i++) {
    if (!contains(near[i], x, z)) continue;
    const top = topAt(near[i], x, z);
    if (top <= y && top > height) height = top;
  }
  return height;
}

export function insideSolid(grid, x, z, y) {
  const near = solidsNear(grid, x, z);
  for (let i = 0; i < near.length; i++) {
    if (contains(near[i], x, z) && topAt(near[i], x, z) > y) return true;
  }
  return false;
}

/** Result of the last pushOut call. Reused, so that no objects are made during play. */
export const contact = { nx: 0, nz: 0, depth: 0 };

/** Finds the deepest solid that a circle is in. Anything lower than y does not count. */
export function pushOut(grid, x, z, r, y) {
  contact.depth = 0;
  const near = solidsNear(grid, x, z);
  for (let i = 0; i < near.length; i++) {
    const s = near[i];
    let nx;
    let nz;
    let depth;
    let px;
    let pz;
    if (s.round) {
      nx = x - s.x;
      nz = z - s.z;
      const d = Math.hypot(nx, nz);
      depth = r + s.r - d;
      if (depth <= contact.depth) continue;
      if (d > 1e-6) { nx /= d; nz /= d; } else { nx = 1; nz = 0; }
      px = s.x;
      pz = s.z;
    } else {
      px = x < s.x0 ? s.x0 : x > s.x1 ? s.x1 : x;
      pz = z < s.z0 ? s.z0 : z > s.z1 ? s.z1 : z;
      nx = x - px;
      nz = z - pz;
      const d = Math.hypot(nx, nz);
      if (d > 1e-6) {
        depth = r - d;
        nx /= d;
        nz /= d;
      } else {
        const west = x - s.x0;
        const east = s.x1 - x;
        const north = z - s.z0;
        const south = s.z1 - z;
        const least = Math.min(west, east, north, south);
        nx = least === west ? -1 : least === east ? 1 : 0;
        nz = nx ? 0 : least === north ? -1 : 1;
        depth = least + r;
      }
    }
    if (depth <= contact.depth || topAt(s, px, pz) <= y) continue;
    contact.depth = depth;
    contact.nx = nx;
    contact.nz = nz;
  }
  return contact.depth > 0;
}
