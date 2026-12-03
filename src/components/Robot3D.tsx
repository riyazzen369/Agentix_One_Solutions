"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/*
  Original robot design ("Monolith"): four tall brushed-metal slabs with a fine panel grid stand side by side like hinged legs,
  with dark feet and teal light seams between them. A head block floats above the two middle slabs. Its face is a small LED-dot
  screen that shows a smiley: it blinks now and then and breaks into a big grin when the robot is tapped. Idle: the slabs step
  and pivot in turn, the robot patrols left and right, and the head turns toward the pointer. Plain three.js, no animation library.
*/

const TEAL = new THREE.Color("#2dd4bf");
const TEAL_HOT = new THREE.Color("#2dd4bf").multiplyScalar(2.2);

type PlateSpec = { w: number; h: number; d: number; z: number; r: number; tone: string };
const PLATES: PlateSpec[] = [
  { w: 0.8, h: 3.0, d: 0.5, z: 0.0, r: 0.06, tone: "#4a5156" },
  { w: 0.8, h: 3.2, d: 0.54, z: 0.06, r: 0.06, tone: "#5f676c" },
  { w: 0.8, h: 3.2, d: 0.54, z: 0.06, r: 0.06, tone: "#6d767c" },
  { w: 0.8, h: 3.0, d: 0.5, z: 0.0, r: 0.06, tone: "#4a5156" },
];
const GAP = 0.07;
/** Resting outward lean of each slab (radians): the outer ones stand like splayed legs. */
const SPLAY = [0.05, 0.012, -0.012, -0.05];
const FOOT = 0.2;
const HEAD = { w: 1.74, h: 0.96, d: 0.7 };
const HEAD_GAP = 0.09;

type Face = "smile" | "blink" | "happy";

/** Brushed metal with a fine tile grid (used as bump + roughness on the slabs). */
function panelTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 900; i++) {
    const v = 128 + Math.round((Math.random() - 0.5) * 60);
    g.fillStyle = `rgba(${v},${v},${v},${0.06 + Math.random() * 0.14})`;
    g.fillRect(Math.random() * c.width, Math.random() * c.height * 0.3, 1 + Math.random(), c.height * (0.3 + Math.random() * 0.7));
  }
  const cols = 4, rows = 14;
  g.fillStyle = "#2b2b2b";
  for (let i = 0; i <= cols; i++) g.fillRect(Math.round((i * c.width) / cols) - 1, 0, 2, c.height);
  for (let j = 0; j <= rows; j++) g.fillRect(0, Math.round((j * c.height) / rows) - 1, c.width, 2);
  g.fillStyle = "#9a9a9a";
  for (let i = 0; i < cols; i++) g.fillRect(Math.round((i * c.width) / cols) + 1, 0, 1, c.height);
  for (let j = 0; j < rows; j++) g.fillRect(0, Math.round((j * c.height) / rows) + 1, c.width, 1);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Draws the LED-dot face: teal dot-matrix eyes and mouth on a dark panel. */
function drawFace(g: CanvasRenderingContext2D, face: Face) {
  const W = 384, H = 192;
  g.shadowBlur = 0;
  g.fillStyle = "#020b0a";
  g.fillRect(0, 0, W, H);
  g.shadowColor = "#2dd4bf";
  g.shadowBlur = 16;
  g.strokeStyle = g.fillStyle = "#6ff2de";
  g.lineCap = "round";
  g.lineWidth = 13;
  if (face === "happy") {
    for (const x of [118, 266]) { g.beginPath(); g.arc(x, 86, 26, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
    g.beginPath(); g.arc(192, 98, 62, 0, Math.PI); g.closePath(); g.fill();
  } else {
    if (face === "blink") {
      for (const x of [118, 266]) { g.beginPath(); g.moveTo(x - 20, 70); g.lineTo(x + 20, 70); g.stroke(); }
    } else {
      for (const x of [118, 266]) { g.beginPath(); g.arc(x, 70, 17, 0, Math.PI * 2); g.fill(); }
    }
    g.beginPath(); g.arc(192, 70, 70, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
  }
  // LED-matrix mask: thin dark gaps in a regular grid.
  g.shadowBlur = 0;
  g.fillStyle = "rgba(2,11,10,0.62)";
  for (let x = 0; x < W; x += 6) g.fillRect(x, 0, 1.4, H);
  for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1.4);
}

function brushedTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 1400; i++) {
    const v = 128 + Math.round((Math.random() - 0.5) * 90);
    g.fillStyle = `rgba(${v},${v},${v},${0.08 + Math.random() * 0.2})`;
    g.fillRect(Math.random() * c.width, Math.random() * c.height * 0.3, 1 + Math.random() * 1.5, c.height * (0.4 + Math.random() * 0.6));
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function glowTexture(color = "45,212,191") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, `rgba(${color},0.95)`);
  grd.addColorStop(0.35, `rgba(${color},0.35)`);
  grd.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export default function Robot3D({ shake, onReady, onFail }: { shake: boolean; onReady: () => void; onFail: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const impulse = useRef(0);
  const happy = useRef(0); // seconds of big-grin face left after a tap
  const cbs = useRef({ onReady, onFail });
  cbs.current = { onReady, onFail };

  useEffect(() => { if (shake) { impulse.current = 1; happy.current = 2.2; } }, [shake]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const small = window.innerWidth < 640 || window.matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency ?? 8) <= 4;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      cbs.current.onFail();
      return;
    }
    const dprCap = small ? 1.25 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = !small;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.55;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    camera.position.set(0, 3.0, 12.4);
    const lookAt = new THREE.Vector3(0, 2.15, 0);
    camera.lookAt(lookAt);

    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(3.5, 7, 5);
    if (!small) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.radius = 5;
      key.shadow.bias = -0.0004;
      Object.assign(key.shadow.camera, { left: -4, right: 4, top: 6, bottom: -2, near: 1, far: 20 });
    }
    scene.add(key);
    const rim = new THREE.PointLight(TEAL, 22, 9, 1.6);
    rim.position.set(-2.8, 2.6, -1.8);
    scene.add(rim);
    const fill = new THREE.PointLight(TEAL, 10, 7, 1.8);
    fill.position.set(0, 0.5, 2.6);
    scene.add(fill);

    const disposables: { dispose(): void }[] = [envRT, pmrem];
    const track = <T extends { dispose(): void }>(o: T) => { disposables.push(o); return o; };

    const bump = track(brushedTexture());
    const glow = track(glowTexture());
    const seg = small ? 2 : 4;

    // Floor: soft teal pool of light plus a shadow catcher.
    const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(3.0, 48), track(new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false })));
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.y = 0.005;
    scene.add(floorGlow);
    if (!small) {
      const catcher = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), track(new THREE.ShadowMaterial({ opacity: 0.55 })));
      catcher.rotation.x = -Math.PI / 2;
      catcher.receiveShadow = true;
      scene.add(catcher);
    }

    const root = new THREE.Group();
    scene.add(root);

    const panel = track(panelTexture());
    const totalW = PLATES.reduce((s, p) => s + p.w, 0) + GAP * (PLATES.length - 1);
    let cursor = -totalW / 2;
    const footMat = track(new THREE.MeshStandardMaterial({ color: "#151719", metalness: 0.8, roughness: 0.45 }));
    const seamMat = track(new THREE.MeshBasicMaterial({ color: TEAL_HOT, toneMapped: false }));
    const glassMat = track(new THREE.MeshPhysicalMaterial({ color: "#05080a", metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 }));
    const metal = (tone: string, tex: THREE.Texture) => {
      const mat: THREE.MeshStandardMaterial = small
        ? new THREE.MeshStandardMaterial({ color: tone, metalness: 1, roughness: 0.42 })
        : new THREE.MeshPhysicalMaterial({ color: tone, metalness: 1, roughness: 0.8, roughnessMap: tex, bumpMap: tex, bumpScale: 1.1, anisotropy: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.4 });
      if (small) { mat.roughnessMap = tex; mat.roughness = 0.95; }
      return track(mat);
    };

    const plates: { g: THREE.Group; baseX: number; baseZ: number; spec: PlateSpec }[] = [];
    const seams: THREE.Mesh[] = [];
    const slabTop = FOOT + Math.max(...PLATES.map((p) => p.h));

    PLATES.forEach((p, i) => {
      const cx = cursor + p.w / 2;
      cursor += p.w + GAP;
      const g = new THREE.Group();
      g.position.set(cx, 0, p.z);
      root.add(g);

      const body = new THREE.Mesh(track(new RoundedBoxGeometry(p.w, p.h, p.d, seg, p.r)), metal(p.tone, panel));
      body.position.y = FOOT + p.h / 2;
      body.castShadow = body.receiveShadow = !small;
      g.add(body);

      const foot = new THREE.Mesh(track(new RoundedBoxGeometry(p.w * 0.9, FOOT + 0.04, p.d * 0.9, 2, 0.05)), footMat);
      foot.position.y = (FOOT + 0.04) / 2 - 0.02;
      foot.castShadow = !small;
      g.add(foot);

      // Short teal indicator line low on the front of each slab.
      const line = new THREE.Mesh(track(new THREE.BoxGeometry(p.w * 0.46, 0.026, 0.02)), seamMat);
      line.position.set(0, FOOT + p.h * (0.16 + 0.07 * i), p.d / 2 + 0.004);
      g.add(line);

      // Vertical teal seam in the gap before every slab except the first.
      if (i > 0) {
        const prev = PLATES[i - 1];
        const h = Math.min(prev.h, p.h) - 0.5;
        const s = new THREE.Mesh(track(new THREE.BoxGeometry(0.028, h, 0.1)), seamMat);
        s.position.set(-p.w / 2 - GAP / 2, FOOT + 0.3 + h / 2, 0.02);
        g.add(s);
        seams.push(s);
      }
      plates.push({ g, baseX: cx, baseZ: p.z, spec: p });
    });

    // Head: a metal block floating over the two middle slabs, with the LED face on the front.
    const head = new THREE.Group();
    const headY = slabTop + HEAD_GAP + HEAD.h / 2;
    head.position.set(0, headY, 0.06);
    root.add(head);
    const headBody = new THREE.Mesh(track(new RoundedBoxGeometry(HEAD.w, HEAD.h, HEAD.d, seg, 0.08)), metal("#7a838a", bump));
    headBody.castShadow = headBody.receiveShadow = !small;
    head.add(headBody);
    const bezel = new THREE.Mesh(track(new RoundedBoxGeometry(1.5, 0.76, 0.06, 2, 0.05)), glassMat);
    bezel.position.set(0, 0.02, HEAD.d / 2 + 0.004);
    head.add(bezel);

    const faceCanvas = document.createElement("canvas");
    faceCanvas.width = 384; faceCanvas.height = 192;
    const fctx = faceCanvas.getContext("2d")!;
    let face: Face = "smile";
    drawFace(fctx, face);
    const faceTex = track(new THREE.CanvasTexture(faceCanvas));
    faceTex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(track(new THREE.PlaneGeometry(1.38, 0.69)), track(new THREE.MeshBasicMaterial({ map: faceTex, toneMapped: false })));
    screen.position.set(0, 0.02, HEAD.d / 2 + 0.04);
    head.add(screen);
    const screenGlow = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glow, color: TEAL, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })));
    screenGlow.scale.set(2.3, 1.3, 1);
    screenGlow.position.set(0, 0.02, HEAD.d / 2 + 0.16);
    head.add(screenGlow);

    // Floating halo above the head.
    const haloY = headY + HEAD.h / 2 + 0.46;
    const halo = new THREE.Group();
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.4, 0.018, 10, small ? 40 : 72)), seamMat);
    ring.rotation.x = Math.PI / 2;
    halo.add(ring);
    const ring2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.25, 0.012, 8, small ? 32 : 56)), track(new THREE.MeshBasicMaterial({ color: TEAL, toneMapped: false })));
    ring2.rotation.x = Math.PI / 2;
    halo.add(ring2);
    halo.position.set(0, haloY, 0.06);
    root.add(halo);

    // Interaction state
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ptr.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.5, 1.5);
      ptr.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1.5, 1.5);
    };
    const onLeave = () => { ptr.tx = ptr.ty = 0; };
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    let scroll = 0;
    const onScroll = () => { scroll = clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1.5); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    let visible = true, raf = 0, last = 0, t = 0, firstFrame = true;
    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) { last = 0; return; }
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      t += dt;
      const k = 1 - Math.exp(-dt / 0.12);
      ptr.x += (ptr.tx - ptr.x) * k;
      ptr.y += (ptr.ty - ptr.y) * k;
      impulse.current = Math.max(0, impulse.current - dt * 1.6);
      const imp = impulse.current;
      happy.current = Math.max(0, happy.current - dt);

      // Patrol: slow left-right walk. Gait strength follows the walking speed, so it pauses and turns at the ends.
      const px = Math.sin(t * 0.33) * 0.55;
      const v = Math.cos(t * 0.33);
      const walk = smooth(0.22, 0.75, Math.abs(v));
      const gait = t * 4.2;
      root.position.x = px;
      root.position.y = Math.sin(t * 1.25) * 0.025;
      root.rotation.y = v * 0.38 * walk + ptr.x * 0.22 + scroll * 0.55;
      root.rotation.x = ptr.y * 0.035;
      root.rotation.z = Math.sin(gait) * 0.02 * walk;

      plates.forEach(({ g, baseX, baseZ }, i) => {
        const phase = i % 2 === 0 ? gait : gait + Math.PI;
        const swing = Math.sin(phase) * walk;
        const outer = i === 0 || i === plates.length - 1 ? 1 : 0.45;
        g.position.y = Math.max(0, swing) * 0.1 + Math.sin(t * 1.3 + i * 0.9) * 0.02;
        g.position.z = baseZ + swing * 0.16 * outer + Math.sin(t * 0.9 + i * 1.7) * 0.03;
        g.position.x = baseX;
        g.rotation.x = swing * 0.12 * outer;
        g.rotation.z = SPLAY[i] + Math.sin(t * 40 + i) * imp * 0.04;
        g.rotation.y = ptr.x * 0.05 + Math.sin(t * 22 + i) * imp * 0.05;
      });

      head.position.y = headY + Math.sin(t * 1.5) * 0.035 + Math.max(0, Math.sin(gait * 2)) * 0.03 * walk;
      head.rotation.y = v * 0.18 * walk + ptr.x * 0.42;
      head.rotation.x = ptr.y * 0.16;
      head.rotation.z = Math.sin(gait) * 0.02 * walk + Math.sin(t * 30) * imp * 0.05;

      const want: Face = happy.current > 0 ? "happy" : t % 4.4 > 4.26 ? "blink" : "smile";
      if (want !== face) { face = want; drawFace(fctx, face); faceTex.needsUpdate = true; }
      screenGlow.material.opacity = 0.4 + Math.sin(t * 2.4) * 0.05 + imp * 0.25;

      halo.rotation.y = t * (0.9 + imp * 8);
      halo.rotation.x = ptr.y * 0.35 + Math.sin(t * 0.9) * 0.08;
      halo.rotation.z = -ptr.x * 0.35;
      halo.position.x = head.position.x;
      halo.position.y = haloY + (head.position.y - headY) + Math.sin(t * 1.6) * 0.05;
      seams.forEach((s, i) => { s.scale.y = 1 + Math.sin(t * 2 + i) * 0.015; });
      floorGlow.scale.setScalar(1 + Math.sin(t * 1.4) * 0.03);
      rim.intensity = 22 + Math.sin(t * 2.2) * 3 + imp * 20;

      renderer.render(scene, camera);
      if (firstFrame) { firstFrame = false; cbs.current.onReady(); }
      raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { threshold: 0.01 });
    io.observe(el);
    const onVis = () => kick();
    document.addEventListener("visibilitychange", onVis);
    const onLost = (e: Event) => { e.preventDefault(); cbs.current.onFail(); };
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    kick();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className="absolute inset-0" aria-hidden />;
}
