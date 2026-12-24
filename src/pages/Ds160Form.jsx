import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User, Globe, Plane, Users, Landmark, Home, BookOpen, Contact, HeartHandshake, Heart, ScrollText,
  Briefcase, GraduationCap, Languages, ClipboardCheck, Bookmark, Check, Lock, ArrowLeft, ArrowRight, FileText,
  Mail, Printer, Download, AlertTriangle,
} from "lucide-react";
import { MONTHS, visibleSections } from "@/ds160/schema";
import { validateSection, validateAll, reviewRows, cleanAnswers, shown, optionsOf, isEmpty } from "@/ds160/logic";
import {
  newKey, startApplication, saveApplication, retrieveApplication, remembered, remember, forget, resumeLink,
} from "@/ds160/api";
import { CONTACT_EMAIL } from "@/lib/company";
import { downloadAnswersPdf } from "@/ds160/pdf";
import "@/ds160/ds160.css";

// Shown next to the Submit button; saved with the application when ticked.
const CONSENT_TEXT = "I confirm that my answers are true and complete to the best of my knowledge, and I agree to SlotPilot using them to prepare my visa application, as described in the Privacy Policy.";

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0"));
const cls = (...c) => c.filter(Boolean).join(" ");
const titleCase = (s) => String(s || "").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

// Heading, icon and intro for each page.
const META = {
  personal1: { icon: User, short: "About you", intro: "Your name and birth details, exactly as they appear in your passport." },
  personal2: { icon: Globe, short: "Nationality & IDs", intro: "Your nationality and any identification numbers you have." },
  travel: { icon: Plane, short: "Your trip", intro: "Where you'll apply, why you're travelling and where you'll stay." },
  companions: { icon: Users, short: "Travel companions", intro: "Tell us if anyone is travelling with you." },
  prevtravel: { icon: Landmark, short: "Past U.S. travel", intro: "Any earlier visits to the United States or U.S. visas." },
  address: { icon: Home, short: "Address & contact", intro: "Where you live and how to reach you." },
  passport: { icon: BookOpen, short: "Passport", intro: "Keep your passport handy and copy the details exactly." },
  uscontact: { icon: Contact, short: "U.S. contact", intro: "A person or organisation you know in the United States." },
  relatives: { icon: HeartHandshake, short: "Family", intro: "Your parents and any relatives in the United States." },
  spouse: { icon: Heart, short: "Spouse", intro: "Details of your spouse, as in their passport." },
  deceased: { icon: Heart, short: "Late spouse", intro: "Details of your late spouse." },
  former: { icon: ScrollText, short: "Former spouse", intro: "Details of your former spouse and the marriage." },
  work1: { icon: Briefcase, short: "Current work / study", intro: "What you do now." },
  work2: { icon: GraduationCap, short: "Past work & education", intro: "Previous jobs and the schools or colleges you attended." },
  work3: { icon: Languages, short: "Languages & more", intro: "Languages you speak, countries you've visited and a few other details. This is the last page before you review." },
};
const meta = (s) => META[s?.id] || { icon: FileText, short: s?.title, intro: "" };
const Ico = ({ as: C, size = 18 }) => <C size={size} strokeWidth={1.8} aria-hidden="true" />;

const hasContent = (a) => Object.entries(a).some(([k, v]) => !k.endsWith("_NA") && !isEmpty(v) && !(Array.isArray(v) && !v.length));

// ---------------------------------------------------------------------------
// One question
// ---------------------------------------------------------------------------
function Field({ field, scope, setValue, answers, item, path, errors, onCheck }) {
  if (field.type === "heading") {
    return (
      <div className="dsh">
        <h3>{field.text}</h3>
        {field.help && <p>{field.help}</p>}
      </div>
    );
  }
  if (!shown(field, answers, item)) return null;
  if (field.type === "list") {
    return <ListField field={field} scope={scope} setValue={setValue} answers={answers} path={path} errors={errors} onCheck={onCheck} />;
  }

  const id = "ds-" + path.replace(/\./g, "-");
  const na = field.na && !!scope[field.id + "_NA"];
  const v = scope[field.id];
  const err = errors.find((e) => e.path === path);
  const done = na || !isEmpty(v);
  const set = (val) => setValue(field.id, val);
  const upper = (s) => (field.upper === false || field.type === "email" ? s : s.toUpperCase());

  let control;
  if (field.type === "yesno") {
    control = (
      <div className="dsq-yn" role="radiogroup" aria-labelledby={id + "-l"}>
        {["Yes", "No"].map((o) => (
          <button key={o} type="button" role="radio" aria-checked={v === o} data-value={o}
            className={cls("dsq-pill", v === o && "on", o === "Yes" ? "yes" : "no")} onClick={() => set(o)}>
            <span className="dsq-pill-dot" aria-hidden />{o}
          </button>
        ))}
      </div>
    );
  } else if (field.type === "select") {
    control = (
      <select id={id} className="dsq-input" value={v || ""} disabled={na} onChange={(e) => set(e.target.value)}>
        <option value="">Select…</option>
        {optionsOf(field, answers).map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  } else if (field.type === "date") {
    const d = v || {};
    const part = (k, val) => set({ ...d, [k]: val });
    control = (
      <div className="dsq-date">
        <label><span>Day</span>
          <select id={id} className="dsq-input" aria-label={field.label + " day"} value={d.d || ""} disabled={na} onChange={(e) => part("d", e.target.value)}>
            <option value="">DD</option>{DAYS.map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label><span>Month</span>
          <select className="dsq-input" aria-label={field.label + " month"} value={d.m || ""} disabled={na} onChange={(e) => part("m", e.target.value)}>
            <option value="">MMM</option>{MONTHS.map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label><span>Year</span>
          <input className="dsq-input dsq-year" aria-label={field.label + " year"} inputMode="numeric" maxLength={4} placeholder="YYYY"
            value={d.y || ""} disabled={na} onChange={(e) => part("y", e.target.value.replace(/\D/g, ""))} />
        </label>
      </div>
    );
  } else if (field.type === "textarea") {
    control = <textarea id={id} className="dsq-input" rows={3} maxLength={4000} value={v || ""} disabled={na} placeholder="Type here…" onChange={(e) => set(upper(e.target.value))} />;
  } else {
    const listId = field.suggest ? id + "-opts" : undefined;
    control = (
      <>
        <input id={id} className={cls("dsq-input", field.short && "dsq-short")} type={field.type === "email" ? "email" : "text"}
          inputMode={field.type === "phone" || field.pattern === "digits" ? "numeric" : undefined}
          list={listId} placeholder={field.placeholder || (field.type === "email" ? "name@example.com" : field.type === "phone" ? "e.g. 9876543210" : "")}
          maxLength={field.type === "email" ? 50 : 100} autoComplete="off"
          value={v || ""} disabled={na} onChange={(e) => set(upper(e.target.value))} />
        {listId && <datalist id={listId}>{field.suggest.map((o) => <option key={o} value={o} />)}</datalist>}
      </>
    );
  }

  return (
    <div className={cls("dsq", err && "is-err", done && !err && "is-done")} data-path={path}
      onBlur={(e) => { if (onCheck && !e.currentTarget.contains(e.relatedTarget)) onCheck(path); }}>
      <div className="dsq-head">
        <label className="dsq-label" id={id + "-l"} htmlFor={field.type === "yesno" ? undefined : id}>
          {field.label}
          {!field.req && <span className="dsq-opt">Optional</span>}
        </label>
        <span className="dsq-tick" aria-hidden><Check size={13} strokeWidth={2.5} /></span>
      </div>
      {field.help && <div className="dsq-help">{field.help}</div>}
      {control}
      {field.na && (
        <label className={cls("dsq-na", na && "on")}>
          <input type="checkbox" checked={na} onChange={(e) => {
            setValue(field.id + "_NA", e.target.checked);
            if (e.target.checked) set(undefined);
          }} />
          <span className="dsq-switch" aria-hidden />
          {field.na}
        </label>
      )}
      {err && <div className="dsq-err" role="alert">{err.msg}</div>}
    </div>
  );
}

function ListField({ field, scope, setValue, answers, path, errors, onCheck }) {
  const items = Array.isArray(scope[field.id]) && scope[field.id].length ? scope[field.id] : [{}];
  const update = (next) => setValue(field.id, next);
  return (
    <div className="dsl" data-path={path}>
      {field.help && <div className="dsq-help">{field.help}</div>}
      {items.map((it, i) => (
        <div className="dsl-item" key={i}>
          <div className="dsl-head">
            <span className="dsl-num">{i + 1}</span>
            <span className="dsl-title">{field.label}</span>
            {items.length > 1 && (
              <button type="button" className="dsl-remove" onClick={() => update(items.filter((_, j) => j !== i))} aria-label={`Remove ${field.label} ${i + 1}`}>Remove</button>
            )}
          </div>
          {field.fields.map((sub) => (
            <Field key={sub.id} field={sub} scope={it} answers={answers} item={it} path={`${path}.${i}.${sub.id}`} errors={errors} onCheck={onCheck}
              setValue={(k, val) => update(items.map((x, j) => (j === i ? { ...x, [k]: val } : x)))} />
          ))}
        </div>
      ))}
      <button type="button" className="dsl-add" onClick={() => update([...items, {}])}>
        <span aria-hidden>+</span> Add another
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------
export default function Ds160Form() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState("loading"); // loading → form → done
  const [app, setApp] = useState(null); // { sNo, key } once the first answer is saved
  const [answers, setAnswers] = useState({});
  const [step, setStep] = useState(0); // index into visible sections; === length → Review
  const [reached, setReached] = useState(0);
  const [errors, setErrors] = useState([]);
  const [saveState, setSaveState] = useState("idle"); // idle | unsaved | saving | saved | error
  const [notice, setNotice] = useState(null); // { kind: info | error | ok, text }
  const [linkOpen, setLinkOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const consentRef = useRef(null); // { agreed, at, text } once ticked and submitted

  const answersRef = useRef(answers);
  const appRef = useRef(null);
  const stepRef = useRef(0);
  const dirty = useRef(false);
  const chain = useRef(Promise.resolve(true));
  const topRef = useRef(null);

  const sections = useMemo(() => visibleSections(answers), [answers]);
  const onReview = step >= sections.length;
  const savePdf = () => {
    try {
      downloadAnswersPdf({ answers, sNo: app?.sNo, name: titleCase([answers.APP_GIVEN_NAME, answers.APP_SURNAME].filter(Boolean).join(" ")) });
    } catch {
      window.print(); // fallback: the browser's own Save as PDF
    }
  };
  const section = onReview ? null : sections[step];
  stepRef.current = step;

  // ---- reopen a saved application (from a "continue later" link, or remembered by this browser)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const q = new URLSearchParams(window.location.search);
      const fromLink = q.get("ref") && q.get("key");
      const src = fromLink ? { sNo: q.get("ref"), key: q.get("key") } : remembered();
      if (fromLink) window.history.replaceState(null, "", window.location.pathname);
      if (src && src.sNo && src.key) {
        try {
          const rec = await retrieveApplication(src);
          if (cancelled) return;
          const a = { sNo: rec.s_no, key: src.key };
          appRef.current = a; setApp(a); remember(a);
          const { _consent, ...ans } = rec.answers || {};
          if (_consent) { consentRef.current = _consent; setConsent(true); }
          answersRef.current = ans; setAnswers(ans);
          const vis = visibleSections(ans);
          const at = rec.current_section === "review" ? vis.length : Math.max(0, vis.findIndex((s) => s.id === rec.current_section));
          setStep(at); setReached(rec.status === "completed" ? vis.length : at);
          setSaveState("saved");
          const name = titleCase([ans.APP_GIVEN_NAME, ans.APP_SURNAME].filter(Boolean).join(" "));
          setNotice({ kind: "info", text: `Welcome back${name ? ", " + name : ""}! Your application is open where you left off.`, canRestart: true });
        } catch (e) {
          if (cancelled) return;
          forget();
          if (fromLink) setNotice({ kind: "error", text: `${e.message} You can start a new application below.` });
        }
      }
      if (!cancelled) setPhase("form");
    })();
    return () => { cancelled = true; };
  }, []);

  // ---- saving (in order, one at a time); the record is created with the first save
  const persist = useCallback(({ status = "in_progress", atStep } = {}) => {
    chain.current = chain.current.then(async () => {
      const ans = answersRef.current;
      if (!appRef.current && !hasContent(ans)) return true;
      setSaveState("saving");
      try {
        if (!appRef.current) {
          const key = newKey();
          const sNo = await startApplication({ location: ans.INTERVIEW_LOCATION, key });
          appRef.current = { sNo, key };
          setApp(appRef.current); remember(appRef.current);
        }
        const vis = visibleSections(ans);
        const at = atStep ?? stepRef.current;
        const toSave = cleanAnswers(ans);
        if (consentRef.current) toSave._consent = consentRef.current;
        await saveApplication({ ...appRef.current, answers: toSave, section: at >= vis.length ? "review" : vis[at]?.id, status });
        if (answersRef.current === ans) { dirty.current = false; setSaveState("saved"); } else setSaveState("unsaved");
        return true;
      } catch (e) {
        setSaveState("error");
        setNotice({ kind: "error", text: "Your latest answers aren't saved yet: " + e.message });
        return false;
      }
    });
    return chain.current;
  }, []);

  // autosave a moment after you stop typing
  useEffect(() => {
    if (!dirty.current) return undefined;
    const t = setTimeout(() => persist(), 2500);
    return () => clearTimeout(t);
  }, [answers, persist]);

  // warn before leaving with unsaved answers
  useEffect(() => {
    const h = (e) => { if (dirty.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);

  const setValue = (k, v) => {
    const next = { ...answersRef.current, [k]: v };
    answersRef.current = next;
    dirty.current = true;
    setAnswers(next);
    setSaveState((s) => (s === "saving" ? s : "unsaved"));
    setErrors((errs) => (errs.length ? errs.filter((e) => e.path !== k && !e.path.startsWith(k + ".")) : errs));
  };

  const checkOne = (path) => {
    if (!section) return;
    const found = validateSection(section, answersRef.current).filter((e) => e.path === path && e.kind !== "required");
    setErrors((errs) => {
      const rest = errs.filter((e) => e.path !== path || e.kind === "required");
      return found.length || rest.length !== errs.length ? [...rest, ...found] : errs;
    });
  };

  // Printing (Review page): open every section and print with the SlotPilot heading.
  useEffect(() => {
    const open = () => document.querySelectorAll(".ds160 details").forEach((d) => { d.dataset.wasOpen = d.open ? "1" : ""; d.open = true; });
    const restore = () => document.querySelectorAll(".ds160 details").forEach((d) => { d.open = d.dataset.wasOpen === "1"; });
    window.addEventListener("beforeprint", open);
    window.addEventListener("afterprint", restore);
    return () => { window.removeEventListener("beforeprint", open); window.removeEventListener("afterprint", restore); };
  }, []);

  const scrollTop = () => requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  const goTo = (i) => {
    setErrors([]); setMenuOpen(false);
    if (notice && notice.kind !== "error") setNotice(null);
    setStep(i); setReached((r) => Math.max(r, i));
    if (dirty.current) persist({ atStep: i });
    scrollTop();
  };

  const next = () => {
    const errs = validateSection(section, answers);
    setErrors(errs);
    if (errs.length) {
      requestAnimationFrame(() => {
        const el = document.querySelector(`[data-path="${errs[0].path}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.querySelector("input, select, textarea, button")?.focus({ preventScroll: true });
      });
      return;
    }
    dirty.current = true;
    persist({ atStep: step + 1 });
    goTo(step + 1);
  };

  const finish = async () => {
    if (!consent) {
      setNotice({ kind: "error", text: "Please tick the confirmation box before submitting." });
      document.querySelector(".ds-consent")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const bad = validateAll(answers).filter((r) => r.errors.length);
    if (bad.length) {
      setNotice({ kind: "error", text: `A few pages still need answers: ${bad.map((b) => meta(b.section).short).join(", ")}. Tap Edit on those pages below.` });
      scrollTop();
      return;
    }
    consentRef.current = { agreed: true, at: new Date().toISOString(), text: CONSENT_TEXT };
    dirty.current = true;
    if (await persist({ status: "completed", atStep: sections.length })) { setPhase("done"); scrollTop(); }
  };

  const continueLater = async () => {
    dirty.current = true;
    await persist();
    if (!appRef.current) { setNotice({ kind: "info", text: "Answer at least one question first, then you can save it for later." }); return; }
    setCopied(false); setLinkOpen(true);
  };

  const startOver = () => {
    if (!window.confirm("Start a new application? This one stays saved, and you can still open it with its link.")) return;
    forget();
    appRef.current = null; answersRef.current = {}; dirty.current = false;
    setApp(null); setAnswers({}); setStep(0); setReached(0); setErrors([]); setNotice(null); setSaveState("idle"); setPhase("form");
    scrollTop();
  };

  const copyLink = async (e) => {
    const input = e.currentTarget.parentElement.querySelector("input");   // before any await
    try { await navigator.clipboard.writeText(input.value); setCopied(true); return; } catch { /* clipboard blocked: fall back */ }
    input.focus(); input.select();
    try { setCopied(document.execCommand("copy")); } catch { setCopied(false); }
  };

  const total = sections.length;
  const pct = phase === "done" ? 100 : Math.round((Math.min(reached, total) / total) * 100);

  if (phase === "loading") {
    return (
      <div className="ds160">
        <TopBar onHome={() => navigate("/")} pct={0} />
        <div className="ds-loading"><div className="ds-spinner" /> Opening your application…</div>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="ds160">
        <TopBar onHome={() => navigate("/")} pct={100} app={app} saveState="saved" />
        <main className="ds-done-wrap" ref={topRef}>
          <div className="ds-done">
            <div className="ds-done-check" aria-hidden><Check size={34} strokeWidth={2.4} /></div>
            <h1>Thank you{answers.APP_GIVEN_NAME ? ", " + titleCase(answers.APP_GIVEN_NAME) : ""}</h1>
            <p>Your answers have been submitted to SlotPilot.</p>
            <div className="ds-done-id">Your reference number<strong>{app?.sNo}</strong></div>
            <div className="ds-next">
              <h2>What happens next</h2>
              <ol>
                <li><b>We review your answers.</b> Your SlotPilot advisor checks them and may contact you if anything needs clarifying.</li>
                <li><b>We prepare your official DS-160</b> on the U.S. Department of State website using your answers.</li>
                <li><b>You confirm and sign.</b> We'll go through the completed form with you before it's submitted.</li>
              </ol>
            </div>
            <div className="ds-done-actions">
              <button type="button" className="ds-btn ghost" onClick={() => { setPhase("form"); setStep(sections.length); }}>Review answers</button>
              <button type="button" className="ds-btn ghost" onClick={savePdf}><Ico as={Download} size={17} />Download PDF</button>
              <button type="button" className="ds-btn primary" onClick={() => navigate("/")}>Back to SlotPilot</button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const m = meta(section);
  return (
    <div className="ds160">
      <TopBar onHome={() => navigate("/")} pct={pct} app={app} saveState={saveState} onRetry={() => persist()} />

      <div className="ds-layout" ref={topRef}>
        {/* step list */}
        <aside className={cls("ds-steps", menuOpen && "open")} aria-label="Application sections">
          <div className="ds-steps-head">Your application <span>{pct}%</span></div>
          <ol>
            {sections.map((s, i) => {
              const sm = meta(s);
              const state = i === step ? "current" : i < reached || reached >= total ? "done" : "todo";
              return (
                <li key={s.id}>
                  <button type="button" disabled={i > reached} className={cls("ds-step", state)} onClick={() => goTo(i)} aria-current={i === step ? "step" : undefined}>
                    <span className="ds-step-icon" aria-hidden>{state === "done" ? <Ico as={Check} size={15} /> : <Ico as={sm.icon} size={15} />}</span>
                    <span className="ds-step-label">{sm.short}</span>
                  </button>
                </li>
              );
            })}
            <li>
              <button type="button" disabled={reached < total} className={cls("ds-step", onReview ? "current" : "todo")} onClick={() => goTo(total)}>
                <span className="ds-step-icon" aria-hidden><Ico as={ClipboardCheck} size={15} /></span><span className="ds-step-label">Review & submit</span>
              </button>
            </li>
          </ol>
          <div className="ds-trust"><Ico as={Lock} size={15} /><span>Your answers are sent securely and only SlotPilot staff can see them.</span></div>
          <a className="ds-help-link" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Help with my DS-160" + (app ? " (Ref. " + app.sNo + ")" : ""))}`}>
            <Ico as={Mail} size={15} /><span>Need help? <b>{CONTACT_EMAIL}</b></span>
          </a>
          <button type="button" className="ds-newapp" onClick={startOver}>Start a new application</button>
        </aside>

        <main className="ds-main">
          {/* mobile: current step + menu */}
          <button type="button" className="ds-mobile-steps" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen}>
            <span className="ds-mobile-cur"><Ico as={onReview ? ClipboardCheck : m.icon} size={17} />{onReview ? "Review & submit" : m.short}</span>
            <span className="ds-mobile-count">{onReview ? "Last step" : `Step ${step + 1} of ${total}`} ▾</span>
          </button>

          <aside className="ds-disclaimer" role="note" aria-label="Important DS-160 notice">
            <Ico as={AlertTriangle} size={20} />
            <p><strong>Important:</strong> SlotPilot helps you prepare your DS-160. This page is not the U.S. Department of State website and doesn&apos;t submit anything to the U.S. government.</p>
          </aside>

          {notice && (
            <div className={cls("ds-notice", notice.kind)} role="status">
              <span>{notice.text}</span>
              {notice.canRestart && <button type="button" className="ds-link" onClick={startOver}>Not you? Start a new application</button>}
              <button type="button" className="ds-notice-x" aria-label="Dismiss" onClick={() => setNotice(null)}>×</button>
            </div>
          )}

          {!onReview && (
            <div key={section.id} className={cls("ds-card", "ds-enter")}>
              <header className="ds-sec">
                <div className="ds-sec-icon" aria-hidden><Ico as={m.icon} size={24} /></div>
                <div>
                  <div className="ds-sec-step">Step {step + 1} of {total}</div>
                  <h1 className="ds-sec-title">{section.title}</h1>
                  {m.intro && <p className="ds-sec-intro">{m.intro}</p>}
                </div>
              </header>

              {errors.length > 0 && (
                <div className="ds-errors" role="alert">
                  <strong>{errors.length === 1 ? "One thing needs your attention" : `${errors.length} things need your attention`}</strong>
                  <ul>{errors.slice(0, 5).map((e) => (
                    <li key={e.path}><a href={"#" + e.path} className="ds-link" onClick={(ev) => {
                      ev.preventDefault();
                      const el = document.querySelector(`[data-path="${e.path}"]`);
                      el?.scrollIntoView({ behavior: "smooth", block: "center" });
                      el?.querySelector("input, select, textarea, button")?.focus({ preventScroll: true });
                    }}>{e.msg}</a></li>
                  ))}</ul>
                  {errors.length > 5 && <div className="ds-errors-more">…and {errors.length - 5} more, marked in red below.</div>}
                </div>
              )}

              <div className="ds-qs">
                {section.fields.map((f, i) => (
                  <Field key={f.id || "h" + i} field={f} scope={answers} setValue={setValue} answers={answers} path={f.id || "h" + i} errors={errors} onCheck={checkOne} />
                ))}
              </div>
            </div>
          )}

          {onReview && (
            <div className="ds-card ds-enter">
              <div className="ds-print-head" aria-hidden="true">
                <div className="ds-print-title"><strong>SlotPilot</strong> · DS-160 answers</div>
                Reference {app?.sNo ?? "—"} · {titleCase([answers.APP_GIVEN_NAME, answers.APP_SURNAME].filter(Boolean).join(" "))} · Printed {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              </div>
              <header className="ds-sec">
                <div className="ds-sec-icon" aria-hidden><Ico as={ClipboardCheck} size={24} /></div>
                <div>
                  <div className="ds-sec-step">Last step</div>
                  <h1 className="ds-sec-title">Review your answers</h1>
                  <p className="ds-sec-intro">Please check every answer carefully. Use <b>Edit</b> to change a page, then press <b>Submit to SlotPilot</b>.</p>
                </div>
                <div className="ds-print-btn ds-review-tools">
                  <button type="button" className="ds-btn ghost small" onClick={savePdf}><Ico as={Download} size={15} />Download PDF</button>
                  <button type="button" className="ds-btn ghost small" onClick={() => window.print()}><Ico as={Printer} size={15} />Print</button>
                </div>
              </header>
              {validateAll(answers).map(({ section: s, errors: errs }) => (
                <details key={s.id} className={cls("ds-review", errs.length && "bad")} open={errs.length > 0}>
                  <summary>
                    <span className="ds-review-icon" aria-hidden><Ico as={meta(s).icon} size={18} /></span>
                    <span className="ds-review-title">{s.title}</span>
                    <span className={cls("ds-badge", errs.length ? "bad" : "ok")}>{errs.length ? "Needs answers" : "Complete"}</span>
                    <button type="button" className="ds-edit" onClick={(e) => { e.preventDefault(); goTo(sections.indexOf(s)); }}>Edit</button>
                  </summary>
                  <dl>
                    {reviewRows(s, answers).map((r, i) => r.heading ? (
                      <div key={i} className="ds-review-sub">{r.heading}</div>
                    ) : r.list ? (
                      r.list.map((item, j) => (
                        <div key={i + "-" + j} className="ds-review-item">
                          <div className="ds-review-sub">{r.label}{r.list.length > 1 ? " " + (j + 1) : ""}</div>
                          {item.map((x, k) => <div className="ds-row" key={k}><dt>{x.label}</dt><dd>{x.value || "—"}</dd></div>)}
                        </div>
                      ))
                    ) : (
                      <div className="ds-row" key={i}><dt>{r.label}</dt><dd>{r.value || "—"}</dd></div>
                    ))}
                  </dl>
                </details>
              ))}
            </div>
          )}

          {onReview && (
            <label className={cls("ds-consent", consent && "on")}>
              <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); if (e.target.checked && notice?.kind === "error") setNotice(null); }} />
              <span className="ds-consent-box" aria-hidden="true"><Check size={14} strokeWidth={3} /></span>
              <span>
                I confirm that my answers are true and complete to the best of my knowledge, and I agree to SlotPilot using them to prepare
                my visa application, as described in the <a href="/website-privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.
              </span>
            </label>
          )}

          <div className="ds-actions">
            <button type="button" className="ds-btn ghost" disabled={step === 0} onClick={() => goTo(step - 1)}><Ico as={ArrowLeft} size={17} />Back</button>
            <button type="button" className="ds-btn ghost ds-later" onClick={continueLater}>Save & continue later</button>
            {!onReview ? (
              <button type="button" className="ds-btn primary" onClick={next}>
                {step + 1 < total ? "Next" : "Review"} <Ico as={ArrowRight} size={17} />
              </button>
            ) : (
              <button type="button" className="ds-btn primary" disabled={saveState === "saving"} aria-disabled={!consent} onClick={finish}>Submit to SlotPilot</button>
            )}
          </div>

        </main>
      </div>

      {linkOpen && app && (
        <div className="ds-modal" role="dialog" aria-modal="true" aria-labelledby="ds-modal-t" onClick={() => setLinkOpen(false)}>
          <div className="ds-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="ds-modal-icon" aria-hidden><Ico as={Bookmark} size={26} /></div>
            <h2 id="ds-modal-t">Your progress is saved</h2>
            <p>This browser will reopen your application automatically. To continue on another device, keep this private link. Anyone with it can see your answers, so don't share it.</p>
            <div className="ds-linkbox">
              <input readOnly value={resumeLink(app.sNo, app.key)} onFocus={(e) => e.target.select()} aria-label="Your private link" />
              <button type="button" className="ds-btn primary" onClick={copyLink}>{copied ? "Copied ✓" : "Copy link"}</button>
            </div>
            <button type="button" className="ds-btn ghost" onClick={() => setLinkOpen(false)}>Keep going</button>
          </div>
        </div>
      )}
    </div>
  );
}

function TopBar({ onHome, pct, app, saveState, onRetry }) {
  const chip = {
    saving: <span className="ds-save saving"><i />Saving…</span>,
    saved: <span className="ds-save saved"><Check size={14} strokeWidth={2.4} aria-hidden="true" />Saved</span>,
    unsaved: <span className="ds-save unsaved">Unsaved changes</span>,
    error: <button type="button" className="ds-save error" onClick={onRetry}>Not saved · Retry</button>,
  }[saveState];
  return (
    <header className="ds-top">
      <div className="ds-top-in">
        <button type="button" className="ds-brand" onClick={onHome} aria-label="Back to SlotPilot home">
          <span className="ds-logo">SlotPilot</span>
          <span className="ds-brand-sub">DS-160 Application</span>
        </button>
        <div className="ds-top-right">
          {chip}
          {app && <span className="ds-ref" title="Your reference number">Ref. {app.sNo}</span>}
        </div>
      </div>
      <div className="ds-progress" aria-label={`${pct}% complete`}><div style={{ width: pct + "%" }} /></div>
    </header>
  );
}
