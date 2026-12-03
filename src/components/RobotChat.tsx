"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { MessageCircle, Send } from "lucide-react";
import { formOptions, instagramUrl, mailtoSupport, whatsappUrl } from "@/content/site";
import { classifyContact } from "@/lib/chat-lead-schema";
import { buttonClass } from "./Button";
import { LeadButton } from "./LeadModal";

/*
  DARS's chat: name and place are typed; business, interest and the contact method are picked from buttons.
  Only the WhatsApp number (or email) is typed again at the end, and that step can be skipped.
  Answers are sent to /api/chat-lead (email + Zoho CRM, same pipeline as the contact form).
  If the visitor skips the contact step, or sending fails, they get the WhatsApp / Instagram links instead.
*/

type Msg = { from: "bot" | "me"; text: string };
type Step = "name" | "location" | "business" | "interest" | "contact" | "sending" | "sent" | "skipped" | "failed";

const NO_BUSINESS = "I don't run one yet";
const SKIP = "Skip";
const LEARN = ["What AI can do for me", "AI chatbots", "Automation", "Building a website"];
const BUSINESS_CHIPS = [NO_BUSINESS, ...formOptions.businessTypes];
const SERVICE_CHIPS = formOptions.services;
const SHARE_PHONE = "Share WhatsApp number";
const SHARE_EMAIL = "Share my email";
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const PLACEHOLDER: Record<string, string> = {
  name: "Your name",
  location: "City or town",
  business: "Your business",
  interest: "Or type your own",
  contact: "WhatsApp number",
};
const AUTOCOMPLETE: Record<string, string> = { name: "name", location: "address-level2", business: "organization", interest: "off", contact: "off" };

export default function RobotChat() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [step, setStep] = useState<Step>("name");
  const [val, setVal] = useState("");
  const [typing, setTyping] = useState(false);
  const [err, setErr] = useState("");
  const [mode, setMode] = useState<"" | "phone" | "email">("");
  const data = useRef({ name: "", location: "", business: "", noBusiness: false, interest: "", contact: "" });
  const started = useRef(false);
  const alive = useRef(true);
  const reduce = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const say = useCallback(async (text: string) => {
    setTyping(true);
    if (!reduce.current) await sleep(450);
    if (!alive.current) return;
    setTyping(false);
    setMsgs((m) => [...m, { from: "bot", text }]);
  }, []);
  const me = (text: string) => setMsgs((m) => [...m, { from: "me", text }]);

  useEffect(() => {
    alive.current = true;
    reduce.current = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!started.current) {
      started.current = true;
      void say("Hi, I'm DARS! 👋 What's your name?");
    }
    return () => { alive.current = false; };
  }, [say]);

  // Keep the newest message in view and the cursor in the box.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest", behavior: reduce.current ? "auto" : "smooth" });
    // Bring the whole chat panel on screen (clear of the sticky header and bottom bar), then focus the box.
    endRef.current?.closest('[role="dialog"]')?.scrollIntoView({ block: "nearest", behavior: reduce.current ? "auto" : "smooth" });
    if (!typing) inputRef.current?.focus({ preventScroll: true });
  }, [msgs, typing, step]);

  async function finish(contact: string) {
    data.current.contact = contact;
    setStep("sending");
    setTyping(true);
    let ok = false;
    try {
      const res = await fetch("/api/chat-lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data.current) });
      ok = res.ok;
    } catch { /* falls through to the direct-contact message */ }
    if (!alive.current) return;
    setTyping(false);
    const name = data.current.name;
    if (!ok) { setStep("failed"); await say("Hmm, I couldn't pass that on just now. Please message us directly and we'll reply fast:"); return; }
    if (contact) { setStep("sent"); await say(`Thanks, ${name}! Our team will reach out soon. Want to talk right now?`); return; }
    setStep("skipped");
    await say(`No worries, ${name}! You can reach us directly whenever you like:`);
  }

  async function answer(raw: string) {
    const v = raw.trim();
    if (!v || typing) return;
    setErr("");
    const d = data.current;
    if (step === "name") {
      d.name = v.slice(0, 80);
      me(v); setVal(""); setStep("location");
      await say(`Nice to meet you, ${d.name}! Where are you from?`);
    } else if (step === "location") {
      d.location = v === SKIP ? "" : v.slice(0, 80);
      me(v); setVal(""); setStep("business");
      await say(d.location ? `${d.location}, lovely! What business do you run?` : "No problem! What business do you run?");
    } else if (step === "business") {
      me(v); setStep("interest");
      if (v === NO_BUSINESS) { d.noBusiness = true; await say("No problem, everyone starts somewhere! What would you like to learn about AI?"); }
      else { d.business = v; await say("Got it! Which of our services are you curious about?"); }
    } else if (step === "interest") {
      d.interest = v.slice(0, 200);
      me(v); setStep("contact");
      await say("Great pick! How can our team reach you? You can also skip this.");
    } else if (step === "contact") {
      if (v === SKIP) { me(v); setVal(""); setMode(""); await finish(""); return; }
      if (v === SHARE_PHONE || v === SHARE_EMAIL) {
        me(v); setMode(v === SHARE_PHONE ? "phone" : "email");
        await say(v === SHARE_PHONE ? "Type your WhatsApp number below." : "Type your email below.");
        return;
      }
      const c = classifyContact(v);
      if (!c || (mode === "phone" && !c.phone) || (mode === "email" && !c.email)) {
        setErr(mode === "email" ? "That doesn't look like an email address. Try again, or tap Skip." : "That doesn't look like a 10-digit WhatsApp number. Try again, or tap Skip.");
        return;
      }
      me(v); setVal("");
      await finish(v);
    }
  }

  const onSubmit = (e: FormEvent) => { e.preventDefault(); void answer(val); };
  const chips = typing ? [] : step === "location" ? [SKIP] : step === "business" ? BUSINESS_CHIPS : step === "interest" ? (data.current.noBusiness ? LEARN : SERVICE_CHIPS) : step === "contact" ? (mode ? [SKIP] : [SHARE_PHONE, SHARE_EMAIL, SKIP]) : [];
  const typed = step === "name" || step === "location" || (step === "contact" && mode !== "");
  const done = step === "sent" || step === "skipped" || step === "failed";

  return (
    <div>
      <div role="log" aria-live="polite" aria-label="Chat with DARS" className="max-h-[min(36vh,280px)] space-y-2 overflow-y-auto pr-1">
        {msgs.map((m, i) => (
          <p key={i} className={m.from === "bot" ? "w-fit max-w-[92%] rounded-xl rounded-tl-sm bg-canvas px-3 py-2 text-sm leading-snug" : "ml-auto w-fit max-w-[88%] rounded-xl rounded-tr-sm bg-teal px-3 py-2 text-sm font-semibold leading-snug text-black"}>
            {m.text}
          </p>
        ))}
        {typing && (
          <p aria-label="DARS is typing" className="w-fit rounded-xl rounded-tl-sm bg-canvas px-3 py-2 text-sm text-muted"><span aria-hidden>• • •</span></p>
        )}
        {done && !typing && (
          <div className="flex flex-wrap gap-2 pt-1">
            {step === "sent" && <LeadButton className={buttonClass("primary", "min-h-[44px] px-3 py-2 text-xs")}>Book free call</LeadButton>}
            <a href={whatsappUrl("Hi, I chatted with DARS on your website.")} target="_blank" rel="noopener noreferrer" className={buttonClass(step === "sent" ? "secondary" : "primary", "min-h-[44px] gap-1 px-3 py-2 text-xs")}>
              <MessageCircle aria-hidden className="h-4 w-4" />WhatsApp us
            </a>
            {step !== "sent" && instagramUrl && (
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "min-h-[44px] px-3 py-2 text-xs")}>Instagram</a>
            )}
            {step !== "sent" && <a href={mailtoSupport()} className={buttonClass("secondary", "min-h-[44px] px-3 py-2 text-xs")}>Email us</a>}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {chips.length > 0 && (
        <div className="mt-2 flex max-h-[132px] flex-wrap gap-1.5 overflow-y-auto">
          {chips.map((c) => (
            <button key={c} type="button" onClick={() => void answer(c)} className="min-h-[36px] rounded-full border border-teal/60 px-3 py-1 text-xs font-semibold text-teal hover:bg-teal/15">
              {c}
            </button>
          ))}
        </div>
      )}

      {typed && (
        <form onSubmit={onSubmit} className="mt-2 flex gap-2">
          <label className="sr-only" htmlFor="dars-input">{mode === "email" ? "Your email" : PLACEHOLDER[step]}</label>
          <input
            id="dars-input"
            ref={inputRef}
            value={val}
            onChange={(e) => setVal(e.target.value)}
            disabled={typing}
            maxLength={120}
            autoComplete={mode === "phone" ? "tel" : mode === "email" ? "email" : AUTOCOMPLETE[step]}
            type={mode === "email" ? "email" : mode === "phone" ? "tel" : "text"}
            inputMode={mode === "email" ? "email" : mode === "phone" ? "tel" : undefined}
            enterKeyHint="send"
            placeholder={mode === "email" ? "you@example.com" : PLACEHOLDER[step]}
            className="field min-h-[44px] flex-1 !py-2 text-base"
          />
          <button type="submit" disabled={typing || !val.trim()} aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-teal text-black disabled:opacity-40">
            <Send aria-hidden className="h-4 w-4" />
          </button>
        </form>
      )}
      {err && <p role="alert" className="mt-1.5 text-xs text-[#fca5a5]">{err}</p>}
      <p className="mt-2 text-[11px] leading-snug text-muted">
        Your answers go to our team so we can reply. <Link href="/privacy-policy" className="underline">Privacy policy</Link>
      </p>
    </div>
  );
}
