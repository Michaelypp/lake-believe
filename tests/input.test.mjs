import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { Look } from '../src/input.js';

function aim() {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.innerWidth = 1000;
  globalThis.innerHeight = 600;
  const look = new Look(new EventTarget(), { sens: 1 });
  look.feet(true);
  look.on = true;
  look.locked = true;
  return look;
}
const key = (l, key, down) => l.key({ key, preventDefault() {} }, down);
const turn = (l, n) => Array.from({ length: n }, () => l.step(1 / 60)).reduce((a, b) => a + b, 0);

test('an unavailable mouse lock still allows dragging and left clicks, including on tablets', () => {
  for (const mode of ['unsupported', 'coarse', 'denied']) {
    const l = aim(), mouse = { pointerType: 'mouse', pointerId: 1, button: 0, clientX: 700, clientY: 160 };
    l.locked = false;
    let shots = 0, requests = 0;
    l.shoot = () => shots++;
    if (mode !== 'unsupported') l.el.requestPointerLock = () => { requests++; throw new Error('denied'); };
    l.touch = mode === 'coarse';
    l.lock();
    assert.equal(l.waiting, false);
    l.down(mouse);
    l.move({ ...mouse, clientX: 680 });
    l.up({ ...mouse, type: 'pointerup' });
    assert.ok(Math.abs(turn(l, 60) - 20 * l.scale() * 1.2) < 1e-8);
    assert.equal(shots, 0);
    for (const button of [0, 2]) {
      l.down({ ...mouse, button });
      l.up({ ...mouse, button, type: 'pointerup' });
    }
    assert.equal(shots, 1);
    assert.equal(requests, mode === 'denied' ? 1 : 0);
  }
});

test('somebody who comes by a link gets the mouse with the first click or key, not never', () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), active = { isActive: false };
  Object.defineProperty(globalThis, 'navigator', { value: { userActivation: active }, configurable: true });
  try {
    for (const how of ['click', 'key']) {
      const l = aim(); let asked = 0, shots = 0; l.locked = false; l.shoot = () => shots++; active.isActive = false;
      l.el.requestPointerLock = () => { asked++; if (!active.isActive) throw new Error('nobody has touched the page yet'); l.el.taken = true; };
      l.lock(); assert.equal(asked, 0, 'no need to ask, the answer is no'); assert.equal(l.noLock, undefined); assert.equal(l.waiting, true, 'and the player is told to click');
      active.isActive = true; if (how === 'click') l.down({ pointerType: 'mouse', pointerId: 1, button: 0, clientX: 500, clientY: 200 }); else key(l, 'w', true);
      assert.equal(asked, 1); assert.equal(l.el.taken, true); assert.equal(shots, 0, 'that click is not a photograph');
    }
    // refused once, given later: it must not stay with dragging after the next Esc
    const l = aim(); l.locked = false; l.noLock = true; l.el.requestPointerLock = () => {}; document.pointerLockElement = l.el; document.dispatchEvent(new Event('pointerlockchange')); assert.equal(l.locked, true); assert.equal(l.noLock, false);
  } finally { if (was) Object.defineProperty(globalThis, 'navigator', was); else delete globalThis.navigator; }
});

test('a touchscreen swipe with a captured mouse neither shoots nor doubles the turn', () => {
  const l = aim(), finger = { pointerType: 'touch', pointerId: 2, button: 0, clientX: 700, clientY: 160 };
  l.shoot = () => assert.fail('unexpected shutter');
  l.down(finger);
  l.move({ ...finger, clientX: 675, movementX: -25, movementY: 0 });
  l.up({ ...finger, type: 'pointerup' });
  assert.ok(Math.abs(turn(l, 60) - 25 * l.scale() * 1.35) < 1e-8);
});

test('buttons and sliders receive their native keys and cannot trap a held arrow', () => {
  const l = aim(), button = { closest: () => true }, slider = { type: 'range', matches: () => true };
  const send = (key, target, down = true) => l.key({ key, target, preventDefault: () => assert.fail('blocked control') }, down);
  l.shoot = () => assert.fail('unexpected shutter');
  send('Enter', button);
  send(' ', button);
  send('ArrowRight', slider);
  assert.equal(turn(l, 2), 0);
  key(l, 'ArrowRight', true);
  assert.ok(turn(l, 2) > 0);
  send('ArrowRight', slider, false);
  assert.equal(turn(l, 2), 0);
  l.key({ key: 'h', ctrlKey: true, preventDefault: () => assert.fail('blocked shortcut') }, true);
});

test('a tap on a viewfinder button releases focus while a keyboard click keeps it', () => {
  const l = aim();
  let blurred = 0, shots = 0;
  l.shoot = () => shots++;
  window.closest = () => ({ blur: () => blurred++ });
  window.dispatchEvent(Object.assign(new Event('click'), { detail: 0 }));
  assert.equal(blurred, 0);
  window.dispatchEvent(Object.assign(new Event('click'), { detail: 1 }));
  assert.equal(blurred, 1);
  key(l, ' ', true);
  assert.equal(shots, 1);
});

test('gamepad ignores drift, fires once per press and stops when disconnected', () => {
  const l = aim(), pad = { axes: [0, 0.1, 0.1, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
  let shots = 0;
  l.shoot = () => shots++;
  l.readPad(pad, 'walk'); assert.equal(turn(l, 1), 0); assert.equal(l.go().ahead, 0);
  pad.axes = [0, -1, 0.6, -0.4]; pad.buttons[0].pressed = true;
  pad.buttons[7].value = 1;
  l.readPad(pad, 'walk'); l.readPad(pad, 'walk');
  assert.ok(turn(l, 5) > 0 && l.pitch > 0 && l.zoom > 1);
  assert.equal(l.go().ahead, 1); assert.equal(shots, 1);
  l.readPad(null, 'walk'); assert.equal(turn(l, 1), 0); assert.equal(l.go().ahead, 0);
});

test('gamepad X asks for one hint per press without firing the shutter', () => {
  const l = aim(), keys = [], pad = { axes: [0, 0, 0, 0], buttons: [{}, {}, { pressed: true }] };
  l.onKey = (k) => keys.push(k);
  l.shoot = () => assert.fail('unexpected shutter');
  l.readPad(pad, 'walk'); l.readPad(pad, 'walk');
  pad.buttons[2].pressed = false; l.readPad(pad, 'walk');
  pad.buttons[2].pressed = true; l.readPad(pad, 'walk');
  assert.deepEqual(keys, ['h', 'h']);
});

test('one-thumb zoom cycles through the available stops and respects pinch and pause', () => {
  const l = aim();
  l.most = 2;
  const readings = [];
  l.onZoom = (z) => readings.push(z);
  l.nextZoom(); l.nextZoom(); l.nextZoom(); l.lens(1.78); l.nextZoom();
  l.on = false; l.nextZoom();
  assert.deepEqual(readings, [1.5, 2, 1, 1.78, 2]);
});

test('pitch keys and mouse inertia use separate controls', () => {
  const l = aim();
  key(l, 'i', true); turn(l, 5); key(l, 'i', false); assert.ok(l.pitch > 0);
  l.set.inertia = 1; l.turn(0.05, 0); assert.ok(l.step(1 / 60) < 0.02);
  l.stop(); l.set.inertia = 0; l.turn(0.05, 0);
  assert.equal(l.step(1 / 60), 0.05); assert.equal(l.step(1 / 60), 0);
});

test('arrows stop on release, reverse immediately and slow down with the zoom', () => {
  const l = aim();
  key(l, 'ArrowRight', true);
  const right = turn(l, 60);
  assert.ok(right > 1.7 && right < 2.1);
  key(l, 'ArrowRight', false);
  assert.equal(turn(l, 60), 0);
  l.lens(2);
  key(l, 'ArrowLeft', true);
  assert.ok(Math.abs(turn(l, 60) + right / 2) < 1e-6);
  key(l, 'ArrowLeft', false);
  key(l, 'ArrowRight', true);
  assert.ok(l.step(1 / 60) > 0);
  window.dispatchEvent(new Event('blur'));
  assert.equal(turn(l, 60), 0);
});

test('a slow frame advances the clock without replaying the arrow key', (t) => {
  const l = aim();
  key(l, 'ArrowRight', true);
  turn(l, 60);
  let time = 0, angle = 0;
  t.after(() => { delete globalThis.requestAnimationFrame; });
  globalThis.requestAnimationFrame = () => {};
  Game.prototype.frame.call({ last: 0, tune() {}, draw() {}, tick(dt, inputDt) {
    time += dt;
    angle += l.step(inputDt);
  } }, 200);
  assert.ok(Math.abs(time - 0.2) < 1e-6);
  assert.ok(angle > 0 && angle < 0.09);
});

test('locked mouse rejects repeated warps even during a flick and reads coalesced motion once', () => {
  const l = aim(), feed = (movementX, timeStamp) => l.move({ movementX, movementY: 0, timeStamp });
  for (const [i, x] of [80, 95, 90, 70].entries()) { feed(x, i * 4); turn(l, 4); }
  turn(l, 60);
  feed(510, 24); feed(530, 28);
  assert.ok(Math.abs(turn(l, 60)) < 1e-8);
  l.move({ movementX: 400, movementY: 0, getCoalescedEvents: () =>
    [2, 400, -400, 3].map((movementX, i) => ({ movementX, movementY: 2, timeStamp: 40 + i })) });
  assert.ok(Math.abs(turn(l, 60) - 5 * l.scale() * 0.95) < 1e-8);
  assert.ok(l.pitch < 0);
  feed(90, 600);
  document.dispatchEvent(new Event('pointerlockchange'));
  document.pointerLockElement = l.el;
  document.dispatchEvent(new Event('pointerlockchange'));
  feed(90, 612);
  assert.equal(turn(l, 60), 0, 'no stale sample on recapture');
});

test('a burst cannot build up a delayed spin at maximum sensitivity', () => {
  const l = aim();
  l.set.sens = 2.2;
  l.width = 640;
  for (let i = 0; i < 80; i++) l.move({ movementX: 31, movementY: -11, timeStamp: i });
  const first = l.step(0.2), total = first + turn(l, 60);
  assert.ok(first > 0 && first <= 0.2 && Math.hypot(total, l.pitch) <= 0.281);
});

test('lifting a finger never flings the camera beyond the swipe', () => {
  const l = aim(), finger = { pointerType: 'touch', pointerId: 1, clientX: 700, clientY: 150 };
  l.locked = false;
  l.down(finger);
  l.move({ ...finger, clientX: 630 });
  l.up(finger);
  assert.ok(Math.abs(turn(l, 60) - 70 * l.scale() * 1.35) < 1e-8);
});
