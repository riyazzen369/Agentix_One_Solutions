import type { MetadataRoute } from "next";
import { site, footerLegal, services } from "@/content/site";

// Real last-change dates (YYYY-MM-DD), not the build time. Update a date when that page's content really changes.
const CHANGED = "2026-12-02"; // titles, descriptions, headings and structured data were rewritten on this date
const LEGAL_CHANGED = "2026-11-23"; // privacy, terms, refund, cookie and disclaimer text last edited on this date

// /sow-legal is noindex and intentionally not listed here.
const pages: { path: string; lastModified: string }[] = [
  { path: "", lastModified: CHANGED },
  { path: "/services", lastModified: CHANGED },
  ...services.map((s) => ({ path: `/services/${s.slug}`, lastModified: CHANGED })),
  { path: "/ai-automations", lastModified: CHANGED },
  { path: "/pricing", lastModified: CHANGED },
  { path: "/process", lastModified: CHANGED },
  { path: "/contact", lastModified: CHANGED },
  ...footerLegal.map((l) => ({ path: l.href, lastModified: l.href === "/client-agreement" ? CHANGED : LEGAL_CHANGED })),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((p) => ({ url: `${site.url}${p.path}`, lastModified: p.lastModified }));
}
