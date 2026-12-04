import { trustRow } from "@/content/site";
import { Button, buttonClass } from "./Button";
import { LeadButton } from "./LeadModal";
import { HeroCenterpiece } from "./HeroCenterpiece";
import { ArrowRight } from "lucide-react";

const vision = [
  "Every hour spent on busywork is an hour not growing.",
  "Customers answered the moment they message, day or night.",
  "More hours in your day, more revenue in your month.",
];

export function Hero() {
  return (
    <section className="dots relative overflow-hidden border-b border-line">
      <div className="container grid min-h-[calc(100svh-72px)] items-center gap-[clamp(2.5rem,5vw,4rem)] py-[clamp(2.5rem,6vw,4.5rem)] lg:grid-cols-[1.05fr_1fr]">
        <div>
          <ul aria-label="Our vision" className="mb-6 w-fit max-w-full space-y-2 rounded-2xl border border-line bg-surface px-4 py-3 text-[15px] font-semibold leading-snug text-teal sm:text-base">
            {vision.map((v) => (
              <li key={v} className="flex items-start gap-2.5">
                <span aria-hidden className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-teal shadow-glow" />
                <span>{v}</span>
              </li>
            ))}
          </ul>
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
              <li key={t} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden className="text-muted">•</span>}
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
