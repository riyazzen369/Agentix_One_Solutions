"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/*
  DARS (Delicated Artificial Robotic System). Original design: three brushed-metal slabs with a fine panel grid, split by narrow
  teal seams: two long outer slabs that stand splayed like legs and swing from a hip pivot, and one narrow, tall middle block with
  the face built into its top. The face is an LED-dot screen: a smiley that blinks, looks where the pointer (or the phone's tilt)
  points, and cycles through other expressions; a tap makes it grin. The whole body turns toward the pointer or the phone's tilt.
  Plain three.js, no animation library.
*/

const TEAL = new THREE.Color("#bb4eff");
const TEAL_HOT = new THREE.Color("#bb4eff").multiplyScalar(2.2);

type PlateSpec = { w: number; h: number; d: number; z: number; r: number; tone: string };
const PLATES: PlateSpec[] = [
  { w: 0.84, h: 3.7, d: 0.5, z: 0.0, r: 0.06, tone: "#4f565b" },
  { w: 1.22, h: 4.55, d: 0.6, z: 0.08, r: 0.07, tone: "#6a7379" },
  { w: 0.84, h: 3.7, d: 0.5, z: 0.0, r: 0.06, tone: "#4f565b" },
];
const GAP = 0.2;
/** Resting outward lean of each slab about its hip (radians) and the sideways shift that keeps the feet clear of the middle block. */
const SPLAY = [0.13, 0, -0.13];
const SPLAY_X = [-0.17, 0, 0.17];
const FOOT = 0.2;
const MIDDLE = 1;

type Face = "smile" | "blink" | "happy" | "wink" | "love" | "wow" | "think" | "code";

/** The screen never rests: a looping show of expressions with running code in between. [face, seconds] */
const SCENES: [Face, number][] = [
  ["smile", 1.7], ["code", 1.9], ["wink", 1.3], ["code", 1.6], ["love", 1.4], ["wow", 1.2],
  ["code", 1.8], ["think", 1.5], ["smile", 1.3], ["code", 1.5],
];
const SHOW_LENGTH = SCENES.reduce((a, [, d]) => a + d, 0);
const CODE_FPS = 12;
const CODE_LINES = [
  "const dars = new AI();", "await leads.capture();", "if (visitor.ready) {", "  bot.say('hello');", "}", "workflow.run(sheet);",
  "crm.sync(lead);", "let score = model(x);", "for (const c of chats)", "  reply(c.id);", "// follow-up sent", "await pay.remind();",
  "agent.on('call', log);", "return growth++;", "01101 00110 1110", "fetch('/api/ai')", "export default DARS;", "status: 'online'",
];

/** Brushed metal with a fine tile grid (used as bump + roughness on the slabs). */
function panelTexture(cols: number) {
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
  const rows = 14;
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

/** Draws the LED-dot face: teal dot-matrix eyes and mouth on a dark panel. `look` (-2..2) shifts the eyes toward the pointer. */
function drawFace(g: CanvasRenderingContext2D, face: Face, look: number, tick = 0) {
  const W = 384, H = 192;
  g.shadowBlur = 0;
  g.fillStyle = "#0a020f";
  g.fillRect(0, 0, W, H);
  g.shadowColor = "#bb4eff";
  g.shadowBlur = 16;
  g.strokeStyle = g.fillStyle = "#d9a6ff";
  g.lineCap = "round";
  g.lineWidth = 13;
  const dx = face === "think" ? 14 : look * 8;
  const ex = [118 + dx, 266 + dx];
  const eye = (x: number, y = 70, r = 17) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const bar = (x: number, y = 70) => { g.beginPath(); g.moveTo(x - 20, y); g.lineTo(x + 20, y); g.stroke(); };
  const heart = (x: number, y: number, s: number) => {
    g.beginPath();
    g.moveTo(x, y + s * 0.95);
    g.bezierCurveTo(x + s * 1.5, y - s * 0.15, x + s * 0.75, y - s * 1.35, x, y - s * 0.45);
    g.bezierCurveTo(x - s * 0.75, y - s * 1.35, x - s * 1.5, y - s * 0.15, x, y + s * 0.95);
    g.fill();
  };
  const smile = (y = 70, r = 70) => { g.beginPath(); g.arc(192, y, r, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); };
  if (face === "code") {
    // Running code: lines scroll up the LED screen, with a blinking cursor on the newest line.
    const LH = 24, rows = Math.ceil(H / LH) + 1, step = tick / 2.4;
    const first = Math.floor(step), off = (step - first) * LH;
    g.shadowBlur = 8;
    g.font = '600 17px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    g.textBaseline = "middle";
    for (let r = 0; r < rows; r++) {
      const line = CODE_LINES[(first + r) % CODE_LINES.length];
      const y = r * LH + LH / 2 - off;
      g.fillStyle = r === rows - 2 ? "#f6e9ff" : /^\s*(const|let|if|for|await|return|export)/.test(line) ? "#e3bdff" : "#b565ff";
      g.fillText(line, 14 + (r % 3) * 6, y);
    }
    if (Math.floor(tick / 6) % 2 === 0) { g.fillStyle = "#f6e9ff"; g.fillRect(14, H - LH * 1.5 - off + 4, 10, 16); }
  } else if (face === "happy") {
    for (const x of ex) { g.beginPath(); g.arc(x, 86, 26, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
    g.beginPath(); g.arc(192, 98, 62, 0, Math.PI); g.closePath(); g.fill();
  } else if (face === "blink") {
    ex.forEach((x) => bar(x)); smile();
  } else if (face === "wink") {
    eye(ex[0]); bar(ex[1]); smile();
  } else if (face === "love") {
    heart(ex[0], 66, 21); heart(ex[1], 66, 21); smile();
  } else if (face === "wow") {
    eye(ex[0], 62, 20); eye(ex[1], 62, 20);
    g.lineWidth = 11; g.beginPath(); g.arc(192, 134, 20, 0, Math.PI * 2); g.stroke();
  } else if (face === "think") {
    eye(ex[0], 60, 16); eye(ex[1], 60, 16);
    for (const x of [150, 192, 234]) eye(x, 132, 7);
  } else {
    ex.forEach((x) => eye(x)); smile();
  }
  // LED-matrix mask: thin dark gaps in a regular grid.
  g.shadowBlur = 0;
  g.fillStyle = "rgba(10,2,15,0.62)";
  for (let x = 0; x < W; x += 6) g.fillRect(x, 0, 1.4, H);
  for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1.4);
}

/** Engraved name plate: DARS in large teal letters and the full name underneath. */
function nameTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 160;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, c.width, c.height);
  g.textBaseline = "alphabetic";
  const spaced = (text: string, y: number, size: number, gap: number, color: string) => {
    g.font = `800 ${size}px ui-sans-serif, system-ui, "Segoe UI", Arial, sans-serif`;
    g.fillStyle = color;
    const widths = [...text].map((ch) => g.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
    let x = (c.width - total) / 2;
    [...text].forEach((ch, i) => { g.fillText(ch, x, y); x += widths[i] + gap; });
  };
  g.shadowColor = "#bb4eff"; g.shadowBlur = 10;
  spaced("DARS", 92, 96, 26, "#d9a6ff");
  g.shadowBlur = 0;
  g.fillStyle = "rgba(217,166,255,0.55)"; g.fillRect(40, 112, c.width - 80, 2);
  spaced("DELICATED ARTIFICIAL ROBOTIC SYSTEM", 142, 17, 3.2, "rgba(236,214,255,0.85)");
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function glowTexture(color = "187,78,255") {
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
    camera.position.set(0, 3.3, 14.2);
    const lookAt = new THREE.Vector3(0, 2.55, 0);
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

    const panelSide = track(panelTexture(4));
    const panelMid = track(panelTexture(6));
    const totalW = PLATES.reduce((s, p) => s + p.w, 0) + GAP * (PLATES.length - 1);
    let cursor = -totalW / 2;
    const footMat = track(new THREE.MeshStandardMaterial({ color: "#151719", metalness: 0.8, roughness: 0.45 }));
    const seamMat = track(new THREE.MeshBasicMaterial({ color: TEAL_HOT, toneMapped: false }));
    const glassMat = track(new THREE.MeshPhysicalMaterial({ color: "#07050b", metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 }));
    const metal = (tone: string, tex: THREE.Texture) => {
      const mat: THREE.MeshStandardMaterial = small
        ? new THREE.MeshStandardMaterial({ color: tone, metalness: 1, roughness: 0.42 })
        : new THREE.MeshPhysicalMaterial({ color: tone, metalness: 1, roughness: 0.8, roughnessMap: tex, bumpMap: tex, bumpScale: 1.1, anisotropy: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.4 });
      if (small) { mat.roughnessMap = tex; mat.roughness = 0.95; }
      return track(mat);
    };

    const plates: { g: THREE.Group; baseX: number; baseZ: number; hip: number }[] = [];
    const seams: THREE.Mesh[] = [];

    // Face texture (drawn on a canvas, redrawn only when the expression or the eye direction changes).
    const faceCanvas = document.createElement("canvas");
    faceCanvas.width = 384; faceCanvas.height = 192;
    const fctx = faceCanvas.getContext("2d")!;
    let face: Face = "smile";
    let look = 0;
    drawFace(fctx, face, look);
    const faceTex = track(new THREE.CanvasTexture(faceCanvas));
    faceTex.colorSpace = THREE.SRGBColorSpace;
    let screenGlow: THREE.Sprite | undefined;
    let haloY = 0;

    PLATES.forEach((p, i) => {
      const cx = cursor + p.w / 2;
      cursor += p.w + GAP;
      // Each slab hangs from a hip pivot at mid-height, so rotating it swings the foot like a leg.
      const hip = FOOT + p.h * 0.52;
      const g = new THREE.Group();
      g.position.set(cx + SPLAY_X[i], hip, p.z);
      root.add(g);

      const body = new THREE.Mesh(track(new RoundedBoxGeometry(p.w, p.h, p.d, seg, p.r)), metal(p.tone, i === MIDDLE ? panelMid : panelSide));
      body.position.y = FOOT + p.h / 2 - hip;
      body.castShadow = body.receiveShadow = !small;
      g.add(body);

      const foot = new THREE.Mesh(track(new RoundedBoxGeometry(p.w * 0.9, FOOT + 0.04, p.d * 0.9, 2, 0.05)), footMat);
      foot.position.y = (FOOT + 0.04) / 2 - 0.02 - hip;
      foot.castShadow = !small;
      g.add(foot);

      // Short teal indicator line low on the front of each slab.
      const line = new THREE.Mesh(track(new THREE.BoxGeometry(p.w * 0.4, 0.026, 0.02)), seamMat);
      line.position.set(0, FOOT + p.h * (i === MIDDLE ? 0.16 : 0.15 + 0.06 * i) - hip, p.d / 2 + 0.004);
      g.add(line);

      // Vertical teal seam in the split before every slab except the first.
      if (i > 0) {
        const prev = PLATES[i - 1];
        const h = Math.min(prev.h, p.h) - 0.5;
        const sm = new THREE.Mesh(track(new THREE.BoxGeometry(0.028, h, 0.1)), seamMat);
        sm.position.set(-p.w / 2 - GAP / 2, FOOT + 0.3 + h / 2 - hip, 0.02);
        g.add(sm);
        seams.push(sm);
      }

      // The face and the DARS name plate are built into the middle block.
      if (i === MIDDLE) {
        const fy = FOOT + p.h - 0.78 - hip;
        const bezel = new THREE.Mesh(track(new RoundedBoxGeometry(1.0, 0.6, 0.07, 2, 0.05)), glassMat);
        bezel.position.set(0, fy, p.d / 2 + 0.004);
        g.add(bezel);
        const screen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.9, 0.45)), track(new THREE.MeshBasicMaterial({ map: faceTex, toneMapped: false })));
        screen.position.set(0, fy, p.d / 2 + 0.045);
        g.add(screen);
        screenGlow = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glow, color: TEAL, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })));
        screenGlow.scale.set(1.9, 1.1, 1);
        screenGlow.position.set(0, fy, p.d / 2 + 0.16);
        g.add(screenGlow);

        const plate = new THREE.Mesh(track(new THREE.PlaneGeometry(1.0, 0.3125)), track(new THREE.MeshBasicMaterial({ map: track(nameTexture()), transparent: true, depthWrite: false, toneMapped: false })));
        plate.position.set(0, FOOT + p.h * 0.5 - hip, p.d / 2 + 0.008);
        g.add(plate);
        haloY = FOOT + p.h + 0.5;
      }
      plates.push({ g, baseX: cx + SPLAY_X[i], baseZ: p.z, hip });
    });

    // Floating halo above the middle block.
    const halo = new THREE.Group();
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.4, 0.018, 10, small ? 40 : 72)), seamMat);
    ring.rotation.x = Math.PI / 2;
    halo.add(ring);
    const ring2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.25, 0.012, 8, small ? 32 : 56)), track(new THREE.MeshBasicMaterial({ color: TEAL, toneMapped: false })));
    ring2.rotation.x = Math.PI / 2;
    halo.add(ring2);
    halo.position.set(0, haloY, PLATES[MIDDLE].z);
    root.add(halo);

    // Interaction state
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ptr.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.5, 1.5);
      ptr.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1.5, 1.5);
    };
    const onLeave = () => { ptr.tx = ptr.ty = 0; };
    // Phone tilt (gyroscope): the robot turns toward where the phone leans. Relative to how the phone is first held, slowly re-centring.
    let base: { b: number; g: number } | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      if (!base) base = { b: e.beta, g: e.gamma };
      base.b += (e.beta - base.b) * 0.0015;
      base.g += (e.gamma - base.g) * 0.0015;
      ptr.tx = clamp((e.gamma - base.g) / 20, -1.5, 1.5);
      ptr.ty = clamp((e.beta - base.b) / 20, -1.5, 1.5);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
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
    let codeTick = -1;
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
      const gait = t * 3.6;
      root.position.x = px;
      root.position.y = Math.sin(t * 1.25) * 0.025;
      // The whole body turns toward the pointer / phone tilt (up to ~60 degrees) on top of the patrol turn.
      root.rotation.y = v * 0.34 * walk + clamp(ptr.x, -1.15, 1.15) * 0.72 + scroll * 0.55;
      root.rotation.x = ptr.y * 0.05;
      root.rotation.z = 0;

      plates.forEach(({ g, baseX, baseZ, hip }, i) => {
        const mid = i === MIDDLE;
        // Outer slabs swing from the hip in opposite phase, like TARS' legs; the middle block rocks over the planted foot.
        const swing = mid ? 0 : Math.sin(i === 0 ? gait : gait + Math.PI) * walk;
        g.position.x = baseX;
        g.position.y = hip + (mid ? Math.abs(Math.sin(gait)) * 0.05 * walk : 0) + Math.sin(t * 1.3 + i * 0.9) * 0.015;
        g.position.z = baseZ + swing * 0.06;
        g.rotation.x = swing * 0.36 + (mid ? ptr.y * 0.05 : 0);
        g.rotation.z = SPLAY[i] + (mid ? Math.sin(gait) * 0.03 * walk : 0) + Math.sin(t * 40 + i) * imp * 0.04;
        g.rotation.y = ptr.x * (mid ? 0.2 : 0.05) + Math.sin(t * 22 + i) * imp * 0.05;
      });

      // Face: tap = big grin; otherwise the screen runs a looping show of expressions and scrolling code. Eyes follow the pointer.
      let want: Face = "smile";
      if (happy.current > 0) want = "happy";
      else {
        let st = t % SHOW_LENGTH;
        for (const [f, d] of SCENES) { if (st < d) { want = f; break; } st -= d; }
        if (want === "smile" && t % 2.6 > 2.46) want = "blink";
      }
      const lk = Math.round(clamp(ptr.x, -1, 1) * 2);
      const tk = want === "code" ? Math.floor(t * CODE_FPS) : -1;
      if (want !== face || lk !== look || tk !== codeTick) { face = want; look = lk; codeTick = tk; drawFace(fctx, face, look, Math.max(0, tk)); faceTex.needsUpdate = true; }
      if (screenGlow) screenGlow.material.opacity = 0.4 + Math.sin(t * 2.4) * 0.05 + imp * 0.25;

      const mid = plates[MIDDLE].g;
      halo.rotation.y = t * (0.9 + imp * 8);
      halo.rotation.x = ptr.y * 0.35 + Math.sin(t * 0.9) * 0.08;
      halo.rotation.z = -ptr.x * 0.35;
      halo.position.x = mid.position.x;
      halo.position.y = haloY + (mid.position.y - plates[MIDDLE].hip) + Math.sin(t * 1.6) * 0.05;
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
      window.removeEventListener("deviceorientation", onTilt);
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
