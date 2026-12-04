"use client";
import { useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { instagramUrl, mailtoSupport, whatsappUrl } from "@/content/site";
import { LEAVE_EVENT, markNudged, shouldNudge } from "@/lib/leave-nudge";
import { buttonClass } from "./Button";

/*
  "Before you go" popup with direct WhatsApp / Instagram links, for visitors who started the DARS chat but did not finish.
  A browser cannot show anything while a tab is actually closing, so it opens at the moments we can catch:
  closing the chat early, the mouse leaving the top of the window (desktop), or coming back to the tab after leaving it.
*/
export function LeaveNudge() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => { if (shouldNudge()) { markNudged(); setOpen(true); } };
    let left = false;
    const onOut = (e: MouseEvent) => { if (!e.relatedTarget && e.clientY <= 0) show(); };
    const onVis = () => { if (document.visibilityState === "hidden") left = true; else if (left) { left = false; show(); } };
    document.addEventListener("mouseout", onOut);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener(LEAVE_EVENT, show);
    return () => {
      document.removeEventListener("mouseout", onOut);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener(LEAVE_EVENT, show);
    };
  }, []);

  if (!open) return null;
  return (
    <div role="dialog" aria-label="Chat with us directly" onKeyDown={(e) => e.key === "Escape" && setOpen(false)} className="fixed inset-x-4 bottom-24 z-[60] rounded-brut border border-teal/50 bg-surface-2 p-4 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[340px]">
      <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-md border border-line bg-canvas hover:border-teal">
        <X aria-hidden className="h-4 w-4" />
      </button>
      <p className="pr-10 font-display text-lg font-bold leading-snug">Before you go 👋</p>
      <p className="mt-1 text-sm text-fg/80">DARS here. Message our team directly and we&apos;ll reply fast.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={whatsappUrl("Hi, I was on your website and have a question.")} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "min-h-[44px] gap-1 px-3 py-2 text-xs")}>
          <MessageCircle aria-hidden className="h-4 w-4" />WhatsApp us
        </a>
        {instagramUrl && <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "min-h-[44px] px-3 py-2 text-xs")}>Instagram</a>}
        <a href={mailtoSupport()} className={buttonClass("secondary", "min-h-[44px] px-3 py-2 text-xs")}>Email us</a>
      </div>
    </div>
  );
}
