"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X, ArrowRight, ArrowUpRight } from "lucide-react";
import { nav, site, PARENT_URL } from "@/content/site";
import { buttonClass } from "./Button";
import { LeadButton } from "./LeadModal";
import { cn } from "@/lib/cn";

export function Logo({ className }: { className?: string; dark?: boolean }) {
  return (
    <Link href="/" className={cn("flex min-h-[44px] items-center gap-3 font-display font-bold uppercase leading-none", className)} aria-label={`${site.name} home`}>
      {/* The Agentix mark (cropped from the brand artwork, transparent WebP). The link label carries the name, so the image is decorative. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/agentix-logo-mark-88.webp"
        srcSet="/brand/agentix-logo-mark-88.webp 1x, /brand/agentix-logo-mark-176.webp 2x"
        width={39}
        height={44}
        alt=""
        decoding="async"
        className="h-11 w-auto shrink-0"
      />
      <span className="flex flex-col gap-1">
        <span className="text-[17px] tracking-[0.14em] sm:text-lg">Agentix</span>{" "}
        <span className="text-[9px] font-semibold tracking-[0.34em] text-teal sm:text-[10px]">One Solution</span>
      </span>
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) dlg.current?.showModal();
    else dlg.current?.close();
  }, [open]);
  useEffect(() => setOpen(false), [pathname]);

  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
    <div className="border-b border-line bg-surface text-center xl:hidden">
      <a href={PARENT_URL} className="inline-flex min-h-[32px] items-center gap-1 px-3 text-xs font-semibold tracking-wide text-teal hover:text-teal-soft" aria-label={`${site.name} is ${site.byline}. Visit stellaragents.in`}>
        {site.byline}<ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
      </a>
    </div>
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-teal focus:px-4 focus:py-2 focus:text-black">
        Skip to content
      </a>
      <div className="container flex h-[72px] items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active(n.href) ? "page" : undefined}
                  className={cn("rounded-lg px-3 py-2 text-[15px] font-semibold transition-colors hover:bg-teal/15", active(n.href) && "bg-teal/15 text-teal")}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <a href={PARENT_URL} className="hidden whitespace-nowrap text-xs font-semibold text-teal hover:text-teal-soft xl:inline-flex xl:items-center xl:gap-1" aria-label="Agentix One Solution is by Stellar Agents. Visit stellaragents.in">
            {site.byline}<ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
          </a>
          <LeadButton className={buttonClass("primary", "hidden min-h-[44px] px-4 py-2 sm:inline-flex")}>Book free call</LeadButton>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-surface shadow-brut-sm hover:bg-teal/15 lg:hidden"
          >
            <Menu aria-hidden className="h-6 w-6" />
          </button>
        </div>
      </div>
      <span aria-hidden className="scroll-progress absolute -bottom-[2px] left-0 h-[3px] w-full origin-left bg-surface-2" />

      <dialog
        id="mobile-menu"
        ref={dlg}
        onClose={() => setOpen(false)}
        aria-label="Menu"
        className="on-dark m-0 h-[100dvh] max-h-none w-screen max-w-none bg-surface p-0 text-fg backdrop:bg-canvas"
      >
        <div className="container flex h-full flex-col py-4">
          <div className="flex h-14 items-center justify-between">
            <Logo dark className="text-fg" />
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="grid h-12 w-12 place-items-center rounded-xl border border-line hover:border-teal hover:text-teal">
              <X aria-hidden className="h-6 w-6" />
            </button>
          </div>
          <nav aria-label="Mobile" className="mt-8 flex-1 overflow-y-auto">
            <ul className="space-y-1">
              {[{ label: "Home", href: "/" }, ...nav].map((n, i) => (
                <li key={n.href} className="menu-item" style={{ animationDelay: `${60 + i * 40}ms` }}>
                  <Link
                    href={n.href}
                    onClick={() => setOpen(false)}
                    aria-current={pathname === n.href ? "page" : undefined}
                    className="group flex min-h-[56px] items-center justify-between border-b border-line font-display text-3xl font-bold uppercase tracking-tight hover:text-teal aria-[current=page]:text-teal sm:text-4xl"
                  >
                    {n.label}
                    <ArrowRight aria-hidden className="h-6 w-6 opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="grid gap-3 pt-6 sm:grid-cols-2">
            <LeadButton className={buttonClass("light", "w-full")}>Book free call</LeadButton>
            <a href={PARENT_URL} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#71717a] font-display text-sm font-bold uppercase tracking-wide hover:border-teal hover:text-teal">
              {site.byline} <ArrowUpRight aria-hidden className="h-4 w-4" />
            </a>
          </div>
        </div>
      </dialog>
    </header>
    </>
  );
}
