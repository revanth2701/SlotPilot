// Save / retrieve DS-160 applications in Supabase (table public.ds160_applications).
// All access goes through the database functions in
// supabase/migrations/20261218000000_ds160_applications.sql: the browser never reads
// the table directly. An application can only be opened with its Application ID plus
// its private key (a random code made in the browser, stored only as a hash). The
// key is kept in this browser and in the applicant's "continue later" link.
import { supabase } from "@/integrations/supabase/client";

const norm = (s) => String(s || "").trim().toUpperCase();

const MESSAGES = {
  invalid: "That application link isn't valid.",
  locked: "Too many wrong attempts. This application is locked for 15 minutes.",
  too_large: "The answers could not be saved (too large).",
};

const call = async (fn, args) => {
  let res;
  try {
    res = await supabase.rpc(fn, args);
  } catch {
    throw new Error("Could not reach the server. Check your internet connection and try again.");
  }
  if (res.error) throw new Error(res.error.message || "Could not reach the server. Please try again.");
  if (res.data && typeof res.data === "object" && res.data.error) throw new Error(MESSAGES[res.data.error] || res.data.error);
  return res.data;
};

// A private key: 24 random characters (no look-alikes), e.g. 7KQ2M9XA...
export function newKey() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % 32]).join("");
}

export const startApplication = ({ location, key }) =>
  call("ds160_start", { p_location: location || null, p_security_question: "PRIVATE LINK", p_security_answer: norm(key) });

export const saveApplication = ({ applicationId, key, answers, section, status }) =>
  call("ds160_save", {
    p_application_id: norm(applicationId),
    p_security_answer: norm(key),
    p_answers: answers,
    p_current_section: section || null,
    p_status: status || "in_progress",
  });

export const retrieveApplication = ({ applicationId, key }) =>
  call("ds160_retrieve", { p_application_id: norm(applicationId), p_security_answer: norm(key) });

// This browser remembers the application so the form reopens where you left off.
const LS = "slotpilot_ds160";
export const remembered = () => { try { return JSON.parse(localStorage.getItem(LS) || "null"); } catch { return null; } };
export const remember = (v) => { try { localStorage.setItem(LS, JSON.stringify(v)); } catch { /* storage blocked */ } };
export const forget = () => { try { localStorage.removeItem(LS); } catch { /* storage blocked */ } };

export const resumeLink = (applicationId, key) =>
  `${window.location.origin}/ds-160?app=${encodeURIComponent(applicationId)}&key=${encodeURIComponent(key)}`;
