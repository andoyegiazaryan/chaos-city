// The whole city as data. Positions inside a block are measured from its center, -50 to 50.
// x goes east, z goes south. Step 1 has four finished blocks, step 2 grows the grid to 4 x 4.

const line = (type, n, x, z, dx, dz, turn = 0) =>
  Array.from({ length: n }, (_, i) => ({ type, x: x + dx * i, z: z + dz * i, turn }));

/** Boxes on top of each other: rows of n, n-1, ... */
const pile = (n, x, z, turn = 0) => {
  const boxes = [];
  for (let level = 0; level < n; level++) {
    for (let i = 0; i < n - level; i++) {
      const offset = (i - (n - level - 1) / 2) * 1.08;
      boxes.push({ type: 'box', x: turn ? x : x + offset, z: turn ? z + offset : z, level });
    }
  }
  return boxes;
};

const QUARTER = Math.PI / 2;

/** A fence around the park, open in the middle of each side. */
const parkFence = () => {
  const out = [];
  for (const side of [-1, 1]) {
    for (const half of [-1, 1]) {
      out.push(...line('fence', 12, half * 10.5, side * 45, half * 3, 0));
      out.push(...line('fence', 12, side * 45, half * 10.5, 0, half * 3, QUARTER));
    }
  }
  return out;
};

export const city = {
  blockSize: 100,
  roadWidth: 20,
  sidewalk: 4,
  cols: 2,
  rows: 2,
  verge: 9,
  edges: { north: 'hills', west: 'hills', south: 'sea', east: 'sea' },
  spawn: { x: 5, z: -112, heading: 0 },
  lampOffsets: [-33, -11.5, 11.5, 33],

  blocks: [
    {
      col: 0, row: 0, kind: 'neon', ground: 'plaza',
      buildings: [
        { x: -32, z: -32, w: 22, d: 22, h: 46, style: 'tower', color: '#54407f', neon: '#ff3d9a' },
        { x: -14.5, z: -34, w: 13, d: 18, h: 23, style: 'tower', color: '#7d4668', neon: '#3df2ff' },
        { x: -32, z: -14.5, w: 22, d: 13, h: 14, style: 'block', color: '#3f5f8a', neon: '#ffd23d', signs: [{ side: 'east', picture: 'note', y: 8, size: 7 }] },
        { x: 26, z: -30, w: 36, d: 26, h: 32, style: 'tower', color: '#375a8c', neon: '#b8ff3c', signs: [{ side: 'south', picture: 'bolt', y: 17, size: 11 }, { side: 'east', picture: 'star', y: 15, size: 12 }] },
        { x: 33, z: -12.5, w: 22, d: 9, h: 8, style: 'shop', color: '#c9566b', neon: '#3df2ff' },
        { x: -26, z: 27, w: 36, d: 34, h: 26, style: 'tower', color: '#8a4a5e', neon: '#ff8a3d', signs: [{ side: 'east', picture: 'heart', y: 14, size: 11 }, { side: 'south', picture: 'car', y: 13, size: 11 }] },
        { x: 17, z: 17, w: 18, d: 18, h: 62, style: 'tower', color: '#463a78', neon: '#3df2ff' },
        { x: 35, z: 26, w: 18, d: 36, h: 19, style: 'tower', color: '#9a5a4a', neon: '#ff3d9a', signs: [{ side: 'east', picture: 'icecream', y: 11, size: 11 }] },
        { x: 17, z: 35, w: 18, d: 18, h: 9, style: 'shop', color: '#d98a3d', neon: '#ffd23d', signs: [{ side: 'south', picture: 'pizza', y: 9, size: 9 }] },
      ],
      ramps: [
        { x: 0, z: 27, w: 7, length: 9, h: 1.9, up: 'north' },
        { x: 0, z: -27, w: 7, length: 9, h: 1.9, up: 'south' },
      ],
      props: [
        ...pile(3, -14.5, -14.5), ...pile(2, 15, -12.5, 1),
        ...line('cone', 4, -4.5, 12, 3, 0), ...line('cone', 4, -4.5, -12, 3, 0),
        ...line('bin', 3, 47, -34, 0, 30), ...line('bin', 3, -40, 47, 34, 0),
        ...line('box', 3, 10, 5.5, 1.6, 0), ...line('bin', 2, -10, 5, -14, 0),
        ...line('bench', 2, 36, 47, -46, 0),
      ],
    },
    {
      col: 1, row: 0, kind: 'park', ground: 'grass',
      fountain: { x: 0, z: 0, r: 5 },
      buildings: [
        { x: 31, z: -31, w: 9, d: 9, h: 4.5, style: 'kiosk', color: '#f4e3c8', neon: '#ff8a3d', signs: [{ side: 'west', picture: 'icecream', y: 6.2, size: 4 }] },
      ],
      ramps: [
        { x: -27, z: 20, w: 7, length: 9, h: 2.2, up: 'north', wood: true },
        { x: 27, z: 14, w: 7, length: 9, h: 2.2, up: 'south', wood: true },
      ],
      trees: [
        [-38, -38], [-28, -40], [-16, -36], [-40, -26], [-22, -26], [-12, -20], [-38, -13], [-20, -13],
        [14, -38], [21, -23], [13, -17], [38, -14], [23, -12], [40, -40], [39, 22],
        [-39, 14], [-14, 15], [-39, 36], [-17, 36], [-14, 26], [-38, 26],
        [14, 16], [38, 38], [15, 37], [14, 27], [38, 12],
      ].map(([x, z], i) => ({ x, z, kind: i % 4 === 1 ? 'pine' : 'round', size: 0.85 + ((i * 7) % 5) * 0.11 })),
      props: [
        ...parkFence(),
        ...line('bench', 3, -6, -36, 0, 11, QUARTER), ...line('bench', 3, 6, 14, 0, 11, -QUARTER),
        ...line('bench', 2, -36, 6, 14, 0, Math.PI), ...line('bench', 2, 22, -6, 14, 0),
        ...line('bin', 2, -6, -20, 0, 42), ...line('bin', 2, 18, 6, 14, 0),
        ...line('box', 2, 27, -24, 1.5, 0),
      ],
    },
    {
      col: 0, row: 1, kind: 'parking', ground: 'asphalt',
      buildings: [
        { x: -39, z: 38, w: 9, d: 9, h: 4.5, style: 'kiosk', color: '#ffcf5c', neon: '#3df2ff' },
        { x: 0, z: -41, w: 26, d: 2, h: 13, style: 'billboard', color: '#2d2350', neon: '#ff3d9a', signs: [{ side: 'south', picture: 'car', y: 8.5, size: 8 }, { side: 'north', picture: 'star', y: 8.5, size: 8 }] },
      ],
      ramps: [
        { x: -22, z: 25, w: 8, length: 12, h: 3.3, up: 'north' },
        { x: -22, z: -17, w: 8, length: 12, h: 3, up: 'south' },
        { x: 24, z: -24, w: 8, length: 10, h: 2.5, up: 'south' },
        { x: 24, z: 32, w: 8, length: 8, h: 1.8, up: 'north' },
      ],
      parkedCars: [
        { x: -22, z: 13.5, turn: QUARTER, color: '#ff5d5d' }, { x: -22, z: 10.3, turn: -QUARTER, color: '#4db8ff' },
        { x: -22, z: 7.1, turn: QUARTER, color: '#ffd23d' }, { x: -22, z: 3.9, turn: -QUARTER, color: '#ffffff' },
        { x: -22, z: 0.7, turn: QUARTER, color: '#b07bff' },
        { x: 41, z: -36, turn: QUARTER, color: '#ff8a3d' }, { x: 41, z: -30, turn: QUARTER, color: '#5dd6a0' },
        { x: 41, z: -12, turn: -QUARTER, color: '#ff5d9a' }, { x: 41, z: 12, turn: QUARTER, color: '#4db8ff' },
      ],
      props: [
        ...pile(4, 24, 2), ...pile(3, 24, 6),
        ...line('cone', 9, 0, -26, 0, 7),
        ...line('cone', 4, 19, -31, 0, 4), ...line('cone', 4, 29, -31, 0, 4),
        ...line('bin', 3, -46, -30, 0, 28), ...line('box', 3, -42, 28, 1.6, 0),
        ...line('fence', 7, 14, 46, 3.1, 0),
      ],
    },
    {
      col: 1, row: 1, kind: 'market', ground: 'paving',
      buildings: [
        { x: -38, z: -34, w: 12, d: 20, h: 6, style: 'shop', color: '#f08a6b', neon: '#ffd23d', signs: [{ side: 'west', picture: 'fish', y: 7, size: 5 }] },
        { x: -38, z: -15, w: 12, d: 18, h: 7.5, style: 'shop', color: '#6bb8c9', neon: '#ff3d9a' },
        { x: -38, z: 17, w: 12, d: 18, h: 6.5, style: 'shop', color: '#f2c14e', neon: '#3df2ff', signs: [{ side: 'west', picture: 'pizza', y: 7.5, size: 5 }] },
        { x: -38, z: 35, w: 12, d: 18, h: 5.5, style: 'shop', color: '#c987c9', neon: '#b8ff3c' },
        { x: 38, z: -33, w: 12, d: 22, h: 7, style: 'shop', color: '#7fc98a', neon: '#ff8a3d', signs: [{ side: 'west', picture: 'icecream', y: 8, size: 5 }] },
        { x: 38, z: 30, w: 12, d: 26, h: 6, style: 'shop', color: '#f29ab0', neon: '#3df2ff', signs: [{ side: 'west', picture: 'fish', y: 7, size: 5 }] },
      ],
      ramps: [{ x: 37, z: 4, w: 8, length: 9, h: 2, up: 'west' }],
      trees: [[-24, 42], [-12, 43], [12, 43], [25, 42], [-24, -42], [24, -42], [30, -12], [-30, 2]]
        .map(([x, z], i) => ({ x, z, kind: 'palm', size: 1 + (i % 3) * 0.12 })),
      lights: [-26, -9, 9, 26],
      props: [
        ...[-26, -9, 9, 26].flatMap((z) => [-19, -7.5, 7.5, 19].map((x, i) => ({ type: 'stand', x, z, turn: i % 2 ? Math.PI : 0 }))),
        ...line('box', 4, -20, -17.5, 1.5, 0), ...line('box', 3, 8, 0, 0, 1.5), ...pile(2, 16, 17),
        ...line('bin', 4, -28, -30, 0, 19), ...line('cone', 3, 28, 1, 0, 3),
        ...line('bench', 2, -12, 38, 24, 0, Math.PI),
      ],
    },
  ],
};
