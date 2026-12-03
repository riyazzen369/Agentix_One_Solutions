"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { mailtoSupport } from "@/content/site";
import { buttonClass } from "./Button";
import { LeadButton } from "./LeadModal";

/*
  The robot says a short hello when tapped (or activated with the keyboard) and offers two ways to get in touch.
  Taps while the message is open only wiggle the robot. Escape or the close button dismisses it.
*/

type Shake = "" | "anim-shake";

const GREETING = "Hi, I'm DARS! How can I help you today?";
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function useRobotCompanion() {
  const runId = useRef(0);
  const shakeTimer = useRef<number | undefined>(undefined);
  const tapButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const [shake, setShake] = useState<Shake>("");
  const [tapped, setTapped] = useState(false);

  const doShake = useCallback((ms: number) => {
    window.clearTimeout(shakeTimer.current);
    setShake("");
    requestAnimationFrame(() => setShake("anim-shake"));
    shakeTimer.current = window.setTimeout(() => setShake(""), ms);
  }, []);

  const close = useCallback(() => {
    runId.current += 1;
    window.clearTimeout(shakeTimer.current);
    setShake("");
    setOpen(false);
    setDone(false);
    setText("");
  }, []);

  useEffect(() => () => { runId.current += 1; window.clearTimeout(shakeTimer.current); }, []);

  const onTap = useCallback(async () => {
    setTapped(true);
    if (open) { doShake(450); return; }
    const id = ++runId.current;
    const alive = () => runId.current === id;
    setOpen(true);
    setDone(false);
    setText("");
    doShake(600);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setText(GREETING);
    } else {
      const c = Array.from(GREETING);
      for (let i = 1; i <= c.length && alive(); i++) { setText(c.slice(0, i).join("")); await sleep(32); }
    }
    if (!alive()) return;
    setDone(true);
    await sleep(15000);
    if (alive()) close();
  }, [open, doShake, close]);

  return { open, text, done, shake, tapped, tapButton, onTap, close };
}

export type RobotCompanion = ReturnType<typeof useRobotCompanion>;

export function RobotOverlay({ bot }: { bot: RobotCompanion }) {
  const { open, text, done, close } = bot;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  return (
    <>
      <p className="sr-only" aria-live="polite">{done ? `The robot says: ${GREETING}` : ""}</p>
      {open && (
        <div className="absolute left-1/2 top-[-1%] z-20 w-[min(300px,88%)] -translate-x-1/2 rounded-brut border border-teal/50 bg-surface-2 p-3 pr-9">
          <p aria-live="off" className="min-h-[1.6rem] font-display text-[17px] font-bold leading-snug">
            {text}
            {!done && <span aria-hidden className="caret ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] bg-teal" />}
          </p>
          {done && (
            <div className="mt-3 flex gap-2">
              <LeadButton className={buttonClass("primary", "min-h-[44px] flex-1 px-2 py-2 text-xs")}>Book free call</LeadButton>
              <a href={mailtoSupport()} className={buttonClass("secondary", "min-h-[44px] flex-1 px-2 py-2 text-xs")}>Email us</a>
            </div>
          )}
          <button type="button" onClick={close} aria-label="Close message" className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-md border border-line bg-canvas hover:border-teal">
            <X aria-hidden className="h-4 w-4" />
          </button>
          <span aria-hidden className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r border-teal/50 bg-surface-2" />
        </div>
      )}
    </>
  );
}
