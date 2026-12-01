"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/*
  Original robot design ("Sentinel"): five brushed-metal plates standing side by side with different heights, widths and depths
  (a stepped, staggered skyline), dark feet, teal light seams between the plates, a glass sensor strip with a moving scan light
  and a floating teal halo. Idle: the plates shift and pivot independently and the robot patrols left and right with a
  stepping gait. It follows the pointer and scroll position. Plain three.js, no animation library.
*/

const TEAL = new THREE.Color("#2dd4bf");
const TEAL_HOT = new THREE.Color("#2dd4bf").multiplyScalar(2.2);

type PlateSpec = { w: number; h: number; d: number; z: number; r: number; tone: string };
const PLATES: PlateSpec[] = [
  { w: 0.78, h: 2.35, d: 0.5, z: -0.12, r: 0.12, tone: "#454b50" },
  { w: 0.98, h: 3.2, d: 0.58, z: 0.06, r: 0.16, tone: "#5e666b" },
  { w: 1.2, h: 4.15, d: 0.7, z: 0.2, r: 0.22, tone: "#778086" },
  { w: 0.86, h: 3.5, d: 0.52, z: 0.02, r: 0.14, tone: "#50575c" },
  { w: 0.6, h: 2.7, d: 0.44, z: -0.18, r: 0.1, tone: "#3c4247" },
];
const GAP = 0.075;
const FOOT = 0.2;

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
  const cbs = useRef({ onReady, onFail });
  cbs.current = { onReady, onFail };

  useEffect(() => { if (shake) impulse.current = 1; }, [shake]);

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

    const totalW = PLATES.reduce((s, p) => s + p.w, 0) + GAP * (PLATES.length - 1);
    let cursor = -totalW / 2;
    const footMat = track(new THREE.MeshStandardMaterial({ color: "#151719", metalness: 0.8, roughness: 0.45 }));
    const seamMat = track(new THREE.MeshBasicMaterial({ color: TEAL_HOT, toneMapped: false }));
    const glassMat = track(new THREE.MeshPhysicalMaterial({ color: "#05080a", metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 }));

    const plates: { g: THREE.Group; baseX: number; baseZ: number; spec: PlateSpec }[] = [];
    const seams: THREE.Mesh[] = [];
    let scan: THREE.Mesh | undefined;
    let scanRange = 0;
    let halo: THREE.Group | undefined;

    PLATES.forEach((p, i) => {
      const cx = cursor + p.w / 2;
      cursor += p.w + GAP;
      const g = new THREE.Group();
      g.position.set(cx, 0, p.z);
      root.add(g);

      const mat: THREE.MeshStandardMaterial = small
        ? new THREE.MeshStandardMaterial({ color: p.tone, metalness: 1, roughness: 0.42 })
        : new THREE.MeshPhysicalMaterial({ color: p.tone, metalness: 1, roughness: 0.8, roughnessMap: bump, bumpMap: bump, bumpScale: 0.8, anisotropy: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.4 });
      if (small) { mat.roughnessMap = bump; mat.roughness = 0.95; }
      track(mat);
      const geo = track(new RoundedBoxGeometry(p.w, p.h, p.d, seg, p.r));
      const body = new THREE.Mesh(geo, mat);
      body.position.y = FOOT + p.h / 2;
      body.castShadow = body.receiveShadow = !small;
      g.add(body);

      const foot = new THREE.Mesh(track(new RoundedBoxGeometry(p.w * 0.78, FOOT + 0.04, p.d * 0.78, 2, 0.05)), footMat);
      foot.position.y = (FOOT + 0.04) / 2 - 0.02;
      foot.castShadow = !small;
      g.add(foot);

      // Thin teal line across the front, at a different height on every plate.
      const lineY = FOOT + p.h * (0.18 + 0.13 * ((i * 3) % 5));
      const line = new THREE.Mesh(track(new THREE.BoxGeometry(p.w * 0.58, 0.028, 0.02)), seamMat);
      line.position.set(0, lineY, p.d / 2 + 0.004);
      g.add(line);

      // Vertical teal seam in the gap before every plate except the first.
      if (i > 0) {
        const prev = PLATES[i - 1];
        const h = Math.min(prev.h, p.h) - 0.5;
        const s = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, h, 0.1)), seamMat);
        s.position.set(-p.w / 2 - GAP / 2, FOOT + 0.3 + h / 2, 0.02);
        g.add(s);
        seams.push(s);
      }

      // Sensor strip on the tallest plate.
      if (p.h > 4) {
        const sw = p.w * 0.78;
        const sy = FOOT + p.h - 0.62;
        const glass = new THREE.Mesh(track(new RoundedBoxGeometry(sw, 0.2, 0.05, 2, 0.025)), glassMat);
        glass.position.set(0, sy, p.d / 2 + 0.005);
        g.add(glass);
        const strip = new THREE.Mesh(track(new THREE.BoxGeometry(sw * 0.86, 0.034, 0.012)), track(new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.55, toneMapped: false })));
        strip.position.set(0, sy, p.d / 2 + 0.034);
        g.add(strip);
        scanRange = sw * 0.36;
        scan = new THREE.Mesh(track(new THREE.BoxGeometry(sw * 0.2, 0.05, 0.016)), seamMat);
        scan.position.set(0, sy, p.d / 2 + 0.04);
        g.add(scan);
        const sprite = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glow, color: TEAL, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })));
        sprite.scale.set(sw * 1.1, 0.5, 1);
        sprite.position.set(0, sy, p.d / 2 + 0.12);
        g.add(sprite);

        // Floating halo above the tallest plate.
        halo = new THREE.Group();
        const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.42, 0.018, 10, small ? 40 : 72)), seamMat);
        ring.rotation.x = Math.PI / 2;
        halo.add(ring);
        const ring2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.26, 0.012, 8, small ? 32 : 56)), track(new THREE.MeshBasicMaterial({ color: TEAL, toneMapped: false })));
        ring2.rotation.x = Math.PI / 2;
        ring2.position.y = 0.0;
        halo.add(ring2);
        halo.position.set(0, FOOT + p.h + 0.5, 0);
        g.add(halo);
      }
      plates.push({ g, baseX: cx, baseZ: p.z, spec: p });
    });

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
        const lift = Math.max(0, Math.sin(phase)) * 0.16 * walk;
        g.position.y = lift + Math.sin(t * 1.3 + i * 0.9) * 0.035;
        g.position.z = baseZ + Math.sin(t * 0.9 + i * 1.7) * 0.07 + Math.sin(phase) * 0.05 * walk;
        g.position.x = baseX + Math.sin(t * 0.7 + i * 2.1) * 0.012;
        g.rotation.z = -Math.max(0, Math.sin(phase)) * 0.045 * walk + Math.sin(t * 40 + i) * imp * 0.05;
        g.rotation.y = Math.sin(t * 0.8 + i * 1.1) * 0.07 + ptr.x * (0.12 + i * 0.07) + Math.sin(t * 22 + i) * imp * 0.08;
      });

      if (scan) scan.position.x = Math.sin(t * 1.7) * scanRange;
      if (halo) {
        halo.rotation.y = t * (0.9 + imp * 8);
        halo.rotation.x = ptr.y * 0.35 + Math.sin(t * 0.9) * 0.08;
        halo.rotation.z = -ptr.x * 0.35;
        halo.position.y = FOOT + PLATES[2].h + 0.5 + Math.sin(t * 1.6) * 0.06;
      }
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
