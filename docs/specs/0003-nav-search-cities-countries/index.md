# 0003. Nav search for cities and countries

**Date**: 2026-12-15
**Status**: In Progress

## Summary

You can open search from the full site nav and find a city or a country by its official name. Explore uses that same nav search. It does not get a second search in the discovery bar. A city opens that city's tour page. A country opens Explore with that country selected. The typed text stays in the browser. Aliases, typo fixes, the homepage hero search, and Explore's own search bar wait.

## Requirements

**User stories**:
- As a visitor on a page with the full nav, I want to search city and country names so I can open the right catalogue page.
- As a visitor on Explore, I want that same nav search, with Browse all walking tours hidden, because I am already on the catalogue.
- As a visitor who finds nothing, I want a clear empty state and a way to request a custom tour.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):
- **AC-1**: At 1024px and up, on every marketing page except the home page (tour, about, contact, and Explore), Explore tours is a button with a search icon and the label Explore tours. The label does not change. Clicking it opens a 360px panel 8px below the nav actions, aligned to their right edge. The field is focused. Escape closes the panel and returns focus to that button. A click outside closes the panel and does not move focus.
- **AC-2**: At 1024px and up, the home nav keeps a 400px slot in the centre. This slice shows the search field in that slot as soon as the page loads. Explore tours stays a separate link. A click on the field, typing, or Down opens the panel. Escape closes the panel and leaves focus in the field. Focus that returns because the custom tour form closed does not open the panel. After that, a click on the field, typing, or Down opens it again. The slot stays in the layout so a later hide does not shift the bar. There is no hero search in this slice. Under 1024px the home page uses the same search icon and full screen panel as AC-3.
- **AC-3**: Under 1024px, on pages that have nav search, a 48px round search icon sits beside the menu button. It opens a full screen search: a header reading Search, a close control, and a focused field with a 2px dark border. The page behind does not scroll. Escape or the close control closes it and returns focus to the search icon. If the window grows to 1024px while it is open, it closes.
- **AC-4**: Explore uses the same nav search as tour, about, and contact. The discovery bar does not gain a search field. Browse all walking tours is hidden in the search panel on Explore, on a wide screen and on a phone. On every other page that shows the panel, Browse all walking tours links to `/explore` (a full width row under a border on a wide panel, a full width button fixed to the bottom on a phone).
- **AC-5**: The `(checkout)` layout uses the minimal navbar: logo only, no search. The root `app/not-found.tsx` sits outside `(marketing)` and `(checkout)`. It renders its own minimal navbar (logo only, no search). It does not use the marketing layout. A missing tour page inside `(marketing)` uses the marketing layout, so the full nav and search are present there.
- **AC-6**: With an empty field, the panel shows the label Explore destinations and up to five city rows, in home spotlight order. A spotlight product id matches a catalogue card id, then that card's slug row. Ids that are not in the snapshot are skipped. A slug already taken is skipped. The first row is highlighted. If the spotlight cannot be loaded, the suggestion list is empty and typing still works. A failed spotlight read is not the error state in AC-11. A later list (LOC-1561) is out of this slice.
- **AC-7**: A row matches on the official name only. Before compare, the query and the name are simplified the same way: case is ignored, accents are ignored, umlauts match both the plain letter and the letter plus e (`goerlitz` and `gorlitz` find Görlitz), `ß` becomes `ss`, punctuation becomes spaces, and hidden characters are removed. Ranks, strongest first: (1) the whole simplified name equals the query, (2) the name starts with the query, (3) a later word starts with the query, (4) the name contains the query, and only when the simplified query has at least 3 characters. A row keeps its best rank. Sort by rank, then countries before cities, then the display name A to Z, then the country label, then the slug. At most 8 rows. Tour titles, aliases, region names, and typos do not match. `seville` does not find Sevilla. `bordaux` shows the empty state.
- **AC-8**: One city row per stored `citySlug`. A card with no place name (`cityName`) is skipped, even when a slug was built from the tour title. The Sanity join compares that stored slug to the stored `cityCode`, ignoring case. It never builds a slug from a display name. Slugs that match no city are logged when the list is built. When several cards share a slug, the first card in snapshot order that has a place name and a real country wins (a non empty country code, and a label other than `Unknown`). If none qualify, that slug is left out. The name shown is that place name (Toledo). The tour title stays off the row. The second line is `City in {country}`, using the same country label rule as Explore's country list (the first real label for that code). The link is that city's published `tourPagePath` only when the path is a local `/tours/{city}/{segment}` with both segments present, the product id in the segment is in the catalogue snapshot, and that product's stored `citySlug` and country match this row. Another product in the same city is a valid link. The city is left out, and not counted, when the path is missing, is not that shape, points at a product that is not in the snapshot, or points at a product from another city or country. A country row's second line is `1 city` or `{n} cities`, where n is the number of distinct surviving slugs in that country. Its link is `/explore?country=XX`. The country name and code on a row come from the catalogue. Sanity supplies the tour link only.
- **AC-9**: When the query matches nothing, the panel shows `No matches found`, then `Try searching for another city or country.`, then `Still can't find your destination?` with `Request a custom tour`. Search mounts its own copy of the custom tour form outside the panel, with no city filled in and its own title id, `nav-search-tour-title`. The home banner keeps `custom-tour-title`. That control opens the form and closes the search panel. Closing the form returns focus to the Explore tours button, the phone search icon, or the home field, whichever opened the panel, and leaves the panel closed. On the home field, a later click, typing, or Down opens it again.
- **AC-10**: Bold the stretch of the display name that set the rank, mapped back onto that name so `ß` bolds as one character. When the match exists only because an umlaut was expanded (`muenchen` for München) and the letters do not line up, nothing is bold.
- **AC-11**: The search control stays visible while the list is loading. Opening the panel shows `Loading destinations.` The page does not wait on this list before it paints. One fetch serves the whole visit, including a move between the home nav and another page. A failure clears that fetch so the next open tries again. Text already typed is kept and filtered once the list arrives. The error line `Destinations could not be loaded.` shows when the catalogue snapshot cannot be built, when the Sanity city read fails, or when no city survives the join. That is not the no matches state. Browse all walking tours still works where that control is shown. The rest of the nav still works.
- **AC-12**: Up and Down move the highlight through destination rows only, and stop at the ends. The highlight returns to the first row whenever the visible list changes. Enter activates the highlighted row. Enter does nothing while the list is loading, on the error state, or when nothing matches. There is no clear button and no submit button. Every close, and every chosen row, clears the text and closes the panel before navigation, including when the link is the current page. If the list does not fit under the field, the panel opens above the field when there is more room there. Otherwise the list scrolls inside the panel, and the Browse all row stays fixed at the bottom of the wide panel on pages that show it.
- **AC-13**: The field placeholder is `Search for a city or country`. The accessible name is `Search cities and countries`. The field is a combobox that controls a list of options. The active row is exposed to assistive tech. Browse all sits outside that list. A polite live region announces loading, the error, and how many results there are. The trigger exposes whether the panel is open, and activating it while open closes the panel.
- **AC-14**: The Explore client reads `country` from the address after the page has loaded, so the hourly cache stays. One two letter code, in any letter case, selects that country and replaces any current selection. `FR` and `fr` both select France. An unknown code, or anything that is not one code, leaves the filter empty and does not redirect. If the parameter changes while you are already on Explore, the filter updates. Any change in the existing country picker removes `?country=` from the address without a reload. Applying the country from the address does not record the existing Explore filter event. The canonical address stays `/explore` with no query. The query stays in the address bar for people and for shared links until the picker clears it.
- **AC-15**: A query that simplifies to nothing shows the suggestion list again.
- **AC-16**: Search works with no account. The prepared list is public catalogue data. The typed text never leaves the browser. This slice sends no `search_performed` and no `search_browse_all`.

## Decision

**Chosen option**: Option 1: One prepared list, filtered in the browser, one row per stored city slug

Prepare one city and country list from the catalogue you already cache and from published Sanity cities, joined on the stored slug. The browser filters that list as you type. Search lives only in the full nav. Explore uses that nav search and hides Browse all walking tours.

## Feature design

Pictures: [Magic Patterns](https://www.magicpatterns.com/c/1xkyamcfuwqzjaef88uhng). Checked against the Magic Patterns file on 15 Dec 2026. The behaviour in this spec is the contract. Spacing named here (360px panel, 400px home field, 48px icon, 32px type tile, 2px phone field border) comes from the notes you gave. Colours reuse the nav tokens already in `Navbar` (brand dark, pearl gray, border).

The marketing layout is the only layout that mounts the full nav. A pathname check there distinguishes two pages from the rest: the homepage (hero, sticky, 400px field) and Explore (same icon form, Browse all hidden). Every other marketing page uses the icon form and shows Browse all.

**Data model sketch**:

Nothing new is stored. No aliases field. No new documents. The list is computed from the full Explore catalogue snapshot (not one page) and from published Sanity cities (drafts excluded).

City row (one per stored `citySlug`):

| Field | Required | What it holds |
|---|---|---|
| kind | yes | `city` |
| citySlug | yes | The slug already on the catalogue card. Compared to Sanity `cityCode` with case ignored |
| name | yes | Place name from the first qualifying card in snapshot order |
| countryName | yes | Country label from the Explore country list rule for that code |
| countryCode | yes | ISO2 from the catalogue, stored uppercase |
| href | yes | Published Sanity `tourPagePath` where `cityCode` matches `citySlug` ignoring case, and the product in that path belongs to this slug and country |

Country row (one per country that still has at least one city):

| Field | Required | What it holds |
|---|---|---|
| kind | yes | `country` |
| name | yes | Country name |
| countryCode | yes | ISO2, uppercase |
| cityCount | yes | How many distinct `citySlug` values use that code |
| href | yes | `/explore?country=XX` |

The join is stored slug against stored slug, ignoring case. The card slug comes from the place name. `cityCode` may come from Bókun's city code, so the two strings can differ. Do not run a slug function on the place name to find the Sanity city. Do not use the legacy name to slug helpers for this lookup. Log every slug that matches no published city, and leave that slug out.

Suggestions are not a third store. They are the first five city rows reached by walking `getHomeSpotlightProductIds` in editorial order (production uses the published `homeSpotlight` document, preview and local use the existing test ids), matching each product id to a catalogue card id, then to that slug row. A spotlight product whose city was left out is skipped. Duplicates of a slug already taken are skipped.

**State transitions**:

Closed, then open. Open is one of: loading, suggestions (empty field), results, no matches, or error. Typing replaces suggestions with results or the empty state. Deleting the text returns to suggestions. There is no clear button. Every close, and every chosen row, clears the text and closes the panel before navigation. On a wide icon nav, Escape returns to closed and restores focus to the Explore tours button. A click outside that panel returns to closed and leaves focus where it is. On the wide home field, Escape closes the panel and leaves focus in the field. A click, typing, or Down opens it again. Focus restored by closing the custom tour form leaves the panel closed. On a phone, Escape or the close control closes it and returns focus to the search icon. A phone panel also closes when the window reaches 1024px. Enter does nothing while loading, on error, or when nothing matches. Choosing a city goes to `href`. Choosing a country goes to `/explore?country=XX`. The Explore client applies that parameter after load, and again if it changes during the visit. A change in the existing picker removes the parameter.

**API surface**:

| Surface | Kind | Key inputs | Key outputs | Who | Key errors |
|---|---|---|---|---|---|
| `getSearchIndex` | server action, one shared fetch for the visit | none | city rows, country rows, suggestion slugs, or a failure | public | snapshot failed, Sanity read failed, or no city survived |
| `matchDestinations` | pure function | the list, the raw query | up to 8 rows, best rank, bold ranges | public | none (bad input yields an empty match) |
| Explore client | read `country` from the address after load | `country` query, optional | selected country, updated if the query changes while the page is open, canonical `/explore` | public | unknown code leaves the filter empty |
| Existing country picker | client update | any picker change while `?country=` is set | address becomes `/explore` with the query removed, no reload | public | none |

The action stays thin. The list builder and the matcher live in plain modules beside it. A failed fetch is cleared so the next open tries again. The minimal nav does not fetch the list. The root 404 page does not fetch it. This slice does not add a search control to the Explore discovery bar. The picker still filters the catalogue as it does today, and it also drops `?country=` when the visitor changes that filter. Applying the country from the address does not record the existing filter event.

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Suggestions | Label `Explore destinations` | This spec |
| Suggestions | Up to five city rows, editorial order | `getHomeSpotlightProductIds`, matched to catalogue card `id`, then the slug row |
| City row | Place name | First qualifying catalogue card in snapshot order |
| City row | `City in {country}` | Explore country list rule: first real label for that code |
| City row | Row key | Stored catalogue `citySlug`, matched to `cityCode` ignoring case |
| City row | Tour page href | Published Sanity `tourPagePath` for that match. Absent unless the path is `/tours/{city}/{segment}`, the product id is in the snapshot, and that product's slug and country match the row |
| Country row | Name | Same Explore country list rule |
| Country row | `1 city` or `{n} cities` | Count of distinct `citySlug` values with that country code |
| Country row | `/explore?country=XX` | Uppercase ISO2 on the country row |
| Results | Ranked rows, cap 8 | `matchDestinations` on the official name only |
| Results | Bold span | The stretch that set the rank, mapped back onto the display name |
| Browse all | `/explore`, hidden on Explore | This spec. The marketing pathname check sets the hide |
| Empty state | The three lines and `Request a custom tour` | This spec. Search mounts its own `TourRequestForm` in `TourRequestModalShell` outside the panel, title id `nav-search-tour-title`, with no city filled in, and closes the panel |
| Field | Placeholder `Search for a city or country` | This spec |
| Field | Accessible name `Search cities and countries` | This spec |
| Loading | `Loading destinations.` | This spec |
| Error | `Destinations could not be loaded.` | Snapshot failure, Sanity city read failure, or zero surviving cities |
| Explore on load and on param change | Selected country | `country` query, read in the Explore client, compared to ISO2 without case sensitivity. Unknown codes select nothing. A picker change removes the query |
| Canonical | `/explore` | This spec |
| Panel chrome | 360px, 400px, 48px, 32px tile, 12px label, 14px name, 2px phone border | Your mockup notes, recorded here |

**Key invariants**:
- At most 8 result rows. At most 5 suggestion rows.
- One city row per stored `citySlug`. The country count is distinct surviving slugs.
- A card with no place name is absent. A city is absent when `tourPagePath` is missing, is not a local `/tours/{city}/{segment}`, or names a product that is missing or that belongs to another city or country. Another product in the same city may be the link.
- The slug join ignores case and never derives a slug from a name. Unmatched slugs are logged.
- A country with no remaining cities is absent.
- Contains matches only when the simplified query has at least 3 characters.
- Tour titles, aliases, region names, and typos are not match fields.
- The highlight covers destination rows only. Browse all is a separate link, and it is absent on Explore.
- The field has no clear button and no submit button. Close and a chosen row clear the text.
- Enter does nothing while loading, on error, or when nothing matches.
- The typed text stays in the browser. This slice does not send it anywhere. Applying `?country=` does not record the Explore filter event.
- One list fetch serves the visit. A failure is cleared so the next open can try again.
- Search is mounted only by the marketing layout, including a missing tour page in that group. Checkout and the root 404 use a minimal navbar and have no search.
- The Explore discovery bar is unchanged by this slice.

**Security model**:
Anyone can search. There is no account and no role check. The list is the public catalogue (place names, country names, tour paths). The typed text does not leave the browser. No payment data and no health data are involved.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):
- Happy path: on a tour page, open search, type `bor`, see Bordeaux, Enter opens that tour page. Verifies **AC-1**, **AC-7**, **AC-8**, **AC-12**.
- Slug join: two cards with the same stored `citySlug` produce one row. `Toledo` matches `toledo`. A card with no place name is absent. A path whose product is missing from the snapshot is absent. A path whose product is in the snapshot but belongs to another city is absent. Another product in the same city is kept. The country count is the number of distinct surviving slugs. A join that slugifies the place name is a failure. Verifies **AC-8**.
- Ranks: `fr` lists France before Frankfurt. `deaux` finds Bordeaux. `ux` does not. `bordaux` and `seville` show the empty state when those strings are not the official name. `saint malo` finds Saint-Malo. Verifies **AC-7**, **AC-9**.
- Country link: a country row opens `/explore?country=FR`, the filter is that one country, a later change to `?country=es` updates the filter without a fresh visit, `?country=zz` does not filter, a picker change removes the query, that address apply does not record the filter event, and the canonical address is `/explore`. Verifies **AC-8**, **AC-14**.
- Explore nav: the icon form is present, Browse all is hidden, and the discovery bar has no new search field. Verifies **AC-4**.
- Focus: Escape returns focus to Explore tours. A click outside closes the panel and leaves focus where it is. Opening the custom tour form closes the panel, and closing the form returns focus without opening the panel again. On the home field, typing after that opens it. Verifies **AC-1**, **AC-2**, **AC-9**.
- Failure: the catalogue snapshot throws, or the Sanity city read fails, and the panel shows `Destinations could not be loaded.`, not `No matches found`. Browse all still links to `/explore` on a page that shows it. Verifies **AC-11**.
- Privacy: typing does not send `search_performed` or `search_browse_all`. Verifies **AC-16**.
- Phone: under 1024px the full screen panel locks scroll, and growing to 1024px closes it. Escape or the close control returns focus to the search icon. Verifies **AC-3**.
- Chrome: checkout and the root 404 show the logo only bar and no search. A missing tour page inside marketing shows the full nav and search. Verifies **AC-5**.

## Rationale

Reasoning and options: see [rationale.md](./rationale.md).

See the [local cross-check and proposed acceptance addendum](./cross-check.md).

## Build plan

Tracer Bullet: the first tasks stand up a real search on the live marketing nav with the real catalogue, through to a tour page. Later tasks thicken the same path (countries, the Explore exception, phone, home, failure). There is no schema migration. There is no analytics task.

1. [x] Plain index builder and `matchDestinations`, with unit tests for the case insensitive slug join, skipped place names, stale paths, paths whose product belongs to another city, ranks, the tie break, the cap, and empty input. Satisfies **AC-7**, **AC-8**, **AC-10**, **AC-15**.
2. [x] Wide icon panel on the marketing nav, including Explore: open, placeholder, accessible name, Escape, outside click, and a city row that opens the tour page. Satisfies **AC-1**, **AC-8**, **AC-12**, **AC-13**.
3. [x] Suggestions, bold, the empty state, the custom tour form, and Browse all hidden on Explore. Satisfies **AC-4**, **AC-6**, **AC-9**, **AC-10**, **AC-15**.
4. [x] Country rows, the Explore client reading `country` after load and when it changes, the picker clearing that query, unknown codes, and the canonical address. Satisfies **AC-8**, **AC-14**, **AC-16**.
5. [x] Phone full screen search, and the home 400px field slot visible on load. Satisfies **AC-2**, **AC-3**.
6. [x] One fetch for the visit that does not block paint, loading and error copy (including a failed Sanity read), and no search on the checkout navbar or the root 404. Satisfies **AC-5**, **AC-11**, **AC-16**.

## Consequences

**Positive**:
- A visitor can reach a tour page or a filtered Explore list from the nav, including on Explore itself.
- Typing stays in the browser, so the rank rules stay easy to test, and the query is not collected.
- One stored slug is one city, so a second product does not double the row or the count.
- A shared `/explore?country=FR` link selects that country, and a change to that parameter updates the page you are already on.

**Negative / tradeoffs**:
- Seville does not find Sevilla, and a typo finds nothing. LOC-1559 no longer asks for aliases or typo tolerance.
- A second tour in the same city is not its own search row. Search opens the Sanity tour path for that stored slug.
- A card with no place name is invisible in search, even if a slug was built from the tour title.
- A tour path that points at a product from another city, or at a product no longer in the catalogue, is left out, so that city cannot be found until the path is current.
- On tour, about, contact, and Explore, Explore tours opens search. The direct hop to `/explore` is Browse all walking tours, and that row is hidden on Explore. The home page still has the link.
- There is no feature flag. Turning search off means a revert.
- The home field is visible on load. The mockup hides it until a hero search scrolls away. That hero is a later slice.
- Explore's discovery bar does not search yet. That is a later Explore ticket.

**Neutral**:
- Checked against the Magic Patterns file on 15 Dec 2026.
- The marketing navbar uses a field on the home page and the icon form everywhere else in that group. Explore only changes whether Browse all is shown.
- Search mounts its own custom tour form outside the panel, with no city filled in and title id `nav-search-tour-title`. The home banner keeps the form it already has.
- Preview and local keep using the existing spotlight test ids.
- The root 404 already paints a minimal navbar of its own. This slice leaves that page on the logo only bar. A missing tour page inside marketing keeps the full nav.

## Follow-up

- [ ] Hero search on the home page, and hide the nav field (keeping its slot) until that search scrolls away.
- [ ] Explore's own search in the discovery bar. A later Explore ticket, not this one.
- [ ] A suggestion list of its own (LOC-1561). Until then, suggestions are the first five spotlight cities.
- [ ] Region names, once region pages exist.
- [ ] Clear and submit buttons in the search field. Not in this slice.
- [ ] Tell Tristan that LOC-1562 is not part of LOC-1559, and that its typos line does not apply. This slice has no typo tolerance.