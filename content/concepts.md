# Concepts

Every news item carries exactly one concept tag. Use the slug in frontmatter. **Do not invent a
concept that is not on this list.**

The list is every term in `content/2026-12-08-lesson-term-candidates.csv` with a `topic_status` of
`published` or `news-only`. Terms marked `locked` are left out: they can't be a `concept` until their
topic is published. When the CSV changes, change this table to match. `node scripts/export-news-csv.mjs
<out.csv> --strict` fails if the two disagree, or if an item uses a slug or name that isn't here.

## Choosing one

- **Read the whole table before rejecting a story for lack of a concept.** If nothing fits, skip the
  story and name the missing concept in the run summary. That's how the list grows.
- **Being on this list doesn't pass the teachability gate** in
  `.claude/skills/finbizify-news-desk/references/voice.md`. The concept still has to be explainable
  to a reader who has never seen a financial statement, and the source still has to support it.
- **Pick the most specific slug the source supports.** `revenue`, `profit`, `cost` and `price` fit
  almost any story, so use them only when nothing narrower does.
- **Treat "Fits" as a hint.** Other event types can still work.
- Write the name from this table after `**Concept:**` in the item. Lowercase is fine.

Some slugs sit close together. Use this to choose, and treat each group as one concept when a rule
says not to repeat a concept within a week:

| Close slugs | How to choose |
|---|---|
| `market-share`, `competition-and-market-share` | Default to `market-share`. Use the other when the story is about the rivals |
| `dividends-and-buybacks`, `dividend`, `share-buyback` | The single one when the story has only that one; the pair when it has both |
| `gross-margin`, `profit-margin` | `gross-margin` when only the cost of the goods is counted; `profit-margin` when all costs are |
| `revenue-vs-profit`, `revenue`, `profit` | `revenue-vs-profit` when the two moved differently |
| `pricing-power`, `price-taker-vs-price-maker`, `price` | `pricing-power` when a company raised prices and the source shows what customers did |
| `inventory`, `stockout-and-overstock` | `stockout-and-overstock` when the source says there was too much or too little |
| `buying-vs-building-growth`, `vertical-integration`, `make-vs-buy` | `vertical-integration` when the company buys a step of its own supply chain; `make-vs-buy` when it picks a supplier or stops using one |
| `supply-chain`, `supply-chain-disruption`, `logistics` | `supply-chain-disruption` when a link stopped; `logistics` when it's about moving or storing goods |
| `merchant-fees`, `interchange` | Default to `merchant-fees`, which needs less explaining |

## The list

The first 12 rows are the original concepts, unchanged. "CSV term" is the topic code and `term_id`.
The CSV has two `inventory` rows, and this table uses the lesson one.

| Slug | Name | What it covers | CSV term | Fits |
|---|---|---|---|---|
| `comparable-sales` | Comparable sales | Same-store sales. Counting only locations open at least a year, so the existing business can be seen on its own | news `news:comparable-sales` | earnings |
| `traffic-vs-ticket` | Traffic vs. ticket | Sales are how many people came in times how much each spent. Which one moved | news `news:traffic-vs-ticket` | earnings |
| `gross-margin` | Gross margin | What is left from a sale after the cost of the thing sold | news `news:gross-margin` | earnings |
| `segment-mix` | Segment mix | A large company is several businesses reported together, moving at different speeds | news `news:segment-mix` | earnings, deal, spinoff or sale of a business |
| `pricing-power` | Pricing power | Whether a company can raise prices without losing customers | news `news:pricing-power` | price or fee change, earnings |
| `market-share` | Market share | One company's slice of everything sold in its category | news `news:market-share` | earnings, deal, product launch |
| `fixed-vs-variable-cost` | Fixed vs. variable cost | Costs that stay the same regardless of volume, against costs that scale with it | news `news:fixed-vs-variable-cost` | store closing, layoffs, earnings |
| `inventory` | Inventory | Goods bought or made and not yet sold, and what happens when there is too much or too little | 1.5 `7d270630-c41f-43b6-a8fa-7cf3ca288815` | earnings, product launch |
| `discretionary-vs-staple` | Discretionary vs. staple spending | Purchases that happen on a schedule against purchases that can wait | news `news:discretionary-vs-staple` | earnings |
| `buying-vs-building-growth` | Buying growth vs. building it | Growing by selling more through the existing business, or by purchasing another one | news `news:buying-vs-building-growth` | deal, store opening |
| `dividends-and-buybacks` | Dividends and buybacks | Two ways a company returns money to shareholders | news `news:dividends-and-buybacks` | dividend, buyback |
| `one-time-vs-ongoing` | One-time items vs. ongoing business | Separating money from running the business from money from a separate event | news `news:one-time-vs-ongoing` | lawsuit or settlement, sale of a business, layoffs, earnings |
| `share-buyback` | Share buyback | A company uses its own cash to buy back some of its shares from investors, so each remaining share is a bigger slice of the company | news `news:share-buyback` | buyback |
| `leadership-change` | Leadership change | A company replaces or adds a top leader, such as its chief executive, which can change who decides what the company does next | news `news:leadership-change` | leadership change |
| `public-vs-private` | Public vs. private company | A public company has shares anyone can buy and sell on a stock exchange, and it has to report its results to the public on a regular schedule. A private company's shares don't trade on an exchange; it's owned by a smaller group and shares far less about its numbers | news `news:public-vs-private` | IPO, deal that takes a company private |
| `cost` | Cost | What a business spends to make and deliver its product | 1.1 `cf471bfd-e192-4845-b105-c4c8425bc9f7` | layoffs, store closing, earnings |
| `value` | Value | The most a customer would be willing to pay | 1.1 `1ef60c52-dbd8-434f-95bd-412b584b0c3a` | product launch, price or fee change |
| `price` | Price | The number the business charges, between the cost floor and the value ceiling | 1.1 `971424f5-ccbb-41ef-9f17-e0b79b02d585` | price or fee change |
| `revenue` | Revenue | Total money in from sales before costs: price times how many sold | 1.1 `e491dbdb-204f-42e7-bba5-af69e2619db8` | earnings |
| `profit` | Profit | Revenue minus all costs | 1.1 `67a319c2-3ca6-4000-aeb6-30909d3968fa` | earnings |
| `revenue-vs-profit` | Revenue vs. profit | Revenue is money in; profit is money kept | 1.1 `7273d785-62d3-4a5c-b0b7-6e2d569a33ba` | earnings |
| `profit-margin` | Profit margin | Profit divided by revenue: the cents of each sales dollar kept | 1.1 `b8515527-9973-4831-8253-b0f3314bca31` | earnings |
| `customer-vs-consumer` | Customer vs. consumer | The customer pays; the consumer uses | 1.1 `98d3b1ed-fde3-4dee-81da-b7e6a635cc94` | product launch, deal, earnings |
| `trade-off` | Trade-off | What you give up when you pick one option over another | 1.2 `e52c669d-32ae-41bc-8e3d-251b847d2e25` | store closing, deal, product launch |
| `opportunity-cost` | Opportunity cost | The value of the best option you passed up | 1.2 `f1c5113c-c79c-4138-9c20-4f427fef2c35` | store closing, sale of a business, deal |
| `incentives` | Incentives | Anything that changes what a person or business is rewarded for | 1.2 `ff39df63-b21b-4e46-ba5e-7299e184de4d` | price or fee change, loyalty program change, product launch |
| `demand` | Demand | How much buyers want at a given price | 1.2 `4fa06f6d-7652-4574-936b-29d8ecdb9492` | earnings, price or fee change, product launch |
| `supply` | Supply | How much sellers will provide at a given price | 1.2 `be157a8a-418c-412d-8e12-829f281213b2` | supply disruption, earnings |
| `substitutes` | Substitutes | Another option a buyer can switch to | 1.2 `aa4498eb-d44c-49c0-bdb9-18beae1e4e56` | price or fee change, product launch |
| `competition-and-market-share` | Competition and market share | Market share is one business's slice of a market's sales | 1.2 `fc0b8cc4-013e-46d1-b941-f67dc73c47fc` | deal, earnings |
| `commodity-vs-differentiated-products` | Commodity vs. differentiated products | Interchangeable products sort on price; differentiated ones stand apart | 1.2 `ce4be994-e234-4cd5-94fd-2b7a8db8827a` | product launch, earnings |
| `price-taker-vs-price-maker` | Price taker vs. price maker | Whether a business has to accept the market price or can set its own | 1.2 `6d9aad49-2516-4c28-bb37-de99649215b4` | price or fee change, earnings |
| `price-war` | Price war | Competitors keep cutting price and rivals keep matching | 1.2 `466dc5c8-58f7-4ffa-b52d-682e0645a97a` | price or fee change |
| `competitive-advantage` | Competitive advantage | Whatever lets a business stay ahead of rivals over time | 1.2 `2c78f734-52a2-479c-b3a9-7d2d720e61ec` | deal, product launch |
| `barrier-to-entry` | Barrier to entry | Anything that makes it hard for a new competitor to break in | 1.2 `fae1312a-2b6b-4b3a-9f93-fb6be361c64e` | product launch, deal |
| `economies-of-scale` | Economies of scale | Cost per unit falls as a business gets bigger | 1.2 `936667a3-d44c-4891-8484-4b95c9e281cd` | deal, store opening, earnings |
| `switching-costs` | Switching costs | What a customer would lose or redo by leaving for a competitor | 1.2 `c8d2a038-b328-486f-ab24-16c831a8eac5` | price or fee change, product launch |
| `network-effects` | Network effects | A product gets more valuable to each user as more people use it | 1.2 `e9c516f7-e4bc-4a9f-9dbb-aa398fa4db9d` | earnings, product launch, deal |
| `capital` | Capital | The things a business uses to produce its products and services | 1.3 `80353384-b0d5-48cb-bb1a-39245a29acee` | store opening, plant or equipment spending |
| `reinvestment` | Reinvestment | Profit that goes back into the business instead of out to owners | 1.3 `e6767cc4-a652-4760-ba2e-481e217ed4a1` | store opening, plant or equipment spending, earnings |
| `risk-of-a-new-product` | Risk of a new product | Launching spends scarce money, physical resources and people | 1.3 `957d7c42-35df-4c54-97ce-c3ad6f949d87` | product launch |
| `why-a-funded-launch-still-fails` | Why a funded launch still fails | Money does not substitute for demand | 1.3 `74905191-a296-4d73-aa10-37056b79dbcd` | product discontinued, store closing, bankruptcy |
| `announcement-risk` | Announcement risk | A correct decision can still cost customers if the announcement is wrong | 1.3 `1a333f9d-a86f-4112-b42c-88086d1c10bd` | price or fee change, policy change |
| `corporation` | Corporation | A separate legal entity owned by shareholders and answering to a board | 1.4 `01ba872a-d51a-4ce1-b2e9-ce42c3233b79` | IPO, spinoff, leadership change |
| `functional-department` | Functional department | A team inside a bigger company that owns one kind of work | 1.4 `cdebd176-cf9d-41f6-917b-431c6aee68f1` | layoffs, hiring, leadership change |
| `wages-tied-to-productivity` | Wages tied to productivity | A role tends to be paid by the value its work produces | 1.4 `1d8bcf95-1567-453f-8dab-99c7de4af80c` | hiring, layoffs, pay change |
| `organizational-incentives` | Organizational incentives | How a role is measured shapes what the person in it pays attention to | 1.4 `f7513360-d0cd-4e7b-8af3-ec667f76c54c` | leadership change, reorganization |
| `core-competency` | Core competency | The thing a business is genuinely better at than competitors | 1.5 `1461f699-9418-4264-8057-586940d7423d` | sale of a business, deal, store closing |
| `production-methods` | Production methods | The range from mass production to artisan production | 1.5 `137e41d5-da40-4fa7-aa94-1985eaacdd15` | plant opening or closing, product launch |
| `quality-control` | Quality control | The checks that catch units below standard before a customer sees them | 1.5 `5ccbdc2e-f8e3-4d04-a544-50d085aca8df` | recall |
| `supply-chain` | Supply chain | Every business involved in getting a product from raw material to a customer | 1.5 `048b18f3-b0bf-412c-a589-5ba5428ce38d` | supply disruption, plant opening or closing, earnings |
| `supply-shifters` | Supply shifters | Input costs, technology and number of suppliers change supply apart from price | 1.5 `b7e1138f-1684-435d-b0b9-ef7196b86ba6` | input cost change, earnings |
| `supply-chain-disruption` | Supply chain disruption | One link stops working and the whole chain stops with it | 1.5 `4419edd2-8229-4945-9030-f57a29f29162` | supply disruption, recall |
| `make-vs-buy` | Make vs. buy | Produce a piece in-house or buy it from a supplier | 1.5 `78e2cbc0-90d8-4b95-8cfd-27e00badee6d` | supplier contract, plant opening or closing |
| `vertical-integration` | Vertical integration | Owning a step of the supply chain instead of buying from it | 1.5 `90880e27-d8c8-47ad-ab92-78fc2f7c5be7` | deal |
| `supplier-power` | Supplier power | How much leverage a supplier has over the business buying from it | 1.5 `4c17c06b-8e0e-443c-ab46-b86eb9e75e69` | supplier contract, input cost change, earnings |
| `service-supply-chain` | Service supply chain | The real inputs behind something with no physical product | 1.5 `38fab827-f325-407c-b8c8-90068ce9b833` | supplier contract, earnings |
| `capacity` | Capacity | What a service has to sell in a period; unsold capacity can't be stored | 1.5 `31e29b30-5fa5-43ee-b72d-5f8b926208a9` | store opening, earnings |
| `logistics` | Logistics | The part of a supply chain that moves and stores goods | 1.5 `3d172790-8961-4cd7-afba-81a98f134780` | warehouse or delivery change, earnings |
| `lead-time` | Lead time | How long from placing an order to having goods to sell | 1.5 `fb7cfa34-a0d8-4657-b8cf-07632afc971c` | supply disruption, product launch |
| `stockout-and-overstock` | Stockout and overstock | The two ways inventory goes wrong | 1.5 `ae288f61-d417-47a9-8fd1-f42cd746c4f2` | earnings, product launch |
| `net-interest-margin` | Net interest margin | The gap between interest a bank earns on loans and pays on deposits | 5.2 `24875b89-dd8c-41ef-b8b2-ef47c6fccce4` | bank earnings |
| `fee-income` | Fee income | Money a bank makes from fees instead of lending | 5.2 `cfb980a5-71bb-430d-aa1f-b0f44a116f1b` | bank earnings, fee change |
| `merchant-fees` | Merchant fees | What a business pays every time it accepts a card | 5.3 `8c421e42-d8fd-44f0-b12d-2fc6d2718d1a` | fee change, lawsuit or settlement |
| `interchange` | Interchange | The core piece of a merchant fee, split between banks | 5.3 `53285a2f-810a-441e-845c-93e6b3377ba0` | fee change, lawsuit or settlement |
| `card-rewards` | Card rewards | Cash back or points, paid for largely by merchant fees | 5.3 `6d4e5675-7475-414c-ad1a-e0da64b13c7b` | product launch, fee change |
| `risk-based-pricing` | Risk-based pricing | Different borrowers pay different rates for the same product | 5.3 `5a7cf73a-47ab-47b0-944b-ed0df8251960` | fee or rate change, product launch |
| `delinquency` | Delinquency | The stage after a borrower misses a payment | 5.3 `601fa457-101a-4d56-8212-7f52d70aaea7` | bank or lender earnings |
| `dividend` | Dividend | Cash a company pays its shareholders, usually per share each quarter | 5.4 `99c92ab2-6d41-4238-b387-2e6e746f3fc6` | dividend |
