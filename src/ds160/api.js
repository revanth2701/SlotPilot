// Save / retrieve DS-160 applications in Supabase (table public.ds160_applications).
// All access goes through the database functions in
// supabase/migrations/20261218000000_ds160_applications.sql: the browser never reads
// the table directly, and an application can only be opened with its Application ID
// plus the answer to its security question.
import { supabase } from "@/integrations/supabase/client";

const norm = (s) => String(s || "").trim().toUpperCase();

const MESSAGES = {
  invalid: "The Application ID or the security answer is not correct.",
  locked: "Too many wrong answers. This application is locked for 15 minutes.",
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

export const startApplication = ({ location, question, answer }) =>
  call("ds160_start", { p_location: location, p_security_question: question, p_security_answer: norm(answer) });

export const saveApplication = ({ applicationId, answer, answers, section, status }) =>
  call("ds160_save", {
    p_application_id: norm(applicationId),
    p_security_answer: norm(answer),
    p_answers: answers,
    p_current_section: section || null,
    p_status: status || "in_progress",
  });

export const retrieveApplication = ({ applicationId, answer }) =>
  call("ds160_retrieve", { p_application_id: norm(applicationId), p_security_answer: norm(answer) });
