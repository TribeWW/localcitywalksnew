# 0003 · Nav search review and proposed acceptance addendum

15 December 2026 · TribeWW/localcitywalksnew · staging 9d5b215 · local working copy including edits to index.md, rationale.md and docs/scope/scope.md

**Recommendation — keep the browser matcher and single nav surface. Check join coverage before committing to rollout.** The current contract can pass with one surviving city. It can also send a visitor to another city when the referenced product still exists. These are separate failure modes.

This is a static review. Scope reflects the follow-up review. Remaining recommendations are proposals. No production data, live design, tracker, deployed caching or browser behaviour was verified. Paths below are relative to the repository. Keep the existing exclusions, including aliases, typo correction, hero search, discovery-bar search, new events and a new flag.

## 1 · Release decisions

| Priority | Decision to confirm | Proposed default and cost |
|---|---|---|
| Before build | URL filter request fails | Keep the requested URL, show a retryable error and hide stale cards. This adds an Explore error state. |
| Before release | How much missing coverage is acceptable? | Review every omitted eligible slug and any country losing all its cities. Require explicit acceptance of remaining exclusions. No percentage can be inferred from this checkout. |

## 2 · Destination integrity (AC-6, AC-8, AC-11)

**The stored keys have different origins.** lib/bokun/transform-search-product-to-city-card.ts lines 38–52 derives citySlug from the place or title. lib/cities/city.actions.ts lines 120–180 prefers a Bókun cityCode longer than two characters, otherwise normalizes the place. It separately builds the path from the card and takes the first path in batch order. A valid path therefore does not prove a key match. Amend the rationale's claim that both sides store the same slug.

1. Expose a server-only reader around the existing private snapshot loader in lib/explore/catalog.ts. Read all cards once in returned order, including beyond the first 20. Never mutate the shared array. Distinguish a failed result from a thrown exception and map both to AC-11. Use a published-only city projection of cityCode and tourPagePath. A failed city query must propagate. The footer projection in lib/home/footer-city-links.ts lacks the join key.
2. Trim stored keys and compare lowercase values throughout grouping, lookup, counts and suggestions. Retain the winning card's spelling for display data. Skip blank keys, names, blank or Unknown labels and codes outside two ASCII letters. Uppercase codes consistently in Explore's options, filters and search. Currently buildCompleteCountryList and filterAndApplySortDirection trim but compare case-sensitively. Derive first real labels across the full snapshot before dropping cities. Never rebuild a missing key.
3. Use the first eligible card per key within a country. Collapse identical published paths. Sanity slugs are globally unique. If eligible cards assign one slug to different countries, treat it as a data error. Skip the entire slug and exclude it from counts and suggestions. Also skip keys with conflicting nonblank published paths. Log reason and key once per build. A malformed record affects its group only. Zero surviving cities means unavailable.
4. Accept only a local /tours/{city}/{segment} with exactly two nonempty segments after /tours, no origin, query, fragment, backslash, whitespace, encoded separators or traversal. Reject malformed escapes and dot segments. Require a numeric final ID with no trailing hyphen, consistent with extractTourIdFromSlug in lib/tours/page-metadata.ts. Require the path city and referenced eligible card to agree with the group key and country. Compare IDs as strings. Another product in the same city is valid. An old title for that product may redirect via the existing tour route. Never follow an arbitrary CMS URL.
5. Count surviving groups only. Explore still lists all products. A country with two searchable cities may show three or more cards. Document this difference in QA. Build suggestions from the first five distinct surviving keys reached within the existing maximum of eight IDs in lib/home/spotlight.ts. Null, empty or thrown spotlight reads produce zero suggestions. Keep the label, omit active option and empty-result CTA until a nonblank search. No fallback cities.

**Coverage check before release** — compare one full production-equivalent snapshot with published cities, read-only. Report total cards, eligible unique keys, matched keys, valid destinations, countries before/after, suggestion count and exclusions by reason with sample keys. Count each excluded key at its first failing stage. Reconcile eligible keys = surviving + excluded eligible keys. Check that the sum of country counts equals surviving keys. Inspect key mismatches against sync output separately. Do not repair them by guessing from names. Run again after data corrections.

## 3 · Explore country links (AC-4, AC-14, AC-16)

Read `country` in the Explore client on load and when a new country link arrives on Explore. Accept exactly one two-letter code, case-insensitive, in `completeCountryList`. Replace the current selection with that country. Invalid, repeated or unknown codes select nothing. Leave the address intact. Reuse the existing page-one refresh in `components/explore/ExploreCatalogClient.tsx` without firing `explore_filter_changed` for URL-driven selections.

On the first manual country change (picker, Clear or featured country), remove only `country` using `history.replaceState`. Preserve the manual selection, unrelated parameters and fragment. Keep existing manual filter analytics. Subsequent filter changes stay local. Writing filter choices to the URL and managing filter history belong to the Explore ticket.

Keep the existing `revalidate = 3600` and canonical `/explore`. Deployed cache verification is outside this ticket.

## 4 · Navigation, focus and forms (AC-1–5, AC-9, AC-12, AC-13)

Use the existing client components/shared/SiteNavbar.tsx for pathname decisions. Keep app/(site)/(marketing)/layout.tsx server-rendered. Checkout and app/not-found.tsx already mount minimal Navbar. Exercise both an unmatched root URL and an invalid tour ID under the nested not-found boundary. Studio stays untouched.

* **Desktop** — retain About and Contact. Home uses a centred 400px field with a matching-width results panel 8px below it, with no second input. Other pages use the specified 360px panel. Keep the field and footer visible, scroll the list and active option into view. Recompute available space on scroll, resize and promo dismissal. Flip only desktop content when needed. Test 1024px with the promo and scrolled sticky home nav.
* **Focus** — home focus opens once. After Escape, clicking the still-focused input, typing or pressing Down reopens it. Restoring focus after a modal must leave search closed. Outside pointer dismissal allows the target's normal click and focus. Tab reaches the custom request and Browse controls, then leaves the desktop panel and closes it. Do not close on input blur before a row click.
* **Phone and tablet** — use a labelled modal with one focus trap, inert background, preserved scroll position and a footer above keyboard and safe area. Navbar.tsx caps the menu sheet at 480px. Search fills the viewport below 1024px. Menu and search cannot both be active. When the viewport grows to 1024px, close, clear and release locks. If focus was inside, use the visible equivalent trigger without reopening. On navigation unmount, release locks without stealing destination focus.
* **Combobox** — focus stays on the input during arrows. Use stable unique option IDs by kind and key, aria-expanded, aria-controls and aria-activedescendant only for a mounted active option. No nested tab stops within options. Ignore Enter during IME composition. Announce loading, error and final visible count including zero. Reset to first on changed ordered keys. Enter on zero suggestions is inert. Close on route changes including history and on same-link activation.
* **Custom request** — follow components/home/CustomTourBanner.tsx with blank editable city, modal presentation, existing validation and success toast. Keep the modal owner mounted outside the panel. Store the original trigger before closing search. TourRequestModalShell restores previous focus and body overflow itself. Sequence teardown so it cannot restore focus to a removed CTA or leave scrolling locked. Cancel, Escape and success restore the visible trigger once. Failed submission keeps the form and values. Reopening starts fresh. Only one custom-tour-title may be mounted.

## 5 · Matching and highlighting (AC-7, AC-10, AC-15)

Use the existing AC-7 ranking and normalization rules, AC-10 highlighting and AC-15 empty input behaviour. Keep these fixtures as matcher unit tests.

| Fixture | Expected |
|---|---|
| fr against France, Frankfurt and a city named Fr | Fr wins exact, then France before Frankfurt at prefix rank |
| saint malo against Saint-Malo | Exact, original hyphen retained and full name bold |
| gorlitz, goerlitz against Görlitz | Both exact, only plain spelling bolds the name |
| strasse against Straße | Full name bold, one ß |
| ux, deaux against Bordeaux | No match, then contains with deaux bold |
| Spaces, punctuation or zero-width characters only | Suggestions, no empty-state form |
| Nine tied rows in shuffled order | Same first eight and stable active IDs |

## 6 · Fetch lifecycle and privacy (AC-6, AC-11, AC-16)

Define a visit as one browser document. Start a no-argument action on first open. Share the pending promise and successful result across marketing transitions, desktop and phone. No persistence across reloads or tabs. Closing clears only UI state. Late completion may populate the cache but cannot reopen a panel or overwrite newer input. Evict rejected promises and returned failures. Show the error until close, retry once on next open. The catalogue's 30-second failure cooldown can still return a failure. Never bypass it. A spotlight-only failure caches a usable index.

instrumentation-client.ts initializes PostHog with exception capture. Absence of named events alone cannot prove privacy. Exclude the input and result surface from automatic capture and replay where enabled. Keep text out of URLs, action arguments, logs, error metadata, storage and form defaults. Run one privacy check with analytics enabled. Type a unique test string, then close search. Inspect network requests, analytics and any replay payloads. The text must stay in the browser and neither prohibited event may fire.

## 7 · Release checks

Keep the section 5 unit fixtures. For the builder, cover a wrong-city product ID, a conflicting slug skipped and logged, and a spotlight failure that leaves search usable.

| Check | Expected result |
|---|---|
| Privacy | Run the single check in section 6. |
| Phone · 390px | Open full-screen search, confirm scroll lock, close and confirm focus and scrolling return. |
| Desktop · 1440px | Choose a city by keyboard. Choose a country, verify Explore applies it without a filter event, then change the picker and confirm only the country parameter disappears and the manual selection sticks. |
| Boundary · 1023 → 1024px | With phone search open, grow to desktop. The overlay closes, scrolling returns and the desktop control works. |
