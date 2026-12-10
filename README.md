# finbizify-news

An editorial pipeline that runs Claude Code inside GitHub Actions. Short, sourced news items about
consumer-facing events at large public companies, each tied to one business concept.

This is a FinBizify experiment. FinBizify teaches teenagers how real companies and real money work,
in 15-minute lessons built on companies they already know ([finbizify.com](https://finbizify.com), free
lessons at [learn.finbizify.com](https://learn.finbizify.com)). The items here are meant for
`news.finbizify.com`, which isn't live yet, and for the app later.

## Where it stands (December 2026)

- 44 items in `content/news/`: 11 from August (the pre-v2 design sample) and 33 from the Sep-Oct
  backfill, 2026-09-02 through 2026-10-30, one per weekday with 9 empty days.
- The published archive starts in September. The August items stay in the repo as history and are
  left out of the Supabase and Framer loads.
- The 33 Sep-Oct items carry lesson-term links and checked figures (see "The content unit").
- The Nov-Dec backfill (2026-11-02 through 2026-12-07) is briefed and waiting on the `SEC_USER_AGENT`
  setup below.
- The daily schedule is still paused. GitHub's cron fired hours off its configured time, which
  collided with manual runs and burned credit on drafts nobody reviewed. Runs are manual until that's
  sorted.
- No site yet. Items will publish to a `/news` section on finbizify.com (Framer) and to a Supabase
  table the app can read.

Design decisions live in an internal vault. The rules that matter are repeated below.

## The content unit

Three parts. The third is the reason the page exists.

1. **What happened.** Two or three short sentences, opening on a hook figure, every figure traceable
   to one source.
2. **The concept.** The business idea the event is an instance of, tagged from `content/concepts.md`.
3. **Why it matters.** One line that ties the first two together: something to notice or ask.

A two-sentence company summary is the most commoditized text on the internet. The concept line is the
original work.

Since 2026-12-08 each item's frontmatter also carries:

- **`terms`**: 1-3 links to terms FinBizify has already written in its lessons, the first one
  primary. The allowed list is `content/2026-12-08-lesson-term-candidates.csv`: 66 lesson terms with
  their Supabase IDs, plus 13 news-only terms (the twelve concepts and `share-buyback`) with IDs like
  `news:share-buyback` until they land in a lesson. Terms are links only; they never change the prose.
- **`term_reason`**: one sentence on why the primary term fits.
- **`figures`**: every number in the hook, headline and "what happened", each with the exact span of
  the archived source it came from. A number that can't be quoted from the source is cut.

## Where the content goes

The repo is the source of truth. Everything flows one way out of it:

```
content/news/*.md  (reviewed and merged here)
   ├─> Supabase news tables   (finbizify-content-engine; the app reads these)
   └─> Framer CMS "News"      (finbizify.com/news)
```

Corrections happen here and flow out. Nobody edits the copies in Supabase or Framer.

`scripts/export-news-csv.mjs` flattens the items into one CSV shaped like those destinations, and
checks every figure's quote against its archived source. It's the review view now and the base of the
sync later:

```
node scripts/export-news-csv.mjs exports/<date>-news-preview.csv --from 2026-09-01
```

## How it runs

`news-desk.yml` invokes Claude Code, which loads the `finbizify-news-desk` skill, drafts the day's
items, archives each source, and opens a pull request. A human merges. Nothing publishes without that
merge.

The workflow was built to fire at 7:13am PT on weekdays. That trigger is commented out since
2026-09-02 (see the note in the workflow file); every run is started by hand for now.

| Day | Run type |
|---|---|
| Mon | Work the 14-day tail. Thin by design; one item or none is correct |
| Tue-Thu | Fresh events, 2-3 items |
| Fri | Synthesis of the week. No new items |

Trigger a run by hand from the Actions tab (`workflow_dispatch`), with a mode override for testing.

## Layout

```
.claude/skills/finbizify-news-desk/   the editorial rules; the agent reads these
content/concepts.md                   the twelve concept tags
content/2026-12-08-lesson-term-candidates.csv   terms an item may link to
content/news/                         one markdown file per item
content/weeks/                        Friday synthesis, one per week
sources/                              archived source text; evidence only, excluded from the build
data/                                 company universe
prompts/                              briefs for backfill agents (Sep-Oct, Nov-Dec)
exports/                              review CSVs and tag proposals; never rendered
scripts/archive-source.mjs            fetch, extract, hash, request a Wayback capture
scripts/export-news-csv.mjs           flatten items to CSV and check every figure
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
- No site yet. Rendering is Phase 3.
- Cloud sessions can reach www.sec.gov but not company IR sites or web.archive.org, so backfilled items
  are all SEC-sourced and their `wayback_url` is empty.
- The Supabase tables, the Framer collections and the sync step are designed but not built yet.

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

**Nov-Dec 2026.** 2026-11-02 through 2026-12-07, briefed in `prompts/2026-12-08-backlog-nov-dec-agent.md`
with the new fields built in. It runs once a session has `SEC_USER_AGENT`.

