"use client";
import { useEffect, useRef } from "react";
import type { IconName } from "@/content/site";
import { Icon } from "./Icon";
import { RobotOverlay, useRobotCompanion } from "./RobotCompanion";

const chips: { icon: IconName; label: string; status: string; pos: string; depth: number; delay: string }[] = [
  { icon: "bot", label: "AI Chat", status: "Lead qualified", pos: "left-0 top-[4%]", depth: 1.4, delay: "0s" },
  { icon: "workflow", label: "Workflow Automation", status: "CRM updated", pos: "right-0 top-[10%]", depth: 0.9, delay: "-1.2s" },
  { icon: "linkedin", label: "LinkedIn Outreach", status: "Reply tracked", pos: "left-0 top-[44%]", depth: 1.7, delay: "-2.4s" },
  { icon: "wallet", label: "Payment Follow-Up", status: "Link shared", pos: "right-0 top-[50%]", depth: 1.2, delay: "-3.1s" },
  { icon: "megaphone", label: "Content Automation", status: "Post scheduled", pos: "left-[4%] bottom-[3%]", depth: 0.8, delay: "-0.6s" },
  { icon: "phone", label: "Cold Call Agent", status: "Meeting booked", pos: "right-[4%] bottom-[8%]", depth: 1.5, delay: "-1.8s" },
];

export function HeroCenterpiece() {
  const box = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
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
      if (head.current) head.current.style.transform = `rotateX(${(cy * -12).toFixed(2)}deg) rotateY(${(cx * 22).toFixed(2)}deg)`;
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

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", reset, { passive: true });
    document.addEventListener("pointerleave", reset);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", reset);
      document.removeEventListener("pointerleave", reset);
    };
  }, []);

  return (
    <div ref={box} className="relative mx-auto aspect-square w-full max-w-[min(560px,100%)] [perspective:1100px]">
      <div
        role="img"
        aria-label="3D alien robot with glowing teal antennae, surrounded by automation cards: AI Chat, Workflow Automation, LinkedIn Outreach, Payment Follow-Up, Content Automation and Cold Call Agent"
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
          <Robot headRef={head} shake={bot.shake} />
        </div>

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
        onClick={bot.onTap}
        aria-label="Tap the robot to say hello"
        className="absolute inset-x-[28%] bottom-[10%] top-[8%] z-[2] cursor-pointer rounded-[40%] focus-visible:outline-4 focus-visible:outline-teal [-webkit-tap-highlight-color:transparent]"
      />

      {!bot.tapped && (
        <span aria-hidden className="pointer-events-none absolute bottom-[1%] left-1/2 z-[4] -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-canvas px-3 py-1 font-display text-[11px] font-bold uppercase tracking-[0.14em] shadow-brut-sm">
          <span className="anim-bob inline-block">Tap the robot</span>
        </span>
      )}

      <RobotOverlay bot={bot} />
    </div>
  );
}

const NEON_GLOW = "0 0 10px 3px rgba(45,212,191,0.85), 0 0 26px 8px rgba(45,212,191,0.45)";

type CuboidProps = { w: number; h: number; d: number; x: number; y: number; dark?: boolean; front?: React.ReactNode };

function Cuboid({ w, h, d, x, y, dark, front }: CuboidProps) {
  const base = "absolute grid place-items-center border-[3px] border-black rounded-[12px]";
  const c = dark ? { front: "bg-[#0a0a0a]", side: "bg-[#0a0a0a]", top: "bg-[#0a0a0a]" } : { front: "bg-[#14b8a6]", side: "bg-[#0f766e]", top: "bg-[#99f6e4]" };
  return (
    <div className="absolute [transform-style:preserve-3d]" style={{ left: x, top: y, width: w, height: h }}>
      <div className={`${base} ${c.front}`} style={{ width: w, height: h, transform: `translateZ(${d / 2}px)` }}>{front}</div>
      <div className={`${base} ${c.side}`} style={{ width: w, height: h, transform: `rotateY(180deg) translateZ(${d / 2}px)` }} />
      <div className={`${base} ${c.side}`} style={{ width: d, height: h, left: (w - d) / 2, transform: `rotateY(90deg) translateZ(${w / 2}px)` }} />
      <div className={`${base} ${c.side}`} style={{ width: d, height: h, left: (w - d) / 2, transform: `rotateY(-90deg) translateZ(${w / 2}px)` }} />
      <div className={`${base} ${c.top}`} style={{ width: w, height: d, top: (h - d) / 2, transform: `rotateX(90deg) translateZ(${h / 2}px)` }} />
      <div className={`${base} ${c.side}`} style={{ width: w, height: d, top: (h - d) / 2, transform: `rotateX(-90deg) translateZ(${h / 2}px)` }} />
    </div>
  );
}

function Antenna({ side }: { side: -1 | 1 }) {
  return (
    <div className="absolute bottom-0 left-1/2 h-[64px] w-[5px] origin-bottom rounded-full bg-[#0a0a0a]" style={{ marginLeft: side * 34 - 2, transform: `rotateZ(${side * 20}deg)` }}>
      <span className="anim-neon absolute -left-[9px] -top-[18px] h-[23px] w-[23px] rounded-full border-[3px] border-black bg-teal" style={{ boxShadow: NEON_GLOW, animationDelay: side > 0 ? "-0.9s" : "0s" }} />
    </div>
  );
}

function Eye({ side }: { side: -1 | 1 }) {
  return (
    <span className="anim-blink relative block h-[34px] w-[50px] rounded-[60%_60%_55%_55%/70%_70%_45%_45%] border-[3px] border-black bg-[#0a0a0a]" style={{ transform: `rotate(${side * -16}deg)` }}>
      <span className="absolute top-[8px] h-[13px] w-[13px] rounded-full bg-teal" style={{ left: side < 0 ? 22 : 9, boxShadow: NEON_GLOW }} />
      <span className="absolute top-[7px] h-[4px] w-[4px] rounded-full bg-white" style={{ left: side < 0 ? 24 : 11 }} />
    </span>
  );
}

function Robot({ headRef, shake }: { headRef: React.RefObject<HTMLDivElement | null>; shake: string }) {
  return (
    <div
      className="absolute left-1/2 top-1/2 h-[390px] w-[240px] [--k:0.66] [transform-style:preserve-3d] sm:[--k:0.9] lg:[--k:1]"
      style={{ transform: "translate(-50%,-50%) scale(var(--k)) translateZ(30px)" }}
    >
      <div className={`absolute inset-0 [transform-style:preserve-3d] ${shake}`}>
        <div className="anim-bob absolute inset-0 pt-[50px] [transform-style:preserve-3d]">
          <div className="anim-sway absolute inset-x-0 bottom-0 top-[50px] [transform-style:preserve-3d] [transform:rotateX(-8deg)_rotateY(-22deg)]">
            {/* head + antennae track the pointer */}
            <div ref={headRef} style={{ transformOrigin: "50% 100%" }} className="absolute inset-x-0 -top-[60px] h-[236px] [transform-style:preserve-3d]">
              <div className="absolute inset-x-0 top-0 h-[128px]">
                <Antenna side={-1} />
                <Antenna side={1} />
              </div>
              <Cuboid
                w={164} h={112} d={112} x={38} y={124}
                front={
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex gap-4"><Eye side={-1} /><Eye side={1} /></div>
                    <span className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className="h-[6px] w-[6px] rounded-sm bg-[#0a0a0a]" />)}</span>
                  </div>
                }
              />
            </div>
            <Cuboid w={40} h={18} d={40} x={100} y={176} dark />
            <Cuboid
              w={132} h={98} d={86} x={54} y={192}
              front={
                <div className="flex flex-col items-center gap-2.5">
                  <span className="anim-neon h-[30px] w-[30px] rounded-full border-[3px] border-black bg-teal" style={{ boxShadow: NEON_GLOW }} />
                  <span className="flex gap-1.5"><span className="h-2 w-5 rounded-full border border-black bg-teal" /><span className="h-2 w-2 rounded-full border border-black bg-canvas" /></span>
                </div>
              }
            />
            <Cuboid w={26} h={78} d={26} x={22} y={200} />
            <Cuboid w={26} h={78} d={26} x={192} y={200} />
          </div>
          <div className="absolute bottom-[10px] left-1/2 h-[34px] w-[150px] rounded-[50%] bg-teal/20 [transform:translateX(-50%)_rotateX(75deg)]" />
        </div>
      </div>
    </div>
  );
}
