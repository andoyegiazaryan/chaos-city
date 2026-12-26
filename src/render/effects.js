import {
  BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial,
} from 'three';
import { CAR, EFFECTS } from '../config.js';

const DUST = [new Color('#d9c2cf')];
const SMOKE = [new Color('#efe4ee')];
const SPARK = [new Color('#ffd23d'), new Color('#ff8a3d')];
const PIECES = {
  cone: [new Color('#ff6a2b'), new Color('#fff6ea')],
  box: [new Color('#d9985a'), new Color('#a86c3a')],
  bin: [new Color('#3fb8a8'), new Color('#ffd23d'), new Color('#f2f2f2')],
  fence: [new Color('#fff4ea')],
  bench: [new Color('#e08a4a')],
  lamp: [new Color('#ffe9a8'), new Color('#fff6d6')],
  stand: [new Color('#ff8a2b'), new Color('#ffd23d'), new Color('#7ccf4a'), new Color('#ff4d5e')],
};

/** Dust, smoke, flying pieces and tire marks. All from fixed pools. */
export function createEffects() {
  const group = new Group();
  const puffs = createPuffs(group);
  const marks = createMarks(group);
  let smokeWait = 0;

  return {
    group,
    event(e) {
      if (e.type === 'smash') puffs.burst(e, PIECES[e.kind], e.kind === 'stand' ? 14 : 5, 4 + e.power * 0.12, 0.16, 0.8, 12);
      else if (e.type === 'crash') puffs.burst(e, SPARK, Math.min(10, 2 + e.power * 0.4), 5, 0.11, 0.4, 9);
      else if (e.type === 'land') puffs.burst(e, DUST, 10, 3.5, 0.5, 0.6, 0);
    },
    update(car, view, seconds, enabled, eye) {
      const sin = Math.sin(view.heading);
      const cos = Math.cos(view.heading);
      const sliding = enabled && (car.skidding || (car.onGround && car.braking && car.speed > 8));
      marks.update(view, sin, cos, sliding);
      smokeWait -= seconds;
      if (sliding && smokeWait <= 0) {
        smokeWait = 0.035;
        const s = Math.random() < 0.5 ? -1 : 1;
        puffs.add(view.x - sin * CAR.axle - cos * 0.84 * s, view.y + 0.2, view.z - cos * CAR.axle + sin * 0.84 * s,
          car.vx * 0.15, 0.9, car.vz * 0.15, 0.3, 0.7, 0, SMOKE[0]);
      }
      puffs.update(seconds, eye);
    },
  };
}

function createPuffs(group) {
  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 0), new MeshLambertMaterial(), EFFECTS.puffs);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  const list = Array.from({ length: EFFECTS.puffs }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, age: 1, life: 1, fall: 0 }));
  const matrix = new Matrix4();
  list.forEach((_, i) => {
    mesh.setMatrixAt(i, matrix.makeScale(0, 0, 0));
    mesh.setColorAt(i, DUST[0]);
  });
  group.add(mesh);
  let next = 0;
  let alive = false;

  const add = (x, y, z, vx, vy, vz, size, life, fall, color) => {
    const p = list[next];
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.size = size; p.life = life; p.fall = fall; p.age = 0;
    mesh.setColorAt(next, color);
    mesh.instanceColor.needsUpdate = true;
    next = (next + 1) % EFFECTS.puffs;
    alive = true;
  };
  return {
    add,
    burst(e, colors, count, speed, size, life, fall) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.4 + Math.random() * 0.8);
        add(e.x, e.y + 0.2, e.z, Math.cos(a) * s, (fall ? speed : 1) * (0.5 + Math.random() * 0.7), Math.sin(a) * s,
          size * (0.7 + Math.random() * 0.7), life * (0.7 + Math.random() * 0.6), fall, colors[i % colors.length]);
      }
    },
    update(seconds, eye) {
      if (!alive) return;
      alive = false;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p.age >= p.life) continue;
        p.age += seconds;
        p.vy -= p.fall * seconds;
        p.x += p.vx * seconds;
        p.y = Math.max(0.05, p.y + p.vy * seconds);
        p.z += p.vz * seconds;
        const t = Math.min(1, p.age / p.life);
        const near = Math.abs(p.x - eye.x) + Math.abs(p.y - eye.y) + Math.abs(p.z - eye.z) < EFFECTS.nearCamera;
        const s = near ? 0 : p.fall ? p.size * (1 - t * t) : p.size * (0.5 + t * 1.4) * (1 - t ** 4);
        matrix.makeScale(s, s, s).setPosition(p.x, p.y, p.z);
        mesh.setMatrixAt(i, matrix);
        if (t < 1) alive = true;
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function createMarks(group) {
  const count = EFFECTS.marks;
  const positions = new BufferAttribute(new Float32Array(count * 4 * 3), 3).setUsage(DynamicDrawUsage);
  const index = new Uint16Array(count * 6);
  for (let i = 0; i < count; i++) index.set([0, 1, 2, 0, 2, 3].map((n) => i * 4 + n), i * 6);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setIndex(new BufferAttribute(index, 1));
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ color: '#1d1730', transparent: true, opacity: 0.38, depthWrite: false, side: 2, fog: false }));
  mesh.frustumCulled = false;
  group.add(mesh);

  const tracks = [{ side: -0.84, x: 0, z: 0, y: 0, lx: 0, lz: 0, on: false }, { side: 0.84, x: 0, z: 0, y: 0, lx: 0, lz: 0, on: false }];
  const w = EFFECTS.markWidth / 2;
  let next = 0;
  return {
    update(view, sin, cos, sliding) {
      for (let i = 0; i < 2; i++) {
        const t = tracks[i];
        if (!sliding) { t.on = false; continue; }
        const x = view.x - sin * CAR.axle + cos * t.side;
        const z = view.z - cos * CAR.axle - sin * t.side;
        const y = view.y + 0.045;
        const dx = x - t.x;
        const dz = z - t.z;
        const d = Math.hypot(dx, dz);
        if (t.on && d < EFFECTS.markStep) continue;
        const nx = d ? (-dz / d) * w : 0;
        const nz = d ? (dx / d) * w : 0;
        if (t.on && d < 4) {
          positions.setXYZ(next * 4, t.x - t.lx, t.y, t.z - t.lz);
          positions.setXYZ(next * 4 + 1, t.x + t.lx, t.y, t.z + t.lz);
          positions.setXYZ(next * 4 + 2, x + nx, y, z + nz);
          positions.setXYZ(next * 4 + 3, x - nx, y, z - nz);
          positions.needsUpdate = true;
          next = (next + 1) % count;
        }
        t.lx = t.on ? nx : 0;
        t.lz = t.on ? nz : 0;
        t.x = x;
        t.y = y;
        t.z = z;
        t.on = true;
      }
    },
  };
}
