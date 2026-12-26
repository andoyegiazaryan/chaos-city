import {
  AdditiveBlending, CircleGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, SphereGeometry,
} from 'three';
import { Builder, move, repeatable } from './builder.js';
import { addBuilding } from './buildings.js';
import { addParkedCar } from './car-model.js';

const ROAD = '#4a4366';
const LINE = '#f3e6d8';
const YELLOW = '#ffc23d';
const WALK = '#b7a3b8';
const CURB = '#e0cfd6';
const GROUND = { plaza: '#7d6b94', grass: '#5fa04e', asphalt: '#564e74', paving: '#d9a77c' };
const SAND = '#f2c98c';

export function createCity(world) {
  const group = new Group();
  const solidMaterial = new MeshLambertMaterial({ vertexColors: true });
  const glowMaterial = new MeshBasicMaterial({ vertexColors: true });

  const ground = new Mesh(buildGround(world), solidMaterial);
  ground.receiveShadow = true;
  group.add(ground);

  world.blocks.forEach((block, i) => {
    const solid = new Builder().at(block.x, block.z);
    const glow = new Builder().at(block.x, block.z);
    const dice = repeatable(1000 + i * 77);
    for (const b of block.buildings ?? []) addBuilding(solid, glow, b, dice);
    for (const r of block.ramps ?? []) addRamp(solid, glow, r);
    for (const t of block.trees ?? []) addTree(solid, t);
    for (const c of block.parkedCars ?? []) addParkedCar(solid, glow, c.x, c.z, c.turn, c.color);
    if (block.fountain) addFountain(solid, glow, block.fountain);
    if (block.lights) addLightChains(solid, glow, block.lights, dice);
    const mesh = new Mesh(solid.build(), solidMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (glow.positions.length) group.add(new Mesh(glow.build(), glowMaterial));
  });

  const far = new Mesh(buildFar(world), solidMaterial);
  group.add(far);
  group.add(neonPools(world));

  group.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  return group;
}

function buildGround(world) {
  const g = new Builder();
  const { city, halfX, halfZ, limitX, limitZ, roadsX, roadsZ } = world;
  const { roadWidth, blockSize, sidewalk, edges } = city;

  // Around the city: a promenade, and behind it sand or grass.
  const outer = (side) => (edges[side] === 'sea' ? SAND : '#7a9a56');
  const w = 2 * limitX;
  const verge = city.verge;
  g.floor(0, -limitZ + verge / 2, w, verge, 0, WALK);
  g.floor(0, limitZ - verge / 2, w, verge, 0, WALK);
  g.floor(-limitX + verge / 2, 0, verge, 2 * halfZ, 0, WALK);
  g.floor(limitX - verge / 2, 0, verge, 2 * halfZ, 0, WALK);
  const BEACH = 26;
  g.floor(0, -limitZ - 200, 1200, 400, -0.05, outer('north'));
  g.floor(-limitX - 200, 200, 400, 2 * limitZ + 400, -0.05, outer('west'));
  g.floor(BEACH / 2, limitZ + BEACH / 2, w + BEACH, BEACH, -0.05, outer('south'));
  g.floor(limitX + BEACH / 2, 0, BEACH, 2 * limitZ, -0.05, outer('east'));
  rail(g, limitX, limitZ);

  // Roads. The crossings belong to the roads that go north and south.
  for (const x of roadsX) g.floor(x, 0, roadWidth, 2 * halfZ, 0, ROAD);
  for (const z of roadsZ) for (let i = 0; i < roadsX.length - 1; i++) g.floor((roadsX[i] + roadsX[i + 1]) / 2, z, blockSize, roadWidth, 0, ROAD);
  const Y = 0.02;
  const half = roadWidth / 2;
  const between = (roads) => roads.slice(0, -1).map((r, i) => (r + roads[i + 1]) / 2);
  const stripe = (alongX, along, across, length, width, hex) => (alongX ? g.floor(along, across, length, width, Y, hex) : g.floor(across, along, width, length, Y, hex));
  for (const [alongX, roads, middles] of [[false, roadsX, between(roadsZ)], [true, roadsZ, between(roadsX)]]) {
    for (const road of roads) {
      for (const m of middles) {
        for (let i = -8; i <= 8; i++) stripe(alongX, m + i * 5, road, 2.6, 0.28, YELLOW);
        for (const s of [-1, 1]) {
          stripe(alongX, m, road + s * (half - 0.8), blockSize - 14, 0.2, LINE);
          for (let i = -6; i <= 6; i++) stripe(alongX, m + s * (blockSize / 2 - 2.6), road + i * 1.45, 3.2, 0.7, LINE);
        }
      }
    }
  }

  for (const block of world.blocks) {
    g.at(block.x, block.z);
    const size = blockSize;
    const inner = size - sidewalk * 2;
    for (const s of [-1, 1]) {
      g.floor(0, s * (size / 2 - sidewalk / 2), size, sidewalk, 0, WALK);
      g.floor(s * (size / 2 - sidewalk / 2), 0, sidewalk, inner, 0, WALK);
      g.floor(0, s * (size / 2 - 0.2), size, 0.4, Y, CURB);
      g.floor(s * (size / 2 - 0.2), 0, 0.4, size, Y, CURB);
    }
    g.floor(0, 0, inner, inner, 0, GROUND[block.ground]);
    FLOORS[block.kind]?.(g, Y, inner);
  }
  return g.build();
}

const FLOORS = {
  neon(g, y, inner) {
    const c = '#96809f';
    g.floor(0, 0, 14, inner, y, c);
    g.floor(0, 0, inner, 14, y, c);
    for (let i = -5; i <= 5; i++) {
      if (Math.abs(i) < 1) continue;
      g.floor(0, i * 8, 14, 0.25, y + 0.01, '#6d5a86');
      g.floor(i * 8, 0, 0.25, 14, y + 0.01, '#6d5a86');
    }
    const star = new CircleGeometry(6, 8);
    star.rotateX(-Math.PI / 2);
    g.add(star, move(0, y + 0.02, 0), '#ff7a9a');
    const middle = new CircleGeometry(3.6, 8);
    middle.rotateX(-Math.PI / 2);
    g.add(middle, move(0, y + 0.03, 0), '#ffd23d');
  },
  park(g, y, inner) {
    const path = '#e8c79a';
    g.floor(0, 0, 9, inner, y, path);
    g.floor(0, 0, inner, 9, y, path);
    const ring = new CircleGeometry(12, 20);
    ring.rotateX(-Math.PI / 2);
    g.add(ring, move(0, y + 0.01, 0), path);
    const dice = repeatable(5);
    for (let i = 0; i < 46; i++) {
      const x = (dice() - 0.5) * 84;
      const z = (dice() - 0.5) * 84;
      if (Math.abs(x) < 7 || Math.abs(z) < 7) continue;
      const patch = new CircleGeometry(1 + dice() * 2.6, 6);
      patch.rotateX(-Math.PI / 2);
      g.add(patch, move(x, y + 0.02 + i * 0.0004, z), dice() < 0.6 ? '#72b356' : '#4f9148');
    }
  },
  parking(g, y) {
    for (const z of [-36, 36]) for (let i = 0; i < 8; i++) if (Math.abs(i - 3.5) > 1) g.floor(-31.5 + i * 3.1 + (i > 3 ? 40 : 0), z, 0.18, 5.4, y, LINE);
    for (let i = 0; i < 12; i++) g.floor(41, -39 + i * 6, 5.6, 0.18, y, LINE);
    for (const x of [-10, 10]) for (let i = 0; i < 3; i++) arrow(g, x, 24 - i * 24, y, x > 0 ? 1 : -1);
    for (let i = 0; i < 7; i++) g.floor(-22, 33 + i * 1.7, 7 - i * 0.6, 0.5, y, YELLOW);
  },
  market(g, y, inner) {
    for (let i = -7; i <= 7; i++) {
      g.floor(i * 6, 0, 0.14, inner, y, '#c08d66');
      g.floor(0, i * 6, inner, 0.14, y, '#c08d66');
    }
    for (const z of [-26, -9, 9, 26]) g.floor(0, z, 50, 5.4, y + 0.01, '#e7bd94');
  },
};

function arrow(g, x, z, y, way) {
  g.floor(x, z, 0.5, 3.4, y, LINE);
  g.triangle([x - 1.1 * way, y, z - 1.7 * way], [x, y, z - 3.6 * way].map((v) => v), [x + 1.1 * way, y, z - 1.7 * way], [0, 1, 0], { r: 0.9, g: 0.8, b: 0.7 });
  g.triangle([x + 1.1 * way, y, z - 1.7 * way], [x, y, z - 3.6 * way], [x - 1.1 * way, y, z - 1.7 * way], [0, 1, 0], { r: 0.9, g: 0.8, b: 0.7 });
}

function rail(g, limitX, limitZ) {
  const color = '#fff1e2';
  for (const s of [-1, 1]) {
    for (const y of [0.45, 0.95]) {
      g.box(0, y, s * (limitZ + 0.15), 2 * limitX, 0.16, 0.2, color);
      g.box(s * (limitX + 0.15), y, 0, 0.2, 0.16, 2 * limitZ, color);
    }
    for (let x = -limitX; x <= limitX; x += 5.6) g.box(x, 0, s * (limitZ + 0.15), 0.26, 1.2, 0.26, '#ff7a6b');
    for (let z = -limitZ; z <= limitZ; z += 5.6) g.box(s * (limitX + 0.15), 0, z, 0.26, 1.2, 0.26, '#ff7a6b');
  }
}

function addRamp(solid, glow, r) {
  const turn = { north: 0, west: Math.PI / 2, south: Math.PI, east: -Math.PI / 2 }[r.up];
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  // Local: goes up towards -z.
  const p = (x, y, z) => [r.x + x * cos + z * sin, y, r.z - x * sin + z * cos];
  const w = r.w / 2;
  const l = r.length / 2;
  const [base, mark, side] = r.wood ? ['#c98a4e', '#e6b478', '#9a6236'] : ['#ff8a3d', '#fff1dc', '#5a4a86'];
  const height = (z) => (r.h * (l - z)) / (2 * l);
  const bands = r.wood ? 9 : 6;
  for (let i = 0; i < bands; i++) {
    const z1 = l - (i * 2 * l) / bands;
    const z0 = l - ((i + 1) * 2 * l) / bands;
    solid.quad(p(-w, height(z1), z1), p(w, height(z1), z1), p(w, height(z0), z0), p(-w, height(z0), z0), i % 2 ? mark : base);
  }
  solid.quad(p(w, 0, -l), p(-w, 0, -l), p(-w, r.h, -l), p(w, r.h, -l), side);
  const c = p(-w, 0, l); const d = p(-w, 0, -l); const e = p(-w, r.h, -l);
  solid.quad(d, c, c, e, side);
  const f = p(w, 0, l); const h = p(w, 0, -l); const k = p(w, r.h, -l);
  solid.quad(h, k, f, f, side);
  if (!r.wood) for (const s of [-1, 1]) {
    const a = p(s * w - 0.12, 0.06, l); const b = p(s * w + 0.12, 0.06, l);
    glow.quad(a, b, p(s * w + 0.12, r.h + 0.06, -l), p(s * w - 0.12, r.h + 0.06, -l), '#3df2ff');
  }
}

function addTree(solid, { x, z, kind, size }) {
  const at = (y, sx = 1, sy = 1) => move(x, y * size, z).multiply(new Matrix4().makeScale(size * sx, size * sy, size * sx));
  if (kind === 'palm') {
    for (let i = 0; i < 5; i++) solid.add(new CylinderGeometry(0.2, 0.27, 1.5, 6), at(0.75 + i * 1.4), i % 2 ? '#a8744a' : '#8f5f3c');
    for (let i = 0; i < 8; i++) {
      const leaf = new ConeGeometry(0.5, 3.4, 4);
      leaf.scale(1, 1, 0.22);
      leaf.translate(0, 1.6, 0);
      leaf.rotateX(1.35 + (i % 2) * 0.4);
      leaf.rotateY((i * Math.PI) / 4);
      solid.add(leaf, at(7.1), i % 2 ? '#3f9a5a' : '#57b85f');
    }
    return;
  }
  solid.add(new CylinderGeometry(0.24, 0.34, 2.4, 6), at(1.2), '#7a4f3a');
  if (kind === 'pine') {
    for (let i = 0; i < 3; i++) solid.add(new ConeGeometry(2.3 - i * 0.55, 2.8, 7), at(3 + i * 1.6), ['#2f7a55', '#3a8f5c', '#48a566'][i]);
    return;
  }
  const colors = size > 1 ? ['#ff9a4d', '#ffb45c', '#f2784b'] : ['#5fb04f', '#7cc558', '#4a9a4c'];
  solid.add(new IcosahedronGeometry(2, 1), at(4.1, 1, 0.9), colors[0]);
  solid.add(new IcosahedronGeometry(1.35, 0), move(1.2 * size, 0, 0.5 * size).multiply(at(3.6)), colors[2]);
  solid.add(new IcosahedronGeometry(1.4, 0), move(-0.7 * size, 0, -0.8 * size).multiply(at(5.2)), colors[1]);
}

function addFountain(solid, glow, { x, z, r }) {
  solid.add(new CylinderGeometry(r, r, 0.9, 16), move(x, 0.45, z), '#f2e2dc');
  const water = new CircleGeometry(r - 0.5, 16);
  water.rotateX(-Math.PI / 2);
  glow.add(water, move(x, 0.93, z), '#5fc8e8');
  solid.add(new CylinderGeometry(0.5, 0.8, 3, 8), move(x, 1.5, z), '#f2e2dc');
  solid.add(new CylinderGeometry(2, 0.7, 0.5, 12), move(x, 2.8, z), '#f2e2dc');
  const drop = new CircleGeometry(1.7, 12);
  drop.rotateX(-Math.PI / 2);
  glow.add(drop, move(x, 3.08, z), '#8fe6f7');
  glow.add(new ConeGeometry(0.4, 2.2, 6), move(x, 4.1, z), '#c9f6ff');
}

/** Coloured lamps on wires over the market. */
function addLightChains(solid, glow, rows, dice) {
  const colors = ['#ffd23d', '#ff5d9a', '#5de8ff', '#b8ff5c'];
  const bulb = new SphereGeometry(0.2, 5, 4);
  for (const z of rows) {
    for (const s of [-1, 1]) solid.box(s * 31, 0, z, 0.2, 7.4, 0.2, '#6b5f8a');
    let last = [-31, 7.3];
    for (let i = 1; i <= 26; i++) {
      const x = -31 + (i * 62) / 26;
      const y = 7.3 - 2 * (1 - (x / 31) ** 2);
      solid.quad([last[0], last[1], z], [x, y, z], [x, y + 0.05, z], [last[0], last[1] + 0.05, z], '#3a3058');
      if (i < 26) glow.add(bulb, move(x, y - 0.15, z), colors[Math.floor(dice() * 4)]);
      last = [x, y];
    }
  }
}

/** Mountains and faraway houses. They are only a picture, nobody can get there. */
function buildFar(world) {
  const g = new Builder();
  const dice = repeatable(42);
  const { limitX, limitZ, city } = world;
  const hill = (x, z, r, h, hex) => {
    const cone = new ConeGeometry(r, h, 7, 2);
    const p = cone.attributes.position;
    for (let i = 0; i < p.count; i++) {
      // The same corner must move the same way in every triangle.
      const wave = Math.sin(p.getX(i) * 1.7 + x) + Math.cos(p.getZ(i) * 1.3 + z);
      if (p.getY(i) > -h / 2 + 1) p.setY(i, p.getY(i) + wave * h * 0.05);
    }
    g.add(cone, move(x, h / 2 - 2, z), hex);
  };
  const greens = ['#6f8f56', '#7f8a5c', '#5d7f5a'];
  const purples = ['#8a6a8f', '#7d5f8a', '#96708c'];
  const row = (side, distance, r, h, colors, step) => {
    const alongX = side === 'north' || side === 'south';
    const sign = side === 'north' || side === 'west' ? -1 : 1;
    for (let v = -330; v <= (alongX ? limitX + 10 : 330); v += step) {
      const o = v + (dice() - 0.5) * step * 0.6;
      const away = sign * ((alongX ? limitZ : limitX) + distance + dice() * 24);
      const size = 0.75 + dice() * 0.6;
      hill(alongX ? o : away, alongX ? away : o, r * size, h * size, colors[Math.floor(dice() * 3)]);
    }
  };
  for (const [side, kind] of Object.entries(city.edges)) {
    if (kind !== 'hills') continue;
    row(side, 62, 44, 24, greens, 44);
    row(side, 165, 100, 82, purples, 78);
    for (let i = 0; i < 26; i++) {
      const along = (dice() - 0.5) * 2 * limitX;
      const away = -(limitX + 7 + dice() * 9);
      addTree(g, { x: side === 'north' ? along : away, z: side === 'north' ? away : along, kind: dice() < 0.5 ? 'pine' : 'round', size: 0.9 + dice() * 0.5 });
    }
  }
  // Islands in the sea, so that the horizon is not empty.
  hill(limitX + 330, -60, 60, 34, purples[0]);
  hill(limitX + 280, -10, 34, 20, purples[1]);
  hill(-150, limitZ + 420, 90, 46, purples[2]);
  hill(-60, limitZ + 400, 50, 24, purples[0]);
  return g.build();
}

/** Coloured light on the ground in front of the neon houses. One mesh for the whole city. */
function neonPools(world) {
  const g = new Builder();
  const disc = new CircleGeometry(1, 14);
  disc.rotateX(-Math.PI / 2);
  for (const block of world.blocks) {
    g.at(block.x, block.z);
    for (const b of block.buildings ?? []) {
      if (b.style === 'billboard') continue;
      for (const [dx, dz, w, d] of [[0, b.d / 2, b.w * 0.6, 5], [0, -b.d / 2, b.w * 0.6, 5], [b.w / 2, 0, 5, b.d * 0.6], [-b.w / 2, 0, 5, b.d * 0.6]]) {
        const from = g.colors.length;
        g.add(disc, move(b.x + dx, 0.06, b.z + dz).multiply(new Matrix4().makeScale(w, 1, d)), b.neon);
        fadeOut(g, from);
      }
    }
  }
  const mesh = new Mesh(g.build(), new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false, fog: false }));
  mesh.renderOrder = 1;
  return mesh;
}

/** CircleGeometry triangles are (edge, edge, center): keep the colour in the center only. */
function fadeOut(g, from) {
  for (let i = from; i < g.colors.length; i += 9) for (let j = 0; j < 6; j++) g.colors[i + j] = 0;
}
