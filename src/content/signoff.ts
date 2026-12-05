// Text shown on /client-sign-off. General template wording, adapted for Stellar Agents on 2026-12-02 (version v2).
// It must be reviewed by a qualified professional before real clients sign it (see HANDOFF.md).
// General documentation, not legal advice. Changing any text below changes AGREEMENT_HASH
// automatically; also bump AGREEMENT_VERSION when the wording changes.
import { createHash } from "node:crypto";
import { site } from "@/content/site";

export const PROVIDER = {
  name: site.legalEntity,
  trading: site.name,
  place: site.legalCity,
};

export const AGREEMENT_VERSION = "2026-12-02 v2";

export type SignSection = { h: string; p?: string[]; list?: string[]; after?: string[] };
export type SignDoc = {
  id: "msa" | "sow" | "dpa";
  title: string;
  summary: string;
  preamble: string[];
  sections: SignSection[];
  accept: string;
};

export const signDocs: SignDoc[] = [
  {
    id: "msa",
    title: "Master Service Agreement",
    summary: "Signed once. Sets the ground rules for every project we do together.",
    preamble: [
      `Service Provider: ${site.legalEntity}, ${site.legalCity}, trading as ${site.name} (by ${site.parent}).`,
      "Client: the person who signs off on this page, on behalf of their business.",
      "This is general documentation, not legal advice. The Client may take independent advice before signing.",
    ],
    sections: [
      { h: "1. Scope of services", p: ["The Service Provider provides website design, development, hosting set-up and related support as described in a project Statement of Work (SOW) or a written quotation approved by both parties, including by email. Anything not listed there is out of scope and quoted separately."] },
      {
        h: "2. Third-party accounts, tools and hosting",
        list: [
          "The website runs on third-party services such as a hosting provider, a managed database and storage service, a domain registrar and messaging platforms. Paid plans and renewals for these are paid by the Client directly, unless the SOW says otherwise.",
          "Accounts holding the Client's business data are held in, or transferred into, the Client's name as set out in the SOW.",
          "The Service Provider is not responsible for outages, policy or price changes, API changes, rate limits or unpaid renewals on third-party services.",
        ],
      },
      {
        h: "3. Revisions and approvals",
        list: [
          "Each milestone includes the rounds of minor revisions stated in the SOW. Further revisions or structural changes are quoted separately.",
          "The Client gives feedback within the time stated in the SOW. Late feedback or content moves the timeline by the same time.",
          "The Client names one approving decision-maker. Written approval from that person, including by email, counts as approval.",
        ],
      },
      {
        h: "4. Fees and payment",
        list: [
          "Fees are as agreed in the SOW or quotation. An advance is payable before work starts and is non-refundable once work is scheduled. The balance is due on approval of the preview version and before the live launch and handover of access.",
          "Invoices are due by the date stated on the invoice. Overdue amounts may carry interest as stated in the invoice or as the law allows. Work may pause if payment is late.",
          "Fees exclude GST, which is added where applicable, except that website plan prices include GST unless the SOW says otherwise. If the Client deducts TDS, the Client deposits it on time and shares the certificate.",
        ],
      },
      {
        h: "5. Intellectual property",
        list: [
          "Custom code and designs made for the Client remain the Service Provider's property until all invoiced fees are received. On full payment, rights in those custom deliverables pass to the Client.",
          "The Service Provider keeps ownership of pre-existing code, templates, tools and frameworks, and grants the Client a non-exclusive, perpetual licence to use them as part of the delivered website.",
          "The Client keeps ownership of its brand name, logos, product photographs, text, prices and customer data, and confirms it has the right to use everything it supplies.",
          "The Service Provider may show the project in its portfolio unless the Client objects in writing.",
        ],
      },
      { h: "6. Post-launch warranty and maintenance", p: ["The Service Provider fixes bugs within the agreed scope for the warranty period stated in the SOW at no extra charge. Ongoing maintenance, browser and system updates, third-party breakages and new features need a separate maintenance plan."] },
      { h: "7. Data protection", p: ["Where the website or its admin tools store or process personal data for the Client, the Service Provider acts only as a data processor and the Client is the data fiduciary under the Digital Personal Data Protection Act, 2023, as set out in the Data and Platform Compliance Acknowledgement below. Each party keeps reasonable safeguards over the login details and keys it holds."] },
      { h: "8. Confidentiality", p: ["Each party keeps the other's non-public business information, credentials, keys and trade secrets confidential during this Agreement and for the period stated in the SOW after it ends, except where the law requires disclosure."] },
      { h: "9. Limitation of liability", p: ["Except for fraud or wilful misconduct, each party's total liability under this Agreement is limited to the fees paid under the SOW behind the claim, as stated in the SOW. Neither party is liable for indirect or consequential loss, including lost profit or lost sales."] },
      { h: "10. Termination", p: ["Either party may end this Agreement with the written notice period stated in the SOW or quotation, including by email. If the Client ends a fixed-price project midway, the Client pays for work completed to that date, plus a fee on the remaining unbilled value as stated in the SOW. On termination the Service Provider hands over the access and files the Client has paid for."] },
      { h: "11. Governing law and disputes", p: ["This Agreement is governed by the laws of India. The parties first try to settle any dispute in good faith. Failing that, the courts with jurisdiction under Indian law, at the place stated in the SOW or quotation, will hear it."] },
      { h: "12. General", p: ["This Agreement, each SOW and the Data and Platform Compliance Acknowledgement are the whole agreement between the parties. Changes must be in writing and agreed by both. Electronic acceptance on this page is as valid as a handwritten signature."] },
    ],
    accept: "I have read and accept the Master Service Agreement.",
  },
  {
    id: "sow",
    title: "Statement of Work",
    summary: "Signed per project. Defines what is delivered and when.",
    preamble: [
      "Project: as described in the written quotation or Statement of Work issued for this project.",
      `Service Provider: ${site.legalEntity}, ${site.legalCity}, trading as ${site.name}. Client: the person who signs off on this page.`,
      "Governed by the Master Service Agreement above. Prices and payment dates are agreed in the written quotation or invoice for this project.",
    ],
    sections: [
      { h: "1. Project summary", p: ["The summary of the work, in plain language, is set out in the written quotation or Statement of Work for this project."] },
      {
        h: "2. Deliverables",
        list: [
          "Each deliverable, with its features and pages or workflows, is listed in the written quotation or Statement of Work.",
          "Hosting and set-up, where included, are described there too, with the accounts that will be used.",
          "Handover: access to the finished work and a short walkthrough, as stated in the quotation.",
        ],
      },
      {
        h: "3. Out of scope (quoted separately if wanted)",
        list: [
          "Anything not listed as a deliverable in the quotation or Statement of Work.",
          "Third-party fees such as domains, hosting plans, API usage, messaging and calling charges.",
          "Advertising, content writing, photography and ongoing marketing, unless the quotation says otherwise.",
        ],
      },
      {
        h: "4. Client responsibilities",
        list: [
          "Supply the content, logos, brand details and access the project needs, on time.",
          "Confirm that everything supplied is the Client's to use.",
          "Give feedback within the time stated in the quotation and keep login details private.",
          "Pay third-party plans and renewals directly, unless the quotation says otherwise.",
        ],
      },
      {
        h: "5. Milestones",
        list: [
          "Kick-off: agreements signed and the content checklist shared.",
          "Preview: a working preview for review.",
          "Approval and launch: the live work and handover.",
        ],
        after: ["Dates move day for day if the Client's feedback or content is late."],
      },
      {
        h: "6. Revisions, acceptance and warranty",
        list: [
          "The rounds of minor revisions per milestone are stated in the quotation. Extra work is quoted separately.",
          "The work is accepted when the Client approves the preview in writing, or uses it live without raising a written issue within the period stated in the quotation.",
          "Any post-launch bug-fix warranty, and its length, is stated in the quotation.",
        ],
      },
      {
        h: "7. Accounts, ownership and handover",
        list: [
          "Accounts that hold the Client's work and data are set up so the Client is the owner, or are transferred to the Client as set out in the quotation.",
          "Until any transfer, the Service Provider keeps the work running and does not delete or withhold the Client's data.",
        ],
      },
      { h: "8. Support after the warranty", p: ["An optional maintenance plan can be agreed separately. It is not included unless agreed in writing."] },
    ],
    accept: "I have read and accept the Statement of Work.",
  },
  {
    id: "dpa",
    title: "Data & Platform Compliance Acknowledgement",
    summary: "Confirms you have lawful consent to collect and message your customers.",
    preamble: ["Accepted by the Client before the work goes live. General documentation, not legal advice."],
    sections: [
      {
        h: "1. What data the work may hold",
        list: [
          "Business content: text, images, product or service details and prices supplied by the Client, kept in the hosting, database and storage services named in the SOW.",
          "Admin account data: the email address and an encrypted password of each admin user.",
          "Enquiries and customer data: any forms, chatbots, outreach or automations built for the Client collect and process the Client's customers' details, as described in the SOW.",
          "Technical data: basic hosting logs kept by the hosting provider.",
        ],
        after: ["If the Client later adds new ways of collecting or using personal data, this Acknowledgement is updated first."],
      },
      { h: "2. Roles under the Digital Personal Data Protection Act, 2023", p: ["The Client is the data fiduciary for any personal data collected through its business, including enquiries received through forms, messaging platforms, phone and in store. The Service Provider acts only as a data processor, and only to build, run and support the website as set out in the SOW."] },
      {
        h: "3. The Client confirms that",
        list: [
          "it has lawful consent, or another lawful basis, to collect, store and message the customers it contacts, and will honour requests to stop messaging or to delete data;",
          "it will publish a privacy notice, and the name and contact of a grievance officer where the law requires, and will give the Service Provider the text to place on the website;",
          "it has the right to use every photograph, name, logo and brand mark it supplied, and takes responsibility for any third-party rights claim about them;",
          "it understands that some images or text on the work may be AI-generated or edited, approves their use, and will tell customers where the law requires;",
          "it is responsible for the accuracy of prices, descriptions, offers and delivery promises on its website, and for its messaging volume, content and conduct on messaging, social and advertising platforms, and will follow their rules;",
          "it will not share admin login details, and will tell the Service Provider promptly if a login or device is lost or misused.",
        ],
      },
      {
        h: "4. The Service Provider will",
        list: [
          "process personal data only on the Client's instructions and for the purposes in the SOW;",
          "keep admin access to named users, protect keys and credentials, and never place secret keys in the public website;",
          "keep the Client's data in the locations named in the SOW unless the Client agrees to a change in writing;",
          "tell the Client without undue delay, and within the time stated in the SOW where possible, after becoming aware of a personal data breach affecting the Client's data;",
          "on request or at the end of the engagement, hand over or delete the Client's data and confirm in writing, except what the law requires it to keep.",
        ],
      },
      { h: "5. Backups and retention", p: ["Data is backed up by the hosting or database provider on its standard schedule. Admin accounts are kept until the Client asks for their removal or the engagement ends."] },
      { h: "6. Indemnity", p: ["The Client covers the Service Provider against loss arising from the Client's business practices, supplied content or messaging, or breach of this Acknowledgement, including account suspensions or penalties imposed by platforms or authorities because of them. The Service Provider covers the Client against loss caused by the Service Provider's breach of section 4. Each party's liability is subject to the limit in the Master Service Agreement."] },
      { h: "7. Duration", p: ["This Acknowledgement applies for as long as the Service Provider holds or processes the Client's data. Its confidentiality and deletion terms continue after the engagement ends."] },
    ],
    accept: "I have read and accept the Data & Platform Compliance Acknowledgement.",
  },
];

export const TERMS_ACCEPT = "I accept the terms and sign.";

// Hash of the exact text shown, recomputed on the server so it cannot be forged by the browser.
export const AGREEMENT_HASH = createHash("sha256")
  .update(JSON.stringify({ v: AGREEMENT_VERSION, provider: PROVIDER, docs: signDocs }))
  .digest("hex");
