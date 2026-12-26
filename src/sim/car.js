import { CAR } from '../config.js';
import { contact, groundAt, pushOut } from './collision.js';
import { nearestRoad } from './world.js';
import { emit } from '../state.js';

const PASSES = 6;
const LEFT_OVER = 0.03;
const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const mix = (a, b, t) => a + (b - a) * t;
const road = { x: 0, z: 0, heading: 0 };

// Forward is (sin h, cos h). The car's right side is (-cos h, sin h).
export function stepCar(state, world, car, input, dt) {
  car.lastX = car.x;
  car.lastY = car.y;
  car.lastZ = car.z;
  car.lastHeading = car.heading;
  car.gas = input.gas;
  car.braking = input.brake && car.speed > 0.5;

  steerAndDrive(car, input, dt);
  car.x += car.vx * dt;
  car.z += car.vz * dt;
  collide(state, world, car);
  followGround(state, world, car, dt);
  readSpeed(car);
  car.skidding = car.onGround && Math.abs(car.side) > CAR.skidFrom;
  checkStuck(state, world, car, dt);
}

function readSpeed(car) {
  const sin = Math.sin(car.heading);
  const cos = Math.cos(car.heading);
  car.speed = car.vx * sin + car.vz * cos;
  car.side = -car.vx * cos + car.vz * sin;
}

function steerAndDrive(car, input, dt) {
  car.steer += (clamp(input.steer, -1, 1) - car.steer) * Math.min(1, CAR.steerResponse * dt);
  const pace = Math.min(1, Math.abs(car.speed) / CAR.topSpeed);

  let turn = Math.min(Math.abs(car.speed) / CAR.turnRadius, mix(CAR.turnRateSlow, CAR.turnRateFast, pace));
  if (car.speed < 0) turn = -turn;
  // Against a wall the car is too slow to turn, so help it to get away.
  if (car.touchingWall && input.gas) turn = Math.max(turn, CAR.wallSteerRate);
  if (!car.onGround) turn *= CAR.airSteer;
  car.heading -= car.steer * turn * dt;

  if (!car.onGround) return;
  readSpeed(car);
  let { speed, side } = car;

  if (input.brake) {
    speed = speed > 0.5
      ? Math.max(0, speed - CAR.brake * dt)
      : Math.max(-CAR.reverseSpeed, speed - CAR.reverseAcceleration * dt);
  } else if (input.gas) {
    const push = speed < 0 ? CAR.brake : mix(CAR.startAcceleration, CAR.endAcceleration, pace);
    speed = Math.min(CAR.topSpeed, speed + push * dt);
  } else {
    speed -= Math.sign(speed) * Math.min(Math.abs(speed), CAR.rollingDrag * dt);
  }

  // Less grip when fast, so the car drifts. Part of the sideways speed becomes forward speed again.
  const before = Math.hypot(speed, side);
  const grip = mix(CAR.gripSlow, CAR.gripFast, pace);
  side *= Math.exp(-grip * dt);
  const lost = before - Math.hypot(speed, side);
  if (input.gas && speed > 0) speed = Math.min(CAR.topSpeed, speed + lost * CAR.driftSpeedKept);

  const sin = Math.sin(car.heading);
  const cos = Math.cos(car.heading);
  car.vx = sin * speed - cos * side;
  car.vz = cos * speed + sin * side;
}

/** Moves the car out of everything solid. Returns the overlap that is left. */
function collide(state, world, car) {
  car.touchingWall = false;
  let hardest = 0;
  let hitX = 0;
  let hitZ = 0;
  for (let pass = 0; pass < PASSES; pass++) {
    let clear = true;
    for (let i = 0; i < CAR.circles.length; i++) {
      const ahead = CAR.circles[i];
      const ox = Math.sin(car.heading) * ahead;
      const oz = Math.cos(car.heading) * ahead;
      if (!pushOut(world.grid, car.x + ox, car.z + oz, CAR.radius, reach(car, ahead))) continue;
      const { nx, nz, depth } = contact;
      if (depth > LEFT_OVER / 2) clear = false;
      car.touchingWall = true;
      car.x += nx * depth;
      car.z += nz * depth;
      const into = -(car.vx * nx + car.vz * nz);
      if (into > 0) {
        car.vx += nx * into * (1 + CAR.bounce);
        car.vz += nz * into * (1 + CAR.bounce);
        // Turn along the wall, so that the car slides on instead of stopping dead.
        car.heading += clamp((oz * nx - ox * nz) * into * CAR.wallTurn, -CAR.wallTurnMax, CAR.wallTurnMax);
        if (into > hardest) {
          hardest = into;
          hitX = car.x + ox - nx * CAR.radius;
          hitZ = car.z + oz - nz * CAR.radius;
        }
      }
    }
    if (clear) break;
  }
  if (hardest > 2) emit(state, 'crash', hitX, car.y + 0.6, hitZ, hardest);

  if (overlap(world, car) > LEFT_OVER) {
    // Squeezed between two things. The place from the step before was free.
    car.x = car.lastX;
    car.z = car.lastZ;
    car.heading = car.lastHeading;
    car.vx = 0;
    car.vz = 0;
    if (overlap(world, car) > LEFT_OVER) toRoad(state, world, car);
  }
}

/** How high something must be to stop this part of the car. On a ramp the ends are higher or lower. */
const reach = (car, ahead) => car.y + CAR.stepUp + Math.abs(ahead) * 0.4;

export function overlap(world, car) {
  let most = 0;
  for (let i = 0; i < CAR.circles.length; i++) {
    const ahead = CAR.circles[i];
    const x = car.x + Math.sin(car.heading) * ahead;
    const z = car.z + Math.cos(car.heading) * ahead;
    if (pushOut(world.grid, x, z, CAR.radius, reach(car, ahead))) most = Math.max(most, contact.depth);
  }
  return most;
}

function followGround(state, world, car, dt) {
  const ax = Math.sin(car.heading) * CAR.axle;
  const az = Math.cos(car.heading) * CAR.axle;
  const high = car.y + CAR.stepUp + CAR.axle * 0.4;
  const front = groundAt(world.grid, car.x + ax, car.z + az, high);
  const back = groundAt(world.grid, car.x - ax, car.z - az, high);
  const middle = groundAt(world.grid, car.x, car.z, car.y + CAR.stepUp);
  const ground = Math.max(middle, (front + back) / 2);

  const wasOnGround = car.onGround;
  car.vy -= CAR.gravity * dt;
  const y = car.y + car.vy * dt;
  if (y <= ground) {
    const fall = -car.vy;
    car.onGround = true;
    // Going up a ramp gives the upward speed for the jump at its end.
    const rise = (ground - car.y) / dt;
    car.vy = wasOnGround ? clamp(rise, 0, Math.abs(car.speed) * CAR.maxLiftPerSpeed) : 0;
    car.y = ground;
    if (!wasOnGround && fall > 3) emit(state, 'land', car.x, car.y, car.z, fall);
  } else {
    car.y = y;
    car.onGround = y - ground < 0.06;
  }
  const slope = car.onGround ? Math.atan2(front - back, CAR.axle * 2) : clamp(car.vy * 0.03, -0.3, 0.3);
  car.pitch += (slope - car.pitch) * Math.min(1, (car.onGround ? 18 : 4) * dt);
}

function checkStuck(state, world, car, dt) {
  const moved = Math.hypot(car.x - car.stuckX, car.z - car.stuckZ);
  if (moved > CAR.stuckDistance) {
    car.stuckTime = 0;
    car.stuckX = car.x;
    car.stuckZ = car.z;
    return;
  }
  // Letting go of the gas for a moment does not start the count again.
  if (car.gas) car.stuckTime += dt;
  if (car.stuckTime >= CAR.stuckSeconds) toRoad(state, world, car);
}

export function toRoad(state, world, car) {
  nearestRoad(world, car.x, car.z, car.heading, road);
  car.x = car.lastX = car.stuckX = road.x;
  car.z = car.lastZ = car.stuckZ = road.z;
  car.heading = car.lastHeading = road.heading;
  car.y = car.lastY = 0;
  car.vx = car.vy = car.vz = car.speed = car.side = car.pitch = car.stuckTime = 0;
  car.onGround = true;
  car.touchingWall = false;
  emit(state, 'rescue', car.x, car.y, car.z, 1);
}
