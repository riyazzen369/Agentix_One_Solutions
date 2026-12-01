import { mailtoSupport } from "@/content/site";
import { Button, buttonClass } from "./Button";
import { LeadButton } from "./LeadModal";

type Props = { title?: string; text?: string; primary?: string };

export function CTASection({
  title = "Let’s build your AI-powered business",
  text = "Tell us what you want to automate, build, or grow. We’ll send you a practical AI growth plan.",
  primary = "Book free AI strategy call",
}: Props) {
  return (
    <section aria-labelledby="cta-title" className="container py-16 sm:py-24">
      <div data-reveal className="on-dark relative overflow-hidden rounded-brut border border-teal/40 bg-surface p-8 text-fg shadow-glow sm:p-14">
        <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal/15 blur-3xl" />
        <div className="relative max-w-2xl">
          <h2 id="cta-title" className="text-4xl uppercase sm:text-6xl">{title}</h2>
          <p className="mt-5 text-lg text-fg/85 sm:text-xl">{text}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <LeadButton className={buttonClass("primary")}>{primary}</LeadButton>
            <Button href={mailtoSupport()} variant="secondary">Email us</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
