import {
  AdditiveBlending, CircleGeometry, ConeGeometry, CylinderGeometry, Euler, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial,
  Quaternion, Vector3,
} from 'three';
import { EFFECTS, PROPS } from '../config.js';
import { Builder, move } from './builder.js';

// Every model stands on y = 0 here and is moved down by half its height, because it turns around its middle.
const MODELS = {
  cone(b) {
    b.box(0, 0, 0, 0.62, 0.08, 0.62, '#ff6a2b');
    b.add(new ConeGeometry(0.24, 0.74, 8), move(0, 0.43, 0), '#ff6a2b');
    b.add(new CylinderGeometry(0.125, 0.175, 0.17, 8), move(0, 0.42, 0), '#fff6ea');
  },
  box(b) {
    b.box(0, 0, 0, 1, 1, 1, '#d9985a', '#edb679');
    for (const s of [-1, 1]) {
      b.box(s * 0.5, 0.4, 0, 0.04, 0.2, 1, '#a86c3a');
      b.box(0, 0.4, s * 0.5, 1, 0.2, 0.04, '#a86c3a');
    }
    b.box(0, 1, 0, 0.2, 0.01, 1, '#a86c3a');
  },
  bin(b) {
    b.add(new CylinderGeometry(0.38, 0.32, 0.9, 10), move(0, 0.45, 0), '#3fb8a8');
    b.add(new CylinderGeometry(0.42, 0.42, 0.1, 10), move(0, 0.94, 0), '#2a7f86');
    b.add(new ConeGeometry(0.36, 0.14, 10), move(0, 1.05, 0), '#2a7f86');
  },
  fence(b) {
    for (const x of [-1.42, -0.86, -0.29, 0.29, 0.86, 1.42]) {
      b.box(x, 0, 0, 0.26, 0.92, 0.07, '#fff4ea');
      b.add(new ConeGeometry(0.185, 0.18, 4).rotateY(Math.PI / 4).scale(1, 1, 0.27), move(x, 1.01, 0), '#fff4ea');
    }
    for (const y of [0.28, 0.64]) b.box(0, y, -0.06, 3, 0.12, 0.06, '#f0d9cc');
  },
  bench(b) {
    for (const z of [-0.18, 0.02, 0.22]) b.box(0, 0.42, z, 1.9, 0.07, 0.16, '#e08a4a');
    for (const y of [0.6, 0.78]) b.box(0, y, -0.32, 1.9, 0.13, 0.07, '#e08a4a');
    for (const x of [-0.75, 0.75]) {
      b.box(x, 0, 0, 0.1, 0.42, 0.5, '#4a4070');
      b.box(x, 0.4, -0.27, 0.1, 0.5, 0.07, '#4a4070');
    }
  },
  lamp(b, glow) {
    b.box(0, 0, 0, 0.36, 0.3, 0.36, '#4a4070');
    b.add(new CylinderGeometry(0.07, 0.1, 5, 6), move(0, 2.7, 0), '#4a4070');
    b.box(0, 5.16, 0.7, 0.12, 0.12, 1.6, '#4a4070');
    b.box(0, 5.16, 1.4, 0.4, 0.14, 0.8, '#4a4070');
    glow.quad([-0.17, 5.14, 1.76], [-0.17, 5.14, 1.04], [0.17, 5.14, 1.04], [0.17, 5.14, 1.76], '#ffe9a8');
    glow.box(0, 5.08, 1.4, 0.32, 0.07, 0.7, '#ffe9a8');
  },
  stand(b, glow) {
    b.box(0, 0, 0.1, 2.7, 0.85, 1.3, '#c98a4e', '#e6b478');
    for (const x of [-1.3, 1.3]) for (const z of [-0.8, 0.95]) b.box(x, 0, z, 0.09, 2.2, 0.09, '#fff1dc');
    for (let i = 0; i < 6; i++) {
      const x0 = -1.5 + i * 0.5;
      const hex = i % 2 ? '#fff1dc' : '#ff4d6e';
      b.quad([x0, 2.05, 1.3], [x0 + 0.5, 2.05, 1.3], [x0 + 0.5, 2.6, -0.9], [x0, 2.6, -0.9], hex);
      b.quad([x0, 1.82, 1.3], [x0 + 0.5, 1.82, 1.3], [x0 + 0.5, 2.05, 1.3], [x0, 2.05, 1.3], hex);
      b.quad([x0 + 0.5, 2.03, 1.3], [x0, 2.03, 1.3], [x0, 2.58, -0.9], [x0 + 0.5, 2.58, -0.9], '#8a4a5e');
    }
    const fruit = ['#ff8a2b', '#ffd23d', '#7ccf4a', '#ff4d5e'];
    for (let i = 0; i < 4; i++) {
      b.box(-1 + i * 0.66, 0.85, 0.15, 0.58, 0.12, 0.95, '#8f5f3c');
      for (let j = 0; j < 6; j++) glow.box(-1.14 + i * 0.66 + (j % 2) * 0.27, 0.95, -0.12 + Math.floor(j / 2) * 0.28, 0.21, 0.19, 0.21, fruit[i]);
    }
  },
};

const middle = new Matrix4();
const matrix = new Matrix4();
const position = new Vector3();
const rotation = new Quaternion();
const euler = new Euler(0, 0, 0, 'YXZ');
const ONE = new Vector3(1, 1, 1);
const NOTHING = new Matrix4().makeScale(0, 0, 0);

export function createProps(state) {
  const group = new Group();
  const solidMaterial = new MeshLambertMaterial({ vertexColors: true });
  const glowMaterial = new MeshBasicMaterial({ vertexColors: true });
  const meshes = {};
  const slots = [];

  for (const type of Object.keys(PROPS)) {
    const list = state.props.filter((p) => p.type === type);
    if (!list.length) continue;
    const solid = new Builder();
    const glow = new Builder();
    MODELS[type](solid, glow);
    const make = (builder, material, shadow) => {
      const geometry = builder.build();
      geometry.translate(0, -PROPS[type].h / 2, 0);
      const mesh = new InstancedMesh(geometry, material, list.length);
      mesh.castShadow = shadow;
      mesh.receiveShadow = shadow;
      mesh.frustumCulled = false;
      group.add(mesh);
      return mesh;
    };
    meshes[type] = [make(solid, solidMaterial, true)];
    if (glow.positions.length) meshes[type].push(make(glow, glowMaterial, false));
    if (type === 'lamp') meshes[type].pool = lampPools(group, list.length);
    list.forEach((p, i) => slots.push({ p, i, meshes: meshes[type], wasMoving: true }));
  }

  return {
    group,
    /** Only objects that move get a new matrix. `ahead` is the time since the last step. */
    update(ahead, eye) {
      for (let k = 0; k < slots.length; k++) {
        const slot = slots[k];
        const { p } = slot;
        const moving = p.mode === 1;
        if (!moving && !slot.wasMoving) {
          if (p.mode !== 0 || slot.atHome) continue;
        }
        slot.wasMoving = moving;
        slot.atHome = p.mode === 0;
        const t = moving ? ahead : 0;
        position.set(p.x + p.vx * t, p.y + p.vy * t, p.z + p.vz * t);
        euler.set(p.tilt + p.spin * t, p.turn + p.twist * t, 0);
        matrix.compose(position, rotation.setFromEuler(euler), ONE);
        const hidden = moving && position.distanceToSquared(eye) < EFFECTS.nearCamera ** 2;
        for (let m = 0; m < slot.meshes.length; m++) {
          slot.meshes[m].setMatrixAt(slot.i, hidden ? NOTHING : matrix);
          slot.meshes[m].instanceMatrix.needsUpdate = true;
        }
        if (slot.meshes.pool) {
          const { pool } = slot.meshes;
          if (slot.atHome) middle.makeTranslation(p.x + Math.sin(p.turn) * 2, 0.07, p.z + Math.cos(p.turn) * 2);
          pool.setMatrixAt(slot.i, slot.atHome ? middle : NOTHING);
          pool.instanceMatrix.needsUpdate = true;
        }
      }
    },
  };
}

/** Warm light on the street below every lamp that still stands. */
function lampPools(group, count) {
  const b = new Builder();
  const disc = new CircleGeometry(4.6, 14);
  disc.rotateX(-Math.PI / 2);
  b.add(disc, new Matrix4(), '#ffc46b');
  for (let i = 0; i < b.colors.length; i += 9) for (let j = 0; j < 6; j++) b.colors[i + j] = 0;
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, blending: AdditiveBlending, depthWrite: false, fog: false });
  const mesh = new InstancedMesh(b.build(), material, count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  group.add(mesh);
  return mesh;
}
