import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { services, PRICE_NOTE } from "@/content/site";
import { pageMeta, servicesLd } from "@/lib/seo";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/Icon";
import { LeadButton } from "@/components/LeadModal";
import { buttonClass } from "@/components/Button";
import { CTASection } from "@/components/CTASection";
import { JsonLd } from "@/components/JsonLd";

export const metadata: Metadata = pageMeta({
  title: "AI Chatbots, Automation & Websites",
  description: "Seven AI services from Agentix One Solutions: chatbots, workflow automation, websites, apps, LinkedIn outreach, cold-call agents and payment follow-ups.",
  path: "/services",
});

export default async function ServicesPage() {
  const list = services;
  return (
    <>
      <PageHeader eyebrow="Services" title="Seven ways to put AI to work in your business" text="Pick one system or combine them. Every engagement starts with a free call and a written scope, so you know exactly what you get and what it costs." />
      <nav aria-label="Jump to service" className="border-b border-line bg-surface">
        <ul className="container flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto py-3 text-sm font-semibold [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {services.map((s) => (
            <li key={s.slug} className="shrink-0 snap-start"><a href={`#${s.slug}`} className="inline-flex min-h-[44px] items-center rounded-full border border-line px-4 transition-colors hover:bg-teal/15">{s.title}</a></li>
          ))}
        </ul>
      </nav>
      <div className="container space-y-10 py-16 sm:py-20">
        {list.map((s, i) => (
          <section key={s.slug} id={s.slug} aria-labelledby={`${s.slug}-title`} data-reveal className="cv-auto card grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-canvas"><Icon name={s.icon} className="h-6 w-6" /></span>
                <span className="font-display font-bold text-muted">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h2 id={`${s.slug}-title`} className="mt-5 text-3xl sm:text-4xl">{s.title}</h2>
              <dl className="mt-6 space-y-5">
                <Item term="What it is">{s.what}</Item>
                <Item term="Who it’s for">{s.who}</Item>
                <Item term="Business outcome">{s.outcome}</Item>
              </dl>
            </div>
            <div className="flex flex-col rounded-xl border border-line bg-surface-2 p-6">
              <h3 className="eyebrow">What’s included</h3>
              <ul className="mt-4 space-y-2.5">
                {s.included.map((x, i) => (
                  <li key={`${i}-${x}`} className="flex gap-2.5"><Check aria-hidden className="mt-0.5 h-5 w-5 shrink-0 rounded border border-line bg-teal/15 p-0.5" strokeWidth={3} />{x}</li>
                ))}
              </ul>
              <dl className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
                <div><dt className="text-sm text-muted">Typical timeline</dt><dd className="font-display font-bold">{s.timeline}</dd></div>
                <div><dt className="text-sm text-muted">Starting price</dt><dd className="font-display font-bold">{s.price}</dd></div>
              </dl>
              <p className="mt-3 text-xs text-muted">{PRICE_NOTE}</p>
              <LeadButton service={s.title} className={buttonClass("primary", "mt-6 w-full")}>Get a custom quote</LeadButton>
              <Link href={`/services/${s.slug}`} className="mt-4 inline-flex min-h-[44px] items-center justify-center font-display text-sm font-bold uppercase tracking-wide underline decoration-2 underline-offset-4 decoration-teal/70 hover:decoration-teal">
                Full details and FAQ<span className="sr-only">: {s.title}</span>
              </Link>
            </div>
          </section>
        ))}
      </div>
      <CTASection />
      <JsonLd data={servicesLd(services)} />
    </>
  );
}

function Item({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="eyebrow text-muted">{term}</dt>
      <dd className="mt-1.5 text-fg/85">{children}</dd>
    </div>
  );
}
