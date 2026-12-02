import { legalNav, nav, services, site } from "@/content/site";

export type Crumb = { name: string; href: string };

const names: Record<string, string> = {
  ...Object.fromEntries([...nav, ...legalNav].map((n) => [n.href, n.label])),
  "/contact/thank-you": "Request received",
  "/client-sign-off": "Client sign-off",
  "/sow-legal": "SOW & Legal",
  ...Object.fromEntries(services.map((s) => [`/services/${s.slug}`, s.title])),
};

// Legal documents sit under the "SOW & Legal" hub; the thank-you page sits under Contact.
const parents: Record<string, string> = {
  "/contact/thank-you": "/contact",
  ...Object.fromEntries(services.map((s) => [`/services/${s.slug}`, "/services"])),
  ...Object.fromEntries(legalNav.map((l) => [l.href, "/sow-legal"])),
};

/** Breadcrumb trail for a path, or null for the home page and unknown paths (404, admin). */
export function crumbTrail(pathname: string): Crumb[] | null {
  const p = pathname.replace(/\/$/, "") || "/";
  if (p === "/" || !names[p]) return null;
  const trail: Crumb[] = [{ name: "Home", href: "/" }];
  const parent = parents[p];
  if (parent) trail.push({ name: names[parent], href: parent });
  trail.push({ name: names[p], href: p });
  return trail;
}

export const breadcrumbLd = (trail: Crumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${site.url}${c.href === "/" ? "" : c.href}` })),
});
