import {
  CanvasTexture,
  DoubleSide,
  Group,
  LinearFilter,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  BufferGeometry,
  Float32BufferAttribute,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { GLYPH_LEVELS, noise, PALETTE, RAMP } from './glyphs';
import type { Motion } from '@/hooks/useDepth';

/**
 * The live solar system. A small 3D scene is rendered at one pixel per
 * character, then a second pass swaps each pixel for a glyph. The 3D part is
 * therefore only a few thousand pixels, whatever the screen size.
 */

const CELL_W = 8;
const CELL_H = 13;
const FRAME_MS = 32; // about 30 frames a second is plenty for slow drift
const SLOW_MS = 70; // average frame gap at which the device is clearly struggling

const VIEW_NORMAL = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vLocal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vLocal = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const planetMaterial = (bands: number) =>
  new ShaderMaterial({
    uniforms: { uBands: { value: bands } },
    vertexShader: VIEW_NORMAL,
    fragmentShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vLocal;
      uniform float uBands;
      void main() {
        float light = max(0.0, dot(normalize(vNormal), normalize(vec3(-0.62, 0.5, 0.6))));
        // Storm bands that wander with longitude, so the spin is visible
        float lon = atan(vLocal.z, vLocal.x);
        float band = sin(vLocal.y * uBands + sin(lon * 3.0) * 0.7 + sin(lon * 5.0 + 1.0) * 0.4);
        gl_FragColor = vec4(vec3(0.08 + light * (0.82 + band * 0.16)), 1.0);
      }`,
  });

const ringMaterial = () =>
  new ShaderMaterial({
    side: DoubleSide,
    vertexShader: VIEW_NORMAL,
    fragmentShader: /* glsl */ `
      varying vec3 vLocal;
      void main() {
        float r = length(vLocal.xy);
        if (r > 1.78 && r < 1.88) discard;
        float a = atan(vLocal.y, vLocal.x);
        gl_FragColor = vec4(vec3(0.56 + 0.16 * sin(r * 26.0) + 0.08 * sin(a * 9.0)), 1.0);
      }`,
  });

const starMaterial = () =>
  new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float seed;
      varying float vLum;
      uniform float uTime;
      void main() {
        vLum = 0.1 + 0.2 * seed + 0.07 * sin(uTime * (0.4 + seed) + seed * 40.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = 1.0;
      }`,
    fragmentShader: /* glsl */ `
      varying float vLum;
      void main() { gl_FragColor = vec4(vec3(vLum), 1.0); }`,
  });

/** White glyphs on black, side by side, one per brightness level. */
function glyphAtlas() {
  const scale = 3;
  const canvas = document.createElement('canvas');
  canvas.width = CELL_W * scale * GLYPH_LEVELS;
  canvas.height = CELL_H * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.font = `700 ${12 * scale}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 1; i < GLYPH_LEVELS; i++) ctx.fillText(RAMP[i], (i + 0.5) * CELL_W * scale, canvas.height / 2);
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

interface SceneOptions {
  canvas: HTMLCanvasElement;
  motion: { readonly current: Motion };
  /** The first frame is on screen */
  onReady: () => void;
  /** Too slow here, or the graphics context was lost: go back to the still picture */
  onGiveUp: () => void;
}

/** Throws if WebGL is unavailable. Returns a function that frees everything. */
export function startScene({ canvas, motion, onReady, onGiveUp }: SceneOptions): () => void {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);

  // --- The 3D scene
  const world = new Scene();
  const camera = new PerspectiveCamera(20, 1, 0.1, 100);

  const planet = new Group();
  const ball = new Mesh(new SphereGeometry(1, 40, 28), planetMaterial(11));
  const ring = new Mesh(new RingGeometry(1.4, 2.15, 72, 1), ringMaterial());
  ring.rotation.x = Math.PI / 2;
  planet.add(ball, ring);
  planet.rotation.set(0.46, 0, 0.4);
  const moonShape = new SphereGeometry(1, 24, 16);
  const moonLook = planetMaterial(3);
  const bigMoon = new Mesh(moonShape, moonLook);
  const smallMoon = new Mesh(moonShape, moonLook);
  world.add(planet, bigMoon, smallMoon);

  // Stars at many depths, so they slide past each other as the camera moves
  const STARS = 420;
  const places: number[] = [];
  const seeds: number[] = [];
  for (let i = 0; i < STARS; i++) {
    places.push((noise(i) - 0.5) * 60, (noise(i + 1000) - 0.5) * 22, 6 - noise(i + 2000) * 42);
    seeds.push(noise(i + 3000));
  }
  const starShape = new BufferGeometry();
  starShape.setAttribute('position', new Float32BufferAttribute(places, 3));
  starShape.setAttribute('seed', new Float32BufferAttribute(seeds, 1));
  const starLook = starMaterial();
  const stars = new Points(starShape, starLook);
  world.add(stars);

  // --- The glyph pass
  const target = new WebGLRenderTarget(1, 1, { minFilter: NearestFilter, magFilter: NearestFilter });
  const atlas = glyphAtlas();
  const glyphs = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    uniforms: {
      uScene: { value: target.texture },
      uAtlas: { value: atlas },
      uGrid: { value: new Vector2() },
      uCell: { value: new Vector2(CELL_W * dpr, CELL_H * dpr) },
      uHeight: { value: 1 },
      uPointer: { value: new Vector2() },
      uTouch: { value: 0 },
      uPalette: { value: PALETTE.map(([r, g, b]) => new Vector3(r / 255, g / 255, b / 255)) },
    },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uScene, uAtlas;
      uniform vec2 uGrid, uCell, uPointer;
      uniform float uHeight, uTouch;
      uniform vec3 uPalette[${PALETTE.length}];

      vec3 ramp(float t) {
        float x = clamp(t, 0.0, 0.999) * ${(PALETTE.length - 1).toFixed(1)};
        vec3 color = uPalette[0];
        for (int i = 0; i < ${PALETTE.length - 1}; i++)
          color = mix(color, uPalette[i + 1], clamp(x - float(i), 0.0, 1.0));
        return color;
      }

      void main() {
        vec2 grid = gl_FragCoord.xy / uCell;
        vec2 cell = floor(grid);

        // The pointer bends the picture around itself, like a finger on water
        vec2 away = (cell + 0.5) * uCell - uPointer;
        float near = exp(-dot(away, away) / pow(110.0 * uCell.x / ${CELL_W.toFixed(1)}, 2.0)) * uTouch;
        vec2 bent = cell + 0.5 - normalize(away + 0.001) * vec2(1.0, 0.62) * near * 3.0;

        float lum = texture2D(uScene, bent / uGrid).r;
        lum += near * 0.12 * step(0.05, lum);
        // Gone before the film's title starts
        lum *= smoothstep(0.24, 0.5, gl_FragCoord.y / uHeight);

        float level = floor(clamp(lum, 0.0, 1.0) * ${(GLYPH_LEVELS - 1).toFixed(1)} + 0.5);
        if (level < 1.0) discard;
        vec2 inside = clamp(fract(grid), 0.04, 0.96);
        float mark = texture2D(uAtlas, vec2((level + inside.x) / ${GLYPH_LEVELS.toFixed(1)}, inside.y)).r;
        float t = level / ${(GLYPH_LEVELS - 1).toFixed(1)};
        float ground = smoothstep(0.3, 0.5, t) * 0.85;
        vec3 back = ramp(t * 0.8) * 0.34;
        float alpha = max(mark, ground);
        gl_FragColor = vec4(mix(back, ramp(0.2 + t * 0.76), mark) * alpha, alpha);
      }`,
  });
  glyphs.premultipliedAlpha = true;
  const page = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2), glyphs);
  quad.frustumCulled = false;
  page.add(quad);
  const flat = new OrthographicCamera();

  // --- Layout
  const DISTANCE = 18;
  const halfHeight = Math.tan((camera.fov * Math.PI) / 360) * DISTANCE;
  let halfWidth = 1;
  let isNarrow = false;
  let height = 1;

  const resize = () => {
    const box = canvas.parentElement!.getBoundingClientRect();
    if (!box.width || !box.height) return;
    height = box.height;
    renderer.setSize(box.width, box.height, false);
    const cols = Math.ceil(box.width / CELL_W);
    const rows = Math.ceil(box.height / CELL_H);
    target.setSize(cols, rows);
    glyphs.uniforms.uGrid.value.set(cols, rows);
    glyphs.uniforms.uHeight.value = box.height * dpr;
    camera.aspect = box.width / box.height;
    camera.updateProjectionMatrix();
    halfWidth = halfHeight * camera.aspect;
    isNarrow = box.width < 768;
    planet.scale.setScalar(isNarrow ? 1.05 : 1.6);
    planet.position.set(halfWidth * (isNarrow ? 0.62 : 0.73), halfHeight * (isNarrow ? 0.56 : 0.3), 0);
    bigMoon.scale.setScalar(isNarrow ? 0.4 : 0.72);
    smallMoon.scale.setScalar(isNarrow ? 0.16 : 0.26);
  };

  // --- Movement
  let turn = motion.current.turn;
  let x = 0;
  let y = 0;
  let touch = 0;
  let time = 0;

  const draw = (dt: number) => {
    const m = motion.current;
    const ease = 1 - Math.exp(-dt * 3.2);
    time += dt;
    turn += (m.turn - turn) * ease;
    x += (m.x - x) * ease;
    y += (m.y - y) * ease;
    touch += ((m.isOver ? 1 : 0) - touch) * ease;

    // Scrolling away sinks the camera and pulls it back
    const scrolled = Math.min(1, Math.max(0, window.scrollY / height));
    camera.position.set(x * 1.5, -y * 0.8 - scrolled * 2.4, DISTANCE + scrolled * 5);
    camera.lookAt(x * 0.35, -scrolled * 1.2, 0);

    ball.rotation.y = time * 0.07 + turn * 0.5;
    ring.rotation.z = time * 0.02 + turn * 0.12;

    // The big moon circles the carousel, the small one circles the planet
    const a = 2.75 + time * 0.035 + turn * 0.22;
    bigMoon.position.set(Math.cos(a) * halfWidth * 0.84, -0.25 + Math.sin(a) * 1.3, Math.sin(a) * -7);
    bigMoon.rotation.y = time * 0.05;
    const b = 1 + time * 0.13 + turn * 0.7;
    const reach = planet.scale.x * 2.75;
    smallMoon.position.set(
      planet.position.x + Math.cos(b) * reach,
      planet.position.y + Math.cos(b) * reach * 0.3,
      Math.sin(b) * reach,
    );
    stars.rotation.y = turn * 0.035 + time * 0.002;
    starLook.uniforms.uTime.value = time;

    glyphs.uniforms.uPointer.value.set(m.px * dpr, (height - m.py) * dpr);
    glyphs.uniforms.uTouch.value = touch;

    renderer.setRenderTarget(target);
    renderer.render(world, camera);
    renderer.setRenderTarget(null);
    renderer.render(page, flat);
  };

  let frame = 0;
  let last = 0;
  let average = FRAME_MS;
  let frames = 0;
  let isReady = false;

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const gap = now - last;
    if (gap < FRAME_MS - 4) return;
    last = now;
    // Hold still behind an open dialog
    if (isReady && document.querySelector('dialog[open]')) return;
    draw(Math.min(gap, 100) / 1000);
    if (!isReady) {
      isReady = true;
      onReady();
    }
    // Long gaps are a hidden tab, not a slow device. Skip start-up too.
    if (gap < 500 && ++frames > 20) {
      average += (gap - average) * 0.04;
      if (average > SLOW_MS) {
        stop();
        onGiveUp();
      }
    }
  };

  const sizes = new ResizeObserver(() => {
    resize();
    if (frame) draw(0);
  });
  sizes.observe(canvas.parentElement!);
  resize();

  // Off screen it costs nothing
  const visibility = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    } else if (!entry.isIntersecting) {
      stop();
    }
  });
  visibility.observe(canvas);

  const onLost = () => {
    stop();
    onGiveUp();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  return () => {
    stop();
    sizes.disconnect();
    visibility.disconnect();
    canvas.removeEventListener('webglcontextlost', onLost);
    [ball, ring, bigMoon, stars, quad].forEach((o) => {
      o.geometry.dispose();
      (o.material as ShaderMaterial).dispose();
    });
    atlas.dispose();
    target.dispose();
    renderer.dispose();
  };
}
