// Small helpers for the "before you go" popup. State lives in sessionStorage (per tab), never in cookies.
const get = (k: string) => { try { return sessionStorage.getItem(k) === "1"; } catch { return false; } };
const set = (k: string) => { try { sessionStorage.setItem(k, "1"); } catch { /* storage blocked: popup just may show again */ } };

export const markChatStarted = () => set("dars-started");
export const markChatDone = () => set("dars-done");
/** True when the visitor began the DARS chat, has not finished it, and has not been nudged yet this session. */
export const shouldNudge = () => get("dars-started") && !get("dars-done") && !get("dars-nudged");
export const markNudged = () => set("dars-nudged");
/** Asks the popup to open (used when the visitor closes the chat before finishing). */
export const LEAVE_EVENT = "dars:leave";
