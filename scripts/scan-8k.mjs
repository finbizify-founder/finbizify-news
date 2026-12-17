#!/usr/bin/env node
// Filing-first scan: list recent 8-Ks from universe companies, with item numbers and exhibit URLs.
//
//   node scripts/scan-8k.mjs [--days 5] [--from YYYY-MM-DD --to YYYY-MM-DD] [--max 40] [--out file.json]
//
// Reads only www.sec.gov (data.sec.gov is blocked from cloud sessions):
//   - Archives/edgar/daily-index/<year>/QTR<n>/form.<yyyymmdd>.idx   every filing of a day
//   - files/company_tickers.json                                      ticker to CIK
//   - Archives/edgar/data/<cik>/<accession>/<accession>-index.htm     item numbers and exhibits
//
// Universe = data/universe-curated.csv plus every ticker already covered in content/news (precedent),
// on this checkout or any remote news/* branch. Companies covered in the last 14 days are marked, not
// dropped, so the log can explain them.
//
// SEC_USER_AGENT must be set in the environment. It is never written anywhere.

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const UA = process.env.SEC_USER_AGENT;
if (!UA) {
  console.error("scan-8k: set SEC_USER_AGENT (descriptive user agent with a contact). Not set, stopping.");
  process.exit(1);
}
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith("--")) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith("--") ? arr[i + 1] : "true"]);
    return acc;
  }, []),
);
const DAYS = Number(args.days ?? 5);
const MAX = Number(args.max ?? 40);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "*/*" }, redirect: "follow" });
    if (res.status === 429 || res.status >= 500) { await sleep(1500 * (i + 1)); continue; }
    return res;
  }
  throw new Error(`gave up on ${url}`);
}

// ---- dates: today and the previous business days, America/Phoenix ----
function ymd(d) { return d.toISOString().slice(0, 10); }
function phoenixToday() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Phoenix" }));
}
function windowDays() {
  if (args.from && args.to) {
    const out = [];
    for (let d = new Date(args.from + "T12:00:00Z"); ymd(d) <= args.to; d.setUTCDate(d.getUTCDate() + 1)) out.push(ymd(d));
    return out.filter((s) => ![0, 6].includes(new Date(s + "T12:00:00Z").getUTCDay()));
  }
  const out = [];
  const d = phoenixToday();
  d.setHours(12, 0, 0, 0);
  while (out.length < DAYS) {
    if (![0, 6].includes(d.getDay())) out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    d.setDate(d.getDate() - 1);
  }
  return out;
}

// ---- universe ----
function parseCsvLine(line) {
  const out = []; let cur = ""; let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q; else if (ch === "," && !q) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur); return out;
}
const universe = new Map(); // ticker -> {company, source, category}
for (const line of readFileSync(resolve(ROOT, "data/universe-curated.csv"), "utf8").split("\n").slice(1)) {
  if (!line.trim()) continue;
  const [ticker, company, category] = parseCsvLine(line);
  universe.set(ticker.trim().toUpperCase(), { company, category, source: "curated" });
}

// ---- covered items: this checkout plus remote news/* branches ----
const covered = []; // {ticker, company, date, where}
function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/); if (!m) return {};
  const o = {}; for (const l of m[1].split("\n")) { const k = l.match(/^(date|company|ticker|source_url):\s*(.*)$/); if (k) o[k[1]] = k[2].replace(/^["']|["']$/g, "").trim(); }
  return o;
}
for (const f of readdirSync(resolve(ROOT, "content/news")).filter((f) => f.endsWith(".md"))) {
  const fm = frontmatter(readFileSync(resolve(ROOT, "content/news", f), "utf8"));
  covered.push({ ...fm, where: "main" });
}
function git(...a) { try { return execFileSync("git", a, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } }
// Open news/* branches can have unrelated history (no merge base with main), so compare trees, not diffs:
// any content/news file on a branch that main does not have is an open item.
const mainFiles = new Set(git("ls-tree", "-r", "--name-only", "origin/main", "content/news").split("\n").filter(Boolean));
for (const ref of git("for-each-ref", "--format=%(refname:short)", "refs/remotes/origin/news/").split("\n").filter(Boolean)) {
  for (const f of git("ls-tree", "-r", "--name-only", ref, "content/news").split("\n").filter((f) => f.endsWith(".md") && !mainFiles.has(f))) {
    const text = git("show", `${ref}:${f}`);
    const fm = frontmatter(text);
    if (fm.company) covered.push({ ...fm, source_url: (text.match(/^source_url:\s*(\S+)/m) || [])[1] || "", where: ref });
  }
}
for (const c of covered) if (c.ticker && !universe.has(c.ticker.toUpperCase())) {
  universe.set(c.ticker.toUpperCase(), { company: c.company, category: "precedent", source: "precedent" });
}

// ---- ticker to CIK ----
const tickersRes = await get("https://www.sec.gov/files/company_tickers.json");
if (!tickersRes.ok) { console.error(`scan-8k: company_tickers.json HTTP ${tickersRes.status}`); process.exit(1); }
const byCik = new Map();
for (const row of Object.values(await tickersRes.json())) {
  const t = String(row.ticker).toUpperCase();
  if (universe.has(t) && !byCik.has(Number(row.cik_str))) byCik.set(Number(row.cik_str), { ticker: t, ...universe.get(t) });
}
// Names covered without a ticker field: match by SEC title as a fallback is not attempted; they are listed as unmatched.
const unmatched = [...universe.keys()].filter((t) => ![...byCik.values()].some((v) => v.ticker === t));

// ---- daily indexes ----
const days = windowDays();
const filings = [];
const dayStatus = {};
for (const day of days) {
  const [y, m] = day.split("-").map(Number);
  const url = `https://www.sec.gov/Archives/edgar/daily-index/${y}/QTR${Math.ceil(m / 3)}/form.${day.replaceAll("-", "")}.idx`;
  const res = await get(url);
  if (!res.ok) { dayStatus[day] = `HTTP ${res.status} (no index yet, holiday, or not published)`; continue; }
  let n = 0;
  for (const line of (await res.text()).split("\n")) {
    const m2 = line.match(/^(8-K)\s{2,}(.+?)\s{2,}(\d+)\s+(\d{8})\s+(edgar\/data\/\d+\/(\d{10}-\d{2}-\d{6})\.txt)\s*$/);
    if (!m2) continue;
    n++;
    const cik = Number(m2[3]);
    if (byCik.has(cik)) filings.push({ day, cik, name: m2[2].trim(), accession: m2[6], ...byCik.get(cik) });
  }
  dayStatus[day] = `${n} 8-K filings, ${filings.filter((f) => f.day === day).length} in universe`;
  await sleep(150);
}

// ---- item numbers and exhibits ----
// Base score per item number. Earnings (2.02) stay in: 35 of the first 70 published items were earnings.
// 5.02 (officer or director change) and 1.01 (often a credit agreement) are weak unless an EX-99.1 press release is attached.
const TIER1 = { "1.03": 100, "2.05": 95, "2.01": 90, "2.06": 70, "8.01": 55, "7.01": 55, "2.02": 50, "5.02": 35, "1.01": 30 };
const LABEL = {
  "1.01": "material agreement", "1.03": "bankruptcy", "2.01": "acquisition or disposal completed", "2.02": "earnings results",
  "2.05": "exit or disposal costs (closings, layoffs)", "2.06": "impairment", "5.02": "officer or director change",
  "7.01": "Reg FD disclosure", "8.01": "other events",
};
const shortlist = [];
const skipped = [];
for (const f of filings) {
  const dir = `https://www.sec.gov/Archives/edgar/data/${f.cik}/${f.accession.replaceAll("-", "")}`;
  const res = await get(`${dir}/${f.accession}-index.htm`);
  await sleep(150);
  if (!res.ok) { skipped.push({ ...f, reason: `index HTTP ${res.status}` }); continue; }
  const html = await res.text();
  const items = [...html.matchAll(/Item (\d\.\d\d):/g)].map((m) => m[1]);
  const exhibits = [...html.matchAll(/<td[^>]*>(EX-99\.\d+)<\/td>\s*<td[^>]*><a href="([^"]+)"/g)].map((m) => ({ type: m[1], url: `https://www.sec.gov${m[2]}` }));
  const ex991 = exhibits.find((e) => e.type === "EX-99.1")?.url ?? null;
  const primary = html.match(/<a href="(?:\/ix\?doc=)?(\/Archives\/[^"]+\.htm)">[^<]+<\/a>[^<]*(?:<[^>]+>[^<]*)*?<\/td>\s*<td[^>]*>8-K<\/td>/);
  const scoreItems = items.filter((i) => TIER1[i]);
  const best = scoreItems.sort((a, b) => TIER1[b] - TIER1[a])[0];
  // 1.01 with no press release is usually a credit agreement; 7.01/8.01 without EX-99.1 has no readable release.
  if (!best) { skipped.push({ ...f, items, reason: "no screened item number" }); continue; }
  if (["7.01", "8.01"].includes(best) && !ex991) { skipped.push({ ...f, items, reason: `${best} with no EX-99.1` }); continue; }
  const sameFiling = covered.filter((c) => c.source_url && c.source_url.includes(f.accession.replaceAll("-", "")));
  const recent = covered.filter((c) => (c.ticker || "").toUpperCase() === f.ticker && c.date && (new Date(f.day) - new Date(c.date)) / 864e5 <= 14 && (new Date(f.day) - new Date(c.date)) / 864e5 >= -14);
  shortlist.push({
    rank_score: TIER1[best] + (ex991 ? (best === "1.01" ? 30 : 5) : 0) + (f.source === "curated" ? 3 : 0),
    ticker: f.ticker, company: f.company, category: f.category, universe_source: f.source,
    filed: f.day, items, best_item: best, event_hint: LABEL[best], tier_hint: best === "2.02" ? 2 : 1,
    exhibit_url: ex991, primary_document_url: primary ? `https://www.sec.gov${primary[1]}` : null,
    index_url: `${dir}/${f.accession}-index.htm`,
    covered_within_14_days: recent.length ? recent.map((c) => `${c.date} ${c.where}`) : null,
    already_drafted_from_this_filing: sameFiling.length ? sameFiling.map((c) => `${c.date} ${c.where}`) : null,
  });
}
shortlist.sort((a, b) => b.rank_score - a.rank_score || b.filed.localeCompare(a.filed));

const result = {
  generated_at: new Date().toISOString(),
  window: days,
  day_status: dayStatus,
  universe_size: universe.size,
  universe_tickers_without_cik_match: unmatched,
  in_universe_8k_filings: filings.length,
  shortlist: shortlist.slice(0, MAX),
  not_shortlisted: skipped.map((s) => ({ ticker: s.ticker, company: s.company, filed: s.day, items: s.items ?? null, reason: s.reason })),
  note: "Tier hint 1 = one-time event, 2 = earnings. covered_within_14_days non-null means skip unless the event is new. Verify the company is still listed and read the exhibit before drafting.",
};
const text = JSON.stringify(result, null, 2);
if (args.out) writeFileSync(resolve(args.out), text + "\n"); else console.log(text);
