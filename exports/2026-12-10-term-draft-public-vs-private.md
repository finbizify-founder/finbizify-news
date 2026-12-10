# Term draft: Public vs. private company

Status: approved wording (2026-12-10), **not in Supabase yet**. Stays news-only (`news:public-vs-private`)
until the Scorekeeper track exists in the content engine. When it does, insert this as a
`concept_terms` row under the right Scorekeeper topic, then replace `news:public-vs-private` with the
new id in `content/2026-12-08-lesson-term-candidates.csv` and in every `content/news/` item that uses it
(today: `2026-11-20-utz-brands-intersnack-deal.md`), and re-run the export.

Why it isn't inserted now: `concept_terms.topic_id` is required, and on 2026-12-10 the content engine
had only Operator (1.1-1.5), Rainmaker (2.1-2.3) and Investor (5.1-5.4) topics. No Scorekeeper topic.

Closest existing terms: 1.4 Corporation (mentions selling shares), 5.4 Stock, 5.4 Share.

## Fields (format matches existing concept_terms rows)

| Field | Value |
|---|---|
| term | Public vs. private company |
| slug | public-vs-private |
| class | Scorekeeper (pending) |
| topic_code / content_code | pending Scorekeeper topic |
| ability | Apply Knowledge |
| attribute | 1.A Recognize |
| canonical | true |
| student_action | recognize whether a company is public or private, and what changes when it switches |
| source | Utz Brands Form 8-K exhibit 99.1, filed 2026-11-20 (anchor example only) |
| source_url | https://www.sec.gov/Archives/edgar/data/1739566/000119312526470261/d165801dex991.htm |

**definition**
A public company has shares anyone can buy and sell on a stock exchange, and it has to report its
results to the public on a regular schedule. A private company's shares don't trade on an exchange.
It's owned by a smaller group, like founders, a family or investment firms, and it shares far less
about its numbers.

**why_it_matters**
It decides what you get to see. A public company's sales, profits and big decisions show up in filings
anyone can read. When a company goes private, that window closes, even though its products stay on
the same shelf.

**anchor_angle**
On November 20, 2026, Utz Brands stock stopped trading on the New York Stock Exchange. The chip maker
is now owned 50/50 by Intersnack Group and entities tied to the Rice and Lissette Family. Same chips,
same bags. What changed is who can own a piece of the company, and how much the public gets to see.

Anchor facts checked against `sources/2026-11-20-utz-brands-8k.txt`: "ceased trading on the New York
Stock Exchange", "Owned 50/50 between Intersnack Group and affiliated entities of the Rice and Lissette
Family", dated November 20, 2026.
