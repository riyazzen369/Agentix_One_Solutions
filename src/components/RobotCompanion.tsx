"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { LEAVE_EVENT } from "@/lib/leave-nudge";

/*
  Tapping the robot opens DARS's chat (name, business, interest, contact) and the robot wiggles.
  Taps while the chat is open only wiggle the robot. Escape or the close button dismisses it.
*/

const RobotChat = dynamic(() => import("./RobotChat"), { ssr: false, loading: () => <p className="text-sm text-muted">DARS is waking up…</p> });

type Shake = "" | "anim-shake";

export function useRobotCompanion() {
  const shakeTimer = useRef<number | undefined>(undefined);
  const tapButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [shake, setShake] = useState<Shake>("");
  const [tapped, setTapped] = useState(false);

  const doShake = useCallback((ms: number) => {
    window.clearTimeout(shakeTimer.current);
    setShake("");
    requestAnimationFrame(() => setShake("anim-shake"));
    shakeTimer.current = window.setTimeout(() => setShake(""), ms);
  }, []);

  const close = useCallback(() => {
    window.clearTimeout(shakeTimer.current);
    setShake("");
    setOpen(false);
    // If the chat was not finished, the "before you go" popup offers WhatsApp / Instagram.
    window.dispatchEvent(new Event(LEAVE_EVENT));
  }, []);

  useEffect(() => () => window.clearTimeout(shakeTimer.current), []);

  const onTap = useCallback(() => {
    setTapped(true);
    if (open) { doShake(450); return; }
    setOpen(true);
    doShake(600);
  }, [open, doShake]);

  return { open, shake, tapped, tapButton, onTap, close };
}

export type RobotCompanion = ReturnType<typeof useRobotCompanion>;

export function RobotOverlay({ bot }: { bot: RobotCompanion }) {
  const { open, close } = bot;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;
  return (
    <div role="dialog" aria-label="Chat with DARS" className="absolute left-1/2 top-[-1%] z-20 w-[min(340px,94%)] scroll-mb-24 scroll-mt-28 -translate-x-1/2 rounded-brut border border-teal/50 bg-surface-2 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-display text-xs font-bold uppercase tracking-[0.2em] text-teal">DARS</span>
        <button type="button" onClick={close} aria-label="Close chat" className="grid h-8 w-8 place-items-center rounded-md border border-line bg-canvas hover:border-teal">
          <X aria-hidden className="h-4 w-4" />
        </button>
      </div>
      <RobotChat />
      <span aria-hidden className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r border-teal/50 bg-surface-2" />
    </div>
  );
}
