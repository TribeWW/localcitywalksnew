# 0003. Nav search for cities and countries

## Context

> ⚠️ Premise note: The mockup also describes aliases, typo tolerance, and a home field that stays hidden until a hero search scrolls away. Building all of that now would hold the nav search on content you chose to defer, and on a hero search the live home page does not have. This spec ships the search. Those three stay follow ups. The Magic Patterns file could not be opened (access denied), so the written behaviour is the contract until that file is checked. You also skipped the question about search engines. The spec sets the canonical address of a country filter to `/explore`, so those links do not become a second indexed page per country.

Visitors can browse Explore or open a tour they already know. The nav has no search. The bar is the logo, Explore tours, about, contact, and a full screen menu on a phone. Explore can filter by country, but that choice lives only in the page. A link cannot select it. Catalogue cards are one per tour product. A Sanity city holds the canonical tour path (`tourPagePath`). Today each city has one tour page. The spec must not depend on that staying true, or a second product would show the city twice and inflate the country count.

The mockup already sets the two wide nav forms and the phone panel, and it puts search on Explore in the discovery bar rather than in the nav. Typing has to feel immediate. The catalogue snapshot Explore already caches is the source of names. You want empty searches visible as demand, which means the typed text is sent to PostHog and is not kept in our database.

Leaving this undecided would force the build to invent what a row is, how a name matches, and where a country click goes.

## Options considered

### Option 1: One prepared list, filtered in the browser, one row per city

The server builds city and country rows from the full catalogue snapshot and from published Sanity tour paths. The browser filters that list with the four ranks you specified. Cards that share a place name and a country code collapse to one city. The nav and the Explore bar use the same list.

**Pros**:
- Typing does not wait on the network, and the rank rules live in a pure function you can test.
- The country count stays a count of cities even if a city gains a second product.
- No new search vendor, and no new stored documents.

**Cons**:
- The panel can open before the list arrives, so it needs an explicit loading and error state.
- A second tour in a city is not reachable from search. The row always opens the canonical tour page.

### Option 2: One row per catalogue card

Each product in the Explore snapshot is its own result. The link is that card's tour page. The country count is the number of cards.

**Pros**:
- Every product is reachable from search, and the rows match the cards on Explore one for one.
- No merge rule, and no lookup of the Sanity tour path.

**Cons**:
- Two cards for one city show that city twice, and the country count reads high. You corrected this. The second line (`City in France`) cannot tell those rows apart, because search does not show tour titles.

### Option 3: Ask the server on each change

The browser sends the query. The server returns the matches.

**Pros**:
- The full list stays on the server. The browser holds less.
- You can change rank rules without shipping a new client bundle.

**Cons**:
- Every letter waits on a round trip, which fights a panel that should feel immediate.
- You take a new public action that must be cheap and safe under fast typing, for a list that is already small enough to filter locally.

### Option 4: A hosted search index

Send the catalogue to a hosted search product and query that.

**Pros**:
- Typos, aliases, and ranking can come with the product.
- Someone else runs the index.

**Cons**:
- A new vendor and a new sync, for a catalogue you already hold in the Explore snapshot.
- Hosted fuzzy match would return the typos you chose to leave out of this slice.

## Rationale

You already cache the catalogue, and Sanity already stores the canonical tour path. The hard part of this slice is the match rules and an honest city count, not a new index. A pure function over a prepared list keeps those rules testable and keeps typing local. Asking the server on each letter adds latency you do not need at this size. A hosted index would spend a vendor on behaviour (typos, aliases) you explicitly postponed.

One row per card was the simpler map onto Explore, and it is the wrong count the moment a city has two products. Collapsing on simplified place name plus country code keeps Toledo in Spain as one destination, and still keeps a Toledo in another country as a different row. The Sanity path wins when card paths disagree, so the link stays the tour page you already treat as canonical, without pretending a second product can never appear.

You chose no feature flag. The nav change is wide (every default marketing page, plus Explore's bar). Rollback is a revert, not a switch. That is acceptable for a thin slice you want people to use, and it is the cost of that choice.

The 300ms pause before `search_performed` is long enough to skip `p`, `pa`, `par`, and short enough that an empty search still arrives. A longer pause (about half a second) was the runner up. It would drop more partial queries and also drop people who pick a result quickly.
