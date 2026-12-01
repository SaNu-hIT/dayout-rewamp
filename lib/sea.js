// The moving sea in the home banner: a small WebGL shader that moves the banner photo's own pixels.
// Loaded only once the page is ready; see components/swell/SeaPhoto.jsx.

/** How much of the photo the banner shows. The hidden rim gives the water room to move. */
export const ZOOM = 0.94;

/** The photo's CSS object-position, vertically. Shore.module.css must match both. */
const FOCUS_Y = 0.6;

/** The photo is 1920 wide, so more pixels than this would only cost battery. */
export const MAX_PIXELS = 2000000;
const MAX_DPR = 1.5;

/** Slow water looks the same at 30 frames a second and costs half the battery of 60. */
export const FRAME_MS = 1000 / 30;

const EASE_SECONDS = 3;

/** The part of the photo to show, in photo fractions from its top left, as `object-fit: cover` would. */
export function coverWindow(photoRatio, boxRatio) {
  if (![photoRatio, boxRatio].every((r) => Number.isFinite(r) && r > 0)) {
    throw new RangeError('coverWindow expects positive ratios');
  }
  const width = Math.min(1, boxRatio / photoRatio) * ZOOM;
  const height = Math.min(1, photoRatio / boxRatio) * ZOOM;
  return { x: (1 - width) / 2, y: (1 - height) * FOCUS_Y, width, height };
}

/** Drawing size for a banner of this CSS size, or null while it has none. */
export function canvasSize(cssWidth, cssHeight, dpr) {
  if (!cssWidth || !cssHeight) return null;
  const scale = Math.min(Math.min(dpr || 1, MAX_DPR), Math.sqrt(MAX_PIXELS / (cssWidth * cssHeight)));
  return { width: Math.round(cssWidth * scale), height: Math.round(cssHeight * scale) };
}

/** Strength of the motion `seconds` in. It starts at 0, so the first frame is exactly the still photo. */
export function easeIn(seconds) {
  const x = Math.min(Math.max(seconds / EASE_SECONDS, 0), 1);
  return x * x * (3 - 2 * x);
}

/** Whether enough time has passed to draw again. The slack keeps every second tick of a 60 Hz screen. */
export function isFrameDue(now, last) {
  return last === null || now - last >= FRAME_MS - 4;
}

const VERTEX = 'attribute vec2 corner;void main(){gl_Position=vec4(corner,0.,1.);}';

const FRAGMENT = `
precision highp float;
uniform sampler2D photo;
uniform vec2 size, origin, extent;
uniform float t, power;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// Where the foam meets the sand in topwaves.jpg, from the top. A new photo needs a new curve.
float shore(float x) {
  float y = mix(.80, .765, smoothstep(0., .34, x));
  y = mix(y, .83, smoothstep(.34, .47, x));
  y = mix(y, .715, smoothstep(.50, .85, x));
  return mix(y, .665, smoothstep(.85, 1., x));
}

vec3 pixel(vec2 uv) { return texture2D(photo, clamp(uv, .002, .998)).rgb; }

void main() {
  vec2 uv = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size * extent + origin;
  float d = uv.y - shore(uv.x); // below 0 is water, above 0 is sand
  float water = 1. - smoothstep(-.05, .05, d);

  // Swell: slow rollers travelling towards the beach.
  float n = noise(uv * vec2(3., 2.) + vec2(t * .05, 0.));
  float roll = sin(uv.y * 15. - t * .85 + n * 5.);
  vec2 q = uv;
  q.y += roll * .0075 * water * power;
  q.x += cos(uv.y * 11. - t * .6 + n * 6.) * .004 * water * power;

  // Run-up: the foam edge washes up the sand, then draws back.
  float reach = exp(-d * d / (d < 0. ? .030 : .006));
  float wash = sin(t * .55 + noise(vec2(uv.x * 2.2, t * .07)) * 4.) * .5 + .15;
  q.y -= wash * .040 * reach * power;

  // Foam drift: two copies of the flow, cross-faded, so it never jumps or stretches.
  float m = noise(uv * vec2(5., 4.) + 7.);
  vec2 flow = vec2((m - .5) * .016, .014 + .016 * m) * water * (1. - .55 * reach) * power;
  float a = fract(t / 7. + m * .35), b = fract(a + .5);
  vec3 c = mix(pixel(q - flow * (a - .5)), pixel(q - flow * (b - .5)), abs(2. * a - 1.));

  // Light on the rollers, and sand left wet by the wash.
  c *= 1. + roll * .10 * water * (1. - reach) * power;
  c *= 1. - .22 * smoothstep(0., .03, d) * (1. - smoothstep(.03, .12, d)) * (.5 - .5 * wash) * power;
  gl_FragColor = vec4(c, 1.);
}`;

/**
 * Prepares `canvas` to draw `photo` as a moving sea. Null when the device cannot run it well
 * (no WebGL, software rendering, or low precision); the still photo underneath is the fallback.
 */
export function createSea(canvas, photo) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // freed together with the program
  }
  gl.bindAttribLocation(program, 0, 'corner');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  // One triangle that covers the whole canvas.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  const at = Object.fromEntries(['size', 'origin', 'extent', 't', 'power'].map((name) => [name, gl.getUniformLocation(program, name)]));
  const photoRatio = photo.naturalWidth / photo.naturalHeight;

  return {
    draw(seconds, power, dpr) {
      const size = canvasSize(canvas.clientWidth, canvas.clientHeight, dpr);
      if (!size) return;
      const { width, height } = size;
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, size);
      const view = coverWindow(photoRatio, width / height);
      gl.viewport(0, 0, width, height);
      gl.uniform2f(at.size, width, height);
      gl.uniform2f(at.origin, view.x, view.y);
      gl.uniform2f(at.extent, view.width, view.height);
      gl.uniform1f(at.t, seconds);
      gl.uniform1f(at.power, power);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
