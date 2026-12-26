// ALL tuning numbers. Units: metres, seconds, radians.

export const LOOP = { stepsPerSecond: 60, maxStepsPerFrame: 5 };

export const CAR = {
  topSpeed: 30,
  reverseSpeed: 10,
  startAcceleration: 14,
  endAcceleration: 6,
  reverseAcceleration: 10,
  brake: 30,
  rollingDrag: 5,
  steerResponse: 9,
  turnRadius: 5.5,
  turnRateSlow: 2.5,
  turnRateFast: 1.25,
  gripSlow: 11,
  gripFast: 3.4,
  driftSpeedKept: 0.6,
  skidFrom: 3.2,
  airSteer: 0.35,
  gravity: 21,
  maxLiftPerSpeed: 0.42,
  stepUp: 0.5,
  axle: 1.32,
  circles: [1.25, 0, -1.25],
  radius: 0.95,
  height: 1.4,
  bounce: 0.18,
  wallTurn: 0.012,
  wallTurnMax: 0.07,
  wallSteerRate: 1.3,
  stuckSeconds: 3,
  stuckDistance: 1.5,
};

export const LOOK = { returnAfter: 2, returnSpeed: 4, perPixel: 0.008 };

// r: hit circle, h: height, slow: share of the car's speed that is lost, lift: how high it flies
export const PROPS = {
  cone: { r: 0.35, h: 0.8, slow: 0, lift: 7 },
  box: { r: 0.55, h: 1, slow: 0.012, lift: 5.5 },
  bin: { r: 0.4, h: 1.1, slow: 0.01, lift: 6.5 },
  fence: { r: 1, h: 1.1, slow: 0.008, lift: 4.5 },
  bench: { r: 0.8, h: 0.9, slow: 0.02, lift: 5 },
  lamp: { r: 0.25, h: 5.4, slow: 0.04, lift: 4 },
  stand: { r: 1.5, h: 2.6, slow: 0.05, lift: 5 },
};
export const PROP_PHYSICS = {
  gravity: 18, bounce: 0.38, groundFriction: 0.62, push: 1.05, spin: 9, hitPause: 0.35,
  returnAfter: 60, hiddenDistance: 90, hiddenBehind: 14, stackReach: 1.5,
};

export const CAMERA = {
  distance: 7, distancePerSpeed: 0.05, height: 3.1, lookHeight: 1.35, lookAhead: 5,
  follow: 5.5, fov: 54, fovPerSpeed: 0.5, near: 0.4, far: 900,
  shake: 0.028, shakeMax: 0.45, shakeFade: 6, wallGap: 0.6, wallCheckSteps: 12, minDistance: 2.4,
};

export const LIGHT = {
  sunDirection: [0.5, 0.36, 0.79],
  shadowMap: 1024,
  fogNear: 90,
  fogFar: 520,
};

// nearCamera: flying things closer than this are not drawn, they would hide the road
export const EFFECTS = { nearCamera: 4.5, puffs: 90, marks: 420, markWidth: 0.24, markStep: 0.45 };

// Quality goes down one line at a time: pixel ratio first, then shadow distance, then effects.
export const QUALITY = {
  minFps: 45,
  overSeconds: 3,
  levels: [
    { pixelRatio: 2, shadowDistance: 60, effects: true },
    { pixelRatio: 1.6, shadowDistance: 60, effects: true },
    { pixelRatio: 1.25, shadowDistance: 60, effects: true },
    { pixelRatio: 1.25, shadowDistance: 38, effects: true },
    { pixelRatio: 1, shadowDistance: 38, effects: true },
    { pixelRatio: 1, shadowDistance: 38, effects: false },
  ],
};

export const TOUCH = { steerRange: 62, deadZone: 0.06, slideReach: 26, debugHold: 3 };

export const SOUND = { master: 0.5, engine: 0.13, skid: 0.1, hit: 0.5 };
