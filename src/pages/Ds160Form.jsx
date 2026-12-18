import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MONTHS, LOCATIONS, SECURITY_QUESTIONS, visibleSections } from "@/ds160/schema";
import { validateSection, validateAll, reviewRows, cleanAnswers, shown, optionsOf } from "@/ds160/logic";
import { startApplication, saveApplication, retrieveApplication } from "@/ds160/api";
import "@/ds160/ds160.css";

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0"));

// ---------------------------------------------------------------------------
// One question
// ---------------------------------------------------------------------------
function Field({ field, scope, setValue, answers, item, path, errors }) {
  if (field.type === "heading") {
    return (
      <div className="ds-heading">
        <h3>{field.text}</h3>
        {field.help && <p>{field.help}</p>}
      </div>
    );
  }
  if (!shown(field, answers, item)) return null;
  if (field.type === "list") {
    return <ListField field={field} scope={scope} setValue={setValue} answers={answers} path={path} errors={errors} />;
  }

  const id = "ds-" + path.replace(/\./g, "-");
  const na = field.na && !!scope[field.id + "_NA"];
  const v = scope[field.id];
  const err = errors.find((e) => e.path === path);
  const set = (val) => setValue(field.id, val);
  const upper = (s) => (field.upper === false || field.type === "email" ? s : s.toUpperCase());

  let control;
  if (field.type === "yesno") {
    control = (
      <div className="ds-radios" role="radiogroup" aria-labelledby={id + "-l"}>
        {["Yes", "No"].map((o) => (
          <label key={o}>
            <input type="radio" name={id} value={o} checked={v === o} onChange={() => set(o)} /> {o}
          </label>
        ))}
      </div>
    );
  } else if (field.type === "select") {
    control = (
      <select id={id} value={v || ""} disabled={na} onChange={(e) => set(e.target.value)}>
        <option value="">- SELECT ONE -</option>
        {optionsOf(field, answers).map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  } else if (field.type === "date") {
    const d = v || {};
    const part = (k, val) => set({ ...d, [k]: val });
    control = (
      <div className="ds-date">
        <select id={id} aria-label={field.label + " day"} value={d.d || ""} disabled={na} onChange={(e) => part("d", e.target.value)}>
          <option value="">Day</option>{DAYS.map((x) => <option key={x}>{x}</option>)}
        </select>
        <select aria-label={field.label + " month"} value={d.m || ""} disabled={na} onChange={(e) => part("m", e.target.value)}>
          <option value="">Month</option>{MONTHS.map((x) => <option key={x}>{x}</option>)}
        </select>
        <input aria-label={field.label + " year"} className="ds-year" inputMode="numeric" maxLength={4} placeholder="YYYY"
          value={d.y || ""} disabled={na} onChange={(e) => part("y", e.target.value.replace(/\D/g, ""))} />
        <span className="ds-fmt">(Format: DD-MMM-YYYY)</span>
      </div>
    );
  } else if (field.type === "textarea") {
    control = <textarea id={id} rows={3} maxLength={4000} value={v || ""} disabled={na} onChange={(e) => set(upper(e.target.value))} />;
  } else {
    const listId = field.suggest ? id + "-opts" : undefined;
    control = (
      <>
        <input id={id} type={field.type === "email" ? "email" : "text"} inputMode={field.type === "phone" || field.pattern === "digits" ? "numeric" : undefined}
          className={field.short ? "ds-short" : undefined} list={listId} placeholder={field.placeholder} maxLength={field.type === "email" ? 50 : 100}
          value={v || ""} disabled={na} onChange={(e) => set(upper(e.target.value))} />
        {listId && <datalist id={listId}>{field.suggest.map((o) => <option key={o} value={o} />)}</datalist>}
      </>
    );
  }

  return (
    <div className={"ds-q" + (err ? " ds-q-err" : "")} data-path={path}>
      <label className="ds-label" id={id + "-l"} htmlFor={field.type === "yesno" ? undefined : id}>
        {field.label}{field.req && <span className="ds-req" aria-hidden> *</span>}
      </label>
      {field.help && <div className="ds-help">{field.help}</div>}
      {control}
      {field.na && (
        <label className="ds-na">
          <input type="checkbox" checked={na} onChange={(e) => {
            setValue(field.id + "_NA", e.target.checked);
            if (e.target.checked) set(undefined);
          }} /> {field.na}
        </label>
      )}
      {err && <div className="ds-err-msg">{err.msg}</div>}
    </div>
  );
}

function ListField({ field, scope, setValue, answers, path, errors }) {
  const items = Array.isArray(scope[field.id]) && scope[field.id].length ? scope[field.id] : [{}];
  const err = errors.find((e) => e.path === path);
  const update = (next) => setValue(field.id, next);
  return (
    <div className={"ds-list" + (err ? " ds-q-err" : "")} data-path={path}>
      {field.help && <div className="ds-help">{field.help}</div>}
      {items.map((it, i) => (
        <div className="ds-item" key={i}>
          <div className="ds-item-head">
            <span>{field.label} {items.length > 1 ? i + 1 : ""}</span>
            {items.length > 1 && (
              <button type="button" className="ds-link" onClick={() => update(items.filter((_, j) => j !== i))}>Remove</button>
            )}
          </div>
          {field.fields.map((sub) => (
            <Field key={sub.id} field={sub} scope={it} answers={answers} item={it} path={`${path}.${i}.${sub.id}`} errors={errors}
              setValue={(k, val) => update(items.map((x, j) => (j === i ? { ...x, [k]: val } : x)))} />
          ))}
        </div>
      ))}
      <button type="button" className="ds-add" onClick={() => update([...items, {}])}>{field.addLabel}</button>
      {err && <div className="ds-err-msg">{err.msg}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Start / retrieve screen
// ---------------------------------------------------------------------------
function StartScreen({ onStarted, onRetrieved }) {
  const [location, setLocation] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [rid, setRid] = useState("");
  const [ranswer, setRanswer] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState({});

  const start = async (e) => {
    e.preventDefault();
    if (!location || !question || !answer.trim()) return setMsg({ start: "Choose a location, a security question and enter an answer." });
    setBusy("start"); setMsg({});
    try {
      const applicationId = await startApplication({ location, question, answer });
      onStarted({ applicationId, answer, location, question });
    } catch (err) { setMsg({ start: err.message }); }
    setBusy("");
  };
  const retrieve = async (e) => {
    e.preventDefault();
    if (!rid.trim() || !ranswer.trim()) return setMsg({ retrieve: "Enter your Application ID and the answer to your security question." });
    setBusy("retrieve"); setMsg({});
    try {
      const rec = await retrieveApplication({ applicationId: rid, answer: ranswer });
      onRetrieved(rec, ranswer);
    } catch (err) { setMsg({ retrieve: err.message }); }
    setBusy("");
  };

  return (
    <div className="ds-start">
      <form className="ds-card" onSubmit={start}>
        <h2>Start an Application</h2>
        <p>Answer the questions exactly as they will appear on your official DS-160. You can save at any time and come back later with your Application ID.</p>
        <label className="ds-label" htmlFor="ds-loc">Select a location where you will be applying for this visa <span className="ds-req">*</span></label>
        <select id="ds-loc" value={location} onChange={(e) => setLocation(e.target.value)}>
          <option value="">- SELECT ONE -</option>{LOCATIONS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <label className="ds-label" htmlFor="ds-sq">Security question <span className="ds-req">*</span></label>
        <select id="ds-sq" value={question} onChange={(e) => setQuestion(e.target.value)}>
          <option value="">- SELECT ONE -</option>{SECURITY_QUESTIONS.map((q) => <option key={q}>{q}</option>)}
        </select>
        <label className="ds-label" htmlFor="ds-sa">Answer <span className="ds-req">*</span></label>
        <input id="ds-sa" value={answer} maxLength={50} autoComplete="off" onChange={(e) => setAnswer(e.target.value.toUpperCase())} />
        <div className="ds-help">You'll need this answer and your Application ID to open your application again.</div>
        {msg.start && <div className="ds-alert">{msg.start}</div>}
        <button className="ds-btn ds-primary" disabled={busy === "start"}>{busy === "start" ? "Starting…" : "Start an Application"}</button>
      </form>
      <form className="ds-card" onSubmit={retrieve}>
        <h2>Retrieve an Application</h2>
        <p>Continue an application you saved earlier.</p>
        <label className="ds-label" htmlFor="ds-rid">Application ID <span className="ds-req">*</span></label>
        <input id="ds-rid" value={rid} maxLength={12} placeholder="SP12AB34CD" onChange={(e) => setRid(e.target.value.toUpperCase())} />
        <label className="ds-label" htmlFor="ds-ra">Answer to your security question <span className="ds-req">*</span></label>
        <input id="ds-ra" value={ranswer} maxLength={50} autoComplete="off" onChange={(e) => setRanswer(e.target.value.toUpperCase())} />
        {msg.retrieve && <div className="ds-alert">{msg.retrieve}</div>}
        <button className="ds-btn" disabled={busy === "retrieve"}>{busy === "retrieve" ? "Opening…" : "Retrieve Application"}</button>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------
export default function Ds160Form() {
  const navigate = useNavigate();
  const [app, setApp] = useState(null); // { applicationId, answer, location, question }
  const [answers, setAnswers] = useState({});
  const [step, setStep] = useState(0); // index into visible sections; === length → Review
  const [reached, setReached] = useState(0);
  const [errors, setErrors] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null); // { kind: "ok" | "error", text }
  const [done, setDone] = useState(false);
  const topRef = useRef(null);

  const sections = useMemo(() => visibleSections(answers), [answers]);
  const onReview = step >= sections.length;
  const section = onReview ? null : sections[step];

  // Warn before leaving with unsaved answers (like the DS-160 does).
  useEffect(() => {
    const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const goTo = (i) => {
    setErrors([]); setNotice(null);
    setStep(i); setReached((r) => Math.max(r, i));
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const setValue = (k, v) => { setAnswers((a) => ({ ...a, [k]: v })); setDirty(true); };

  const save = async (status = "in_progress", atStep = step) => {
    setSaving(true); setNotice(null);
    try {
      const sectionId = atStep >= sections.length ? "review" : sections[atStep]?.id;
      await saveApplication({ applicationId: app.applicationId, answer: app.answer, answers: cleanAnswers(answers), section: sectionId, status });
      setDirty(false);
      setNotice({ kind: "ok", text: `Saved at ${new Date().toLocaleTimeString()}. Application ID ${app.applicationId}.` });
      setSaving(false);
      return true;
    } catch (err) {
      setNotice({ kind: "error", text: "Not saved: " + err.message });
      setSaving(false);
      return false;
    }
  };

  const next = () => {
    const errs = validateSection(section, answers);
    setErrors(errs);
    if (errs.length) {
      requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      return;
    }
    goTo(step + 1);
  };

  const finish = async () => {
    const bad = validateAll(answers).filter((r) => r.errors.length);
    if (bad.length) {
      setNotice({ kind: "error", text: `Some pages still need answers: ${bad.map((b) => b.section.title).join(", ")}. Use Edit to complete them.` });
      return;
    }
    if (await save("completed", sections.length)) setDone(true);
  };

  if (!app) {
    return (
      <Shell onHome={() => navigate("/")}>
        <StartScreen
          onStarted={(a) => { setApp(a); setAnswers({}); setStep(0); setReached(0); }}
          onRetrieved={(rec, answer) => {
            const ans = rec.answers || {};
            setApp({ applicationId: rec.application_id, answer, location: rec.location, question: rec.security_question });
            setAnswers(ans);
            const vis = visibleSections(ans);
            const at = rec.current_section === "review" ? vis.length : Math.max(0, vis.findIndex((s) => s.id === rec.current_section));
            setStep(at); setReached(Math.max(at, rec.status === "completed" ? vis.length : at));
          }}
        />
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell onHome={() => navigate("/")} appId={app.applicationId}>
        <div className="ds-card ds-done">
          <h2>Your answers have been saved</h2>
          <p>Application ID: <strong className="ds-appid">{app.applicationId}</strong></p>
          <p>Write this ID down. Your SlotPilot advisor will use these answers to prepare your official DS-160 on the U.S. Department of State website (ceac.state.gov). Nothing has been submitted to the U.S. government yet.</p>
          <div className="ds-actions">
            <button className="ds-btn" onClick={() => { setDone(false); }}>Back to Review</button>
            <button className="ds-btn" onClick={() => window.print()}>Print / Save as PDF</button>
            <button className="ds-btn ds-primary" onClick={() => navigate("/")}>Done</button>
          </div>
        </div>
      </Shell>
    );
  }

  // Left navigation, grouped like the DS-160
  const groups = [];
  sections.forEach((s, i) => {
    let g = groups.find((x) => x.nav === s.nav);
    if (!g) groups.push((g = { nav: s.nav, items: [] }));
    g.items.push({ s, i });
  });

  return (
    <Shell onHome={() => navigate("/")} appId={app.applicationId} location={app.location}>
      <div className="ds-body" ref={topRef}>
        <nav className="ds-nav" aria-label="Application sections">
          {groups.map((g) => (
            <div key={g.nav} className="ds-nav-group">
              <div className="ds-nav-title">{g.nav}</div>
              {g.items.map(({ s, i }) => (
                <button key={s.id} type="button" disabled={i > reached}
                  className={"ds-nav-item" + (i === step ? " on" : "") + (i < reached || (reached >= sections.length) ? " done" : "")}
                  onClick={() => goTo(i)}>{s.title.replace(/^Family Information: |^Security and Background: /, "")}</button>
              ))}
            </div>
          ))}
          <div className="ds-nav-group">
            <button type="button" disabled={reached < sections.length} className={"ds-nav-item ds-nav-review" + (onReview ? " on" : "")} onClick={() => goTo(sections.length)}>Review</button>
          </div>
        </nav>
        <select className="ds-nav-mobile" aria-label="Go to section" value={step} onChange={(e) => goTo(Number(e.target.value))}>
          {sections.map((s, i) => <option key={s.id} value={i} disabled={i > reached}>{s.title}</option>)}
          <option value={sections.length} disabled={reached < sections.length}>Review</option>
        </select>

        <main className="ds-main">
          {notice && <div className={notice.kind === "ok" ? "ds-ok" : "ds-alert"} role="status">{notice.text}</div>}

          {!onReview && (
            <>
              <h2 className="ds-title">{section.title}</h2>
              {errors.length > 0 && (
                <div className="ds-errors" role="alert">
                  <strong>The following errors must be corrected before continuing:</strong>
                  <ul>{errors.map((e) => (
                    <li key={e.path}><button type="button" className="ds-link" onClick={() => document.querySelector(`[data-path="${e.path}"] input, [data-path="${e.path}"] select, [data-path="${e.path}"] textarea`)?.focus()}>{e.msg}</button></li>
                  ))}</ul>
                </div>
              )}
              <div className="ds-form">
                {section.fields.map((f, i) => (
                  <Field key={f.id || "h" + i} field={f} scope={answers} setValue={setValue} answers={answers} path={f.id || "h" + i} errors={errors} />
                ))}
              </div>
            </>
          )}

          {onReview && (
            <>
              <h2 className="ds-title">Review</h2>
              <p className="ds-help">Check every answer carefully. Click <b>Edit</b> to change a page.</p>
              {validateAll(answers).map(({ section: s, errors: errs }) => (
                <section key={s.id} className="ds-review">
                  <div className="ds-review-head">
                    <h3>{s.title}</h3>
                    {errs.length > 0 && <span className="ds-badge">Incomplete</span>}
                    <button type="button" className="ds-link" onClick={() => goTo(sections.indexOf(s))}>Edit</button>
                  </div>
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
                </section>
              ))}
            </>
          )}

          <div className="ds-buttons">
            <button type="button" className="ds-btn" disabled={step === 0} onClick={() => goTo(step - 1)}>
              ◀ Back{step > 0 ? ": " + sections[step - 1].title.replace(/ Information.*$/, "") : ""}
            </button>
            <button type="button" className="ds-btn" disabled={saving} onClick={() => save()}>{saving ? "Saving…" : "Save"}</button>
            {!onReview ? (
              <button type="button" className="ds-btn ds-primary" onClick={next}>
                Next: {step + 1 < sections.length ? sections[step + 1].title.replace(/ Information.*$/, "") : "Review"} ▶
              </button>
            ) : (
              <button type="button" className="ds-btn ds-primary" disabled={saving} onClick={finish}>Save and Finish</button>
            )}
          </div>
        </main>
      </div>
    </Shell>
  );
}

function Shell({ children, onHome, appId, location }) {
  return (
    <div className="ds160">
      <header className="ds-top">
        <div className="ds-top-in">
          <button type="button" className="ds-home" onClick={onHome}>← SlotPilot</button>
          <div className="ds-brand">
            <div className="ds-brand-t">DS-160 Application Form</div>
            <div className="ds-brand-s">Online Nonimmigrant Visa Application · prepared with SlotPilot</div>
          </div>
          {appId && (
            <div className="ds-appbox">
              <div>Application ID</div>
              <strong className="ds-appid">{appId}</strong>
              {location && <div className="ds-loc">{location}</div>}
            </div>
          )}
        </div>
      </header>
      <div className="ds-disclaimer">
        This is SlotPilot's copy of the DS-160 questions, used to collect your answers. It is not the U.S. Department of State website and does not submit anything to the U.S. government.
      </div>
      <div className="ds-wrap">{children}</div>
    </div>
  );
}
