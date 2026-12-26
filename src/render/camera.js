import { PerspectiveCamera, Vector3 } from 'three';
import { CAMERA as C } from '../config.js';
import { insideSolid } from '../sim/collision.js';

const target = new Vector3();

export function createCamera() {
  const camera = new PerspectiveCamera(C.fov, 2, C.near, C.far);
  let yaw = null;
  let height = 0;
  let distance = C.distance;
  let shake = 0;

  return {
    camera,
    resize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    },
    hit(power) { shake = Math.min(C.shakeMax, shake + power * C.shake); },
    jumpTo() { yaw = null; },

    update(view, car, look, world, seconds, time) {
      const pace = Math.max(0, car.speed);
      if (yaw === null) { yaw = view.heading; height = view.y; }
      const turn = Math.atan2(Math.sin(view.heading - yaw), Math.cos(view.heading - yaw));
      yaw += turn * (1 - Math.exp(-C.follow * seconds));
      height += (view.y - height) * (1 - Math.exp(-10 * seconds));

      const angle = yaw + look;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const wanted = clearDistance(world, view, height, sin, cos, C.distance + pace * C.distancePerSpeed);
      // Quickly closer when a wall comes, slowly back again.
      distance += (wanted - distance) * (wanted < distance ? 1 - Math.exp(-25 * seconds) : 1 - Math.exp(-3 * seconds));
      const close = 1 - Math.min(1, distance / C.distance);
      camera.position.set(view.x - sin * distance, height + C.height + close * 1.6, view.z - cos * distance);

      shake *= Math.exp(-C.shakeFade * seconds);
      camera.position.x += Math.sin(time * 71) * shake;
      camera.position.y += Math.sin(time * 83 + 1) * shake;
      target.set(view.x + sin * C.lookAhead, height + C.lookHeight, view.z + cos * C.lookAhead);
      camera.lookAt(target);

      const fov = C.fov + pace * C.fovPerSpeed;
      if (Math.abs(camera.fov - fov) > 0.05) {
        camera.fov += (fov - camera.fov) * Math.min(1, 4 * seconds);
        camera.updateProjectionMatrix();
      }
    },
  };
}

/** How far back the camera can go before it would be in a house. */
function clearDistance(world, view, height, sin, cos, wanted) {
  const eye = height + C.height - 0.4;
  const reach = wanted + C.wallGap;
  for (let i = 1; i <= C.wallCheckSteps; i++) {
    const d = (reach * i) / C.wallCheckSteps;
    const x = view.x - sin * d;
    const z = view.z - cos * d;
    if (Math.abs(x) > world.limitX || Math.abs(z) > world.limitZ) continue; // Only the low railing is there.
    if (insideSolid(world.grid, x, z, eye)) return Math.max(C.minDistance, d - reach / C.wallCheckSteps - C.wallGap);
  }
  return wanted;
}
