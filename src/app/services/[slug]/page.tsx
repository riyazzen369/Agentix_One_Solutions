import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { services, PRICE_NOTE } from "@/content/site";
import { getService, serviceFaq, serviceSeo } from "@/content/service-pages";
import { pageMeta, faqLd, serviceLd } from "@/lib/seo";
import { PageHeader } from "@/components/PageHeader";
import { SectionHeading } from "@/components/SectionHeading";
import { Icon } from "@/components/Icon";
import { LeadButton } from "@/components/LeadModal";
import { buttonClass } from "@/components/Button";
import { CTASection } from "@/components/CTASection";
import { FAQ } from "@/components/FAQ";
import { JsonLd } from "@/components/JsonLd";

type Params = { slug: string };

export const dynamicParams = false;
export const generateStaticParams = () => services.map((s) => ({ slug: s.slug }));

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const seo = serviceSeo[slug];
  if (!seo) return {};
  return pageMeta({ title: seo.title, description: seo.description, path: `/services/${slug}` });
}

export default async function ServicePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const s = getService(slug);
  const seo = serviceSeo[slug];
  if (!s || !seo) notFound();
  const faq = serviceFaq(s);
  const others = services.filter((x) => x.slug !== slug);

  return (
    <>
      <PageHeader eyebrow={s.title} title={seo.h1} text={s.what}>
        <LeadButton service={s.title} className={buttonClass("primary")}>Get a custom quote</LeadButton>
      </PageHeader>

      <div className="container py-16 sm:py-20">
        <section aria-labelledby="overview-title" className="card grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <span className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-canvas"><Icon name={s.icon} className="h-6 w-6" /></span>
            <h2 id="overview-title" className="mt-5 text-3xl sm:text-4xl">{s.title}</h2>
            <dl className="mt-6 space-y-5">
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
          </div>
        </section>
      </div>

      <section aria-labelledby="faq-title" className="container grid gap-10 pb-16 sm:pb-24 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHeading eyebrow="FAQ" id="faq-title" title={`${s.title}: questions`} text="Straight answers about scope, timeline and cost." />
        <FAQ items={faq} />
      </section>

      <nav aria-label="Other services" className="container pb-16 sm:pb-24">
        <h2 className="eyebrow mb-4">Other services</h2>
        <ul className="flex flex-wrap gap-2 text-sm font-semibold">
          {others.map((o) => (
            <li key={o.slug}><Link href={`/services/${o.slug}`} className="inline-flex min-h-[44px] items-center rounded-full border border-line px-4 transition-colors hover:bg-teal/15">{o.title}</Link></li>
          ))}
          <li><Link href="/services" className="inline-flex min-h-[44px] items-center rounded-full border border-line px-4 transition-colors hover:bg-teal/15">All services</Link></li>
        </ul>
      </nav>

      <CTASection />
      <JsonLd data={serviceLd(s, seo.description)} />
      <JsonLd data={faqLd(faq)} />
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
