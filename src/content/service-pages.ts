// SEO copy for the seven /services/[slug] pages. Everything else (what it is, who it is for, what is included,
// timeline, price) comes from `services` in site.ts, so the pages and the FAQ answers never drift from the main content.

import { PRICE_NOTE, services, type Faq, type Service } from "@/content/site";

export type ServiceSeo = {
  /** Page part of the <title>. The layout puts the brand first: "Agentix One Solution | <title>". */
  title: string;
  description: string;
  h1: string;
};

export const serviceSeo: Record<string, ServiceSeo> = {
  "website-app-development": {
    title: "Website & App Development, Chennai",
    description: "Custom websites, landing pages, e-commerce, web and mobile apps from Agentix One Solution, Chennai. Mobile-first builds with lead forms and WhatsApp chat.",
    h1: "Website and app development for growing businesses",
  },
  "workflow-agent-automation": {
    title: "Workflow Automation Company, India",
    description: "Workflow automation across CRM, Google Sheets, WhatsApp, email and invoices from Agentix One Solution. Fewer manual steps, error alerts and documentation.",
    h1: "Workflow automation across your CRM, Sheets and WhatsApp",
  },
  "social-media-content-automation": {
    title: "Social Media Content Automation",
    description: "AI-assisted content calendars, post drafts, hashtag research and scheduling from Agentix One Solution. You approve every post before it goes live.",
    h1: "Social media content automation, with you approving every post",
  },
  "linkedin-automation-outreach": {
    title: "LinkedIn Outreach Automation",
    description: "LinkedIn outreach automation for B2B teams: profile optimization, targeted connection campaigns, personalised DMs and CRM-ready lead capture.",
    h1: "LinkedIn automation and outreach for B2B sales teams",
  },
  "ai-chatbots": {
    title: "AI & WhatsApp Chatbots for Business",
    description: "AI chatbots for your website, WhatsApp, Instagram and Messenger: FAQs, lead qualification, booking and human handover, built by Agentix One Solution.",
    h1: "AI chatbots for your website and WhatsApp",
  },
  "cold-call-ai-agent": {
    title: "AI Cold Calling Agent",
    description: "AI voice agents that call your lead list, qualify interest, flag interested leads and log every outcome to your CRM. Built by Agentix One Solution.",
    h1: "AI cold calling agent for outbound lead qualification",
  },
  "payment-follow-up-agent": {
    title: "Payment Follow-Up Automation",
    description: "Automated invoice reminders, payment links and escalation over WhatsApp, email and SMS for Indian businesses. See what is included and the starting price.",
    h1: "Payment follow-up automation, without chasing invoices",
  },
};

export const getService = (slug: string): Service | undefined => services.find((s) => s.slug === slug);

/** FAQ built only from the service's own content, so no new claims are introduced. */
export function serviceFaq(s: Service): Faq[] {
  return [
    { q: `What does the ${s.title} service do?`, a: s.what },
    { q: `Who is ${s.title} for?`, a: s.who },
    { q: `What is included in ${s.title}?`, a: `${s.included.join("; ")}.` },
    { q: `How long does ${s.title} take?`, a: `Typical timeline: ${s.timeline}. Each project's timeline is confirmed in its written scope.` },
    { q: `How much does ${s.title} cost?`, a: `${s.price}. ${PRICE_NOTE} ${s.title === "Website & App Development" ? "Website plan prices include GST; GST on app development will be added as applicable." : "GST will be added as applicable."}` },
  ];
}
