import Link from "next/link";
import type { LegalSection } from "@/content/legal";
import { LEGAL_NOTICE, legalNav, site } from "@/content/site";
import { PageHeader } from "./PageHeader";

type Props = { title: string; intro: string; sections: LegalSection[]; path: string };

export function LegalPageLayout({ title, intro, sections, path }: Props) {
  return (
    <>
      <PageHeader eyebrow="Legal" title={title} text={intro} />
      <div className="container grid gap-10 py-14 lg:grid-cols-[1fr_280px]">
        <article className="card max-w-3xl p-6 sm:p-10">
          <p className="rounded-lg border border-line bg-canvas p-4 text-sm font-semibold">{LEGAL_NOTICE}</p>
          <p className="mt-4 text-sm text-muted">Last updated: {site.policiesUpdated}</p>
          {sections.map((s) => (
            <section key={s.h} className="mt-8">
              <h2 className="text-2xl normal-case">{s.h}</h2>
              {s.p?.map((p, i) => <p key={`${i}-${p}`} className="mt-3 text-fg/85">{p}</p>)}
              {s.list && (
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-fg/85 marker:text-teal">
                  {s.list.map((l, i) => <li key={`${i}-${l}`}>{l}</li>)}
                </ul>
              )}
            </section>
          ))}
        </article>
        <aside aria-label="Legal pages" className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="eyebrow mb-3">Legal pages</h2>
          <ul className="space-y-1">
            {[{ label: "SOW & Legal overview", href: "/sow-legal" }, ...legalNav].map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={l.href === path ? "page" : undefined} className="block rounded-lg border border-transparent px-3 py-2 font-semibold hover:border-teal hover:bg-teal/15 aria-[current=page]:border-line aria-[current=page]:bg-surface">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
