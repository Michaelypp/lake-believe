import { MEMORIES } from './core/story.js';

const honey = [1, 0.74, 0.22], frost = [0.8, 0.9, 1];

// Light on the water lives in the world, so it also turns up in a photograph.
// Keep it separate from the stage's live particle list and from the puzzle.
export function decorate(scene, S, calm, meshes) {
  const { id, mark } = S.level;
  if (!['birthday', 'moving', 'shore', 'herturn'].includes(id)) return;
  const dots = scene.dots.slice(), t = calm ? 0 : S.time;
  scene.dots = dots;
  const light = (x, y, z, size, alpha, color = honey) => dots.push({ x, y, z, size, alpha, color });
  if (id === 'herturn' && S.asks[0].done && !S.asks[1].done) {
    for (let i = 0; i < 48; i++) {
      const a = Math.PI * i / 24;
      light(mark[0] + Math.cos(a), 0.065, mark[1] + Math.sin(a), 0.035, 0.65 + 0.12 * Math.sin(t * 2 + a));
    }
  }
  if (id === 'moving') {
    for (const { t: item } of S.spots) {
      if (!item?.visible || !MEMORIES.includes(item.kind) || S.packed?.some(([k]) => item.kind === k)) continue;
      for (let i = 0; i < 3; i++) {
        const a = t + 2.1 * i;
        light(item.x + 0.62 * Math.cos(a), 1.18 + 0.23 * Math.sin(a * 2), item.z + 0.62 * Math.sin(a), 0.037, 1);
      }
    }
  }
  if (id === 'shore' || id === 'birthday') {
    for (let i = 0; i < 17; i++) {
      const a = 2.4 * i, r = 24 + i % 4;
      light(Math.sin(a) * r, 0.65 + (i % 3) * 0.14, Math.cos(a) * r, 0.16, 0.62);
    }
    for (let i = 0; i < 42; i++) {
      const a = 2.4 * i, r = 4 + (i * 7) % 13;
      light(Math.cos(a) * r + Math.sin(t * 0.43 + i), 0.8 + 0.6 * Math.cos(a + t), Math.sin(a) * r, 0.035, 0.48 + 0.44 * Math.sin(t * 1.7 + a));
    }
    if (id === 'shore') {
      const figure = { x: 16, z: -18 };
      if (!S.visitorGone) scene.things.push({ ...figure, mesh: meshes.angler, y: 0, yaw: -0.6, scale: S.size('angler'), color: [0.13, 0.1, 0.18], phase: 1, base: 0 });
    }
  } else if (!calm) {
    const snow = id === 'herturn';
    for (let i = 0; i < 76; i++) {
      const y = 8 - ((i * 1.71 + t * (snow ? 0.38 : 0.68)) % 8);
      light(14 * Math.sin(i * 7.1) + Math.sin(t + i), y, 14 * Math.cos(i * 4.1), snow ? 0.022 : 0.036, Math.min(y, 0.5), snow ? frost : [1, 0.42, 0.09]);
    }
    // A flock sweeps across the far bank. Fade it out before the path repeats.
    const x = t * 1.7 % 72 - 18;
    for (let i = 0; i < 5; i++) {
      const wing = 0.5 + 0.45 * Math.sin(t * 3 + i);
      for (let j = -4; j <= 4; j++) light(x - i * 1.3 + j * 0.085, 6 + (i % 2) * i * 0.38 + Math.abs(j) * 0.075 * wing,
        -28 + i, 0.07, Math.min(0.85, (x + 18) / 5, (54 - x) / 5), frost);
    }
  }
}
