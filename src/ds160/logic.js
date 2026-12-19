// Pure helpers for the DS-160 form: visibility, validation, review text, cleaning.
import { MONTHS, SECTIONS, visibleSections } from "./schema";

export const isEmpty = (v) =>
  v === undefined || v === null || (typeof v === "string" && v.trim() === "") ||
  (typeof v === "object" && !Array.isArray(v) && !v.d && !v.m && !v.y);

export const shown = (field, answers, item) => !field.showIf || !!field.showIf(answers, item);

export const optionsOf = (field, answers) => (typeof field.options === "function" ? field.options(answers) : field.options || []);

export const dateToJs = (v) => {
  if (!v || !v.d || !v.m || !v.y || !/^\d{4}$/.test(v.y)) return null;
  const m = MONTHS.indexOf(v.m);
  const d = new Date(Number(v.y), m, Number(v.d));
  return d.getMonth() === m ? d : null; // rejects 31-FEB etc.
};

export const dateText = (v) => (v && (v.d || v.m || v.y) ? `${v.d || "--"}-${v.m || "---"}-${v.y || "----"}` : "");

// Friendly messages. Each error has a kind: "required" (not answered yet) or "format".
const PATTERNS = {
  name: [/^[A-Z' -]+$/i, "can only contain letters, spaces, hyphens (-) and apostrophes (')."],
  digits: [/^\d+$/, "should be numbers only."],
  year: [/^\d{4}$/, "should be a 4-digit year, for example 2015."],
  ssn: [/^\d{3}-?\d{2}-?\d{4}$/, "should be 9 digits, for example 123-45-6789."],
  passport: [/^[A-Z0-9]{5,20}$/i, "should be 5 to 20 letters and numbers, with no spaces."],
  zip: [/^\d{5}(-?\d{4})?$/, "should be a 5-digit ZIP code (10001) or 9 digits (10001-1234)."],
  phone: [/^\+?\d{5,15}$/, "should be 5 to 15 digits, with no spaces or dashes."],
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "doesn't look like a valid email address."],
};

// Long questions are shortened in messages: "Have you ever used other names …"
export const shortLabel = (label) => {
  if (label.length <= 60) return label;
  const cut = label.slice(0, 57);
  return cut.slice(0, cut.lastIndexOf(" ")) + "…";
};
const q = (label) => `“${shortLabel(label)}”`;
const requiredMsg = (field) =>
  field.type === "yesno" ? `Please answer Yes or No: ${q(field.label)}`
    : field.type === "select" ? `Please choose an option for ${q(field.label)}.`
      : field.type === "date" ? `Please enter ${q(field.label)}.`
        : field.na ? `Please fill in ${q(field.label)}, or switch on “${field.na.split("/")[0]}”.`
          : `Please fill in ${q(field.label)}.`;

const todayStart = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return t; };

// Validate one field. `scope` is where its value lives (answers, or a list item).
function checkField(field, scope, answers, item, path, errors) {
  if (field.type === "heading" || !shown(field, answers, item)) return;
  const label = q(field.label);
  if (field.type === "list") {
    // The page always shows at least one (empty) entry, so validate that entry's questions.
    const items = Array.isArray(scope[field.id]) && scope[field.id].length ? scope[field.id] : [{}];
    items.forEach((it, i) => field.fields.forEach((sub) =>
      checkField(sub, it || {}, answers, it || {}, `${path}.${i}.${sub.id}`, errors)));
    return;
  }
  if (field.na && scope[field.id + "_NA"]) return;
  const v = scope[field.id];
  if (isEmpty(v)) {
    if (field.req) errors.push({ path, kind: "required", msg: requiredMsg(field) });
    return;
  }
  if (field.type === "date") {
    const d = dateToJs(v);
    if (!v.d || !v.m || !v.y) { errors.push({ path, kind: "required", msg: `Please complete the day, month and year for ${label}.` }); return; }
    if (!d) { errors.push({ path, kind: "format", msg: `${label} isn't a real date. Please check the day, month and year.` }); return; }
    if (field.past && d > todayStart()) errors.push({ path, kind: "format", msg: `${label} can't be in the future.` });
    if (field.future && d < todayStart()) errors.push({ path, kind: "format", msg: `${label} should be a date in the future.` });
    if (field.after) {
      const other = dateToJs(scope[field.after]);
      if (other && d < other) errors.push({ path, kind: "format", msg: `${label} can't be before the start date.` });
    }
    return;
  }
  const key = field.type === "email" ? "email" : field.type === "phone" ? "phone" : field.name ? "name" : field.pattern;
  if (key && PATTERNS[key] && typeof v === "string" && !PATTERNS[key][0].test(v.trim())) {
    errors.push({ path, kind: "format", msg: `${label} ${PATTERNS[key][1]}` });
  }
  if (field.type === "select" && !optionsOf(field, answers).includes(v)) {
    errors.push({ path, kind: "required", msg: requiredMsg(field) });
  }
}

export function validateSection(section, answers) {
  const errors = [];
  section.fields.forEach((f) => checkField(f, answers, answers, undefined, f.id, errors));
  // U.S. contact: a person or an organization is required
  if (section.id === "uscontact") {
    const person = !isEmpty(answers.US_POC_SURNAME) && !answers.US_POC_SURNAME_NA;
    const org = !isEmpty(answers.US_POC_ORGANIZATION) && !answers.US_POC_ORGANIZATION_NA;
    if (!person && !org) errors.push({ path: "US_POC_SURNAME", kind: "required", msg: "Please give a contact person's name, an organisation's name, or both." });
  }
  return errors;
}

export function validateAll(answers) {
  return visibleSections(answers).map((s) => ({ section: s, errors: validateSection(s, answers) }));
}

const valueText = (field, v, scope) => {
  if (field.na && scope[field.id + "_NA"]) return field.na.toUpperCase();
  if (field.type === "date") return dateText(v);
  return v == null ? "" : String(v);
};

// Rows for the Review page: [{ label, value, list?: [[{label,value}]] }]
export function reviewRows(section, answers) {
  const rows = [];
  for (const f of section.fields) {
    if (f.type === "heading") { rows.push({ heading: f.text }); continue; }
    if (!shown(f, answers)) continue;
    if (f.type === "list") {
      const items = (answers[f.id] || []).map((it) =>
        f.fields.filter((sub) => shown(sub, answers, it)).map((sub) => ({ label: sub.label, value: valueText(sub, it[sub.id], it) })));
      rows.push({ label: f.label, list: items });
      continue;
    }
    rows.push({ label: f.label, value: valueText(f, answers[f.id], answers) });
  }
  return rows;
}

// Drop answers that belong to hidden questions or hidden pages, so the saved
// record only holds what the applicant would actually submit.
export function cleanAnswers(answers) {
  const out = {};
  const keep = (field, src, dst, item) => {
    if (field.type === "heading" || !shown(field, answers, item)) return;
    if (field.type === "list") {
      dst[field.id] = (src[field.id] || []).map((it) => {
        const o = {};
        field.fields.forEach((sub) => keep(sub, it || {}, o, it || {}));
        return o;
      });
      return;
    }
    if (field.na && src[field.id + "_NA"]) { dst[field.id + "_NA"] = true; return; }
    if (!isEmpty(src[field.id])) dst[field.id] = src[field.id];
  };
  visibleSections(answers).forEach((s) => s.fields.forEach((f) => keep(f, answers, out)));
  return out;
}

export { SECTIONS, visibleSections };
