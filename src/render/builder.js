import { BufferAttribute, BufferGeometry, Color, Matrix4, ShapeGeometry, Vector3 } from 'three';

const color = new Color();
const v = new Vector3();
const n = new Vector3();

/** Collects coloured triangles into one mesh. Used while loading only. */
export class Builder {
  positions = [];
  normals = [];
  colors = [];
  // Everything added gets this offset.
  ox = 0;
  oz = 0;

  at(x, z) { this.ox = x; this.oz = z; return this; }

  triangle(a, b, c, normal, col) {
    for (const p of [a, b, c]) {
      this.positions.push(p[0] + this.ox, p[1], p[2] + this.oz);
      this.normals.push(normal[0], normal[1], normal[2]);
      this.colors.push(col.r, col.g, col.b);
    }
  }

  /** Corners go counterclockwise when seen from the front. */
  quad(a, b, c, d, hex, shade = 1) {
    color.set(hex).multiplyScalar(shade);
    const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2];
    const wx = d[0] - a[0]; const wy = d[1] - a[1]; const wz = d[2] - a[2];
    n.set(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx).normalize();
    const normal = [n.x, n.y, n.z];
    this.triangle(a, b, c, normal, color);
    this.triangle(a, c, d, normal, color);
  }

  /** A flat rectangle on the ground. */
  floor(x, z, w, d, y, hex, shade) {
    const x0 = x - w / 2; const x1 = x + w / 2; const z0 = z - d / 2; const z1 = z + d / 2;
    this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex, shade);
  }

  /** x and z are the center, y is the bottom. The bottom side is left out. */
  box(x, y, z, w, h, d, hex, top = hex) {
    const x0 = x - w / 2; const x1 = x + w / 2; const z0 = z - d / 2; const z1 = z + d / 2; const y1 = y + h;
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], hex);
    this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], hex);
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], hex);
    this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], hex);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top);
  }

  /** Adds a Three.js geometry in one colour. */
  add(geometry, matrix, hex) {
    color.set(hex);
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const pos = flat.attributes.position;
    const p = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < pos.count; i += 3) {
      for (let j = 0; j < 3; j++) {
        v.fromBufferAttribute(pos, i + j).applyMatrix4(matrix);
        p[j] = [v.x, v.y, v.z];
      }
      const [a, b, c] = p;
      n.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(v.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize();
      this.triangle(a, b, c, [n.x, n.y, n.z], color);
    }
    return this;
  }

  shape(shape, matrix, hex, curves = 8) { return this.add(new ShapeGeometry(shape, curves), matrix, hex); }

  build() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3));
    g.computeBoundingSphere();
    return g;
  }
}

export const move = (x, y, z) => new Matrix4().makeTranslation(x, y, z);

/** Numbers that look random but are the same on every start. */
export function repeatable(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
