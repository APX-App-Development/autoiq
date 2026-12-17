import { applyFinish, tintRim } from "./finish.js";
import { hubLayout, alignHubs } from "./hubs.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { radius, stock } from "./model.js";
const tau = Math.PI * 2;
const mat = (color, metalness = 0.3, roughness = 0.42) =>
  new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    side: T.DoubleSide,
  });
function put(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}
function box(p, m, x, y, z, w, h, d, r = 0.015) {
  return put(p, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);
}
// Independent GPU resources: releasing a rendered car must not invalidate cached assets.
function cloneAsset(source) {
  const copy = source.clone(true);
  copy.traverse(m => {
    if (m.geometry) m.geometry = m.geometry.clone();
    if (m.material) m.material = Array.isArray(m.material)
      ? m.material.map(material => material.clone()) : m.material.clone();
  });
  return copy;
}
export function wheel(a, custom) {
  const g = new T.Group(),
    rubber = mat(0x17191d, 0, 0.85),
    alloy = mat(a.finish, 0.86, 0.23),
    dark = mat(0x22242b),
    disc = mat(0x73757c, 0.72),
    r = radius(a) / 1000,
    h = a.diameter * 0.0127,
    w = a.width * 0.0254,
    t = a.tire / 1000;
  const lathe = (points, m) => {
    const mesh = put(
      g,
      new T.LatheGeometry(
        points.map(([u, v]) => new T.Vector2(u, v)),
        64,
      ),
      m,
    );
    mesh.rotation.x = Math.PI / 2;
  };
  lathe(
    [
      [h, -w / 2],
      [r - 0.025, -t / 2],
      [r, -t * 0.42],
      [r, t * 0.42],
      [r - 0.025, t / 2],
      [h, w / 2],
      [h, -w / 2],
    ],
    rubber,
  );
  for (let i = -1; i <= 1; i++)
    lathe(
      [
        [r + 0.001, i * t * 0.2 - 0.003],
        [r + 0.001, i * t * 0.2 + 0.003],
      ],
      dark,
    );
  const disk = (rad, depth, z, m) => {
    let mesh = put(g, new T.CylinderGeometry(rad, rad, depth, 64), m, 0, 0, z);
    mesh.rotation.x = Math.PI / 2;
  };
  disk(h, 0.01, -w / 2, dark);
  disk(0.15, 0.018, w / 2 - 0.065, disc);
  box(g, mat(a.brake), -0.126, 0, w / 2 - 0.044, 0.054, 0.146, 0.043);
  if (custom) {
    let c = cloneAsset(custom);
    tintRim(c, a.finish);
    c.scale.setScalar((h * 2) / custom.userData.span);
    c.position.z = custom.userData.centeredRim ? 0 : w / 2;
    g.add(c);
  } else {
    lathe(
      [
        [h, -w / 2],
        [h, w / 2],
        [h - 0.016, w / 2 + 0.004],
        [h - 0.016, -w / 2],
      ],
      alloy,
    );
    const n = [5, 8, 16][a.design];
    for (let i = 0; i < n; i++)
      for (const split of a.design === 1 ? [-1, 1] : [0]) {
        const arm = new T.Group();
        g.add(arm);
        arm.rotation.z = (i * tau) / n;
        const spoke = box(
          arm,
          alloy,
          split * h * 0.12,
          h * 0.52,
          w / 2 - 0.024,
          [0.057, 0.018, 0.021][a.design],
          h * 0.95,
          0.033,
          0.006,
        );
        spoke.rotation.x = 0.14;
        spoke.rotation.z = -split * 0.31;
      }
    disk(0.053, 0.05, w / 2 - 0.035, alloy);
    disk(0.024, 0.008, w / 2 - 0.007, dark);
    for (let i = 0; i < 5; i++)
      put(
        g,
        new T.SphereGeometry(0.006, 8, 5),
        disc,
        0.037 * Math.cos((i * tau) / 5),
        0.037 * Math.sin((i * tau) / 5),
        w / 2 - 0.009,
      );
  }
  return g;
}
export function vehicle(v, assets = {}) {
  // Accept the older single-asset shape for existing callers.
  const lookup = id => id && (assets.id === id ? assets : assets[id]);
  const customBody = lookup(v.bodyAsset);
  const truck = v.kind === "Pickup",
    L = truck ? 2.88 : 2.26,
    B = truck ? 1.77 : 1.36,
    W = truck ? 1.01 : 0.94,
    H = truck ? 1.29 : 0.91,
    R = radius(stock(v.kind).front) / 1000,
    A = R + 0.054;
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  body.name = "paint";
  const paint = mat(v.paint, 0.53, v.roughness),
    glass = mat(0x172230, 0.65, 0.13),
    black = mat(0x101217, 0.36),
    lamp = new T.MeshBasicMaterial({ color: 0xe6f5ff }),
    red = new T.MeshBasicMaterial({ color: 0xff2420 });
  let hubs;
  if (customBody?.slot === "body") {
    let m = cloneAsset(customBody.mesh);
    applyFinish(m, v);
    m.scale.setScalar((2 * L) / customBody.mesh.userData.span);
    m.position.y = customBody.raise ?? 0;
    m.rotation.y = T.MathUtils.degToRad((customBody.yaw ?? 0) % 360);
    hubs = hubLayout(m, L, W);
    body.add(m);
  }
  for (const key of ["front", "rear"]) {
    const a = v[key];
    for (let i = 0; i < 2; i++) {
      const part = wheel(
        a,
        lookup(a.asset)?.slot === "wheel"
          ? lookup(a.asset).mesh
          : null,
      );
      part.name = key;
      root.add(part);
    }
  }
  placements.set(root, { body, hubs, B, W, R, raise: customBody?.raise });
  updateStance(root, v);
  if (customBody?.slot === "body") return root;
  const base = truck ? 0.34 : 0.17;
  const outline = new T.Shape();
  outline.moveTo(-L, base);
  for (const x of [-B, B]) {
    outline.lineTo(x - A, base);
    outline.lineTo(x - A, R);
    outline.absarc(x, R, A, Math.PI, 0, true);
    outline.lineTo(x + A, base);
  }
  outline.lineTo(L, base);
  outline.lineTo(L, H - 0.17);
  outline.lineTo(B, H - 0.04);
  outline.lineTo(0.7, H);
  outline.lineTo(-B, H);
  outline.lineTo(-L, H - 0.045);
  outline.closePath();
  put(
    body,
    new T.ExtrudeGeometry(outline, {
      depth: W * 2 - 0.08,
      bevelSegments: 4,
      bevelSize: 0.035,
      bevelThickness: 0.04,
      curveSegments: 28,
    }),
    paint,
    0,
    0,
    -W + 0.04,
  );
  const roof = truck ? 1.93 : 1.365,
    back = truck ? -0.94 : -1.66,
    topBack = truck ? -0.91 : -0.85,
    topFront = truck ? 0.56 : 0.21,
    front = truck ? 1.08 : 0.99;
  const rings = [
    [back, H - 0.06, W - 0.065],
    [topBack, roof - 0.048, W - 0.205],
    [topBack + 0.17, roof, W - 0.215],
    [topFront - 0.12, roof, W - 0.215],
    [topFront, roof - 0.04, W - 0.205],
    [front, H - 0.015, W - 0.07],
  ];
  for (let i = 0; i < 5; i++) {
    const [x, y, z] = rings[i],
      [X, Y, Z] = rings[i + 1],
      len = Math.hypot(X - x, Y - y);
    const m = box(
      body,
      i === 0 || i === 4 ? glass : paint,
      (x + X) / 2,
      (y + Y) / 2,
      0,
      len + 0.024,
      0.044,
      z + Z,
      0.02,
    );
    m.rotation.z = Math.atan2(Y - y, X - x);
  }
  for (let s of [-1, 1]) {
    const verts = [
      back,
      H - 0.05,
      s * (W - 0.066),
      topBack,
      roof - 0.06,
      s * (W - 0.19),
      topFront,
      roof - 0.056,
      s * (W - 0.19),
      front,
      H - 0.018,
      s * (W - 0.066),
    ];
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    put(body, geo, glass);
    for (let [i, j] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ]) {
      const a = new T.Vector3().fromArray(verts, 3 * i),
        b = new T.Vector3().fromArray(verts, 3 * j);
      put(
        body,
        new T.TubeGeometry(
          new T.LineCurve3(a, b),
          2,
          i === 0 ? 0.055 : 0.025,
          8,
        ),
        paint,
      );
    }
    box(
      body,
      black,
      -0.45,
      (roof + H) / 2,
      s * (W - 0.13),
      0.06,
      roof - H - 0.07,
      0.032,
    ).rotation.x = -s * 0.24;
    const seam = mat(0x271916, 0.2);
    for (const x of [-0.69, 0.7]) {
      box(
        body,
        seam,
        x,
        (H + base) / 2,
        s * (W + 0.001),
        0.009,
        H - base - 0.11,
        0.003,
      );
    }
    box(body, seam, 0, base + 0.064, s * (W + 0.001), 1.39, 0.008, 0.003);
    box(body, paint, 0, H - 0.104, s * (W - 0.001), 2 * B - 0.21, 0.022, 0.022);
    if (truck) {
      box(
        body,
        black,
        -0.98,
        (H + base) / 2,
        s * (W + 0.001),
        0.019,
        H - base - 0.05,
        0.004,
      );
      box(body, black, -0.04, H - 0.146, s * W, 0.17, 0.029, 0.02);
      box(
        body,
        black,
        0.04,
        (roof + H) / 2,
        s * (W - 0.13),
        0.058,
        roof - H - 0.07,
        0.032,
      ).rotation.x = -s * 0.16;
      box(body, black, 0, base - 0.067, s * W, 2.4, 0.042, 0.24);
    }
    box(body, paint, 0.62, H + 0.06, s * (W + 0.035), 0.18, 0.09, 0.21, 0.043);
    box(body, black, -0.45, H - 0.14, s * W, 0.16, 0.027, 0.02);
    box(body, black, 0, base, s * W, 2 * (B - A) - 0.05, 0.07, 0.06);
    box(body, black, L + 0.033, H - 0.244, s * W * 0.72, 0.048, 0.135, 0.46);
    box(body, lamp, L + 0.061, H - 0.225, s * W * 0.72, 0.012, 0.032, 0.412);
    box(body, black, -L - 0.05, H - 0.2, s * W * 0.66, 0.045, 0.136, 0.578);
    box(body, red, -L - 0.08, H - 0.2, s * W * 0.66, 0.018, 0.049, 0.505);
    box(body, black, L + 0.042, base + 0.135, s * W * 0.72, 0.05, 0.167, 0.359);
    box(body, paint, L + 0.075, base + 0.128, s * W * 0.72, 0.022, 0.016, 0.32);
    const pipe = put(
      body,
      new T.CylinderGeometry(0.052, 0.052, 0.14, 24, 1, true),
      mat(0x999999, 0.8),
      -L - 0.085,
      base + 0.025,
      s * 0.639,
    );
    pipe.rotation.z = Math.PI / 2;
    if (!truck) {
      const ridge = box(
        body,
        paint,
        1.44,
        H - 0.038,
        s * 0.394,
        1.027,
        0.063,
        0.044,
      );
      ridge.rotation.z = -0.094;
    }
    if (truck)
      box(body, paint, -1.94, H + 0.032, s * (W - 0.08), 1.87, 0.09, 0.14);
  }
  if (truck) box(body, black, -1.94, H, 0, 1.82, 0.05, 1.72);
  else box(body, black, -L + 0.08, H + 0.014, 0, 0.18, 0.06, W * 1.93);
  box(body, black, -L - 0.054, H - 0.425, 0, 0.037, 0.18, 0.412);
  box(body, mat(0x303338), -L - 0.078, H - 0.425, 0, 0.02, 0.145, 0.369);
  box(body, black, L + 0.035, H - 0.38, 0, 0.06, truck ? 0.51 : 0.32, W * 0.97);
  for (let i = -2; i <= 2; i++)
    box(
      body,
      mat(0x333740),
      L + 0.07,
      H - 0.38 + i * 0.05,
      0,
      0.02,
      0.015,
      W * 0.92,
    );
  box(body, black, L - 0.03, base - 0.018, 0, 0.24, 0.062, 2 * W);
  box(body, black, -L, base + 0.04, 0, 0.13, 0.16, 2 * W);
  return root;
}
export function release(obj) {
  const items = new Set();
  obj.traverse((m) => {
    if (m.geometry) items.add(m.geometry);
    if (m.material) for (const a of [].concat(m.material)) items.add(a);
  });
  items.forEach((m) => m.dispose());
}


const placements = new WeakMap();
const stanceKeys = new Set(["lift", "camber", "spacer", "offset"]);

export function sameWheelMesh(before, after) {
  if (before === after) return true;
  if (!before || !after) return false;
  return [...Object.keys(before), ...Object.keys(after)].every(
    key => stanceKeys.has(key) || before[key] === after[key]
  );
}

export function updateStance(root, v) {
  const { body, hubs, B, W, R, raise } = placements.get(root);
  // Assembly order is body, front pair, rear pair.
  let index = 1;
  const heights = [];
  for (const key of ["front", "rear"]) {
    const sign = key === "front" ? 1 : -1;
    const a = v[key],
      r = radius(a) / 1000;
    heights.push(r - R + a.lift / 1000);
    for (const side of [-1, 1]) {
      const part = root.children[index++];
      part.position.set(
        hubs?.[key].x ?? B * sign,
        r,
        side * ((hubs?.[key].track ?? W - 0.15) + 0.001 * (30 - a.offset + a.spacer)),
      );
      part.rotation.order = "XYZ";
      part.rotation.x = (side * a.camber * Math.PI) / 180;
      part.rotation.y = side < 0 ? Math.PI : 0;
    }
  }
  const frontX = hubs?.front.x ?? B;
  const rearX = hubs?.rear.x ?? -B;
  const slope = (heights[0] - heights[1]) / (frontX - rearX);
  body.position.y = heights[1] - rearX * slope;
  body.rotation.z = Math.atan(slope);
  if (hubs) alignHubs(root, body, hubs, heights, R, raise ?? 0);
}
