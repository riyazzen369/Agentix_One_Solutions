import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, Phone, ArrowUpRight } from "lucide-react";
import { PARENT_URL, mailtoSupport, services, site } from "@/content/site";
import { pageMeta, contactLd } from "@/lib/seo";
import { PageHeader } from "@/components/PageHeader";
import { ContactForm } from "@/components/ContactForm";
import { Button } from "@/components/Button";
import { JsonLd } from "@/components/JsonLd";

export const metadata: Metadata = pageMeta({
  title: "Contact — Book a Free AI Strategy Call",
  description: "Contact Agentix One Solutions, by Stellar Agents. Get a free AI growth plan for your website, chatbot, workflow automation or outreach system.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <PageHeader eyebrow="Contact" title="Let’s build your AI-powered business" text="Tell us what you want to automate, build, or grow. We’ll send you a practical AI growth plan." />
      <div className="container grid gap-10 py-16 sm:py-20 lg:grid-cols-[1.3fr_1fr]">
        <section id="lead-form" aria-labelledby="form-title" className="card p-6 sm:p-10">
          <h2 id="form-title" className="text-3xl uppercase sm:text-4xl">Get your free AI growth plan</h2>
          <p className="mb-8 mt-3 text-fg/80">All fields are required. Takes about a minute. Replies come by email.</p>
          <ContactForm />
        </section>
        <aside className="space-y-6" aria-label="Other ways to reach us">
          <div className="card p-6">
            <h2 className="eyebrow">Talk to us directly</h2>
            <div className="mt-4 flex flex-col gap-3">
              <Button href={mailtoSupport()} variant="primary"><Mail aria-hidden className="h-4 w-4" />Email {site.contact.email}</Button>
            </div>
            <ul className="mt-6 space-y-3 border-t border-line pt-5 text-[15px]">
              <li className="flex gap-3"><MapPin aria-hidden className="h-5 w-5 shrink-0" /><span>{site.legalEntity}<br />{site.officeAddress}<br />GSTIN: {site.gstin}</span></li>
              <li className="flex gap-3"><Mail aria-hidden className="h-5 w-5 shrink-0" /><a className="link-u break-all" href={`mailto:${site.contact.email}`}>{site.contact.email}</a></li>
              {site.contact.phone && <li className="flex gap-3"><Phone aria-hidden className="h-5 w-5 shrink-0" /><a className="link-u" href={`tel:${site.contact.phone.tel}`}>{site.contact.phone.display}</a></li>}
            </ul>
            <p className="mt-6 text-sm text-fg/80">
              {site.name} is a service of{" "}
              <a className="link-u inline-flex items-center gap-1" href={PARENT_URL}>{site.parent}<ArrowUpRight aria-hidden className="h-3.5 w-3.5" /></a>.
            </p>
          </div>
          <nav aria-label="Quick service links" className="card p-6">
            <h2 className="eyebrow">Quick service links</h2>
            <ul className="mt-4 grid gap-2">
              {services.map((s) => (
                <li key={s.slug}><Link href={`/services#${s.slug}`} className="flex min-h-[44px] items-center rounded-lg border border-line bg-surface-2 px-3 font-semibold hover:border-teal hover:text-teal">{s.title}</Link></li>
              ))}
            </ul>
          </nav>
        </aside>
      </div>
      <JsonLd data={contactLd()} />
    </>
  );
}
