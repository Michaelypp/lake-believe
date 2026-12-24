// Who was at home that day. Eighteen people who had better things to do than look at an elephant. You only see them if you
// stand where their room used to be.
import { HOUSES } from './map.js';
import { SOIL, LANE } from './houses.js';
import { WATER } from './map.js';
import { at, HOUR } from './paths.js';
import { clamp } from '../gfx/math.js';

const DEG = Math.PI / 180, IN = SOIL + 0.375, UP = SOIL + 3.06;
const house = (id) => HOUSES.find((q) => q.id === id);
/** a place in a house, in its own measure: x along the front, z towards the door */
export const room = (id, x, z) => { const h = house(id), a = h.turn * DEG; return [h.x + x * Math.cos(a) + z * Math.sin(a), h.z - x * Math.sin(a) + z * Math.cos(a)]; };
/** where the stone stands that the donkey walks round */
export const MILL = room('w4', -2.0, -0.6);
/** the boat that isn't there in the morning */
const SKIFF = [33.4, 2.7];

/** the closed red doors, and who might be behind them. The first one who is in, is the one you hear */
export const DOORS = [['inn', 'strong'], ['w1', 'spinner'], ['w2', 'pila'], ['w3', 'bather'], ['w6', 'calli'], ['e1', 'lanternman'], ['e2', 'newmum'], ['e5', 'chess'], ['e6'], ['n3', 'thief'], ['n4', 'mahja'], ['n5'], ['home']].map(([id, ...who]) => { const h = house(id), a = h.turn * DEG, [x, z] = room(id, 0, h.d / 2); return { id, who, x, z, y: SOIL + 1.55, nx: Math.sin(a), nz: Math.cos(a) }; });
const SAYS = new Set(['eater', 'expecting']);
/** which of the lines in words().door fits this door at this hour */
export function inside(door, tau, cast) { for (const id of door.who) { const m = cast.find((c) => c.id === id), p = m?.at(tau); if (p && !p.hide && Math.hypot(p.x - door.x, p.z - door.z) < 8 && Math.abs((p.y ?? 0) - IN) < 1.5) return SAYS.has(p.mesh) ? p.mesh : id === 'thief' ? null : id; } return 'none'; }

/** where there is a lamp on after dark: x, z, from, to */
export const LAMPLIT = [['e2', 0.4, 0.2, 18.2, 22.2], ['n3', 0.6, 0.4, 17.8, 20.4], ['w2', 0.6, -0.2, 20.2, 22.2], ['n4', 0.5, 0.3, 18.2, 22.2], ['e5', 0.6, 0.3, 18.2, 22.2], ['w1', -0.4, 0.2, 18.2, 20.7], ['w3', 0.2, -0.4, 18.2, 19.3], ['e1', 0.4, -0.2, 17.6, 18.7], ['w6', -0.2, 0, 18.2, 20.6], ['inn', 0.4, 0.4, 18.4, 21]].map(([id, x, z, a, b]) => [...room(id, x, z), a, b]);

export function indoors({ put, thing, T, box }) {
  const gone = { hide: true }, on = (t, hours) => hours.some(([a, b]) => t >= at(a) && t < at(b));
  const stay = (id, x, z, turn, hours, o = {}) => { const [X, Z] = room(id, x, z), q = { x: X, z: Z, y: IN, yaw: (house(id).turn + turn) * DEG, still: true, ...o }; return (t) => (on(t, hours) ? q : gone); };
  const seat = { w: 0.42, h: 1.62, home: true };

  // the inn: the circus sleeps here
  put('strong', 'strong', '#f2b632', stay('inn', 0.2, -0.1, 0, [[6, 8.3], [10, 14.2], [18.6, 20.9]], { do: 'lift' }), { w: 0.62, h: 1.98, home: true });
  // the cloth merchant's daughter, upstairs at the open window
  put('miss', 'miss', '#ea6f90', stay('e3', 1.16, 2.35, 0, [[6.4, 14.4], [17.6, 20.8]], { y: UP + 0.02, do: 'read' }), { h: 1.68, home: true });
  // nine at night. Two people less, and a trunk
  const B = (t) => { const u = clamp((t - at(21.58)) / HOUR / 0.42), x = SKIFF[0] + 24 * u * u; return { x, z: SKIFF[1] - 1.6 * clamp(u * 3), y: WATER.then, yaw: Math.PI / 2, roll: 0.02 * Math.sin(t * 1.3), walk: u > 0 ? 0.1 : 0 }; };
  thing('skiff', 'ferry', B, { w: 0.75, d: 2.4, h: 1.5, need: 0.45, floats: true, solids: (p) => box(p, 0.62, 2.1, -0.3, 0.38) });
  const E = T([[21.0, [25.4, 17.6], { look: 0 }], [21.02, [25.4, 17.6], { look: 180 }], [21.36, [31.6, 5.7], { via: [[25.8, 9.4], [28.6, 6.4]] }], [21.44, [32.8, 4.6], { via: [] }]]);
  put('elope', 'elope', '#5d7a4a', (t) => { if (t < at(21.0)) return gone; if (t < at(21.45)) return E(t); const b = B(t), u = clamp((t - at(21.45)) / 1.3); return { x: 32.8 + (b.x - 0.3 - 32.8) * u, z: 4.6 + (b.z - 4.6) * u, y: LANE + (b.y + 0.38 - LANE) * u + 0.35 * Math.sin(Math.PI * u), yaw: Math.PI / 2 * (1 - clamp((t - at(21.45)) / 4) * 0.55), roll: 0.03 * Math.sin(t * 1.3), still: true }; }, { w: 0.72, h: 2.2 });

  // once a week, and today of all days. That's why he isn't in the big picture
  put('bather', 'bather', '#e8b48a', stay('w3', -0.1, 0.35, 0, [[16.1, 19.2]], { do: 'sing' }), { w: 0.66, h: 1.5, home: true });
  // round and round the stone
  put('donkey', 'donkey', '#8b8f9c', (t) => { if (!on(t, [[6, 11.4], [13, 17.4]])) return { x: MILL[0] + 1.3, z: MILL[1] + 1.4, y: IN, yaw: 2.4, still: true, do: 'graze' }; const a = t * 0.62; return { x: MILL[0] + Math.sin(a) * 1.55, z: MILL[1] + Math.cos(a) * 1.55, y: IN, yaw: a + Math.PI / 2, walk: 0.9 }; }, { w: 0.42, d: 0.75, h: 1.55, person: false, home: true });
  put('spinner', 'spinner', '#7d5aa6', stay('w1', -1.9, 1.0, 8, [[6, 11.6], [12.8, 20.6]]), seat);
  // it is time to get up, and it is time to go to bed, and they are not doing either
  for (const [id, color, x, off] of [['pila', '#6fb0e0', 1.85, 0], ['pilb', '#ef8f4a', 2.75, 1.6]]) { const [X, Z] = room('w2', x, -2.15); put(id, 'pillow', color, (t) => (on(t, [[6, 7.3], [20.4, 22.1]]) ? { x: X, z: Z, y: IN + 0.64 + 0.42 * Math.abs(Math.sin(t * 4.4 + off)), yaw: (house('w2').turn + (off ? -58 : 58)) * DEG, still: true, roll: 0.07 * Math.sin(t * 4.4 + off) } : gone), { h: 1.5, home: true }); }
  put('lanternman', 'lanternman', '#5d7389', stay('e1', 0.5, -1.15, 0, [[6, 12.1], [12.9, 18.6]]), seat);
  put('calli', 'calli', '#2f3950', stay('w6', -1.4, 1.2, 10, [[6.4, 14.9], [17.6, 20.5]], { do: 'busy' }), { h: 1.75, home: true });
  put('chess', 'chess', '#3f5f8a', stay('e5', 0.6, 0.3, 0, [[6.5, 22.1]]), { w: 1.2, h: 1.6, home: true });
  // three of them, and an empty chair
  for (const [id, mesh, color, x, z, turn] of [['mahja', 'mahj', '#c9455a', 0.5, -0.72, 0], ['mahjb', 'mahjb', '#3f8f7a', -0.52, 0.3, 90], ['mahjc', 'mahj', '#7a62b0', 1.52, 0.3, -90]]) put(id, mesh, color, stay('n4', x, z, turn, [[12.6, 22.1]]), seat);

  // out at the back, where things dry
  const out = (x, z, look, hours, o = {}) => { const q = { x, z, y: LANE - 0.09, yaw: look * DEG, still: true, ...o }; return (t) => (on(t, hours) ? q : gone); }, day = [[6.3, 14.6], [17.7, 19]];
  put('dyer', 'dyer', '#3f8fd6', out(41.7, 44.2, -150, day)); put('brolly', 'brolly', '#ea6f90', out(26.4, 35.3, 12, day), { w: 0.42, h: 1.62 }); put('stirrer', 'stirrer', '#7f9a6a', out(-22.9, -15.5, -90, day, { do: 'busy' })); put('carpenter', 'carpenter', '#d9b64a', out(47.6, 12.5, 6, day, { do: 'busy' })); put('noodler', 'noodler', '#6f8fb0', out(-36.5, 29.6, -80, day), { w: 0.6 });

  // everybody is looking up. He isn't
  const [hx, hz] = room('n3', 0, 2.2), [ex, ez] = room('n3', 0.95, 0.75), SN = T([[14.95, [-13.9, -42.6], { look: -90 }], [15.12, [-13.9, -42.6], { look: -90, do: 'peer' }], [15.72, [-13.2, -27.2], { via: [[-12.4, -39.6], [-11.9, -33]] }], [15.8, [hx, hz], { via: [] }]]);
  put('thief', 'sneak', '#6f7a4a', (t) => { if (t >= at(14.95) && t < at(15.8)) { const p = SN(t); return { ...p, mesh: 'sneak' }; } return t >= at(17.9) && t < at(20.3) ? { x: ex, z: ez, y: IN, yaw: house('n3').turn * DEG, mesh: 'eater', still: true } : gone; }, { w: 0.46, h: 1.68 });

  // the house behind the photographer's
  const [bx, bz] = room('e2', 1.75, -2.1), BORN = at(20.62);
  put('newmum', 'newmum', '#f2ebdc', (t) => ({ x: bx, z: bz, y: IN, yaw: house('e2').turn * DEG, still: true, mesh: t < BORN ? 'expecting' : 'newmum' }), { w: 0.66, d: 1.0, h: 1.55, home: true });
  const W = T([[17.0, [18.0, 5.8], { look: 180 }], [17.9, [14.3, 24.6], { via: [[13.2, 7], [12.9, 18]] }], [18.1, room('e2', 0, 4.6), { via: [] }], [18.25, room('e2', 0.1, 0.4), { via: [room('e2', 0, 3.2)] }], [20.6, room('e2', 0.1, 0.4), { look: 40 }], [20.7, room('e2', 0.35, -1.1), { via: [] }], [22.1, room('e2', 0.35, -1.1), { look: 0 }]]);
  put('midwife', 'midwife', '#6f8fb0', (t) => (t < at(17.0) ? gone : W(t)), { h: 1.72 });
  const door = room('e2', 0, 4.7), side = room('e2', 1, 4.7), D = T([[20.62, door], [20.8, door], [21.12, [3.4, 8.6], { via: [[13.2, 24], [12.9, 9.5]] }], [21.3, [3.4, 8.6]], [21.62, door, { via: [[12.9, 9.5], [13.2, 24]] }], [21.74, room('e2', -0.5, -0.9), { via: [room('e2', 0, 3.2)] }], [22.1, room('e2', -0.5, -0.9), { look: 120 }]]);
  put('dad', 'dad', '#efe7d6', (t) => {
    if (t >= BORN) { const p = D(t); return { ...p, mesh: 'dadup', do: p.walk ? undefined : 'jump' }; }
    const u = (t * 0.22) % 2, k = u < 1 ? u : 2 - u, s = (k - 0.5) * 3.6, dx = side[0] - door[0], dz = side[1] - door[1]; return { x: door[0] + dx * s, z: door[1] + dz * s, y: LANE - 0.08, yaw: Math.atan2(dx, dz) + (u < 1 ? 0 : Math.PI), walk: 1.2 };
  }, { h: 1.72 });
}
