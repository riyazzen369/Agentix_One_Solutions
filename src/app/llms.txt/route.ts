import { services, site, PARENT_URL } from "@/content/site";

export const dynamic = "force-static";

// /llms.txt: a short plain-text guide for AI assistants. Built from the site content so it never drifts from it.
export function GET() {
  const u = site.url;
  const body = `# ${site.name}

> ${site.name} is an AI agency in Chennai, India, part of Stellar Agents (${PARENT_URL.replace("https://", "")}). It builds AI chatbots, workflow automation, websites and apps, LinkedIn outreach, cold-call AI agents and payment follow-up systems for growing businesses.

## Services
- [Services overview](${u}/services): the seven services we offer
${services.map((s) => `- [${s.title}](${u}/services/${s.slug}): ${s.short}`).join("\n")}
- [AI automations](${u}/ai-automations): workflow, WhatsApp, CRM and follow-up use cases
- [Pricing](${u}/pricing): starting prices in INR; website plans include GST, other services GST as applicable

## Company
- [Process](${u}/process): from free AI growth call to launch
- [Contact](${u}/contact): book a free AI growth call
- [Client agreement](${u}/client-agreement): MSA and SOW terms
- [Stellar Agents (parent company)](${PARENT_URL}): the parent site
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
