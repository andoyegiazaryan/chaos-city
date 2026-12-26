import { AdditiveBlending, CircleGeometry, Color, Mesh, MeshBasicMaterial, Matrix4 } from 'three';
import { Builder } from './builder.js';
import { createCarModel } from './car-model.js';

const mix = (a, b, t) => a + (b - a) * t;
const WHEEL_RADIUS = 0.38;
const DARK = new Color('#8a8a8a');
const BRIGHT = new Color('#ffffff');

export function createCarView(car, color) {
  const model = createCarModel(color);
  const { root, body, wheels, tailMaterial } = model;
  root.rotation.order = 'YXZ';

  const beam = new Builder();
  const disc = new CircleGeometry(1, 16);
  disc.rotateX(-Math.PI / 2);
  beam.add(disc, new Matrix4().makeScale(3, 1, 7), '#ffe9b0');
  for (let i = 0; i < beam.colors.length; i += 9) for (let j = 0; j < 6; j++) beam.colors[i + j] = 0;
  const light = new Mesh(beam.build(), new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, blending: AdditiveBlending, depthWrite: false, fog: false }));
  light.position.set(0, 0.09, 8);
  light.renderOrder = 1;
  root.add(light);

  const view = {
    root, model, x: car.x, y: car.y, z: car.z, heading: car.heading,
    update(alpha, seconds) {
      view.x = mix(car.lastX, car.x, alpha);
      view.y = mix(car.lastY, car.y, alpha);
      view.z = mix(car.lastZ, car.z, alpha);
      const turn = Math.atan2(Math.sin(car.heading - car.lastHeading), Math.cos(car.heading - car.lastHeading));
      view.heading = car.lastHeading + turn * alpha;
      root.position.set(view.x, view.y, view.z);
      root.rotation.set(-car.pitch, view.heading, 0);

      // The body leans in turns and dips when braking. This is only a picture, the rules do not know it.
      const soft = Math.min(1, 9 * seconds);
      const lean = Math.max(-0.11, Math.min(0.11, -car.steer * car.speed * 0.0042 - car.side * 0.006));
      const dip = car.braking ? 0.045 : car.gas && car.speed < 24 ? -0.035 : 0;
      body.rotation.z += (lean - body.rotation.z) * soft;
      body.rotation.x += (dip - body.rotation.x) * soft;
      body.position.y += ((car.onGround ? 0 : 0.1) - body.position.y) * soft;

      const roll = (car.speed / WHEEL_RADIUS) * seconds;
      for (let i = 0; i < 4; i++) {
        wheels[i].rotation.x += roll;
        if (i < 2) wheels[i].rotation.y = -car.steer * 0.5;
      }
      tailMaterial.color.copy(car.braking ? BRIGHT : DARK);
      light.visible = car.y < 0.1;
    },
  };
  return view;
}
