#!/usr/bin/env node
// Export content/news/*.md to JSON shaped for the two Framer CMS collections:
// "News weeks" (one page per week at /news/week-of-YYYY-MM-DD) and "News items" (one entry per
// school day, shown on its week page). Read-only on the repo.
//
// Usage:
//   node scripts/2026-12-10-export-news-framer.mjs <out.json> [--from YYYY-MM-DD] [--to YYYY-MM-DD]
//
// --to fills blank days through that date, including days after the newest item (for example
// a quiet Friday, or a Monday that starts a new week). Without it, blank days stop at the Friday
// before the newest item's week, as before.
//
// It reuses scripts/export-news-csv.mjs for parsing and figure checks, so both exports agree.
// Lesson codes are never exported: each term carries only a short track label ("Operator",
// "Investor", "Rainmaker", or "News" for news-only terms).
//
// Company names stay in item text only. Week titles, descriptions and keywords are built from
// concept names so no third-party mark reaches page metadata (AGENTS.md, Naming and compliance).

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const out = args[0];
if (!out) {
  console.error("usage: 2026-12-10-export-news-framer.mjs <out.json> [--from YYYY-MM-DD] [--to YYYY-MM-DD]");
  process.exit(1);
}
const fIdx = args.indexOf("--from");
const from = fIdx > -1 ? args[fIdx + 1] : "2026-09-02";
const tIdx = args.indexOf("--to");
const to = tIdx > -1 ? args[tIdx + 1] : null;
if (to && !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
  console.error("--to must be YYYY-MM-DD");
  process.exit(1);
}

// Days the market was closed. An empty weekday not listed here reads "No notable company news".
const MARKET_HOLIDAYS = { "2026-09-07": "Labor Day", "2026-11-26": "Thanksgiving", "2026-12-25": "Christmas", "2027-01-01": "New Year's Day" };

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

// 1. Run the CSV exporter into a temp file and read it back.
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "news-framer-")), "items.csv");
execFileSync("node", [path.join(ROOT, "scripts/export-news-csv.mjs"), tmp, "--from", from], { stdio: "inherit" });
const rows = parseCsv(fs.readFileSync(tmp, "utf8"));

const termFile = fs.readdirSync(path.join(ROOT, "content")).find((f) => f.endsWith("lesson-term-candidates.csv"));
const termById = new Map(parseCsv(fs.readFileSync(path.join(ROOT, "content", termFile), "utf8")).map((t) => [t.term_id, t]));

const TRACKS = { "1": "Operator", "2": "Rainmaker", "5": "Investor" };
function trackLabel(topicCode) {
  if (topicCode === "news") return "News";
  const label = TRACKS[topicCode.split(".")[0]];
  if (!label) throw new Error(`no track label for topic ${topicCode}`);
  return label;
}
function term(id, role) {
  const t = termById.get(id);
  if (!t) throw new Error(`term ${id} not in candidates CSV`);
  return {
    term: t.term,
    label: trackLabel(t.topic_code),
    role,
    // "Lesson home: ..." is an internal note, not reader copy.
    definition: t.short_definition.replace(/\s*Lesson home:.*$/s, "").trim(),
  };
}

// Figure labels in frontmatter carry review notes ("(hook and body)", "; source writes 4 percent").
// Keep the reader-facing part and real qualifiers such as "(approximately)".
// Figure chip text. Most values are already written for readers ("$1.5 billion", "22.9%"), so
// those pass through unchanged. A bare number gets its frontmatter unit applied, so "3.79" with
// "billion USD" reads "$3.79 billion". Only formatting changes; the number itself never does.
function displayValue(value, unit = "") {
  const v = String(value ?? "").trim();
  const u = String(unit ?? "").trim();
  if (!/^[\d.,]+$/.test(v)) return v; // has $, %, words or a suffix already
  if (u === "percent") return `${v}%`;
  if (u === "USD") return `$${v}`;
  const scaled = u.match(/^(thousand|million|billion|trillion) USD$/);
  if (scaled) return `$${v} ${scaled[1]}`;
  if (u === "rank") return `No. ${v}`;
  if (!u || u === "count") return v;
  return `${v} ${u}`;
}

const EDITORIAL = /\b(hook|body|headline|column|source|restated|rounded|converted|unit conversion|archive|quote)\b/i;
function publicLabel(label) {
  let s = label.replace(/\(([^)]*)\)/g, (_, inner) => {
    const keep = inner.split(/[;,]\s*/).filter((p) => p && !EDITORIAL.test(p));
    return keep.length ? `(${keep.join(", ")})` : "";
  });
  s = s.split(/;\s*/)[0];
  s = s.replace(/\s+restated by the item\b/i, "").replace(/\s+in the .* column$/i, "");
  return s.replace(/\s{2,}/g, " ").replace(/\s+([,)])/g, "$1").trim();
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const longDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
const monthDay = (iso) => { const [, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${d}`; };
const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

// 2. Items.
const items = rows.map((r) => ({
  slug: r.framer_item_slug,
  date: r.date,
  weekday: r.weekday,
  week_slug: r.framer_week_slug,
  empty: false,
  empty_note: "",
  company: r.company,
  headline: r.headline,
  hook: r.hook,
  what_happened: r.what_happened.split(" ¶ ").map((p) => p.trim()).filter(Boolean),
  concept_name: r.concept_name.charAt(0).toUpperCase() + r.concept_name.slice(1),
  concept_paragraph: r.concept_paragraph,
  why_it_matters: r.why_it_matters,
  terms: [
    term(r.primary_term_id, "primary"),
    ...r.related_term_ids.split(";").map((s) => s.trim()).filter(Boolean).map((id) => term(id, "related")),
  ],
  term_reason: r.term_reason,
  // The page shows three figures at most: the first three in frontmatter order, so put the
  // most relevant first. All of them stay in frontmatter for the source check.
  figures: JSON.parse(r.figures_json || "[]").slice(0, 3).map((f) => ({
    value: f.value,
    unit: f.unit ?? "",
    display: displayValue(f.value, f.unit),
    label: publicLabel(f.label),
    quote: f.source_quote,
  })),
  source_url: r.source_url,
  source_date: r.source_date,
  source_label: `${r.source_type === "sec" ? "SEC filing" : "Company release"}, ${monthDay(r.source_date)}`,
  repo_path: r.repo_path,
}));

// 3. Empty-day placeholders: weekdays inside the covered range with no item.
const byDate = new Map(items.map((i) => [i.date, i]));
const lastDate = items.map((i) => i.date).sort().at(-1);
const lastFullWeekEnd = addDays(rows.find((r) => r.date === lastDate).week_of, -3); // Friday before the last (partial) week
const end = to ?? lastFullWeekEnd;
const mondayOf = (iso) => { const day = new Date(`${iso}T12:00:00Z`).getUTCDay(); return addDays(iso, -((day + 6) % 7)); };
const weekStarts = new Set(rows.map((r) => r.week_of));
if (to) for (let m = mondayOf(lastDate); m <= to; m = addDays(m, 7)) weekStarts.add(m);
for (const weekOf of [...weekStarts].sort()) {
  for (let k = 0; k < 5; k++) {
    const d = addDays(weekOf, k);
    if (d < from || d > end || byDate.has(d)) continue;
    items.push({
      slug: d, date: d, weekday: WEEKDAYS[k], week_slug: `week-of-${weekOf}`, empty: true,
      empty_note: MARKET_HOLIDAYS[d] ? `Market closed for ${MARKET_HOLIDAYS[d]}` : "No notable company news",
      company: "", headline: "", hook: "", what_happened: [], concept_name: "", concept_paragraph: "",
      why_it_matters: "", terms: [], term_reason: "", figures: [], source_url: "", source_date: "", source_label: "", repo_path: "",
    });
  }
}
items.sort((a, b) => a.date.localeCompare(b.date));

// 4. Weeks.
const weekSlugs = [...new Set(items.map((i) => i.week_slug))].sort();
const weeks = weekSlugs.map((slug) => {
  const weekOf = slug.replace("week-of-", "");
  const its = items.filter((i) => i.week_slug === slug && !i.empty);
  const concepts = [...new Set(its.map((i) => i.concept_name))];
  const list = concepts.length > 1 ? `${concepts.slice(0, -1).join(", ")} and ${concepts.at(-1)}` : concepts[0] ?? "";
  const n = its.length;
  const count = ["no", "one", "two", "three", "four", "five"][n] ?? String(n);
  return {
    slug,
    week_of: weekOf,
    title: `Week of ${monthDay(weekOf)}`,
    description: n === 0
      ? `Short, sourced business stories for teens from the week of ${longDate(weekOf)}.`
      : `${list.charAt(0).toUpperCase() + list.slice(1).toLowerCase()}: ${count} short, sourced business ${n === 1 ? "story" : "stories"} for teens from the week of ${longDate(weekOf)}.`,
    keywords: concepts.join(", "),
    story_count: n,
    latest: slug === weekSlugs.at(-1),
  };
});

// Framer can't filter a list through a reference field, so /news finds the current week's items
// by this flag. It must always agree with the week's `latest`.
for (const i of items) i.latest_week = i.week_slug === weekSlugs.at(-1);

fs.writeFileSync(out, JSON.stringify({ generated_from: "content/news", from, weeks, items }, null, 2) + "\n");
console.log(`wrote ${out}: ${weeks.length} weeks, ${items.filter((i) => !i.empty).length} stories, ${items.filter((i) => i.empty).length} empty days`);
