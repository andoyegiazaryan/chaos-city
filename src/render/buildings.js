import { CylinderGeometry, Matrix4 } from 'three';
import { Builder, move } from './builder.js';
import { PICTURES } from './signs.js';

const WARM = ['#ffd98a', '#ffc46b', '#ffe9b8'];
const COOL = ['#7ae8ff', '#ff8ad0', '#b8a2ff'];
const TURN = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };

/**
 * solid takes the parts that light and shadow fall on, glow takes the parts that shine.
 * All positions are measured from the center of the block.
 */
export function addBuilding(solid, glow, b, dice) {
  if (b.style === 'billboard') addBillboard(solid, glow, b);
  else if (b.style === 'tower') addTower(solid, glow, b, dice);
  else if (b.style === 'block') addBlock(solid, glow, b, dice);
  else addShop(solid, glow, b, dice);
  for (const sign of b.signs ?? []) addSign(solid, glow, b, sign);
}

/** Calls fn(point, width) for each of the four walls. point(u, y, out) gives a place on that wall. */
function eachWall(b, fn) {
  for (const [side, turn] of Object.entries(TURN)) {
    const alongX = side === 'north' || side === 'south';
    const width = alongX ? b.w : b.d;
    const deep = (alongX ? b.d : b.w) / 2;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    fn((u, y, out) => [b.x + u * cos + (deep + out) * sin, y, b.z - u * sin + (deep + out) * cos], width, side);
  }
}

function pane(builder, point, u, y, w, h, hex, out = 0.05, shade = 1) {
  builder.quad(point(u - w / 2, y, out), point(u + w / 2, y, out), point(u + w / 2, y + h, out), point(u - w / 2, y + h, out), hex, shade);
}

function addWindows(solid, glow, b, from, to, dice, { stepU, stepY, w, h, lit }) {
  const lights = dice() < 0.6 ? WARM : COOL;
  eachWall(b, (point, width) => {
    const columns = Math.max(1, Math.floor((width - 1.6) / stepU));
    const rows = Math.floor((to - from) / stepY);
    for (let r = 0; r < rows; r++) {
      const y = from + r * stepY + (stepY - h) / 2;
      const floorLit = dice() < 0.12;
      for (let c = 0; c < columns; c++) {
        const u = (c - (columns - 1) / 2) * stepU;
        if (floorLit || dice() < lit) pane(glow, point, u, y, w, h, lights[Math.floor(dice() * lights.length)], 0.05, 0.55 + dice() * 0.45);
        else pane(solid, point, u, y, w, h, '#2c2850');
      }
    }
  });
}

function roofParts(solid, b, top, dice) {
  solid.box(b.x, top, b.z, b.w * 0.94, 0.02, b.d * 0.94, '#6b5a80');
  const wall = 0.35;
  for (const s of [-1, 1]) {
    solid.box(b.x + s * (b.w / 2 - wall / 2), top, b.z, wall, 0.8, b.d, b.color);
    solid.box(b.x, top, b.z + s * (b.d / 2 - wall / 2), b.w, 0.8, wall, b.color);
  }
  for (let i = 0; i < 3; i++) {
    solid.box(b.x + (dice() - 0.5) * b.w * 0.6, top, b.z + (dice() - 0.5) * b.d * 0.6, 1.6 + dice() * 1.6, 1.1 + dice(), 1.6 + dice(), '#9a8fb0');
  }
}

/** Glowing ground floor with doors, and a coloured roof above it. */
function groundFloor(solid, glow, b, dice) {
  eachWall(b, (point, width) => {
    const count = Math.max(1, Math.floor(width / 4.4));
    const w = (width - 1.2) / count;
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * w;
      pane(glow, point, u, 0.5, w - 0.7, 2.5, dice() < 0.7 ? '#ffcf87' : '#8fe3ff', 0.05, 0.5 + dice() * 0.35);
      pane(solid, point, u, 0.5, 0.12, 2.5, '#3a3058', 0.09);
    }
    const from = -width / 2 + 0.3;
    const to = width / 2 - 0.3;
    solid.quad(point(from, 3.2, 1.3), point(to, 3.2, 1.3), point(to, 3.75, 0), point(from, 3.75, 0), b.neon, 0.85);
    solid.quad(point(to, 3.2, 1.3), point(from, 3.2, 1.3), point(from, 3.7, 0), point(to, 3.7, 0), b.neon, 0.4);
  });
}

function neonEdges(glow, b, from, to) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) glow.box(b.x + sx * (b.w / 2 + 0.05), from, b.z + sz * (b.d / 2 + 0.05), 0.28, to - from, 0.28, b.neon);
}
function neonRing(glow, b, y) {
  for (const s of [-1, 1]) {
    glow.box(b.x + s * (b.w / 2 + 0.08), y, b.z, 0.24, 0.24, b.d + 0.4, b.neon);
    glow.box(b.x, y, b.z + s * (b.d / 2 + 0.08), b.w + 0.4, 0.24, 0.24, b.neon);
  }
}

const WINDOWS = { stepU: 2.9, stepY: 3.5, w: 1.75, h: 2, lit: 0.34 };

function addTower(solid, glow, b, dice) {
  // High towers get narrower at the top. The solid shape in sim/ is the lower, wider part.
  const steps = b.h > 40 ? [[1, 0.62], [0.76, 0.88], [0.5, 1]] : b.h > 24 ? [[1, 0.78], [0.72, 1]] : [[1, 1]];
  let from = 0;
  steps.forEach(([size, until], i) => {
    const part = { ...b, w: b.w * size, d: b.d * size };
    const to = b.h * until;
    solid.box(b.x, from, b.z, part.w, to - from, part.d, b.color, '#6b5a80');
    addWindows(solid, glow, part, i ? from + 0.8 : 4.4, to - 0.6, dice, WINDOWS);
    if (i === steps.length - 1) roofParts(solid, part, to, dice);
    neonRing(glow, part, to - 0.3);
    if (i === 0) neonEdges(glow, part, 4, to);
    from = to;
  });
  if (b.h > 40) {
    solid.box(b.x, b.h, b.z, 0.5, 9, 0.5, '#9a8fb0');
    glow.box(b.x, b.h + 9, b.z, 0.8, 0.8, 0.8, '#ff3d4d');
  }
  groundFloor(solid, glow, b, dice);
}

function addBlock(solid, glow, b, dice) {
  solid.box(b.x, 0, b.z, b.w, b.h, b.d, b.color);
  addWindows(solid, glow, b, 4.4, b.h - 0.4, dice, { ...WINDOWS, stepU: 3.4, w: 2.3 });
  roofParts(solid, b, b.h, dice);
  neonRing(glow, b, b.h - 0.3);
  groundFloor(solid, glow, b, dice);
}

function addShop(solid, glow, b, dice) {
  solid.box(b.x, 0, b.z, b.w, b.h, b.d, b.color);
  roofParts(solid, b, b.h, dice);
  groundFloor(solid, glow, b, dice);
  if (b.h > 6.6) addWindows(solid, glow, b, 4, b.h - 0.2, dice, { stepU: 3.2, stepY: b.h - 4.3, w: 1.6, h: 1.5, lit: 0.6 });
  neonRing(glow, b, b.h - 0.1);
}

function addBillboard(solid, glow, b) {
  for (const s of [-1, 1]) solid.box(b.x + s * b.w * 0.36, 0, b.z, 0.9, 5, 0.9, '#6b5f8a');
  solid.box(b.x, 4.2, b.z, b.w, b.h - 4.2, 0.8, b.color);
  const frame = { ...b, d: 0.8 };
  neonRing(glow, frame, 4.2);
  neonRing(glow, frame, b.h - 0.2);
  for (const s of [-1, 1]) glow.box(b.x + s * (b.w / 2), 4.2, b.z, 0.24, b.h - 4.2, 1, b.neon);
}

function addSign(solid, glow, b, sign) {
  const turn = TURN[sign.side];
  const alongX = sign.side === 'north' || sign.side === 'south';
  const deep = b.style === 'billboard' ? 0.4 : (alongX ? b.d : b.w) / 2;
  const place = move(b.x + Math.sin(turn) * deep, sign.y, b.z + Math.cos(turn) * deep).multiply(new Matrix4().makeRotationY(turn));
  const size = sign.size / 2;
  if (b.style !== 'billboard') {
    const plate = new CylinderGeometry(size * 1.2, size * 1.2, 0.5, 28);
    plate.rotateX(Math.PI / 2);
    solid.add(plate, place.clone().multiply(move(0, 0, 0.3)), '#241a45');
    const ring = new CylinderGeometry(size * 1.27, size * 1.27, 0.3, 28);
    ring.rotateX(Math.PI / 2);
    glow.add(ring, place.clone().multiply(move(0, 0, 0.3)), b.neon);
  }
  PICTURES[sign.picture]().forEach(([shape, hex], i) => {
    const at = place.clone().multiply(move(0, 0, 0.6 + i * 0.03)).multiply(new Matrix4().makeScale(size * 0.92, size * 0.92, 1));
    glow.shape(shape, at, hex);
  });
}
