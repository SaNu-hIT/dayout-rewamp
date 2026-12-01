import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FRAME_MS, MAX_PIXELS, ZOOM, canvasSize, coverWindow, createSea, easeIn, isFrameDue,
} from '../lib/sea.js';

const PHOTO = { naturalWidth: 1920, naturalHeight: 1080 };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('coverWindow keeps the photo\'s proportions on wide and tall screens', () => {
  for (const [w, h] of [[1440, 880], [390, 844], [2560, 1080]]) {
    const { width, height } = coverWindow(16 / 9, w / h);
    close((width * 16) / (height * 9), w / h);
    close(Math.max(width, height), ZOOM);
  }
});

test('coverWindow matches the still photo: object-position center 60%, zoomed about the same point', () => {
  for (const ratio of [1440 / 880, 390 / 844, 2560 / 1080]) {
    const { x, y, width, height } = coverWindow(16 / 9, ratio);
    close(x, (1 - width) / 2);
    close(y, (1 - height) * 0.6);
    assert.ok(x >= 0 && y >= 0 && x + width <= 1 && y + height <= 1, 'never outside the photo');
  }
});

test('coverWindow rejects shapes with no area', () => {
  for (const bad of [0, -1, NaN, Infinity, undefined]) {
    assert.throws(() => coverWindow(bad, 1), RangeError);
    assert.throws(() => coverWindow(1, bad), RangeError);
  }
});

test('canvasSize follows the screen, up to 1.5 device pixels', () => {
  assert.deepEqual(canvasSize(400, 800, 1), { width: 400, height: 800 });
  assert.deepEqual(canvasSize(400, 800, 3), { width: 600, height: 1200 });
  assert.deepEqual(canvasSize(400, 800, undefined), { width: 400, height: 800 });
});

test('canvasSize caps huge screens and keeps their shape', () => {
  const { width, height } = canvasSize(3840, 2160, 2);
  assert.ok(width * height <= MAX_PIXELS * 1.01);
  assert.ok(Math.abs(width / height - 3840 / 2160) < 0.01);
});

test('canvasSize is null while the banner has no size', () => {
  assert.equal(canvasSize(0, 800, 1), null);
  assert.equal(canvasSize(400, 0, 1), null);
});

test('easeIn starts as the still photo and reaches full strength once', () => {
  assert.equal(easeIn(0), 0);
  assert.equal(easeIn(-1), 0);
  assert.equal(easeIn(1.5), 0.5);
  assert.equal(easeIn(3), 1);
  assert.equal(easeIn(600), 1);
});

test('isFrameDue holds the sea to about 30 frames a second', () => {
  assert.equal(isFrameDue(1000, null), true);
  assert.equal(isFrameDue(1000 + FRAME_MS, 1000), true);
  assert.equal(isFrameDue(1008, 1000), false);
  // 60 Hz ticks are not exact: every second one must count.
  assert.equal(isFrameDue(1033.2, 1000), true);
});

/** A WebGL stand-in that records the calls createSea makes. */
function fakeGl({ highp = 23, linked = true, lost = false } = {}) {
  const calls = [];
  const log = (name, result) => (...args) => { calls.push([name, ...args]); return result; };
  return {
    calls,
    count: (name) => calls.filter(([n]) => n === name).length,
    FRAGMENT_SHADER: 'fragment', HIGH_FLOAT: 'highp', LINK_STATUS: 'link',
    getShaderPrecisionFormat: () => (lost ? null : { precision: highp }),
    createShader: log('createShader', {}), shaderSource: log('shaderSource'), compileShader: log('compileShader'),
    createProgram: log('createProgram', {}), attachShader: log('attachShader'), bindAttribLocation: log('bindAttribLocation'),
    linkProgram: log('linkProgram'), getProgramParameter: () => linked, useProgram: log('useProgram'),
    createBuffer: log('createBuffer', {}), bindBuffer: log('bindBuffer'), bufferData: log('bufferData'),
    enableVertexAttribArray: log('enableVertexAttribArray'), vertexAttribPointer: log('vertexAttribPointer'),
    createTexture: log('createTexture', {}), bindTexture: log('bindTexture'), texImage2D: log('texImage2D'), texParameteri: log('texParameteri'),
    getUniformLocation: (_, name) => name, uniform1f: log('uniform1f'), uniform2f: log('uniform2f'),
    viewport: log('viewport'), drawArrays: log('drawArrays'),
    deleteTexture: log('deleteTexture'), deleteBuffer: log('deleteBuffer'), deleteProgram: log('deleteProgram'), deleteShader: log('deleteShader'),
  };
}
const fakeCanvas = (gl, size = { clientWidth: 400, clientHeight: 800 }) => ({ ...size, width: 300, height: 150, getContext: () => gl });

test('createSea is null when the device cannot run it well, so the photo stays', () => {
  assert.equal(createSea(fakeCanvas(null), PHOTO), null, 'no WebGL');
  assert.equal(createSea(fakeCanvas(fakeGl({ highp: 0 })), PHOTO), null, 'no high precision');
  assert.equal(createSea(fakeCanvas(fakeGl({ lost: true })), PHOTO), null, 'context already lost');
  const gl = fakeGl({ linked: false });
  assert.equal(createSea(fakeCanvas(gl), PHOTO), null, 'shader does not link');
  assert.equal(gl.count('deleteProgram'), 1, 'and cleans up after itself');
  assert.equal(gl.count('texImage2D'), 0);
});

test('createSea asks for a context that is not software rendered', () => {
  let asked;
  createSea({ getContext: (kind, options) => { asked = { kind, options }; return null; } }, PHOTO);
  assert.equal(asked.kind, 'webgl');
  assert.equal(asked.options.failIfMajorPerformanceCaveat, true);
});

test('draw sizes the canvas and passes the time and strength through', () => {
  const gl = fakeGl();
  const canvas = fakeCanvas(gl);
  const sea = createSea(canvas, PHOTO);
  sea.draw(2.5, 0.4, 2);
  assert.deepEqual([canvas.width, canvas.height], [600, 1200]);
  assert.deepEqual(gl.calls.filter(([n]) => n === 'uniform1f').map(([, name, v]) => [name, v]), [['t', 2.5], ['power', 0.4]]);
  assert.equal(gl.count('drawArrays'), 1);
});

test('draw does nothing while the banner has no size', () => {
  const gl = fakeGl();
  createSea(fakeCanvas(gl, { clientWidth: 0, clientHeight: 0 }), PHOTO).draw(1, 1, 1);
  assert.equal(gl.count('drawArrays'), 0);
});

test('destroy frees what createSea made', () => {
  const gl = fakeGl();
  createSea(fakeCanvas(gl), PHOTO).destroy();
  for (const name of ['deleteTexture', 'deleteBuffer', 'deleteProgram']) assert.equal(gl.count(name), 1, name);
  assert.equal(gl.count('deleteShader'), 2);
});
