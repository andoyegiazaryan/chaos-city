import {
  BackSide, Color, DirectionalLight, Fog, HemisphereLight, Mesh, PCFShadowMap, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry,
  Vector3, WebGLRenderer,
} from 'three';
import { CAMERA, LIGHT, QUALITY } from '../config.js';

const SKY = { top: '#3a2470', middle: '#c2508a', low: '#ff8f6b', horizon: '#ffc583', sun: '#fff0b8' };
const FOG = '#f29a86';

export function createStage(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.fog = new Fog(FOG, LIGHT.fogNear, LIGHT.fogFar);
  const sunDirection = new Vector3(...LIGHT.sunDirection).normalize();

  scene.add(new HemisphereLight('#ffc9d8', '#8a6a9a', 2.1));
  const sun = new DirectionalLight('#ffb26b', 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(LIGHT.shadowMap, LIGHT.shadowMap);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.06;
  scene.add(sun, sun.target);

  const sky = createSky(sunDirection);
  const sea = createSea(sunDirection);
  scene.add(sky, sea);

  const focus = new Vector3();
  const across = new Vector3().crossVectors(new Vector3(0, 1, 0), sunDirection).normalize();
  const upward = new Vector3().crossVectors(sunDirection, across).normalize();
  let level = -1;
  let shadowDistance = 0;

  const stage = {
    renderer, scene, effects: true,
    get level() { return level; },

    setQuality(index) {
      level = Math.min(index, QUALITY.levels.length - 1);
      const q = QUALITY.levels[level];
      stage.effects = q.effects;
      shadowDistance = q.shadowDistance;
      const c = sun.shadow.camera;
      c.left = c.bottom = -shadowDistance;
      c.right = c.top = shadowDistance;
      c.near = 1;
      c.far = 320;
      c.updateProjectionMatrix();
      stage.resize();
    },

    resize() {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY.levels[level].pixelRatio));
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    },

    /** The one shadow light follows the player, in whole shadow pixels so that edges do not shimmer. */
    follow(x, z, lookX, lookZ, camera, time) {
      focus.set(x + lookX * shadowDistance * 0.55, 0, z + lookZ * shadowDistance * 0.55);
      const pixel = (shadowDistance * 2) / LIGHT.shadowMap;
      const a = Math.round(focus.dot(across) / pixel) * pixel - focus.dot(across);
      const b = Math.round(focus.dot(upward) / pixel) * pixel - focus.dot(upward);
      focus.addScaledVector(across, a).addScaledVector(upward, b);
      sun.target.position.copy(focus);
      sun.position.copy(focus).addScaledVector(sunDirection, 170);
      sky.position.copy(camera.position);
      sea.material.uniforms.time.value = time;
    },
  };
  stage.setQuality(0);
  return stage;
}

function createSky(sunDirection) {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new Color(SKY.top) }, middle: { value: new Color(SKY.middle) }, low: { value: new Color(SKY.low) },
      horizon: { value: new Color(SKY.horizon) }, sun: { value: new Color(SKY.sun) }, sunDirection: { value: sunDirection },
    },
    vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 top, middle, low, horizon, sun, sunDirection;
      varying vec3 dir;
      void main() {
        vec3 d = normalize(dir);
        float h = max(d.y, 0.0);
        float near = max(dot(d, sunDirection), 0.0);
        vec3 c = mix(horizon, low, smoothstep(0.0, 0.10, h));
        c = mix(c, middle, smoothstep(0.06, 0.30, h));
        c = mix(c, top, smoothstep(0.24, 0.75, h));
        // Flat clouds in long bands
        float band = sin(d.x * 5.0 + d.y * 34.0) + sin(d.z * 7.0 - d.y * 51.0 + 1.7) + sin((d.x - d.z) * 11.0 + d.y * 20.0);
        float cloud = smoothstep(1.25, 1.35, band) * smoothstep(0.05, 0.14, h) * (1.0 - smoothstep(0.34, 0.52, h));
        c = mix(c, mix(vec3(1.0, 0.50, 0.42), vec3(1.0, 0.80, 0.52), near), cloud * 0.55);
        c += sun * pow(near, 7.0) * 0.28;
        c = mix(c, sun, smoothstep(0.9915, 0.9925, near));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(new SphereGeometry(CAMERA.far * 0.9, 32, 16), material);
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return mesh;
}

function createSea(sunDirection) {
  const material = new ShaderMaterial({
    uniforms: {
      time: { value: 0 }, sunDirection: { value: sunDirection }, sun: { value: new Color('#ffe3a0') },
      near: { value: new Color('#3f6fa8') }, far: { value: new Color('#e88a8a') }, foam: { value: new Color('#ffe9d6') },
    },
    vertexShader: 'varying vec3 place; void main() { vec4 w = modelMatrix * vec4(position, 1.0); place = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform float time; uniform vec3 sunDirection, sun, near, far, foam;
      varying vec3 place;
      void main() {
        vec3 view = place - cameraPosition;
        float distance = length(view.xz);
        vec3 c = mix(near, far, smoothstep(30.0, 480.0, distance));
        float wave = sin(place.x * 0.55 + time * 0.9 + sin(place.z * 0.23) * 2.0) + sin(place.z * 0.8 - time * 1.1 + sin(place.x * 0.31) * 2.0);
        c = mix(c, c * 1.18, smoothstep(0.9, 1.0, wave));
        // The path of the sun on the water
        float toSun = max(dot(normalize(view.xz), normalize(sunDirection.xz)), 0.0);
        c = mix(c, sun, pow(toSun, 60.0) * (0.35 + 0.65 * smoothstep(0.2, 0.6, wave)) * 0.85);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(new PlaneGeometry(2400, 2400), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.4;
  return mesh;
}
