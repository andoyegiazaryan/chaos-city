// Neon signs are pictures, never words. Each picture is about 2 x 2 and centered on 0, 0.
import { Path, Shape } from 'three';

const circle = (x, y, r) => new Shape().absarc(x, y, r, 0, Math.PI * 2);
const polygon = (points) => {
  const s = new Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return s;
};
const star = () => polygon(Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 0.42 : 1;
  const a = Math.PI / 2 + (i * Math.PI) / 5;
  return [Math.cos(a) * r, Math.sin(a) * r];
}));
const heart = () => {
  const s = new Shape();
  s.moveTo(0, -0.95);
  s.bezierCurveTo(-1.5, 0.1, -0.9, 1.15, 0, 0.45);
  s.bezierCurveTo(0.9, 1.15, 1.5, 0.1, 0, -0.95);
  return s;
};

export const PICTURES = {
  star: () => [[star(), '#ffe14d']],
  heart: () => [[heart(), '#ff3d6e']],
  bolt: () => [[polygon([[0.25, 1], [-0.6, -0.1], [-0.08, -0.1], [-0.25, -1], [0.6, 0.2], [0.08, 0.2]]), '#ffe14d']],
  pizza: () => [
    [polygon([[-0.8, 0.7], [0, -1], [0.8, 0.7]]), '#ffc23d'],
    [polygon([[-0.92, 0.72], [0.92, 0.72], [0.8, 0.98], [-0.8, 0.98]]), '#ff8a3d'],
    [circle(-0.3, 0.38, 0.17), '#ff3d4d'], [circle(0.3, 0.3, 0.17), '#ff3d4d'], [circle(0, -0.25, 0.17), '#ff3d4d'],
  ],
  icecream: () => [
    [polygon([[-0.42, 0], [0, -1], [0.42, 0]]), '#ffb35c'],
    [circle(-0.26, 0.22, 0.36), '#ff7ab8'], [circle(0.26, 0.22, 0.36), '#7af0d0'], [circle(0, 0.6, 0.38), '#fff3d6'],
  ],
  note: () => [
    [circle(-0.42, -0.6, 0.32), '#3df2ff'], [circle(0.48, -0.42, 0.32), '#3df2ff'],
    [polygon([[-0.26, -0.6], [-0.1, -0.6], [-0.1, 0.55], [0.64, 0.72], [0.64, -0.42], [0.8, -0.42], [0.8, 1], [-0.26, 0.78]]), '#3df2ff'],
  ],
  fish: () => {
    const body = new Shape().absellipse(-0.15, 0, 0.75, 0.46, 0, Math.PI * 2);
    body.holes.push(new Path().absarc(-0.55, 0.1, 0.1, 0, Math.PI * 2));
    return [[body, '#4dd8ff'], [polygon([[0.45, 0], [1, 0.45], [1, -0.45]]), '#ff8a3d']];
  },
  car: () => [
    [polygon([[-1, -0.3], [1, -0.3], [1, 0.05], [0.6, 0.15], [0.3, 0.55], [-0.4, 0.55], [-0.7, 0.15], [-1, 0.1]]), '#ff3d9a'],
    [polygon([[-0.5, 0.15], [0.42, 0.15], [0.2, 0.43], [-0.32, 0.43]]), '#ffe9fb'],
    [circle(-0.55, -0.33, 0.23), '#3df2ff'], [circle(0.55, -0.33, 0.23), '#3df2ff'],
  ],
};
