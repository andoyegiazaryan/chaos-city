import { CAR, SOUND } from '../config.js';
import { logError } from '../log.js';

// All sounds are made here, there are no sound files.
const HITS = { cone: 420, box: 190, bin: 520, fence: 300, bench: 230, lamp: 640, stand: 150 };

export function createSound(on) {
  let context;
  let master;
  let engine;
  let skid;
  let noise;
  let enabled = on;
  let playing = false;
  let lastHit = 0;

  function build() {
    context = new (window.AudioContext ?? window.webkitAudioContext)();
    master = context.createGain();
    master.gain.value = 0;
    const limiter = context.createDynamicsCompressor();
    master.connect(limiter).connect(context.destination);

    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    const volume = context.createGain();
    volume.gain.value = 0;
    const tones = [['sawtooth', 1], ['square', 0.5], ['sawtooth', 1.51]].map(([type, times]) => {
      const tone = context.createOscillator();
      tone.type = type;
      tone.connect(filter);
      tone.start();
      return { tone, times };
    });
    filter.connect(volume).connect(master);
    engine = { tones, filter, volume };

    const hiss = context.createBufferSource();
    hiss.buffer = noise;
    hiss.loop = true;
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1500;
    band.Q.value = 3.5;
    skid = context.createGain();
    skid.gain.value = 0;
    hiss.connect(band).connect(skid).connect(master);
    hiss.start();
  }

  const applyVolume = () => master?.gain.setTargetAtTime(enabled && playing ? SOUND.master : 0, context.currentTime, 0.04);

  function hit(pitch, power, length) {
    const now = context.currentTime;
    if (now - lastHit < 0.03) return;
    lastHit = now;
    const loud = SOUND.hit * Math.min(1, 0.25 + power / 25);
    const burst = context.createBufferSource();
    burst.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(pitch * 9, now);
    filter.frequency.exponentialRampToValueAtTime(pitch, now + length);
    const fade = context.createGain();
    fade.gain.setValueAtTime(loud, now);
    fade.gain.exponentialRampToValueAtTime(0.001, now + length);
    burst.connect(filter).connect(fade).connect(master);
    burst.start(now, Math.random() * 0.5, length);

    const thud = context.createOscillator();
    thud.frequency.setValueAtTime(pitch, now);
    thud.frequency.exponentialRampToValueAtTime(pitch * 0.4, now + length);
    const thudFade = context.createGain();
    thudFade.gain.setValueAtTime(loud * 0.7, now);
    thudFade.gain.exponentialRampToValueAtTime(0.001, now + length);
    thud.connect(thudFade).connect(master);
    thud.start(now);
    thud.stop(now + length);
  }

  return {
    get enabled() { return enabled; },
    /** Safari allows sound only after a tap, and stops it after a phone call. So call this on every tap. */
    unlock() {
      try {
        if (!context) build();
        if (context.state !== 'running') context.resume();
      } catch (e) {
        logError(`Sound: ${e.message}`);
      }
    },
    setEnabled(value) { enabled = value; applyVolume(); },
    setPlaying(value) { playing = value; if (context) applyVolume(); },
    event(e) {
      if (!context || !enabled) return;
      if (e.type === 'smash') hit(HITS[e.kind] * (0.85 + Math.random() * 0.3), e.power, 0.22);
      else if (e.type === 'crash') hit(95, e.power, 0.35);
      else if (e.type === 'land') hit(70, e.power * 1.5, 0.28);
    },
    update(car) {
      if (!context) return;
      const now = context.currentTime;
      const pace = Math.abs(car.speed) / CAR.topSpeed;
      // Four gears: the tone climbs, then drops and climbs again.
      const gear = Math.min(3, Math.floor(pace * 4));
      const inGear = pace * 4 - gear;
      const pitch = 46 + gear * 9 + inGear * 46 + (car.onGround ? 0 : 25);
      for (let i = 0; i < engine.tones.length; i++) engine.tones[i].tone.frequency.setTargetAtTime(pitch * engine.tones[i].times, now, 0.05);
      engine.filter.frequency.setTargetAtTime(260 + pace * 900 + (car.gas ? 420 : 0), now, 0.07);
      engine.volume.gain.setTargetAtTime(SOUND.engine * (car.gas ? 1 : 0.55), now, 0.07);
      const slide = car.onGround ? Math.min(1, Math.max(0, Math.abs(car.side) - CAR.skidFrom) / 7) : 0;
      skid.gain.setTargetAtTime(SOUND.skid * slide, now, 0.05);
    },
  };
}
