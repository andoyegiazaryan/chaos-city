import { errors } from '../log.js';
import { VERSION } from './update.js';

// For the parent, not for the player: technical words, the same in every language.
function systemVersion() {
  const ua = navigator.userAgent;
  const os = ua.match(/OS (\d+[_\d]*) like Mac/)?.[1].replaceAll('_', '.');
  // New iPhones report an old system number, so show the Safari version too.
  const safari = ua.match(/Version\/([\d.]+)/)?.[1];
  return `iOS ${os ?? '-'} / Safari ${safari ?? '-'}`;
}

export function createDebugPanel(view) {
  const el = document.createElement('pre');
  el.className = 'debug';
  el.hidden = true;
  const show = () => {
    const { fps, calls, triangles } = view.stats;
    const { renderer, level } = view.stage;
    el.textContent = [
      `v ${VERSION}   ${systemVersion()}`,
      `${innerWidth} x ${innerHeight} @${devicePixelRatio}   ratio ${renderer.getPixelRatio()}`,
      `FPS ${fps.toFixed(0)}   quality ${level}   calls ${calls}   tris ${(triangles / 1000).toFixed(0)}k`,
      ...(errors.length ? errors.map((e) => `! ${e.slice(0, 110)}`) : ['no errors']),
    ].join('\n');
  };
  let timer = 0;
  return {
    el,
    toggle() {
      el.hidden = !el.hidden;
      clearInterval(timer);
      if (el.hidden) return;
      show();
      timer = setInterval(show, 500);
    },
  };
}
