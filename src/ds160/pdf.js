// A small, dependency-free PDF writer for the applicant's copy of their DS-160 answers.
// Uses the PDF's built-in Helvetica fonts (WinAnsi), so no font files are needed and it
// works offline on phones. Text outside WinAnsi is simplified (accents dropped, else "?").
import { validateAll, reviewRows } from "./logic";

const W_REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500];
const W_BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556];

const PAGE_W = 595.28, PAGE_H = 841.89, M = 48; // A4, margins in points
const CONTENT_W = PAGE_W - 2 * M;
const LABEL_W = CONTENT_W * 0.42, GAP = 12, VALUE_X = M + LABEL_W + GAP, VALUE_W = CONTENT_W - LABEL_W - GAP;
const NAVY = [0.04, 0.18, 0.39], GREY = [0.36, 0.4, 0.47], INK = [0.07, 0.09, 0.13], LINE = [0.86, 0.88, 0.91], RED = [0.72, 0.11, 0.11];

// Unicode → WinAnsi byte (or null).
const WIN = { 0x20ac: 0x80, 0x201a: 0x82, 0x192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x2c6: 0x88, 0x2030: 0x89,
  0x160: 0x8a, 0x2039: 0x8b, 0x152: 0x8c, 0x17d: 0x8e, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96,
  0x2014: 0x97, 0x2dc: 0x98, 0x2122: 0x99, 0x161: 0x9a, 0x203a: 0x9b, 0x153: 0x9c, 0x17e: 0x9e, 0x178: 0x9f };
const byteOf = (ch) => {
  const c = ch.codePointAt(0);
  if (c >= 32 && c < 127) return c;
  if (c >= 0xa0 && c <= 0xff) return c;
  if (WIN[c]) return WIN[c];
  return null;
};
// Text → array of WinAnsi bytes.
export function toWinAnsi(s) {
  const out = [];
  for (const ch of String(s ?? "").replace(/[\r\t\n]+/g, " ")) {
    let b = byteOf(ch);
    if (b == null) {
      const plain = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      b = plain && plain !== ch ? byteOf(plain[0]) : null;
    }
    out.push(b ?? 63); // "?"
  }
  return out;
}
const widthOf = (bytes, size, bold) => {
  const W = bold ? W_BOLD : W_REG;
  let w = 0;
  for (const b of bytes) w += W[b - 32] ?? 556;
  return (w * size) / 1000;
};
// Word-wrap to a width; breaks very long words too. Returns arrays of bytes per line.
export function wrap(text, size, bold, maxW) {
  const bytes = toWinAnsi(text);
  const lines = [];
  let line = [], lineW = 0;
  const words = [];
  let cur = [];
  for (const b of bytes) {
    if (b === 32) { if (cur.length) words.push(cur); cur = []; } else cur.push(b);
  }
  if (cur.length) words.push(cur);
  const space = widthOf([32], size, bold);
  for (let w of words) {
    let ww = widthOf(w, size, bold);
    while (ww > maxW) { // split a long word
      if (line.length) { lines.push(line); line = []; lineW = 0; }
      let n = w.length;
      while (n > 1 && widthOf(w.slice(0, n), size, bold) > maxW) n--;
      lines.push(w.slice(0, n)); w = w.slice(n); ww = widthOf(w, size, bold);
    }
    if (!w.length) continue;
    if (line.length && lineW + space + ww > maxW) { lines.push(line); line = []; lineW = 0; }
    if (line.length) { line.push(32); lineW += space; }
    line.push(...w); lineW += ww;
  }
  if (line.length || !lines.length) lines.push(line);
  return lines;
}
const str = (bytes) => "(" + bytes.map((b) => (b === 40 || b === 41 || b === 92 ? "\\" + String.fromCharCode(b) : b > 126 ? "\\" + b.toString(8).padStart(3, "0") : String.fromCharCode(b))).join("") + ")";
const rgb = (c) => c.map((v) => v.toFixed(3)).join(" ");

// Lays out the document as pages of drawing operations.
function layout({ heading, subheading, sections, footer }) {
  const pages = [];
  let ops, y;
  const newPage = () => { ops = []; pages.push(ops); y = PAGE_H - M; };
  const text = (x, yy, bytes, size, bold, color) => ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${rgb(color)} rg ${x.toFixed(2)} ${yy.toFixed(2)} Td ${str(bytes)} Tj ET`);
  const rule = (yy, color = LINE, w = 0.6) => ops.push(`${rgb(color)} RG ${w} w ${M} ${yy.toFixed(2)} m ${PAGE_W - M} ${yy.toFixed(2)} l S`);
  const need = (h) => { if (y - h < M + 28) { newPage(); return true; } return false; };

  newPage();
  // Title block
  text(M, y - 18, toWinAnsi("SlotPilot"), 18, true, NAVY);
  const right = toWinAnsi("DS-160 answers");
  text(PAGE_W - M - widthOf(right, 12, true), y - 16, right, 12, true, GREY);
  y -= 32;
  for (const l of wrap(heading, 13, true, CONTENT_W)) { text(M, y - 13, l, 13, true, INK); y -= 17; }
  for (const l of wrap(subheading, 9.5, false, CONTENT_W)) { text(M, y - 10, l, 9.5, false, GREY); y -= 13; }
  y -= 6; rule(y, NAVY, 1.2); y -= 14;

  const row = (label, value, indent = 0) => {
    const L = wrap(label, 9, false, LABEL_W - indent), V = wrap(value || "-", 9.5, false, VALUE_W);
    const h = Math.max(L.length * 11.5, V.length * 12.5) + 7;
    need(h);
    L.forEach((l, i) => text(M + indent, y - 9 - i * 11.5, l, 9, false, GREY));
    V.forEach((l, i) => text(VALUE_X, y - 9.5 - i * 12.5, l, 9.5, false, INK));
    y -= h; rule(y + 3);
  };
  const sub = (label, indent = 0) => {
    const lines = wrap(label, 9.5, true, CONTENT_W - indent);
    need(lines.length * 12.5 + 24); // keep with the next row
    y -= 4;
    lines.forEach((l, i) => text(M + indent, y - 9.5 - i * 12.5, l, 9.5, true, NAVY));
    y -= lines.length * 12.5 + 5;
  };

  for (const s of sections) {
    const title = wrap(s.title, 12, true, CONTENT_W - 110);
    need(title.length * 15 + 40);
    y -= 8;
    title.forEach((l, i) => text(M, y - 12 - i * 15, l, 12, true, INK));
    if (s.badge) { const b = toWinAnsi(s.badge); text(PAGE_W - M - widthOf(b, 8.5, true), y - 11, b, 8.5, true, s.bad ? RED : GREY); }
    y -= title.length * 15 + 6; rule(y + 2, INK, 0.8); y -= 2;
    for (const r of s.rows) {
      if (r.heading) sub(r.heading);
      else if (r.list) {
        if (!r.list.length) row(r.label, "None");
        r.list.forEach((item, j) => { sub(r.label + (r.list.length > 1 ? " " + (j + 1) : ""), 8); item.forEach((x) => row(x.label, x.value, 8)); });
      } else row(r.label, r.value);
    }
    y -= 10;
  }

  // Footers
  const n = pages.length;
  pages.forEach((p, i) => {
    ops = p;
    rule(M - 4);
    const f = wrap(footer, 7.5, false, CONTENT_W - 70)[0];
    text(M, M - 16, f, 7.5, false, GREY);
    const pg = toWinAnsi(`Page ${i + 1} of ${n}`);
    text(PAGE_W - M - widthOf(pg, 7.5, false), M - 16, pg, 7.5, false, GREY);
  });
  return pages;
}

// Builds PDF bytes from laid-out pages.
function write(pages, title) {
  const objs = []; // index = object number - 1
  const add = (s) => { objs.push(s); return objs.length; };
  const catalog = add(null), pagesObj = add(null);
  const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const kids = [];
  for (const ops of pages) {
    const body = ops.join("\n");
    const content = add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objs[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map((k) => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
  // Info strings use PDFDocEncoding, so the title is kept to plain ASCII.
  const ascii = String(title).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "?");
  const info = add(`<< /Title ${str(toWinAnsi(ascii))} /Producer (SlotPilot) >>`);
  let out = "%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n";
  const offsets = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff; // every char is < 256
  return bytes;
}

// The applicant's copy: every visible page of the form with its answers.
export function answersPdfBytes({ answers, sNo, name, date = new Date() }) {
  const when = date.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  const sections = validateAll(answers).map(({ section, errors }) => ({
    title: section.title,
    badge: errors.length ? "NEEDS ANSWERS" : "COMPLETE",
    bad: errors.length > 0,
    rows: reviewRows(section, answers),
  }));
  const pages = layout({
    heading: name || "DS-160 applicant",
    subheading: `Reference number: ${sNo ?? "-"}   |   Saved: ${when} IST`,
    sections,
    footer: "Your copy from SlotPilot. This is not the official DS-160 and has not been sent to the U.S. government.",
  });
  return write(pages, `DS-160 answers - ${name || "applicant"}`);
}

export const pdfFileName = (name, sNo) =>
  `SlotPilot_DS160_${(name || "answers").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "") || "answers"}${sNo ? "_" + sNo : ""}.pdf`;

// Saves the PDF in the browser (download on desktop and Android; on iPhone it opens in a new tab to share/save).
export function downloadAnswersPdf(opts) {
  const bytes = answersPdfBytes(opts);
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = pdfFileName(opts.name, opts.sNo); a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
