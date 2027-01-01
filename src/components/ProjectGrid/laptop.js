import {
  CanvasTexture, CylinderGeometry, DirectionalLight, ExtrudeGeometry,
  Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshPhongMaterial, PerspectiveCamera,
  PlaneGeometry, Scene, ShaderMaterial, Shape, SRGBColorSpace, Vector3, WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// One unit is 10 cm. Model the deck in the XZ plane and hinge the screen at its rear edge.
const WIDTH = 3.2;
const DEPTH = 2.17;
const HEIGHT = 2.08;
const HINGE = -1.045;
const shapeCache = new Map();

function plate(width, height, depth, radius, bevel = 0.003) {
  const key = [width, height, depth, radius, bevel].join("/");
  if (shapeCache.has(key)) return shapeCache.get(key).clone();
  const x = width / 2 - bevel;
  const y = height / 2 - bevel;
  const r = radius - bevel;
  const shape = new Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelSegments: 3, curveSegments: 5,
    bevelThickness: bevel, bevelSize: bevel,
  });
  geometry.translate(0, 0, -depth / 2 + bevel);
  shapeCache.set(key, geometry);
  return geometry.clone();
}

function add(parent, geometry, material, x, y, z) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function canvas(width, height) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  return el.getContext("2d");
}

function surface(ctx) {
  const map = new CanvasTexture(ctx.canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return new MeshBasicMaterial({ map });
}

const metal = (color, specular = 0x8894ad, shininess = 36) =>
  new MeshPhongMaterial({ color, specular, shininess });

// Studio strip lights reflected in machined aluminium, with a brushed grain.
function aluminium(exposure) {
  return new ShaderMaterial({
    uniforms: { exposure: { value: exposure } },
    vertexShader: `
      varying vec3 eye, n, pos;
      void main(){
        vec4 v = modelViewMatrix * vec4(position,1.);
        n = normalMatrix * normal;
        eye = -v.xyz;
        pos = position;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `
      varying vec3 eye, n, pos;
      uniform float exposure;
      float band(float d, float w) { return exp(-d*d/(w*w)); }
      void main(){
        vec3 N = normalize(n);
        vec3 V = normalize(eye);
        vec3 R = reflect(-V, N);
        float x = R.x * 3. + R.y * 0.45;
        float y = R.y * 2. - R.z * 0.32;
        float rim = pow(1. - clamp(dot(N,V),0.,1.), 3.);
        vec3 base = vec3(.028,.036,.055);
        base += vec3(.18,.195,.23) * band(x - .45, .34);
        base += vec3(.09,.12,.17) * band(x + .62, .29);
        base += vec3(.033,.047,.08) * band(x + .12, .14);
        base += vec3(.45,.52,.6) * band(y + 1.24, .15);
        base += vec3(.23,.24,.29) * band(y - 1.32, .2);
        base += vec3(.06,.38,.7) * band(x + .96, .15);
        base += vec3(.31,.16,.56) * band(x - .94, .16);
        base += rim * vec3(.045,.075,.11);
        base *= mix(.46, 1., smoothstep(-.08, .23, N.y));
        base += vec3(.02,.34,.56) * band(pos.x + 1.62, .1) * .7;
        base += vec3(.30,.13,.56) * band(pos.x - 1.6, .08) * .8;
        base *= 1. - .45 * smoothstep(-.3, .76, pos.y);
        float noise = fract(sin(dot(floor(pos.xy * vec2(540.,2048.)), vec2(12.9898,78.233)))*43758.5453);
        gl_FragColor = vec4(base * exposure * (.97 + .06 * noise), 1.);
        #include <colorspace_fragment>
      }`,
  });
}

function keyboard(parent) {
  // Pack the legends and edge highlights into one atlas and merge the raised keycaps.
  const rows = [
    ["esc", ...Array.from({ length: 12 }, (_, i) => "F" + (i + 1)), "◉"],
    ["~", ..."1234567890-=", "delete"],
    ["tab", ..."QWERTYUIOP[]", "|"],
    ["caps lock", ..."ASDFGHJKL;'", "return"],
    ["shift", ..."ZXCVBNM,./", "shift"],
    ["fn", "control", "option", "⌘", " ", "⌘", "option", "◀", "▲", "▶"],
  ];
  const atlas = canvas(2048, 850);
  const keys = [];
  rows.forEach((row, j) => {
    const units = row.map((key) => ({
      delete: 1.5, tab: 1.5, "caps lock": 1.8, return: 1.7,
      shift: 2.25, " ": 5.2, "⌘": 1.25,
    }[key] || 1));
    const unit = 2.71 / units.reduce((a, b) => a + b);
    let left = -1.355;
    row.forEach((key, i) => {
      const w = unit * units[i];
      const h = j === 0 ? 0.127 : 0.161;
      const y = 0.456 - j * 0.179 + (j ? 0.016 : 0);
      const x = left + w / 2;
      left += w;
      const keycap = plate(w - 0.016, h, 0.025, 0.023, 0.005);
      keycap.translate(x, y, 0);
      const { position, uv } = keycap.attributes;
      for (let k = 0; k < position.count; k++) {
        uv.setXY(k, position.getX(k) / 2.8 + 0.5, position.getY(k) / 1.16 + 0.5);
      }
      keys.push(keycap);
      const cx = (x / 2.8 + 0.5) * atlas.canvas.width;
      const cy = (-y / 1.16 + 0.5) * atlas.canvas.height;
      const gradient = atlas.createLinearGradient(0, cy - 60, 0, cy + 60);
      gradient.addColorStop(0, "#6e85a9");
      gradient.addColorStop(0.10, "#23293b");
      gradient.addColorStop(0.87, "#0d101c");
      gradient.addColorStop(1, "#36465a");
      atlas.fillStyle = gradient;
      atlas.fillRect(cx - w * 366, cy - 62, w * 732, 124);
      atlas.textAlign = "center";
      atlas.textBaseline = "middle";
      atlas.font = (key.length > 1 ? "21" : "34") + "px Arial";
      atlas.fillStyle = "#dae5fa";
      atlas.fillText(key, cx, cy, w * 580);
    });
  });
  const keysMat = surface(atlas);
  const caps = add(parent, mergeGeometries(keys), keysMat, 0, 0.013, -0.355);
  caps.rotation.x = -Math.PI / 2;
  keys.forEach((k) => k.dispose());
}

function buildModel(model) {
  const alloy = aluminium(0.62);
  const edge = aluminium(3.8);
  const dark = metal(0x151a24, 0x545d72);
  const inset = new MeshBasicMaterial({ color: 0x080a10 });
  const deck = (w, d, h, r, mat, y, z = 0, bevel = 0.003) => {
    const m = add(model, plate(w, d, h, r, bevel), mat, 0, y, z);
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  deck(3.17, 2.14, 0.068, 0.133, dark, -0.081, 0, 0.03);
  deck(WIDTH, DEPTH, 0.078, 0.13, alloy, -0.045, 0, 0.012);
  deck(WIDTH, DEPTH, 0.007, 0.13, edge, -0.007, 0, 0.002);
  deck(3.191, 2.161, 0.006, 0.124, alloy, -0.003, 0, 0.002);
  deck(2.769, 1.099, 0.008, 0.055, new MeshBasicMaterial({ color: 0x566b93 }), 0.001, -0.35);
  keyboard(model);
  deck(1.31, 0.777, 0.008, 0.055, dark, 0.001, 0.643);
  deck(1.298, 0.764, 0.009, 0.048, aluminium(0.39), 0.003, 0.643);
  add(model, plate(0.49, 0.04, 0.008, 0.019), dark, 0, -0.021, 1.084);

  const grille = canvas(80, 820);
  grille.fillStyle = "#161925";
  for (let j = 0; j < 102; j++) {
    for (let i = 0; i < 10; i++) {
      grille.beginPath();
      grille.arc(4 + i * 8, 4 + j * 8, 2.8, 0, 2 * Math.PI);
      grille.fill();
    }
  }
  const perforations = surface(grille);
  perforations.transparent = true;
  for (const side of [-1, 1]) {
    const speaker = add(model, new PlaneGeometry(0.105, 0.99), perforations, side * 1.49, 0.002, -0.345);
    speaker.rotation.x = -Math.PI / 2;
    for (const z of [-0.8, -0.62, -0.39]) {
      const port = add(model, plate(z === -0.39 ? 0.192 : 0.098, 0.036, 0.008, 0.016), inset,
        side * 1.599, -0.045, z);
      port.rotation.y = side * Math.PI / 2;
    }
  }
  const barrel = add(model, new CylinderGeometry(0.041, 0.041, 2.74, 16), dark, 0, 0.008, HINGE);
  barrel.rotation.z = Math.PI / 2;

  const hinge = new Group();
  hinge.position.set(0, 0.026, HINGE);
  model.add(hinge);
  add(hinge, plate(WIDTH, HEIGHT, 0.046, 0.118, 0.01), edge, 0, HEIGHT / 2, -0.017);
  add(hinge, plate(3.193, 2.073, 0.038, 0.115, 0.009), alloy, 0, HEIGHT / 2, -0.025);
  add(hinge, plate(3.18, 2.06, 0.011, 0.105), inset, 0, HEIGHT / 2, 0.008);
  const lens = add(hinge, new CylinderGeometry(0.016, 0.016, 0.006, 24), metal(0x1c3753), 0, 2.036, 0.015);
  lens.rotation.x = Math.PI / 2;
  const screen = canvas(1920, 1180);
  const panel = add(hinge, new PlaneGeometry(3.09, 1.9), surface(screen), 0, 1.053, 0.015);
  for (const geometry of shapeCache.values()) geometry.dispose();
  shapeCache.clear();

  function display(img) {
    const { width, height } = screen.canvas;
    const scale = Math.min(width / img.naturalWidth, height / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    screen.fillStyle = "#090d17";
    screen.fillRect(0, 0, width, height);
    screen.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
    const sheen = screen.createLinearGradient(0, 0, width, height * 0.26);
    sheen.addColorStop(0, "rgba(225,243,255,0.16)");
    sheen.addColorStop(0.42, "rgba(205,222,255,0.03)");
    sheen.addColorStop(0.421, "rgba(0,0,0,0)");
    screen.fillStyle = sheen;
    screen.fillRect(0, 0, width, height);
    panel.material.map.needsUpdate = true;
  }
  return { hinge, display };
}

// Fit the actual corners in the canvas for every rotation and screen size.
function fit(camera, model, hinge) {
  model.updateMatrixWorld(true);
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const p = new Vector3();
  let left = Infinity, right = -Infinity, top = -Infinity, bottom = Infinity;
  for (const x of [-1.6, 1.6]) {
    for (const [part, y, z] of [[model, -0.11, DEPTH/2], [model, -0.11, -DEPTH/2], [hinge, HEIGHT, -0.04]]) {
      p.set(x, y, z).applyMatrix4(part.matrixWorld).project(camera);
      left = Math.min(left, p.x);
      right = Math.max(right, p.x);
      bottom = Math.min(bottom, p.y);
      top = Math.max(top, p.y);
    }
  }
  camera.zoom = Math.min(1.92 / (right - left), 1.82 / (top - bottom), 1.43);
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8] = (left + right) * camera.zoom / 2;
  camera.projectionMatrix.elements[9] = (bottom + top) * camera.zoom / 2;
}

export function createLaptop(el, onReady, onLost) {
  const renderer = new WebGLRenderer({ canvas: el, alpha: true, antialias: true });
  renderer.setPixelRatio(2);
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 2.96, 8.7);
  camera.lookAt(0, 0.83, 0);
  const scene = new Scene();
  const model = new Group();
  scene.add(model);
  const { hinge, display } = buildModel(model);
  scene.add(new HemisphereLight(0xe5f1ff, 0x565d84, 1.22));
  function light(color, power, x, y, z) {
    const source = new DirectionalLight(color, power);
    source.position.set(x,y,z);
    scene.add(source);
    return source;
  }
  light(0xe1eaff, 1.45, -3, 6, 4);
  light(0xc6d7ff, 1.95, 1, 5, -6);
  light(0x4be8ff, 1.8, -7, 1, -3);
  const rim = light(0xa38fff, 1.75, 5, 0.8, 0);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame, prev = 0, image, active = false, ready = false;
  let yaw = -0.44, pitch = 0, targetX = yaw, targetY = 0;
  let lid = reduced.matches ? -0.21 : 0.63;
  const targetLid = -0.21;

  function render(now) {
    frame = null;
    if (!active || !image || !el.clientWidth) return;
    const blend = reduced.matches ? 1 : 1 - Math.exp(-Math.min(now - prev, 50) / 105);
    prev = now;
    yaw += (targetX - yaw) * blend;
    pitch += (targetY - pitch) * blend;
    lid += (targetLid - lid) * blend;
    hinge.rotation.x = lid;
    model.rotation.set(pitch, yaw, 0.143, "ZXY");
    fit(camera, model, hinge);
    renderer.render(scene, camera);
    if (!ready) { ready = true; onReady(); }
    if (Math.abs(targetX - yaw) + Math.abs(targetY - pitch) + Math.abs(targetLid - lid) > 0.001) invalidate();
  }

  function invalidate() {
    if (!frame && active) frame = requestAnimationFrame(render);
  }
  const resize = new ResizeObserver(() => {
    if (!el.clientWidth || !el.clientHeight) return;
    camera.aspect = el.clientWidth / el.clientHeight;
    renderer.setSize(el.clientWidth, el.clientHeight, false);
    invalidate();
  });
  resize.observe(el);
  const visibility = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    invalidate();
  });
  visibility.observe(el);
  const lost = (event) => {
    event.preventDefault();
    ready = false;
    onLost();
  };
  el.addEventListener("webglcontextlost", lost);
  el.addEventListener("webglcontextrestored", invalidate);
  return {
    show(img, accent) {
      if (image && img !== image && !reduced.matches) {
        lid = 0.1;
        yaw = targetX - 0.24;
      }
      image = img;
      rim.color.set(accent);
      display(img);
      ready = false;
      invalidate();
    },
    move(x, y) {
      targetX = x;
      targetY = y;
      invalidate();
    },
    dispose() {
      active = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", invalidate);
      model.traverse((node) => {
        if (!node.isMesh) return;
        node.geometry.dispose();
        node.material.map?.dispose();
        node.material.dispose();
      });
      renderer.dispose();
    },
  };
}
