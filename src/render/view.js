import { LOOP, QUALITY } from '../config.js';
import { createStage } from './scene.js';
import { createCity } from './city.js';
import { createProps } from './props.js';
import { createCarView } from './car.js';
import { createCamera } from './camera.js';
import { createEffects } from './effects.js';

const PLAYER_COLOR = '#a6f52b';

/** Everything that is drawn. It reads the state and never changes it. */
export function createView(canvas, state, world) {
  const stage = createStage(canvas);
  const cam = createCamera();
  const city = createCity(world);
  const props = createProps(state);
  const effects = createEffects();
  const cars = state.cars.map((car) => createCarView(car, PLAYER_COLOR));
  stage.scene.add(city, props.group, effects.group, ...cars.map((c) => c.root));

  const stats = { fps: 0, calls: 0, triangles: 0 };
  let frames = 0;
  let measured = 0;

  const resize = () => { stage.resize(); cam.resize(); };
  addEventListener('resize', resize);
  resize();

  return {
    stats, stage,
    event(e) {
      effects.event(e);
      if (e.type === 'crash' || e.type === 'land') cam.hit(e.power);
      else if (e.type === 'smash') cam.hit(e.power * 0.12);
      else if (e.type === 'rescue') cam.jumpTo();
    },
    draw(alpha, seconds) {
      props.update(alpha / LOOP.stepsPerSecond, cam.camera.position);
      for (let i = 0; i < cars.length; i++) cars[i].update(alpha, seconds);
      const player = state.players[0];
      const car = state.cars[player.car];
      const carView = cars[player.car];
      effects.update(car, carView, seconds, stage.effects, cam.camera.position);
      cam.update(carView, car, player.look, world, seconds, state.time);
      const angle = carView.heading + player.look;
      stage.follow(carView.x, carView.z, Math.sin(angle), Math.cos(angle), cam.camera, state.time);
      stage.renderer.render(stage.scene, cam.camera);
      stats.calls = stage.renderer.info.render.calls;
      stats.triangles = stage.renderer.info.render.triangles;
    },
    /** Lowers the quality when the average of the last seconds is too slow. */
    measure(seconds) {
      frames++;
      measured += seconds;
      if (measured < QUALITY.overSeconds) return;
      stats.fps = frames / measured;
      if (stats.fps < QUALITY.minFps && stage.level < QUALITY.levels.length - 1) stage.setQuality(stage.level + 1);
      frames = 0;
      measured = 0;
    },
    restartMeasure() { frames = 0; measured = 0; },
  };
}
