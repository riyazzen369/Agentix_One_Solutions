"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { breadcrumbLd, crumbTrail } from "@/lib/breadcrumbs";
import { JsonLd } from "./JsonLd";

/** Visible breadcrumb bar + BreadcrumbList schema. Renders nothing on the home page. */
export function Breadcrumbs() {
  const trail = crumbTrail(usePathname());
  if (!trail) return null;
  return (
    <>
      <nav aria-label="Breadcrumb" className="no-print border-b-2 border-ink bg-alabaster">
        <ol className="container flex flex-wrap items-center gap-x-2 text-sm">
          {trail.map((c, i) => {
            const last = i === trail.length - 1;
            return (
              <li key={c.href} className="flex items-center gap-2">
                {last ? (
                  <span aria-current="page" className="inline-flex min-h-[32px] items-center font-semibold">{c.name}</span>
                ) : (
                  <>
                    <Link href={c.href} className="inline-flex min-h-[32px] items-center underline-offset-4 hover:underline">{c.name}</Link>
                    <span aria-hidden className="text-slate">/</span>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(trail)} />
    </>
  );
}
