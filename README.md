# finbizify-news

An editorial pipeline run by Claude Code. Short, sourced news items about consumer-facing events at
large public companies, each tied to one business concept.

This is a FinBizify experiment. FinBizify teaches teenagers how real companies and real money work,
in 15-minute lessons built on companies they already know ([finbizify.com](https://finbizify.com), free
lessons at [learn.finbizify.com](https://learn.finbizify.com)). The items publish at
[finbizify.com/news](https://finbizify.com/news), one page per week, and will reach the app later.

## Where it stands (2026-12-24)

- 78 items in `content/news/`: 11 from August (the pre-v2 design sample) and 67 from 2026-09-02
  through 2026-12-24, one per weekday, with 13 empty days and 2 market holidays.
- **Daily items come from a nightly run.** Since 2026-12-15 a Claude Code cloud scheduled task drafts
  one item a night and opens a `news/<date>` pull request here (see "How it runs").
- **Live on Framer.** finbizify.com/news shows the latest week, and `/news/<week>` pages cover every
  week from August 31 on, with JSON-LD and links in the site nav and footer. The archive starts on
  2026-09-02; the August items stay in the repo as history. Merged items reach Framer by a load run
  by hand from a session.
- **Not in Supabase yet.** The app's tables aren't loaded, so the app doesn't show news.
- The Sep-Dec backlog merged as PR #5. PRs #3 and #4 (August drafts in the old voice) were closed
  without merging.
- The GitHub Actions schedule is still paused. GitHub's cron fired hours off its configured time,
  which collided with manual runs and burned credit on drafts nobody reviewed. The workflow can still
  be run by hand.

Design decisions live in an internal vault. The rules that matter are repeated below.

## The content unit

Three parts. The third is the reason the page exists.

1. **What happened.** Two or three short sentences, opening on a hook figure, every figure traceable
   to one source.
2. **The concept.** The business idea the event is an instance of, tagged from `content/concepts.md`.
   That list is every published or news-only term in the lesson term CSV; locked terms are left out.
3. **Why it matters.** One line that ties the first two together: something to notice or ask.

A two-sentence company summary is the most commoditized text on the internet. The concept line is the
original work.

Since 2026-12-08 each item's frontmatter also carries:

- **`terms`**: 1-3 links to terms FinBizify has already written in its lessons, the first one
  primary. The allowed list is `content/2026-12-08-lesson-term-candidates.csv`: 66 lesson terms (55
  published, 11 locked) with their Supabase IDs, plus 15 news-only terms with IDs like
  `news:share-buyback` until they land in a lesson. Terms are links only; they never change the prose.
- **`term_reason`**: one sentence on why the primary term fits.
- **`figures`**: every number in the hook, headline and "what happened", each with the exact span of
  the archived source it came from. A number that can't be quoted from the source is cut.

## Where the content goes

The repo is the source of truth. Everything flows one way out of it:

```
content/news/*.md  (reviewed and merged here)
   ├─> Framer CMS             (finbizify.com/news; live)
   └─> Supabase news tables   (finbizify-content-engine; the app reads these; not loaded yet)
```

Corrections happen here and flow out. Nobody edits the copies in Supabase or Framer.

`scripts/export-news-csv.mjs` flattens the items into one CSV shaped like those destinations, and
checks every figure's quote against its archived source. It's the review view now and the base of the
sync later:

```
node scripts/export-news-csv.mjs exports/<date>-news-preview.csv --from 2026-09-01
```

`scripts/2026-12-10-export-news-framer.mjs` builds the Framer load: a Weeks collection (title,
description, keywords, story count, latest flag) and a News items collection (one row per weekday,
empty days included, with terms, up to 3 figures and the source link). It starts at 2026-09-02, marks
market holidays, and re-checks every figure quote against its archived source. `--to` fills empty
days through that date, including days after the newest item:

```
node scripts/2026-12-10-export-news-framer.mjs exports/<date>-framer-news.json [--from YYYY-MM-DD] [--to YYYY-MM-DD]
```

Loading into Framer is done from a Claude Code session with the Framer connector, on a Framer branch
that a person merges and publishes. There's no automatic sync yet.

## How it runs

**Nightly (the normal path).** The `content-desk-nightly` cloud scheduled task runs at 10:30 pm
America/Phoenix, Sunday to Thursday nights. Its prompt and settings live in the
`finbizify-blog-updates` repo; part C of that run writes one company news item under this repo's
rules. It dates the item the next weekday in America/Phoenix, so Thursday night drafts Friday. It
finds candidates filing-first with `scripts/scan-8k.mjs` (recent 8-Ks from universe companies, read
from www.sec.gov), archives one source with `scripts/archive-source.mjs`, and opens a `news/<date>`
pull request. A human merges. Nothing publishes without that merge. When nothing qualifies, no item
is written and the day shows "No notable company news".

**GitHub Actions (paused).** `news-desk.yml` invokes Claude Code, which loads the
`finbizify-news-desk` skill, drafts the day's items, archives each source, and opens a pull request.
It was built to fire at 7:13am PT on weekdays. That trigger is commented out since 2026-09-02 (see the
note in the workflow file). The run types below apply to this workflow:

| Day | Run type |
|---|---|
| Mon | Work the 14-day tail. Thin by design; one item or none is correct |
| Tue-Thu | Fresh events, 2-3 items |
| Fri | Synthesis of the week. No new items |

Trigger a run by hand from the Actions tab (`workflow_dispatch`), with a mode override for testing.

## Layout

```
.claude/skills/finbizify-news-desk/   the editorial rules; the agent reads these
content/concepts.md                   the allowed concept tags, mapped to the term CSV
content/2026-12-08-lesson-term-candidates.csv   terms an item may link to
content/news/                         one markdown file per item
content/weeks/                        Friday synthesis, one per week
sources/                              archived source text; evidence only, excluded from the build
data/                                 company universe
prompts/                              briefs for backfill agents (Sep-Oct, Nov-Dec)
exports/                              review CSVs, Framer export, llms.txt draft; never rendered
scripts/scan-8k.mjs                   list recent 8-Ks from universe companies (filing-first scan)
scripts/archive-source.mjs            fetch, extract, hash, request a Wayback capture
scripts/export-news-csv.mjs           flatten items to CSV and check every figure
scripts/2026-12-10-export-news-framer.mjs   build the Framer weeks and items JSON
```

**One file per item, one page per week.** File structure is not URL structure. The site globs items by
date range into `/news/week-of-<date>`, so the URL count stays at 52 a year while each item remains
independently addressable for the game app and social later.

## Rules that are load-bearing

**One source per item, and a news outlet is never it.** SEC EDGAR where a filing exists, the company's
own newsroom otherwise. Wire coverage may be used to discover a story and is never cited.

**`sources/` is evidence, never content.** Excluded from the build, never rendered, never quoted at
length. Storing a press release as an internal record is fine; republishing one is not.

**No company name in a public URL slug.** Weekly dated slugs handle this structurally. A company name
identifies the subject of an item and never names a page, feature, or product.

Company names are used for identification and educational discussion only. FinBizify is independent
and is not affiliated with, sponsored by, or endorsed by any company referenced.

**No investment framing.** No buy, no sell, no price targets, no judging a company as an investment.
Share price movement is never the subject of an item.

## Setup

1. Repo secret `NEWS_GENERATOR` (mapped to the `ANTHROPIC_API_KEY` env var in the workflows), created inside a dedicated Anthropic Console workspace with a hard
   monthly spend cap. Settings → Secrets and variables → Actions → **Secrets** tab.
2. Settings → Actions → Workflow permissions → **Read and write**.
3. Branch protection on `main` requiring a pull request, so approval is enforced rather than habitual.
4. Run the **Verify secrets** workflow from the Actions tab to confirm the key is wired before relying
   on the schedule.
5. `SEC_USER_AGENT`: the contact line EDGAR requires on every request, a name plus an inbox you check
   (for example `FinBizify news desk support@yourdomain.com`). Nobody issues it; you write it. Set it
   in two places, with no quote marks around the whole line:
   - GitHub repo secret `SEC_USER_AGENT`, for the scheduled workflow.
   - The Claude Code cloud environment (environment menu → Edit → environment variables), for
     backfills run from a session. A new or resumed session picks it up.

   `scripts/archive-source.mjs` reads it and stops if it's missing. No contact address is stored in the
   repo.

## Known gaps

- `data/universe-curated.csv` is hand-maintained and goes stale as companies are acquired or taken
  private. The skill verifies current listing status before drafting and flags stale rows in the PR.
- `data/universe-sp500.csv`, `-sp400.csv`, and `-nasdaq100.csv` are not yet populated. The curated list
  carries the run until they are.
- Cloud sessions can reach www.sec.gov but not company IR sites or web.archive.org, so backfilled items
  are all SEC-sourced and their `wayback_url` is empty.
- Supabase isn't loaded, and neither destination has an automatic sync. Framer loads are run by hand
  from a session.
- `exports/2026-12-10-framer-news.json` predates every item from 12/8 on. Re-run the exporter before
  the next load rather than relying on it.
- `data/universe-curated.csv` still lists Pizza Hut under Yum Brands.
- The EDGAR daily index for the current week isn't published until later, so same-week catch-ups use
  the live 8-K feed on www.sec.gov. data.sec.gov is blocked from cloud sessions.

## Backfill

The week of 2026-08-17 is already in `content/`, written by hand as the design sample and then
converted to the real format. All five items are Tier A: SEC Form 8-K exhibits, archived with SHA-256
and Internet Archive captures, and every figure was verified against the archived text rather than the
live page.

Monday 2026-08-17 produced no items. Two candidates surfaced and both failed the filters: an Alibaba
divestiture (China, excluded) and a chief information officer appointment at a B2B distributor (no
consumer contact). That is a correct outcome, not a gap.

**Sep-Oct 2026.** 33 items from 2026-09-02 to 2026-10-30, written by one agent per week from
`prompts/backlog-week-agent.md` and cross-checked: every figure against its archived source, no
company twice, valid concept slugs. Most of the 9 empty days come from the cap of 2 earnings items per
week. On 2026-12-08 and 12-09 the items gained `terms`, `term_reason` and `figures` after a review of
`exports/2026-12-08-news-preview.csv`, and Rivian 10/2 dropped a number its source never states.

**Nov-Dec 2026.** 24 items from 2026-11-02 to 2026-12-07, from
`prompts/2026-12-08-backlog-nov-dec-agent.md` with the new fields built in, plus a catch-up on
2026-12-10 for 12/8 (Lululemon) and 12/9 (Chewy).

**Edits on 2026-12-10.** The news page got shorter: track labels only, at most 3 figures, and "No
notable company news" on empty days. `voice.md` now bans figure-first openings and keeps concept
paragraphs to 25-50 words. 42 openings were rewritten (plus Gap), and 12 items had their figures
reordered, after review in `exports/2026-12-10-hook-rewrites.md`. `exports/2026-12-10-llms.txt` points
AI tools at finbizify.com and /news.

**12/10 to 12/14.** Costco 12/10 was written by hand from a session and loaded into Framer before it
reached this repo (PR #18). 12/11 and 12/14 have no item.

## Daily items since 2026-12-15

Written by the nightly run, one `news/<date>` pull request each: Dave & Buster's 12/15, Lennar 12/17,
Nike 12/18, Darden 12/21, Carnival 12/22, General Mills 12/23 and Beyond Meat 12/24. 12/16 has no
item. On 2026-12-16 the scan moved filing-first (`scripts/scan-8k.mjs`, PRs #8 and #10), and K, WBD
and ROKU left the universe as delisted or reassigned tickers (PR #12).

