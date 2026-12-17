# Sourcing and archiving

## One source per item

Exactly one. No stacking links behind a claim. Every figure in the item comes from that one document.

This is deliberate: it makes review a single Ctrl+F against a single page rather than a
reconciliation across several.

## Tier A — SEC EDGAR

**Where an SEC filing exists, cite EDGAR rather than the company's own page.**

An 8-K exhibit 99.1 *is* the company's press release as filed, so EDGAR gives you the same text plus a
permanent, timestamped, government-hosted URL that will not be revised or removed.

Resolution procedure (www.sec.gov only; `data.sec.gov` is blocked from cloud sessions, so never use the
submissions API):

1. Run `node scripts/scan-8k.mjs`. It reads the daily filing indexes, keeps universe companies, reads
   each filing's index page for item numbers, and prints the filing's EX-99.1 URL. For most items this
   is the whole resolution step.
2. For a company the scan did not list, or a filing older than the scan window, use the company's
   atom feed: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=<ticker or CIK>&type=8-K&count=10&output=atom`
   (count must be 10, 20, 30, 40, 50, 60, 70, 80, 90, 100 or 500). Open the filing's `-index.htm`
   page from the feed entry.
3. The `-index.htm` page lists the items ("Item 2.02: ...") and the documents. The press release is
   usually `EX-99.1`. When a filing has no exhibit (for example Item 1.01 or 5.02 alone), the
   primary 8-K document is the source.
4. Cite the exhibit URL, not the index page.
5. Every request sends `SEC_USER_AGENT` from the environment (`curl -A "$SEC_USER_AGENT"`). EDGAR
   returns 403 for a generic user agent. Never type or write a contact address. If SEC refuses with a
   block page, that source is out for the night; never rotate user agents.

Which Tier 1 events actually have filings: mergers and acquisitions, leadership changes, bankruptcies,
dividends, buybacks, and material agreements. These are 8-K reportable.

## Tier B — company investor relations

**Most Tier 1 events are not 8-K reportable.** Product launches, price changes, store openings and
closings, recalls, and ordinary hiring have no filing. For these, the company's own newsroom or
investor-relations release is the source.

This is why the two tiers exist. Elevating one-time events and requiring SEC sourcing pull against
each other, and Tier B is the resolution. Do not drop a good Tier 1 story because no filing exists.

## Never the source

A news outlet is never the source, in either tier. Wire services and aggregators may be used to
*discover* a story. They are never cited, and no figure comes from them.

Concretely: if a figure appears in press coverage and you cannot find it in the company's own filing
or release, **the figure does not go in the item.** Rewrite the item without it or drop the item.

## Archiving

Run `scripts/archive-source.mjs <url> <output-basename>` for each item.

It fetches the URL, extracts text, writes `sources/<basename>.txt`, computes a SHA-256, and requests
an Internet Archive capture. It prints a JSON object with the values for the frontmatter.

Fill these fields from its output:

```yaml
source_archived: sources/2026-08-18-home-depot-8k.txt
source_fetched_at: 2026-08-18T14:12:00Z
source_http_status: 200
source_sha256: 3f2a...
wayback_url: https://web.archive.org/web/2026...
```

**A failed fetch is blocking.** No archive, no item. **A failed Wayback capture is non-blocking:**
leave `wayback_url` empty, keep the local archive, and note it in the run summary.

## The archive is evidence, never content

`sources/` is excluded from the site build. Never render archived text, never copy it into
`content/`, and never quote at length from it. Republishing a company's full press release is a
copyright problem that citation-and-summary otherwise avoids completely.

Two to three sentences of original summary with a link is fine. A reproduced release is not.

## Self-check against the archive

At step 7 of the pipeline, verify each drafted item against its **archived file**, not against the
live URL. The archive is what you actually read. A page that changed between your fetch and your
self-check would otherwise pass silently.
