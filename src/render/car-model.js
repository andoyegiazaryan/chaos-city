import {
  CylinderGeometry, ExtrudeGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, Shape,
} from 'three';
import { Builder, move } from './builder.js';

// Our own design, drawn from the side: x is the length of the car, y is its height.
const WHEEL_Z = 1.36;
const WHEEL_R = 0.38;
const WHEEL_X = 0.86;

function extrude(shape, width, bevel, narrowFrom, narrow) {
  const g = new ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 7 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const above = Math.max(0, p.getY(i) - narrowFrom);
    p.setX(i, p.getX(i) * (1 - above * narrow));
  }
  return g;
}

function bodyShape() {
  const s = new Shape();
  s.moveTo(-2, 0.42);
  for (const z of [-WHEEL_Z, WHEEL_Z]) {
    s.lineTo(z - 0.46, 0.3);
    s.absarc(z, 0.36, 0.46, Math.PI, 0, true);
    s.lineTo(z + 0.46, 0.3);
  }
  s.lineTo(2.08, 0.3);
  s.lineTo(2.2, 0.5);
  s.lineTo(2.02, 0.72);
  s.lineTo(0.85, 0.92);
  s.lineTo(-1.75, 1);
  s.lineTo(-2.16, 0.94);
  s.lineTo(-2.2, 0.5);
  return s;
}

function cabinShape() {
  const s = new Shape();
  s.moveTo(1, 0.86);
  s.lineTo(0.18, 1.34);
  s.lineTo(-0.85, 1.36);
  s.lineTo(-1.75, 0.95);
  return s;
}

const still = new Matrix4();

function buildParts() {
  const paint = new Builder();
  paint.add(extrude(bodyShape(), 1.92, 0.09, 0.62, 0.22), still, '#ffffff');
  const roof = new Shape();
  roof.moveTo(0.16, 1.32);
  roof.lineTo(0.1, 1.42);
  roof.lineTo(-0.82, 1.43);
  roof.lineTo(-0.95, 1.33);
  paint.add(extrude(roof, 1.36, 0.03, 9, 0), still, '#ffffff');
  // Spoiler
  paint.box(0, 1.2, -2.02, 1.7, 0.06, 0.34, '#ffffff');

  const trim = new Builder();
  trim.add(extrude(cabinShape(), 1.68, 0.05, 0.86, 0.42), still, '#1b1838');
  trim.box(0, 0.26, 2.08, 1.72, 0.2, 0.28, '#2a2740');
  trim.box(0, 0.4, -2.06, 1.72, 0.16, 0.26, '#2a2740');
  trim.box(0, 0.24, 0, 1.96, 0.14, 1.66, '#2a2740');
  trim.box(-0.6, 1, -2.02, 0.08, 0.22, 0.16, '#2a2740');
  trim.box(0.6, 1, -2.02, 0.08, 0.22, 0.16, '#2a2740');
  trim.box(-0.95, 0.98, 0.62, 0.22, 0.14, 0.12, '#2a2740');
  trim.box(0.95, 0.98, 0.62, 0.22, 0.14, 0.12, '#2a2740');
  trim.box(-0.45, 0.42, -2.2, 0.16, 0.1, 0.06, '#c9c4dd');
  trim.box(0.45, 0.42, -2.2, 0.16, 0.1, 0.06, '#c9c4dd');
  // Two racing stripes that follow the hood, and the roof
  for (const x of [-0.26, 0.26]) {
    const w = 0.15;
    trim.quad([x - w, 0.738, 2.02], [x + w, 0.738, 2.02], [x + w, 0.934, 0.87], [x - w, 0.934, 0.87], '#fff6e0');
    trim.box(x, 1.4, -0.36, w * 2, 0.045, 0.9, '#fff6e0');
  }

  const glow = new Builder();
  glow.box(-0.66, 0.55, 2.1, 0.42, 0.13, 0.12, '#fff7cf');
  glow.box(0.66, 0.55, 2.1, 0.42, 0.13, 0.12, '#fff7cf');

  const tail = new Builder();
  tail.box(0, 0.7, -2.17, 1.62, 0.13, 0.08, '#ff2b4a');

  const wheel = new Builder();
  const tyre = new CylinderGeometry(WHEEL_R, WHEEL_R, 0.36, 14);
  tyre.rotateZ(Math.PI / 2);
  wheel.add(tyre, still, '#17141f');
  const rim = new CylinderGeometry(WHEEL_R * 0.62, WHEEL_R * 0.62, 0.38, 5);
  rim.rotateZ(Math.PI / 2);
  wheel.add(rim, still, '#e8e4f5');

  return { paint: paint.build(), trim: trim.build(), glow: glow.build(), tail: tail.build(), wheel: wheel.build() };
}

let parts;
export const carParts = () => (parts ??= buildParts());

export function createCarModel(color) {
  const { paint, trim, glow, tail, wheel } = carParts();
  const root = new Group();
  const body = new Group();
  root.add(body);
  const add = (geometry, material, parent = body) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const paintMaterial = new MeshPhongMaterial({ color, vertexColors: true, shininess: 70, specular: '#8a5a6a' });
  const dark = new MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#a06a80' });
  const tailMaterial = new MeshBasicMaterial({ vertexColors: true });
  add(paint, paintMaterial);
  add(trim, dark);
  add(glow, new MeshBasicMaterial({ vertexColors: true })).castShadow = false;
  add(tail, tailMaterial).castShadow = false;
  const wheelMaterial = new MeshLambertMaterial({ vertexColors: true });
  const wheels = [[-WHEEL_X, WHEEL_Z], [WHEEL_X, WHEEL_Z], [-WHEEL_X, -WHEEL_Z], [WHEEL_X, -WHEEL_Z]].map(([x, z]) => {
    const mesh = add(wheel, wheelMaterial, root);
    mesh.position.set(x, WHEEL_R, z);
    mesh.rotation.order = 'YXZ';
    return mesh;
  });
  return { root, body, wheels, paintMaterial, tailMaterial };
}

/** A parked car as part of a block, without its own draw calls. */
export function addParkedCar(builder, glowBuilder, x, z, turn, hex) {
  const { paint, trim, tail, wheel } = carParts();
  const at = move(x, 0, z).multiply(new Matrix4().makeRotationY(turn));
  builder.add(paint, at, hex);
  addColored(builder, trim, at);
  addColored(glowBuilder, tail, at);
  for (const wx of [-WHEEL_X, WHEEL_X]) for (const wz of [-WHEEL_Z, WHEEL_Z]) addColored(builder, wheel, at.clone().multiply(move(wx, WHEEL_R, wz)));
}

/** Copies a geometry that already has colours. */
function addColored(builder, geometry, matrix) {
  const from = builder.colors.length;
  builder.add(geometry, matrix, '#ffffff');
  const source = geometry.attributes.color.array;
  for (let i = 0; i < source.length; i++) builder.colors[from + i] = source[i];
}
