# 0003. Nav search for cities and countries

**Date**: 2026-12-15
**Status**: Proposed

## Summary

You can open search from the site nav, or from the bar on Explore, and find a city or a country by its official name. A city opens that city's tour page. A country opens Explore with that country selected. The server prepares one list, and the browser filters it as you type. Aliases, typo fixes, and the homepage hero search wait for a later slice.

## Requirements

**User stories**:
- As a visitor, I want to search city and country names from the nav so I can open the right catalogue page without browsing Explore first.
- As a visitor on Explore, I want the same search in the discovery bar so a country filters the list I am already on.
- As a visitor who finds nothing, I want a clear empty state and a way to request a custom tour.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):
- **AC-1**: At 1024px and up, on tour, about, and contact pages, Explore tours is a button with a search icon and the label Explore tours. The label does not change. Clicking it opens a 360px panel under the nav, aligned to the nav's right edge. The field is focused. Escape, or a click outside the panel, closes it and returns focus to the button.
- **AC-2**: At 1024px and up, the home nav keeps a 400px slot in the centre. This slice shows the search field in that slot as soon as the page loads. Explore tours stays a separate link. Focusing the field opens the panel. The slot stays in the layout so a later hide does not shift the bar.
- **AC-3**: Under 1024px, on pages that have nav search, a 48px round search icon sits beside the menu button. It opens a full screen search: a header reading Search, a close control, and a focused field with a 2px dark border. The page behind does not scroll. Close (the X or Escape) returns focus to the icon. If the window grows to 1024px while it is open, it closes.
- **AC-4**: Explore has no search in the nav at any width. The sticky discovery bar keeps the country picker and adds this search beside it. Under 1024px the trigger is a button labelled Search, not a bare icon. Choosing a country does not load a new page. It replaces any selected countries with that one country and sets the address to `/explore?country=XX` without a reload (uppercase ISO2). Clearing the filter, or selecting a count other than one country, removes the query. Browse all walking tours is absent on Explore, including on a phone. `FR` and `fr` both select France. `?country=ZZ` (any code not in the list) leaves the filter empty and does not redirect.
- **AC-5**: Checkout, checkout success, and the 404 page keep the logo only bar. The minimal nav has no search control. A future page that uses the minimal nav also has no search.
- **AC-6**: With an empty field, the panel shows the label Explore destinations and up to five city rows, in home spotlight order, skipping any spotlight city that is not in the list. The first row is highlighted. If the spotlight cannot be loaded, the suggestion list is empty and typing still works. Browse all walking tours links to `/explore`. On a wide panel it is a full width row under a border. On a phone it is a full width button fixed to the bottom. It is hidden when `showBrowseAll` is false (Explore).
- **AC-7**: A row matches on the official name only. Before compare, the query and the name are simplified the same way: case is ignored, accents are ignored, umlauts match both the plain letter and the letter plus e (`goerlitz` and `gorlitz` find Görlitz), `ß` becomes `ss`, punctuation becomes spaces, and hidden characters are removed. Ranks, strongest first: (1) the whole simplified name equals the query, (2) the name starts with the query, (3) a later word starts with the query, (4) the name contains the query, and only when the simplified query has at least 3 characters. A row keeps its best rank. Sort by rank, then countries before cities, then the display name A to Z. At most 8 rows. Tour titles, aliases, region names, and typos do not match. `bordaux` shows the empty state.
- **AC-8**: Catalogue cards that share a simplified place name and country code are one city row. The name shown is the place name (Toledo). The tour title stays off the row. The second line is `City in {country}`. The link is that city's published Sanity `tourPagePath` when it exists. If two cards disagree, the Sanity path wins. If Sanity has no path, use a tour page from one of those cards (`/tours/{citySlug}/{slug}`). If no path exists, the city is left out and is not counted. A country row's second line is `1 city` or `{n} cities`. Its link is `/explore?country=XX`. The country count is merged cities, not cards.
- **AC-9**: When the query matches nothing, the panel shows `No matches found`, then `Try searching for another city or country.`, then `Still can't find your destination?` with `Request a custom tour`. That control opens the existing custom tour form and closes the search panel. The same empty state is used in the nav and on Explore.
- **AC-10**: The typed part of the display name is bold when those characters line up with the name. When the match exists only because an umlaut was expanded (`muenchen` for München) and the letters do not line up, nothing is bold.
- **AC-11**: The search control stays visible while the list is loading. Opening the panel shows `Loading destinations.` If the list cannot be built, the panel shows `Destinations could not be loaded.` Browse all walking tours still works where that control is shown. The rest of the nav still works. The page does not wait on this list before it paints.
- **AC-12**: Up and Down move the highlight through destination rows only, and stop at the ends. The highlight returns to the first row whenever the visible list changes. Enter activates the highlighted row. If the list does not fit under the field, the panel opens above the field when there is more room there. Otherwise the list scrolls inside the panel, and the Browse all row stays fixed at the bottom of the wide panel.
- **AC-13**: After you stop typing for 300ms, and the simplified query still has characters, one `search_performed` event goes to PostHog with the trimmed text you typed and `result_count`. A count of 0 is the empty search. The event does not fire on every keystroke, and it does not fire for an empty field. The text is not written to our database.
- **AC-14**: Explore with `?country=` keeps the canonical address `/explore` with no query. The query stays in the address bar for people and for shared links.
- **AC-15**: A query that simplifies to nothing shows the suggestion list again.
- **AC-16**: Search works with no account. The prepared list is public catalogue data.

## Decision

**Chosen option**: Option 1: One prepared list, filtered in the browser, one row per city

Prepare one city and country list from the catalogue you already cache and from published Sanity tour paths. The browser filters that list as you type. The nav and the Explore bar share it. A city is one row even if two catalogue cards exist.

## Feature design

Pictures: [Magic Patterns](https://www.magicpatterns.com/c/1xkyamcfuwqzjaef88uhng). That file could not be opened while this spec was written (access denied). The behaviour in this spec is the contract. Spacing named here (360px panel, 400px home field, 48px icon, 32px type tile, 2px phone field border) comes from the notes you gave. Colours reuse the nav tokens already in `Navbar` (brand dark, pearl gray, border).

**Data model sketch**:

Nothing new is stored. The list is computed from the full Explore catalogue snapshot (not one page) and from published Sanity cities (drafts excluded).

City row (one per simplified place name + country code):

| Field | Required | What it holds |
|---|---|---|
| kind | yes | `city` |
| name | yes | Place name from the catalogue |
| countryName | yes | Country name on that card |
| countryCode | yes | ISO2, stored uppercase |
| href | yes | Sanity `tourPagePath`, else `/tours/{citySlug}/{slug}` |

Country row (one per country that still has at least one city):

| Field | Required | What it holds |
|---|---|---|
| kind | yes | `country` |
| name | yes | Country name |
| countryCode | yes | ISO2, uppercase |
| cityCount | yes | How many city rows use that code |
| href | yes | `/explore?country=XX` |

Suggestions are not a third store. They are the first five city rows reached by walking `getHomeSpotlightProductIds` in editorial order (production uses the published `homeSpotlight` document, preview and local use the existing test ids). A spotlight product whose city was left out is skipped. Duplicates of a city already taken are skipped.

**State transitions**:

Closed, then open. Open is one of: loading, suggestions (empty field), results, no matches, or error. Typing replaces suggestions with results or the empty state. Clearing the field returns to suggestions. Escape, outside click (wide nav panel), or the close control returns to closed and restores focus. A phone panel also closes when the window reaches 1024px. Choosing a city goes to `href`. Choosing a country from the nav goes to `href`. Choosing a country on Explore sets the filter and the query in place.

**API surface**:

| Surface | Kind | Key inputs | Key outputs | Who | Key errors |
|---|---|---|---|---|---|
| `getSearchIndex` | server action, called when the nav mounts | none | city rows, country rows, suggestion hrefs, or a failure | public | list could not be built |
| `matchDestinations` | pure function | the list, the raw query | up to 8 rows, best rank, bold ranges | public | none (bad input yields an empty match) |
| Explore page | read `country` from the address | `country` query, optional | initial single country selection, canonical `/explore` | public | unknown code leaves the filter empty |
| Explore bar selection | client update | one country code, or clear, or a picker change | address query via replace, no full page load | public | multi country or zero countries removes the query |

The action stays thin. The list builder and the matcher live in plain modules beside it. Explore already loads the catalogue, so the discovery bar builds the list from that snapshot instead of calling the action again. Pages that use the minimal nav do not fetch the list.

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Suggestions | Label `Explore destinations` | This spec |
| Suggestions | Up to five city rows, editorial order | `getHomeSpotlightProductIds`, then city rows in this list |
| City row | Place name | Catalogue `cityName` |
| City row | `City in {country}` | Catalogue country name on that card |
| City row | Tour page href | Published Sanity `tourPagePath` for that place name and country code, else the card path `/tours/{citySlug}/{slug}` |
| Country row | Name | Catalogue country name |
| Country row | `1 city` or `{n} cities` | Count of city rows with that country code |
| Country row | `/explore?country=XX` | Uppercase ISO2 on the country row |
| Results | Ranked rows, cap 8 | `matchDestinations` on the official name only |
| Results | Bold span | Typed characters where they line up with the display name |
| Browse all | `/explore` | This spec |
| Empty state | The three lines and `Request a custom tour` | This spec. The control opens the existing tour request form (`TourRequestForm` in `TourRequestModalShell`) |
| Loading | `Loading destinations.` | This spec |
| Error | `Destinations could not be loaded.` | This spec, when the catalogue snapshot cannot be built |
| Explore on load | Selected country | `country` query, compared to ISO2 without case sensitivity. Unknown codes select nothing |
| Canonical | `/explore` | This spec (you skipped the question, this is the rule) |
| Analytics | `search_performed` query and `result_count` | Trimmed text in the field, and the match count, 300ms after the last change |
| Panel chrome | 360px, 400px, 48px, 32px tile, 12px label, 14px name, 2px phone border | Your mockup notes, recorded here |

**Key invariants**:
- At most 8 result rows. At most 5 suggestion rows.
- One city row per simplified place name + country code. The country count is cities.
- A city with no resolvable tour page is absent.
- A country with no remaining cities is absent.
- Contains matches only when the simplified query has at least 3 characters.
- Tour titles, aliases, region names, and typos are not match fields.
- The highlight covers destination rows only. Browse all is a separate link.
- The address carries at most one country. Zero or many selected countries means no `country` query.
- The typed text is not stored in our database. PostHog is the only place it is sent.
- The minimal nav and the Explore nav render no search control.

**Security model**:
Anyone can search. There is no account and no role check. The list is the public catalogue (place names, country names, tour paths). The typed text leaves the browser only as `search_performed`. No payment data and no health data are involved.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):
- Happy path: on a tour page, open search, type `bor`, see Bordeaux, Enter opens that tour page. Verifies **AC-1**, **AC-7**, **AC-8**, **AC-12**.
- Merge: two catalogue cards for the same place name and country code produce one row, and the country count does not rise. The Sanity path wins when the card paths differ. Verifies **AC-8**.
- Ranks: `fr` lists France before Frankfurt. `deaux` finds Bordeaux. `ux` does not. `bordaux` shows the empty state. `saint malo` finds Saint-Malo. Verifies **AC-7**, **AC-9**.
- Country link: a country row opens `/explore?country=FR`, the filter is that one country, `?country=zz` does not filter, and the canonical address is `/explore`. Verifies **AC-4**, **AC-8**, **AC-14**.
- Explore bar: choosing a country replaces the current selection and updates the address without a reload. Browse all is absent. Verifies **AC-4**.
- Failure: the catalogue snapshot throws, the panel shows `Destinations could not be loaded.`, and Browse all still links to `/explore`. Verifies **AC-11**.
- Analytics: one `search_performed` after 300ms of quiet, none on each keystroke, none when the field is empty. Verifies **AC-13**, **AC-16**.
- Phone: under 1024px the full screen panel locks scroll, and growing to 1024px closes it. Verifies **AC-3**.

## Rationale

Reasoning and options: see [rationale.md](./rationale.md).

## Build plan

Tracer Bullet: the first tasks stand up a real search on the live nav with the real catalogue, through to a tour page. Later tasks thicken the same path (countries, Explore, phone, home, failure, analytics). There is no schema migration.

1. Plain index builder and `matchDestinations`, with unit tests for merge, ranks, the cap, and empty input. Satisfies **AC-7**, **AC-8**, **AC-15**.
2. Wide icon panel on the default nav (tour, about, contact): open, focus, Escape, outside click, and a city row that opens the tour page. Satisfies **AC-1**, **AC-8**, **AC-12**.
3. Suggestions, bold, the empty state, and the custom tour form. Satisfies **AC-6**, **AC-9**, **AC-10**, **AC-12**, **AC-15**.
4. Country rows, Explore reading `country`, unknown codes, and the canonical address. Satisfies **AC-4**, **AC-8**, **AC-14**.
5. Explore discovery bar: same list, picker stays, in place country selection, address replace, no Browse all, phone Search button. Satisfies **AC-4**.
6. Phone full screen search, and the home 400px field slot visible on load. Satisfies **AC-2**, **AC-3**.
7. Mount time fetch that does not block paint, loading and error copy, no search on the minimal nav, and `search_performed`. Satisfies **AC-5**, **AC-11**, **AC-13**, **AC-16**.

## Consequences

**Positive**:
- A visitor can reach a tour page or a filtered Explore list from the nav.
- Typing stays in the browser, so the rank rules stay easy to test.
- City counts stay honest if a city ever has two products.
- A shared `/explore?country=FR` link selects that country.

**Negative / tradeoffs**:
- Seville does not find Sevilla, Holland does not find Netherlands, and a typo finds nothing. You chose that for this slice.
- A second tour in the same city is not its own search row. Search always opens the canonical tour page.
- On tour, about, and contact, Explore tours opens search. The direct hop to `/explore` is Browse all walking tours. The home page still has the link.
- There is no feature flag. Turning search off means a revert.
- The typed text is sent to PostHog. That is a product analytics choice, and it is the only copy of the query we keep.
- Country filter addresses are not their own pages for search engines. You skipped that question. This spec sets the canonical address to `/explore`.
- The home field is visible on load. The mockup hides it until a hero search scrolls away. That hero does not exist yet, so the bar will not match the mockup until that later slice.
- The Magic Patterns file was not readable here. A pixel in the file can disagree with this spec until someone checks it.

**Neutral**:
- The nav learns a `searchMode` of field (home), icon (default marketing pages), or none (Explore, and the minimal bar).
- The custom tour form, today owned by the home banner, must also open from the search panel.
- Preview and local keep using the existing spotlight test ids.

## Follow-up

- [ ] Hero search on the home page, and hide the nav field (keeping its slot) until that search scrolls away.
- [ ] Typo tolerance. The mockup marks it as later work.
- [ ] Aliases, either a Sanity field or a list in the repo, so Seville finds Sevilla and uk finds United Kingdom.
- [ ] A suggestion list of its own (LOC-1561). Until then, suggestions are the first five spotlight cities.
- [ ] Region names, once region pages exist.
- [ ] Open the Magic Patterns file and reconcile any pixel that this spec does not name.
- [ ] Confirm the canonical rule if you would rather index `/explore?country=FR` as its own page.
