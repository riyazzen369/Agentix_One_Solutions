import { trustRow } from "@/content/site";
import { Button, buttonClass } from "./Button";
import { LeadButton } from "./LeadModal";
import { HeroCenterpiece } from "./HeroCenterpiece";
import { ArrowRight } from "lucide-react";

const vision = ["Reclaim your hundreds of hours.", "Grow your revenue.", "We handle the rest."];

export function Hero() {
  return (
    <section className="dots relative overflow-hidden border-b border-line">
      <div className="container grid min-h-[calc(100svh-72px)] items-center gap-[clamp(2.5rem,5vw,4rem)] py-[clamp(2.5rem,6vw,4.5rem)] lg:grid-cols-[1.05fr_1fr] lg:grid-rows-[auto_1fr]">
        <ul aria-label="Our vision" className="-mb-4 flex w-full flex-col gap-2.5 rounded-2xl border border-line bg-surface px-5 py-4 text-base lg:w-fit font-semibold leading-snug text-teal sm:text-base lg:mb-0 lg:flex-row lg:gap-x-7 lg:gap-y-0 lg:rounded-full lg:px-6 lg:py-2.5 lg:col-span-2">
          {vision.map((v) => (
            <li key={v} className="flex items-center gap-3">
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-teal shadow-glow" />
              <span>{v}</span>
            </li>
          ))}
        </ul>
        <div>
          <h1 className="text-[clamp(2.9rem,6.4vw+0.6rem,5.75rem)] uppercase leading-[0.92]">
            <span className="sr-only">Agentix One Solution — </span>
            <span className="block">Your business, running <span className="relative inline-block whitespace-nowrap"><span className="relative text-teal">on AI.</span></span></span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-fg/85 sm:text-xl [text-wrap:pretty]">
            Agentix One Solution is an AI agency in Chennai, part of Stellar Agents. We build AI chatbots, workflow automation, websites, apps, LinkedIn outreach, cold-call agents and payment follow-up systems that save time and capture leads for growing businesses across India.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <LeadButton className={buttonClass("primary")}>
              Get a free AI growth plan <ArrowRight aria-hidden className="h-4 w-4" />
            </LeadButton>
            <Button href="/services" variant="secondary">View services</Button>
          </div>
          <ul aria-label="What we build" className="mt-10 flex flex-wrap gap-x-2 gap-y-2 text-sm font-semibold">
            {trustRow.map((t, i) => (
              <li key={t} className="flex items-center gap-2 max-sm:rounded-full max-sm:border max-sm:border-line max-sm:bg-surface max-sm:px-3 max-sm:py-1.5 max-sm:text-[13px]">
                {i > 0 && <span aria-hidden className="text-muted max-sm:hidden">•</span>}
                {t}
              </li>
            ))}
          </ul>
        </div>
        <HeroCenterpiece />
      </div>
    </section>
  );
}
