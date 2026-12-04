"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { IconName } from "@/content/site";
import { Icon } from "./Icon";
import { RobotOverlay, useRobotCompanion } from "./RobotCompanion";

const Robot3D = dynamic(() => import("./Robot3D"), { ssr: false });

const chips: { icon: IconName; label: string; status: string; pos: string; depth: number; delay: string }[] = [
  { icon: "bot", label: "AI Chat", status: "Lead qualified", pos: "left-0 top-[4%]", depth: 1.4, delay: "0s" },
  { icon: "workflow", label: "Workflow Automation", status: "CRM updated", pos: "right-0 top-[10%]", depth: 0.9, delay: "-1.2s" },
  { icon: "linkedin", label: "LinkedIn Outreach", status: "Reply tracked", pos: "left-0 top-[44%]", depth: 1.7, delay: "-2.4s" },
  { icon: "wallet", label: "Payment Follow-Up", status: "Link shared", pos: "right-0 top-[50%]", depth: 1.2, delay: "-3.1s" },
  { icon: "megaphone", label: "Content Automation", status: "Post scheduled", pos: "left-[4%] bottom-[3%]", depth: 0.8, delay: "-0.6s" },
  { icon: "phone", label: "Cold Call Agent", status: "Meeting booked", pos: "right-[4%] bottom-[8%]", depth: 1.5, delay: "-1.8s" },
];

/** iPhones only deliver tilt data after the user allows it, and the prompt must come from a tap. Other browsers need nothing. */
function askMotionAccess() {
  const D = (typeof DeviceOrientationEvent !== "undefined" ? DeviceOrientationEvent : undefined) as unknown as { requestPermission?: () => Promise<string> } | undefined;
  if (D && typeof D.requestPermission === "function") D.requestPermission().catch(() => {});
}

export function HeroCenterpiece() {
  const box = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const chipEls = useRef<(HTMLDivElement | null)[]>([]);
  const bot = useRobotCompanion();

  // Pointer / touch following: one lightweight animation loop, no animation library.
  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, last = 0, visible = true;
    let px: number | null = null, py: number | null = null;

    const apply = () => {
      if (tilt.current) tilt.current.style.transform = `rotateX(${(cy * -10).toFixed(2)}deg) rotateY(${(cx * 14).toFixed(2)}deg)`;
      chipEls.current.forEach((c, i) => {
        if (c) c.style.transform = `translate3d(${(cx * chips[i].depth * 14).toFixed(2)}px,${(cy * chips[i].depth * 12).toFixed(2)}px,0)`;
      });
    };
    const frame = (t: number) => {
      raf = 0;
      if (px !== null && py !== null) {
        const r = el.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, ((px - r.left) / r.width) * 2 - 1));
        ty = Math.max(-1, Math.min(1, ((py - r.top) / r.height) * 2 - 1));
        px = py = null;
      }
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      const k = 1 - Math.exp(-dt / 0.11);
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      apply();
      if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const point = (x: number, y: number) => { if (!visible) return; px = x; py = y; kick(); };
    const reset = () => { tx = ty = 0; kick(); };
    const onPointer = (e: PointerEvent) => point(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => e.touches[0] && point(e.touches[0].clientX, e.touches[0].clientY);

    // Pause the endless CSS animations while the hero is scrolled out of view.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      el.classList.toggle("hero-paused", !visible);
    });
    io.observe(el);

    // Phone tilt moves the cards too (relative to how the phone is first held).
    let base: { b: number; g: number } | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null || !visible) return;
      if (!base) base = { b: e.beta, g: e.gamma };
      base.b += (e.beta - base.b) * 0.0015;
      base.g += (e.gamma - base.g) * 0.0015;
      tx = Math.max(-1, Math.min(1, (e.gamma - base.g) / 20));
      ty = Math.max(-1, Math.min(1, (e.beta - base.b) / 20));
      kick();
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", reset, { passive: true });
    document.addEventListener("pointerleave", reset);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onTilt);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", reset);
      document.removeEventListener("pointerleave", reset);
    };
  }, []);

  return (
    <div ref={box} className="relative mx-auto mb-16 aspect-square w-full max-w-[min(560px,100%)] sm:mb-10 [perspective:1100px]">
      <div
        role="img"
        aria-label="DARS, the Delicated Artificial Robotic System: a 3D brushed-metal robot made of three tall panelled slabs, with a digital screen on its face showing a smiley, glowing teal seams and a floating halo, surrounded by automation cards: AI Chat, Workflow Automation, LinkedIn Outreach, Payment Follow-Up, Content Automation and Cold Call Agent"
        className="absolute inset-0"
      >
        <div ref={tilt} className="absolute inset-0 [transform-style:preserve-3d]">
          <div className="absolute inset-[13%] rounded-full border border-teal/40 [transform:rotateX(72deg)] [transform-style:preserve-3d]">
            <div className="anim-orbit absolute inset-0">
              <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full border border-line bg-teal/15" />
            </div>
          </div>
          <div className="absolute inset-[20%] rounded-full border border-dashed border-teal/40 [transform:rotateY(70deg)_rotateX(10deg)]">
            <div className="anim-orbit-rev absolute inset-0">
              <span className="absolute -bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border border-line bg-surface-2" />
            </div>
          </div>
        </div>

        <RobotStage shake={bot.shake === "anim-shake"} />

        {chips.map((c, i) => (
          <div key={c.label} ref={(el) => { chipEls.current[i] = el; }} className={`absolute z-[3] will-change-transform ${c.pos}`}>
            <div className="anim-bob flex items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 shadow-brut-sm sm:gap-2.5 sm:px-3 sm:shadow-brut" style={{ animationDelay: c.delay }}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-line bg-canvas sm:h-8 sm:w-8">
                <Icon name={c.icon} className="h-4 w-4" />
              </span>
              <span className="leading-tight">
                <span className="block font-display text-[11px] font-bold sm:text-[13px]">{c.label}</span>
                <span className="hidden items-center gap-1 text-[11px] text-muted sm:flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal" />
                  {c.status}
                </span>
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Tap target over the robot (keyboard accessible) */}
      <button
        ref={bot.tapButton}
        type="button"
        onClick={() => { askMotionAccess(); bot.onTap(); }}
        aria-label="Tap DARS to say hello"
        className="absolute inset-x-[28%] bottom-[10%] top-[8%] z-[2] cursor-pointer rounded-[40%] focus-visible:outline-4 focus-visible:outline-teal [-webkit-tap-highlight-color:transparent]"
      />

      <span aria-hidden className="pointer-events-none absolute left-1/2 top-full z-[4] mt-2 -translate-x-1/2 whitespace-nowrap rounded-2xl border border-line bg-canvas px-3 py-1 text-center font-display text-[11px] font-bold uppercase tracking-[0.14em] shadow-brut-sm sm:rounded-full">
        <span className="anim-bob inline-block">
          <span className="text-teal">DARS</span>
          <span className="hidden sm:inline"> · Delicated Artificial Robotic System</span>
          {!bot.tapped && <span className="sm:hidden"> · tap me</span>}
          <span className="mt-0.5 block text-[9px] font-semibold tracking-[0.1em] text-fg/80 sm:hidden">Delicated Artificial Robotic System</span>
        </span>
      </span>

      <RobotOverlay bot={bot} />
    </div>
  );
}

/** Static render of the robot: shown while the 3D scene loads, with reduced motion, and when WebGL is unavailable. */
function RobotStage({ shake }: { shake: boolean }) {
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // The 3D scene (three.js, ~0.5 MB of script plus WebGL setup) is skipped for reduced motion, Data Saver and low-power devices.
    // Desktop (wide screen + mouse) loads it right after the page has finished loading. Phones, tablets and small windows keep the
    // static poster until the first touch or scroll, so the first load stays fast and DARS comes alive as soon as someone interacts.
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    const lowPower =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (nav.hardwareConcurrency ?? 8) < 4 ||
      (nav.deviceMemory ?? 8) < 3 ||
      nav.connection?.saveData === true;
    if (lowPower) return;
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let id = 0;
    const start = () => {
      const ric = w.requestIdleCallback;
      id = ric ? ric(() => setLoad(true), { timeout: 2500 }) : window.setTimeout(() => setLoad(true), 1500);
    };
    const desktop = window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;
    const events = ["touchstart", "pointerdown", "touchmove", "wheel", "keydown"] as const;
    const onFirst = () => { events.forEach((e) => window.removeEventListener(e, onFirst)); start(); };
    if (desktop) {
      // Wait until the page has finished loading so the 3D work never competes with first paint or hydration.
      if (document.readyState === "complete") start();
      else window.addEventListener("load", start, { once: true });
    } else {
      events.forEach((e) => window.addEventListener(e, onFirst, { passive: true }));
    }
    return () => {
      window.removeEventListener("load", start);
      events.forEach((e) => window.removeEventListener(e, onFirst));
      if (w.requestIdleCallback) w.cancelIdleCallback?.(id); else window.clearTimeout(id);
    };
  }, []);

  const showScene = load && !failed;
  return (
    <div className="pointer-events-none absolute inset-0 z-[1]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/robot-poster.webp"
        srcSet="/brand/robot-poster-512.webp 512w, /brand/robot-poster-768.webp 768w, /brand/robot-poster.webp 1024w"
        sizes="(min-width: 640px) 560px, calc(100vw - 32px)"
        alt=""
        width={1024}
        height={1024}
        decoding="async"
        fetchPriority="high"
        className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${ready && showScene ? "opacity-0" : "opacity-100"}`}
      />
      {showScene && <Robot3D shake={shake} onReady={() => setReady(true)} onFail={() => setFailed(true)} />}
    </div>
  );
}
