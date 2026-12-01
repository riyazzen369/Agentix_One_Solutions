import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "light";
const variants: Record<Variant, string> = {
  primary: "bg-teal text-black border-teal hover:bg-teal-soft hover:border-teal-soft",
  secondary: "bg-transparent text-fg border-[#71717a] hover:border-teal hover:text-teal",
  light: "bg-fg text-black border-fg hover:bg-teal hover:border-teal",
};

export const buttonClass = (variant: Variant = "primary", className?: string) =>
  cn(
    "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border px-5 py-3 font-display text-sm font-bold uppercase tracking-wide transition-colors duration-150 sm:text-[15px]",
    variants[variant],
    className,
  );

type Props = { variant?: Variant; arrow?: boolean; children: ReactNode; className?: string };

export function Button({ href, variant, arrow, children, className, ...rest }: Props & { href: string } & Omit<ComponentProps<"a">, "href">) {
  const content = (
    <>
      {children}
      {arrow && <ArrowRight aria-hidden className="h-4 w-4 shrink-0" />}
    </>
  );
  const cls = buttonClass(variant, className);
  if (/^(https?:|mailto:|tel:)/.test(href))
    return (
      <a href={href} className={cls} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
        {content}
      </a>
    );
  return (
    <Link href={href} className={cls} {...rest}>
      {content}
    </Link>
  );
}
