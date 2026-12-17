import { capturePng, downloadPng } from "./export.js";
import { viewportSizer } from "./viewport.js";
import { axleSelection } from "./selection.js";
import { applyFinish } from "./finish.js";
import { aspectScale, reframe, captureView, recoverView } from "./framing.mjs";
import { tapTracker } from "./tap.mjs";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { vehicle, release, sameWheelMesh, updateStance } from "./vehicle.js";
import { validate } from "./model.js";
export async function decode(bytes, meta) {
  validate(bytes);
  const loader = new GLTFLoader(
    new T.LoadingManager().setURLModifier((url) => {
      if (url.startsWith("blob:")) return url;
      throw Error("External resources disabled");
    }),
  );
  const { scene } = await loader.parseAsync(bytes, "");
  const mesh = new T.Group();
  mesh.add(scene);
  // Measure in the same frame as the rendered body. Keep the cache unrotated.
  const yaw = meta.slot === "body" ? Number(meta.yaw ?? 0) : 0;
  if (!Number.isFinite(yaw)) throw Error("Invalid body rotation");
  mesh.rotation.y = T.MathUtils.degToRad(yaw % 360);
  const bounds = new T.Box3().setFromObject(mesh, meta.slot === "body"),
    sz = bounds.getSize(new T.Vector3());
  const span = meta.slot === "wheel" ? Math.max(sz.x, sz.y) : sz.x;
  if (!Number.isFinite(span) || span <= 1e-8) throw Error("Invalid dimensions");
  const center = bounds.getCenter(new T.Vector3());
  if (meta.slot === "wheel") {
    const marker = scene.getObjectByName("modspec_wheel_center");
    if (marker && !marker.isMesh) {
      const point = marker.getWorldPosition(new T.Vector3());
      if (!bounds.containsPoint(point))
        throw Error("Wheel center marker must be inside the rim bounds.");
      center.copy(point);
      mesh.userData.centeredRim = true;
    }
  }
  scene.position.sub(mesh.worldToLocal(center));
  mesh.rotation.y = 0;
  if (meta.slot === "body") scene.position.y += sz.y / 2;
  mesh.updateMatrixWorld(true);
  mesh.userData.span = span;
  mesh.userData.hubHeights = scene.userData.modspecHubHeights === true;
  return { ...meta, mesh, bodyLabels: meta.slot === "body" ? scene.userData.modspecVehicle : undefined };
}
export function studio(host, select, initialQuality = 1.45) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const el = renderer.domElement;
  const sizeBuffer = viewportSizer(renderer);
  host.appendChild(el);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 0.04, 100);
  const env = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer),
    lit = pm.fromScene(env, 0.04);
  scene.environment = lit.texture;
  env.dispose();
  pm.dispose();
  scene.background = new T.Color(0x21242a);
  scene.fog = new T.FogExp2(0x22262c, 0.063);
  const key = new T.DirectionalLight(0xfff5ee, 3);
  key.position.set(4, 8, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.008;
  scene.add(key);
  const floor = new T.Mesh(
    new T.PlaneGeometry(100, 100),
    new T.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.7 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const shade = new T.Mesh(
    new T.PlaneGeometry(6.15, 2.89),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 pos;void main(){pos=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 pos;void main(){vec2 d=abs(pos);float a=1.-smoothstep(0.35,1.,pow(pow(d.x,4.)+pow(d.y,4.),0.25));gl_FragColor=vec4(0.01,0.012,0.018,0.83*a);}",
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.006;
  scene.add(shade);
  const grid = new T.GridHelper(40, 40, 0x303439, 0x303439);
  grid.position.y = 0.002;
  scene.add(grid);
  for (let r of [3.34, 3.4]) {
    const line = new T.Mesh(
      new T.RingGeometry(r, r + 0.012, 120),
      new T.MeshBasicMaterial({ color: r === 3.34 ? 0xff5a00 : 0x717880 }),
    );
    line.position.y = 0.004;
    line.rotation.x = -Math.PI / 2;
    scene.add(line);
  }
  const controls = new OrbitControls(cam, el);
  controls.maxPolarAngle = Math.PI * 0.494;
  controls.minDistance = 1.1;
  controls.maxDistance = 25;
  let car,
    last,
    lastAsset,
    frame,
    quality = initialQuality;
  const highlight = axleSelection();
  scene.add(highlight.group);
  function draw() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => renderer.render(scene, cam));
  }
  function camera(name) {
    const d =
      (last?.kind === "Pickup" ? 7.2 : 6.05) * aspectScale(cam.aspect);
    cam.position
      .fromArray(
        {
          Front: [1, 0.18, 0],
          Rear: [-1, 0.18, 0],
          Side: [0, 0.16, 1],
          Studio: [0.68, 0.32, 1],
        }[name],
      )
      .normalize()
      .multiplyScalar(d);
    controls.target.set(0, last?.kind === "Pickup" ? 0.91 : 0.66, 0);
    cam.position.add(controls.target);
    controls.update();
    draw();
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    sizeBuffer(w, h, window.devicePixelRatio, quality);
    reframe(cam, controls, w / h);
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  controls.addEventListener("change", draw);
  const taps = tapTracker();
  el.onpointerdown = taps.down;
  el.onpointermove = taps.move;
  el.onpointercancel = taps.cancel;
  el.onpointerup = (e) => {
    if (!taps.up(e) || !car) return;
    const b = el.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - b.left)) / b.width - 1,
        1 - (2 * (e.clientY - b.top)) / b.height,
      ),
      cam,
    );
    let m = ray.intersectObject(car, true)[0]?.object;
    if (!m) return;
    while (m.parent !== car) m = m.parent;
    select(m.name);
  };
  resize();
  return {
    camera,
    capture() {
      return captureView(cam, controls, last?.kind);
    },
    recover(saved) {
      if (recoverView(cam, controls, last?.kind, saved)) draw();
    },
    quality(q) {
      quality = q;
      resize();
    },
    update(v, asset, slot) {
      const reset = last?.kind !== v.kind;
      const rebuild =
        reset ||
        lastAsset !== asset ||
        !sameWheelMesh(last?.front, v.front) ||
        !sameWheelMesh(last?.rear, v.rear) ||
        last?.bodyAsset !== v.bodyAsset;
      if (rebuild) {
        if (car) {
          scene.remove(car);
          release(car);
        }
        car = vehicle(v, asset);
        scene.add(car);
      } else if (v.bodyAsset) {
        if (last.paint !== v.paint || last.roughness !== v.roughness)
          applyFinish(car.children[0].children[0], v);
      } else {
        const paint = car.getObjectByName("paint").children[0].material;
        paint.color.set(v.paint);
        paint.roughness = v.roughness;
      }
      if (!rebuild && (last.front !== v.front || last.rear !== v.rear))
        updateStance(car, v);
      last = v;
      lastAsset = asset;
      highlight.update(car, v, slot);
      shade.scale.x = v.kind === "Pickup" ? 1.28 : 1;
      if (reset) camera("Studio");
      draw();
    },
    async shot() {
      const blob = await capturePng(renderer, scene, cam, highlight.group);
      if (el.isConnected) downloadPng(blob);
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      controls.dispose();
      release(scene);
      lit.dispose();
      key.shadow.dispose();
      renderer.dispose();
      el.remove();
    },
  };
}

