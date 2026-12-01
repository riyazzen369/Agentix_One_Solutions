import Link from "next/link";
import { MapPin, Mail, ArrowUpRight } from "lucide-react";
import { legalNav, nav, services, site, PARENT_URL, LEGAL_NOTICE } from "@/content/site";
import { Logo } from "./Navbar";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="on-dark border-t border-line bg-surface text-fg">
      <div className="container grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo dark />
          <p className="max-w-xs text-fg/80">{site.tagline}. {site.name} builds websites, apps and automation systems for growing businesses.</p>
          <p className="text-sm text-fg/80">
            {site.name} is a service of{" "}
            <a href={PARENT_URL} className="inline-flex items-center gap-1 font-semibold text-teal underline decoration-teal/50 underline-offset-4 hover:decoration-teal">
              {site.parent}<ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
            </a>
          </p>
          <ul className="space-y-2 text-sm text-fg/80">
            <li className="flex gap-2"><MapPin aria-hidden className="h-4 w-4 shrink-0 translate-y-1" /><span>{site.legalEntity}<br />{site.officeAddress}<br />GSTIN: {site.gstin}</span></li>
            <li className="flex gap-2"><Mail aria-hidden className="h-4 w-4 shrink-0 translate-y-1" /><a className="inline-block py-1 hover:text-teal" href={`mailto:${site.contact.email}`}>{site.contact.email}</a></li>
          </ul>
        </div>
        <FooterCol title="Company" links={[{ label: "Home", href: "/" }, ...nav]} />
        <FooterCol title="Services" links={services.map((s) => ({ label: s.title, href: `/services#${s.slug}` }))} />
        <div>
          <FooterCol title="Legal" links={legalNav} />
          {site.socials.length > 0 && (
            <>
              <h2 className="eyebrow mb-3 mt-8">Social</h2>
              <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                {site.socials.map((s) => (
                  <li key={s.label}><a href={s.href} target="_blank" rel="noopener noreferrer" className="inline-block py-1 hover:text-teal">{s.label}</a></li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container flex flex-col gap-3 py-6 text-xs text-fg/70 md:flex-row md:items-center md:justify-between">
          <p>© {year} {site.name}, by {site.parent} ({site.legalEntity}). All rights reserved.</p>
          <p className="max-w-xl">{LEGAL_NOTICE}</p>
          <a href={PARENT_URL} className="inline-flex items-center gap-1 py-1 font-semibold text-teal hover:underline">Back to stellaragents.in <ArrowUpRight aria-hidden className="h-3.5 w-3.5" /></a>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <h2 className="eyebrow mb-3">{title}</h2>
      <ul className="text-sm">
        {links.map((l) => (
          <li key={l.href}><Link href={l.href} className="inline-block py-1.5 text-fg/85 hover:text-teal hover:underline">{l.label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
