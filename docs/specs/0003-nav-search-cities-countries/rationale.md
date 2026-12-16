# 0003. Nav search for cities and countries

## Context

> ⚠️ Premise note: LOC-1559 is the nav search only. The mockup also describes aliases, typo tolerance, a hero search that hides the home field, and a search field in Explore's discovery bar. You cut those from this ticket. Aliases and typos are no longer requested. The hero hand off and Explore's own search are later tickets. Checked against the Magic Patterns file on 15 Dec 2026.

Visitors can browse Explore or open a tour they already know. The nav has no search. The full bar is the logo, Explore tours, about, contact, and a full screen menu on a phone. That bar is mounted by the marketing layout. Checkout uses a logo only bar. The root 404 page sits outside both route groups and paints its own logo only bar.

Explore can filter by country, but that choice lives only in the page until a link carries `?country=`. Catalogue cards are one per tour product. Each card's `citySlug` is built from the place name. Sanity `cityCode` prefers Bókun's city code when that code is longer than two characters, and otherwise uses the place name. The two stored strings often match, and they can differ. Search compares them as stored and does not rebuild either one. A helper elsewhere can rebuild a slug from a display name for old documents. Search must not use that helper. A rebuilt slug can miss the stored city, or join the wrong one.

The mockup sets the two wide nav forms and the phone panel. Typing has to feel immediate. The catalogue snapshot Explore already caches is the source of names. The typed text stays on the device. This ticket does not record searches.

Leaving the row key undecided would force the build to invent how two products in one city collapse, and a name based slug would drift from the slug already stored.

## Options considered

### Option 1: One prepared list, filtered in the browser, one row per stored city slug

The server builds city and country rows from the full catalogue snapshot and from published Sanity cities. The join is the card's stored `citySlug` against the city's stored `cityCode`, ignoring case. The browser filters that list with the four ranks you specified. Search is only in the full nav. Explore uses that same control and hides Browse all walking tours.

**Pros**:
- Typing does not wait on the network, and the rank rules live in a pure function you can test.
- The country count is a count of stored slugs, so a second product does not inflate it.
- The join does not rebuild a slug at search time. When the stored card slug and the stored `cityCode` differ, that city is left out and logged.
- No new search vendor, no new stored documents, and no analytics payload.

**Cons**:
- The panel can open before the list arrives, so it needs an explicit loading and error state. How that fetch is arranged is left as already written.
- A second tour in a city is not reachable from search. The row opens the Sanity tour path for that slug.
- A card with no stored slug never appears, even if Explore can still link it by slugifying a title.

### Option 2: One row per catalogue card

Each product in the Explore snapshot is its own result. The link is that card's tour page. The country count is the number of cards.

**Pros**:
- Every product is reachable from search, and the rows match the cards on Explore one for one.
- No merge rule, and no Sanity lookup.

**Cons**:
- Two cards for one city show that city twice, and the country count reads high. The second line (`City in France`) cannot tell those rows apart, because search does not show tour titles.

### Option 3: Join by slugifying the place name

Collapse cards whose display names slugify to the same string, and find the Sanity city the same way.

**Pros**:
- A card that forgot to store `citySlug` can still match a city.
- One implementation of slug rules serves both the card and the join.

**Cons**:
- The stored `cityCode` and a freshly built slug are not always the same, especially on older cities. Search would miss a real city or attach the wrong tour path.
- You ruled this out. The comparison is stored slug against stored slug.

### Option 4: Ask the server on each change, or use a hosted index

The browser sends the query, or a hosted product holds the list.

**Pros**:
- The full list stays off the device, and a hosted product can add typos and aliases later.
- Rank rules can change without a new client bundle.

**Cons**:
- Every letter waits on a round trip, or you take on a new vendor, for a list you already hold.
- Either path invites the typo and alias behaviour this ticket removed, and it would send the typed text off the device. You chose to keep that text in the browser.

## Rationale

You already cache the catalogue, and Sanity already stores the slug and the tour path. The hard part of this slice is the match rules and a join that does not invent slugs. A pure function over a prepared list keeps the ranks testable and keeps the query on the device. Asking the server on each letter, or paying a hosted index, spends complexity on typos and aliases you removed from the ticket.

One row per card was the simpler map onto Explore, and it is the wrong count the moment a city has two products. The stored `citySlug` is the key you already persist. Comparing it to the stored `cityCode` uses those stored strings, ignoring case. They come from different fields, so they are not always the same string. Rebuilding either string from Toledo or Tromsø would reopen the legacy slug bugs on purpose.

Explore's discovery bar is a different surface. Putting search there as well would make this ticket two products. The full nav already covers Explore. Hiding Browse all walking tours is the only Explore specific bit, and the marketing pathname check can do that next to the home field check.

You chose no feature flag. The nav change covers every marketing page. Rollback is a revert, not a switch. That is the cost of shipping the thin path for people to use.
