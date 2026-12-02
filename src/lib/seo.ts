import type { Metadata } from "next";
import { PARENT_URL, site } from "@/content/site";

export function pageMeta({ title, description, path, noindex }: { title: string; description: string; path: string; noindex?: boolean }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: `${site.name} | ${title}`, description, url: path, siteName: site.name, locale: site.locale, type: "website" },
    twitter: { card: "summary_large_image", title: `${site.name} | ${title}`, description },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

const orgId = () => `${site.url}/#organization`;

/** One graph for the whole site: the business (with its parent company) and the website. Rendered once, in the root layout. */
export const siteGraphLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfessionalService",
      "@id": orgId(),
      name: site.name,
      alternateName: ["Agentix One", site.shortName],
      legalName: site.legalEntity,
      taxID: site.gstin,
      slogan: site.tagline,
      description: site.description,
      url: `${site.url}/`,
      logo: `${site.url}/icon.svg`,
      areaServed: [{ "@type": "Country", name: "India" }, { "@type": "City", name: site.address.locality }],
      address: { "@type": "PostalAddress", streetAddress: site.officeAddress, postalCode: "600032", addressLocality: site.address.locality, addressRegion: site.address.region, addressCountry: site.address.countryCode },
      contactPoint: { "@type": "ContactPoint", contactType: "sales", telephone: site.contact.phone.tel, email: site.contact.email, availableLanguage: ["en"] },
      parentOrganization: { "@type": "Organization", name: site.parent, legalName: site.legalEntity, url: PARENT_URL },
      sameAs: [PARENT_URL, ...site.socials.map((s) => s.href).filter(Boolean)],
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      name: site.name,
      alternateName: "Agentix One",
      url: `${site.url}/`,
      inLanguage: "en-IN",
      publisher: { "@id": orgId() },
    },
  ],
});

export const faqLd = (items: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

const serviceNode = (s: { title: string; slug: string }, description: string) => ({
  "@type": "Service",
  "@id": `${site.url}/services/${s.slug}#service`,
  name: s.title,
  description,
  url: `${site.url}/services/${s.slug}`,
  provider: { "@id": orgId() },
  areaServed: { "@type": "Country", name: "India" },
});

export const serviceLd = (s: { title: string; slug: string }, description: string) => ({
  "@context": "https://schema.org",
  ...serviceNode(s, description),
});

export const servicesLd = (items: { title: string; what: string; slug: string }[]) => ({
  "@context": "https://schema.org",
  "@graph": items.map((s) => serviceNode(s, s.what)),
});

export const contactLd = () => ({
  "@context": "https://schema.org",
  "@type": "ContactPage",
  name: `Contact ${site.name}`,
  url: `${site.url}/contact`,
  about: { "@id": `${site.url}/#organization` },
});
