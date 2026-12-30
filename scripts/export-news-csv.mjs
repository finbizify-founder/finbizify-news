#!/usr/bin/env node
// Export content/news/*.md to one flat CSV, shaped like the Supabase news_items table and the
// Framer "News items" collection. Read-only on the repo: it never edits an item file.
//
// Usage:
//   node scripts/export-news-csv.mjs <out.csv> [--from YYYY-MM-DD] [--proposals <proposals.json>] [--strict]
//
// --from YYYY-MM-DD: only items dated on or after this date.
//
// Multi-paragraph fields are joined with " ¶ " so every row is one line (spreadsheet viewers
// truncate rows with embedded line breaks).
//
// --proposals: optional JSON array of {file, terms, figures} for items that don't yet carry
// `terms`/`figures` in frontmatter. Those rows are marked tags_status=proposed.
//
// Concepts are checked too: content/concepts.md must match the CSV's published and news-only terms,
// and each item's concept slug and name must be in it. Problems print under concept_errors; --strict
// also exits 1 on them (off by default so one bad item can't block the nightly Framer export).
//
// Every figure's source_quote is checked against the item's archived source text
// (whitespace-normalized substring), and the value against its quote.

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const out = args[0];
if (!out) {
  console.error("usage: export-news-csv.mjs <out.csv> [--from YYYY-MM-DD] [--proposals file.json] [--strict]");
  process.exit(1);
}
const pIdx = args.indexOf("--proposals");
const proposals = pIdx > -1 ? JSON.parse(fs.readFileSync(args[pIdx + 1], "utf8")) : [];
const fIdx = args.indexOf("--from");
const fromDate = fIdx > -1 ? args[fIdx + 1] : "";
const propByFile = new Map(proposals.map((p) => [path.basename(p.file), p]));

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const NEWS = path.join(ROOT, "content/news");

// ---------- tiny CSV reader (for the term candidates file) ----------
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const termFile = fs.readdirSync(path.join(ROOT, "content")).find((f) => f.endsWith("lesson-term-candidates.csv"));
const terms = termFile ? parseCsv(fs.readFileSync(path.join(ROOT, "content", termFile), "utf8")) : [];
const termById = new Map(terms.map((t) => [t.term_id, t]));

// ---------- concepts.md: | `slug` | Name | covers | topic `term_id` | fits | ----------
const conceptErrors = [];
const concepts = new Map();
for (const line of fs.readFileSync(path.join(ROOT, "content/concepts.md"), "utf8").split("\n")) {
  const m = line.match(/^\| `([a-z0-9-]+)` \| ([^|]+) \| [^|]+ \| \S+ `([^`]+)` \| [^|]+ \|$/);
  if (!m) continue;
  const [, slug, name, id] = m;
  if (concepts.has(slug)) conceptErrors.push(`concepts.md: ${slug} is listed twice`);
  concepts.set(slug, name.trim());
  const t = termById.get(id);
  if (!t) conceptErrors.push(`concepts.md: ${slug} has unknown term_id ${id}`);
  else if (t.term_slug !== slug) conceptErrors.push(`concepts.md: ${slug} points at ${t.term_slug}`);
  else if (!["published", "news-only"].includes(t.topic_status)) conceptErrors.push(`concepts.md: ${slug} is ${t.topic_status}`);
}
for (const t of terms) {
  if (["published", "news-only"].includes(t.topic_status) && !concepts.has(t.term_slug)) {
    conceptErrors.push(`concepts.md: missing ${t.term_slug} (${t.topic_status} in the CSV)`);
  }
}

// ---------- frontmatter: flat keys plus lists of maps (terms, figures) ----------
const unq = (v) => {
  v = v.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1);
  }
  return v.replace(/\\"/g, '"');
};
function parseFrontmatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error("no frontmatter");
  const fm = {};
  let listKey = null, cur = null;
  for (const line of m[1].split("\n")) {
    if (!line.trim()) continue;
    const top = line.match(/^([a-z_]+):\s*(.*)$/);
    if (top) {
      if (top[2] === "") { listKey = top[1]; fm[listKey] = fm[listKey] ?? []; cur = null; }
      else { listKey = null; fm[top[1]] = unq(top[2]); }
      continue;
    }
    const item = line.match(/^\s+-\s+([a-z_]+):\s*(.*)$/);
    if (item && listKey) { cur = { [item[1]]: unq(item[2]) }; fm[listKey].push(cur); continue; }
    const cont = line.match(/^\s+([a-z_]+):\s*(.*)$/);
    if (cont && cur) cur[cont[1]] = unq(cont[2]);
  }
  // an empty scalar like `wayback_url:` parsed as an empty list; turn it back into ""
  for (const [k, v] of Object.entries(fm)) if (Array.isArray(v) && !v.length && !["terms", "figures"].includes(k)) fm[k] = "";
  return { fm, body: src.slice(m[0].length) };
}

// ---------- body: headline / what happened / concept / why it matters ----------
function parseBody(body) {
  const main = body.split(/\n> \*\*Review block\*\*/)[0];
  const headline = (main.match(/^### (.+)$/m) || [])[1] ?? "";
  const afterHead = main.slice(main.indexOf(headline) + headline.length);
  const [whatRaw, rest = ""] = afterHead.split(/\*\*Concept:\*\*/);
  const conceptName = (rest.match(/^\s*([^\n]*)/) || [])[1]?.trim() ?? "";
  const [conceptRaw, whyRaw = ""] = rest.slice(rest.indexOf("\n")).split(/\*\*Why it matters:\*\*/);
  const clean = (s) => s.trim().split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean).join(" ¶ ");
  return { headline, what: clean(whatRaw), conceptName, conceptPara: clean(conceptRaw), why: clean(whyRaw) };
}

// ---------- helpers ----------
const norm = (s) => s.replace(/\s+/g, " ").trim();
function weekOf(d) {
  const dt = new Date(d + "T12:00:00Z");
  const back = (dt.getUTCDay() + 6) % 7; // Monday = 0
  dt.setUTCDate(dt.getUTCDate() - back);
  return dt.toISOString().slice(0, 10);
}
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const csvCell = (v) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// ---------- build rows ----------
const files = fs.readdirSync(NEWS).filter((f) => /^\d{4}-\d{2}-\d{2}-.*\.md$/.test(f) && f.slice(0, 10) >= fromDate).sort();
const slugCount = new Map();
const rows = [];
for (const f of files) {
  const { fm, body } = parseFrontmatter(fs.readFileSync(path.join(NEWS, f), "utf8"));
  const b = parseBody(body);
  if (!concepts.has(fm.concept)) conceptErrors.push(`${f}: concept "${fm.concept}" is not in concepts.md`);
  else if (b.conceptName.toLowerCase() !== concepts.get(fm.concept).toLowerCase()) {
    conceptErrors.push(`${f}: concept name "${b.conceptName}" should be "${concepts.get(fm.concept)}"`);
  }
  let itemTerms = fm.terms ?? [];
  let figures = fm.figures ?? [];
  let tagsStatus = itemTerms.length || figures.length ? "in-file" : "missing";
  let termReason = fm.term_reason ?? "";
  const prop = propByFile.get(f);
  if (tagsStatus === "missing" && prop) {
    itemTerms = prop.terms ?? [];
    figures = prop.figures ?? [];
    tagsStatus = "proposed";
    termReason = prop.term_reason ?? "";
  }

  let srcText = "";
  try { srcText = norm(fs.readFileSync(path.join(ROOT, fm.source_archived), "utf8")); } catch {}
  // exact: quote is in the source and contains the value as written
  // reworded: quote is in the source, value written differently (unit conversion, "percent" vs "%")
  // NOT FOUND: no quote, or the quote isn't in the archived source
  const tally = { exact: 0, reworded: 0, missing: 0 };
  const figText = figures.map((g) => {
    const q = norm(g.source_quote ?? "");
    const inSrc = Boolean(q) && srcText.includes(q);
    const digits = String(g.value).replace(/[^0-9.]/g, "");
    const valInQuote = inSrc && digits && q.replace(/,/g, "").includes(digits);
    const state = !inSrc ? "missing" : valInQuote ? "exact" : "reworded";
    tally[state]++;
    const flag = state === "exact" ? "" : state === "reworded" ? " [reworded]" : " [NOT FOUND]";
    return `${g.value} ${g.unit} (${g.label})${flag}`;
  });

  const primary = itemTerms.find((t) => t.role === "primary") ?? itemTerms[0];
  const related = itemTerms.filter((t) => t !== primary);
  const termInfo = (t) => {
    const row = termById.get(t.id);
    return row ? `${t.slug} (${row.topic_code} ${row.topic_status})` : `${t.slug} (UNKNOWN ID)`;
  };

  const base = fm.date;
  const n = (slugCount.get(base) ?? 0) + 1;
  slugCount.set(base, n);

  rows.push({
    date: fm.date,
    week_of: weekOf(fm.date),
    weekday: WEEKDAY[new Date(fm.date + "T12:00:00Z").getUTCDay()],
    framer_week_slug: `week-of-${weekOf(fm.date)}`,
    framer_item_slug: n === 1 ? base : `${base}-${n}`,
    company: fm.company,
    ticker: fm.ticker,
    event_type: fm.event_type,
    tier: fm.tier,
    voice: fm.voice ?? "",
    concept_lens: fm.concept,
    concept_name: b.conceptName,
    headline: b.headline,
    hook: fm.hook ?? "",
    what_happened: b.what,
    concept_paragraph: b.conceptPara,
    why_it_matters: b.why,
    primary_term: primary ? termInfo(primary) : "",
    primary_term_id: primary?.id ?? "",
    related_terms: related.map(termInfo).join("; "),
    related_term_ids: related.map((t) => t.id).join("; "),
    term_reason: termReason,
    tags_status: tagsStatus,
    figures_check: figures.length ? `${tally.exact} exact, ${tally.reworded} reworded, ${tally.missing} not found` : "",
    figures_readable: figText.join("; "),
    figures_json: figures.length ? JSON.stringify(figures) : "",
    source_url: fm.source_url,
    source_type: fm.source_type,
    source_date: fm.source_date,
    source_sha256: fm.source_sha256,
    repo_path: `content/news/${f}`,
  });
}

const cols = Object.keys(rows[0]);
const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n") + "\n";
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, csv);

const dupSlugs = [...slugCount].filter(([, n]) => n > 1).map(([d]) => d);
console.log(JSON.stringify({
  rows: rows.length,
  tags: rows.reduce((a, r) => ((a[r.tags_status] = (a[r.tags_status] ?? 0) + 1), a), {}),
  concept_errors: conceptErrors,
  figures_not_found: rows.filter((r) => r.figures_readable.includes("[NOT FOUND]")).map((r) => r.repo_path),
  figures_reworded: rows.filter((r) => r.figures_readable.includes("[reworded]")).length,
  dates_with_two_items: dupSlugs,
}, null, 2));
if (args.includes("--strict") && conceptErrors.length) process.exitCode = 1;
