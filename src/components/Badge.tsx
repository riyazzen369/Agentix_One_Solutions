import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const tones = { ink: "bg-surface text-fg", lavender: "border-teal bg-teal text-black", mint: "bg-teal/15 text-fg", paper: "bg-surface text-fg" };

export function Badge({ children, tone = "paper", className }: { children: ReactNode; tone?: keyof typeof tones; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 font-display text-[11px] font-bold uppercase tracking-[0.14em]", tones[tone], className)}>
      {children}
    </span>
  );
}
