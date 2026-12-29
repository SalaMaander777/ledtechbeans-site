import * as T from '../three.js';

const canvas = document.querySelector('[data-emblem]');
const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
if (context) {
  start();
} else {
  canvas.hidden = true;
  canvas.nextElementSibling.hidden = false;
}

// Reflections of long studio lights in the polished edges.
function studioLights() {
  const map = document.createElement('canvas');
  map.width = 1024;
  map.height = 512;
  const ctx = map.getContext('2d');
  ctx.fillStyle = '#161a20';
  ctx.fillRect(0, 0, 1024, 512);
  ctx.translate(512, 256);
  ctx.rotate(-0.35);
  for (const [y, height, color] of [
    [-245, 120, '#e3edff'], [-114, 20, '#ffffff'], [-80, 60, '#535b69'],
    [28, 14, '#ffffff'], [48, 100, '#777f8c'], [185, 38, '#fff3dc']
  ]) {
    ctx.fillStyle = color;
    ctx.fillRect(-650, y, 1300, height);
  }
  const strip = ctx.createLinearGradient(0, 35, 0, 145);
  strip.addColorStop(0, '#313641');
  strip.addColorStop(0.36, '#f6fbff');
  strip.addColorStop(0.64, '#b5c1d1');
  strip.addColorStop(1, '#353b47');
  ctx.fillStyle = strip;
  ctx.fillRect(-650, 35, 1300, 110);
  const texture = new T.CanvasTexture(map);
  texture.colorSpace = T.SRGBColorSpace;
  texture.mapping = T.EquirectangularReflectionMapping;
  return texture;
}

function start() {
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new T.Scene();
  scene.environment = studioLights();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.z = 10.8;
  const badge = new T.Group();
  scene.add(badge);

  const chrome = new T.MeshStandardMaterial({ color: 0xe5ebf5, metalness: 0.93, roughness: 0.19 });
  const graphite = new T.MeshStandardMaterial({ color: 0x242830, metalness: 0.78, roughness: 0.46 });
  const gold = new T.MeshStandardMaterial({ color: 0xff950e, metalness: 0.78, roughness: 0.24 });
  const amber = gold.clone();
  amber.emissive.set(0xff6900);
  const rim = gold.clone();
  rim.emissive.set(0xff7700);

  function mesh(geometry, material, z) {
    const part = new T.Mesh(geometry, material);
    part.position.z = z;
    badge.add(part);
    return part;
  }

  const disk = mesh(new T.CylinderGeometry(1.95, 1.95, 0.32, 160), graphite, -0.16);
  disk.rotation.x = Math.PI / 2;
  function ring(radius, thickness, material, z) {
    mesh(new T.TorusGeometry(radius, thickness, 20, 192), material, z);
  }
  ring(1.924, 0.074, chrome, -0.23);
  ring(1.92, 0.083, chrome, -0.02);
  ring(1.838, 0.028, rim, 0.026);
  ring(1.776, 0.012, chrome, 0.012);

  // The open B shares its vertical stroke with the orange T.
  function letter(points, material) {
    const outline = new T.Shape();
    outline.moveTo(...points[0]);
    for (const point of points.slice(1)) {
      if (point.length === 2) outline.lineTo(...point);
      else outline.quadraticCurveTo(...point);
    }
    outline.closePath();
    const geometry = new T.ExtrudeGeometry(outline, {
      depth: 0.16, bevelThickness: 0.026, bevelSize: 0.022, bevelSegments: 4
    });
    const surface = material.clone();
    surface.transparent = true;
    return mesh(geometry, surface, 0.04);
  }
  const left = letter([[-1.24, 1], [-0.86, 1], [-0.86, -0.64], [-0.3, -0.64],
    [-0.3, -0.92], [-1.24, -0.92]], chrome);
  const center = letter([[-0.77, 1], [0.72, 1], [0.72, 0.72], [0.16, 0.72],
    [0.16, -0.92], [-0.2, -0.92], [-0.2, 0.72], [-0.77, 0.72]], amber);
  const right = letter([[0.82, 1], [1.27, 0.96, 1.27, 0.57], [1.27, 0.36],
    [1.27, 0.14, 1.07, 0.07], [1.35, 0.02, 1.35, -0.28], [1.35, -0.49],
    [1.35, -0.92, 0.82, -0.92], [0.26, -0.92], [0.26, -0.64], [0.78, -0.64],
    [0.96, -0.64, 0.96, -0.48], [0.96, -0.28], [0.96, -0.1, 0.78, -0.1],
    [0.26, -0.1], [0.26, 0.18], [0.74, 0.18], [0.9, 0.18, 0.9, 0.34],
    [0.9, 0.59], [0.9, 0.69, 0.82, 0.72]], chrome);

  const key = new T.DirectionalLight(0xe7f1ff, 2.3);
  key.position.set(-3, 4, 5);
  const sweep = new T.PointLight(0xffa136, 5, 3);
  badge.add(sweep);

  // Soft light around the T, with the same silhouette as the raised face.
  const halo = document.createElement('canvas');
  halo.width = halo.height = 512;
  const ctx = halo.getContext('2d');
  ctx.fillStyle = '#ff7900';
  ctx.filter = 'blur(22px)';
  ctx.fillRect(157, 128, 191, 36);
  ctx.fillRect(230, 150, 46, 224);
  const glow = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(halo), blending: T.AdditiveBlending,
    transparent: true, depthWrite: false
  });
  mesh(new T.PlaneGeometry(4, 4), glow, 0.235);
  scene.add(key);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const target = new T.Vector2();
  const tilt = new T.Vector2();
  const duration = 3100;
  let elapsed = reduced.matches ? duration : 0;
  let previous;
  let pending = false;
  function requestFrame() {
    if (pending || document.hidden) return;
    pending = true;
    requestAnimationFrame(draw);
  }

  function draw(now) {
    pending = false;
    const delta = previous === undefined ? 0 : now - previous;
    previous = now;
    elapsed = reduced.matches ? duration : Math.min(duration, elapsed + delta);
    const phase = (start, end) => T.MathUtils.smoothstep(elapsed, start, end);
    const turn = phase(300, 2390);
    const ignition = phase(2180, 2390);
    const flash = ignition - phase(2400, duration);
    tilt.lerp(target, 1 - Math.exp(-delta / 110));
    badge.rotation.set(0.32 * (1 - turn) + tilt.y, -1.23 * (1 - turn) + tilt.x, 0);
    badge.position.z = -1.7 * (1 - turn);
    canvas.style.opacity = phase(0, 580);
    left.position.x = -2.8 * (1 - phase(530, 1510));
    right.position.x = 2.8 * (1 - phase(690, 1670));
    center.position.y = 3.3 * (1 - phase(890, 1960));
    left.material.opacity = phase(530, 940);
    right.material.opacity = phase(690, 1100);
    center.material.opacity = phase(1040, 1430);
    const angle = 3.5 - 6.28 * phase(0, 2200);
    sweep.position.set(1.9 * Math.cos(angle), 1.9 * Math.sin(angle), 0.32);
    sweep.intensity = 4 * (1 - phase(1650, 2230));
    rim.emissiveIntensity = 0.65 * phase(320, 1650);
    center.material.emissiveIntensity = ignition * 1.18 + flash * 2.8;
    glow.opacity = ignition * 0.76 + flash * 2.1;
    renderer.render(scene, camera);
    if (elapsed < duration || tilt.distanceTo(target) > 0.0001) requestFrame();
    else previous = undefined;
  }

  function resetTilt() {
    target.set(0, 0);
    requestFrame();
  }
  canvas.onpointermove = event => {
    if (elapsed < duration || reduced.matches) return;
    const rect = canvas.getBoundingClientRect();
    target.set((event.clientX - rect.left) / rect.width - 0.5,
      (event.clientY - rect.top) / rect.height - 0.5).multiplyScalar(0.8);
    requestFrame();
  };
  canvas.onpointerleave = canvas.onpointercancel = resetTilt;
  canvas.onpointerup = event => {
    if (event.pointerType !== 'mouse') resetTilt();
  };
  reduced.onchange = () => {
    tilt.set(0, 0);
    resetTilt();
  };
  document.onvisibilitychange = () => {
    previous = undefined;
    requestFrame();
  };
  new ResizeObserver(() => {
    const side = Math.min(1500, canvas.clientWidth * devicePixelRatio);
    renderer.setSize(side, side, false);
    requestFrame();
  }).observe(canvas);
}
