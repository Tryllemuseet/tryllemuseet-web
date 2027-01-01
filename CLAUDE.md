# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Tryllemuseet** is a magic museum website built with a monorepo architecture:
- **Sanity Studio** (root): Headless CMS for content management
- **Web Frontend** (`/web`): Astro-based static site generation

The site serves dual audiences: children (with interactive exhibitions and activities) and adults (with historical/biographical content about magicians). It also manages a library of magic-related books and historical TV appearances.

## Architecture

### Content Layer (Sanity CMS)

The schema defines 35 registered content types in `/schemaTypes` (see `schemaTypes/index.ts`):

**Page Types** (singletons):
- `homepage.ts` — Hero, exhibitions focus, sections, partnerships
- `barnPage.ts` — Children's section landing page
- `omOssPage.ts` — "About Us" page with museum history. Each `styret.medlemmer` entry (board members and daglig leder) has optional `bilde`, `kortTekst`, `biografiRef` (→ `biography`; card links to Hvem er hvem and falls back to its `mainImage`) and external `lenke` (used only without `biografiRef`)
- `besokPage.ts` — Visit page (opening hours, prices, transport)
- `kontaktPage.ts` — Contact page (form URL, FAQ)
- `tryllehistoriePage.ts` — Magic history landing page (sections, timeline)
- `hvemErHvemPage.ts` — Hero (label/heading/ingress) for `/tryllehistorie/magiens-hvem-er-hvem`. `ingress` supports a `{{antall}}` token, substituted at render time with the live biography count (see `getHvemErHvemPage()`)
- `ressurserPage.ts` — Resources landing page
- `aktiviteterPage.ts` — "Hva skjer" hub page (`/aktiviteter`) hero and curated section cards to sub-areas (Tryllekurs, Bestill tryllekunstner); the event calendar itself is not Sanity-backed here — see `event.ts` and `getAllEvents()`
- `utstillingPage.ts` — Exhibition landing page
- `personvernPage.ts` — Privacy policy content
- `siteConfig.ts` — Global settings (email, address, contact info); also holds the `laerEtTriksActive` feature flag (see below)

**Document Types** (queryable collections):
- `tema.ts` (Studio label: "Tema", added 2026-08) — Optional collection hub sitting *above* the other content types: a Tema references any mix of `legend`, `comicStory`, `quizTheme`, `artifact` and `magicOrganization` docs that belong to the same museum experience (e.g. Houdini: the station-based `legend` exhibition + the `comicStory` for kids + the `quizTheme`). Renders as a hub page at `/utstillingen/{tema-slug}` (see `TemaHub.astro`) that `web/src/pages/utstillingen/[slug].astro` serves in place of a plain `legend` entry when the slug matches a Tema. Optional `infoBokser` (title, text, optional link, optional `visTilOgMed` expiry date) render at the top of the hub via `InfoBoxes.astro`; expired boxes are dropped at build time and hidden again in the browser (Europe/Oslo date), so they disappear on time without a rebuild. Most Fordypninger (simple portrait articles with no physical placement, comic or quiz) don't need a Tema at all — it's opt-in for content that genuinely has more than one "leg". **Important:** give a Tema a slug distinct from any `legend` doc it wraps — if they share a slug, the Tema hub's own "Fordypning" card links back to itself (see the comment in `scripts/create-houdini-tema.mjs`, which deliberately uses `harry-houdini` for the Tema since the legend already owns `houdini`).
- `magician.ts`, `exhibitionShow.ts`, `exhibitionStation.ts` — **Removed (2026-07)**, superseded by `legend.ts`. Content was migrated to `legend` docs via `scripts/migrate-exhibits-to-legend.mjs`, then the old documents and schema types were deleted once nothing referenced them.
- `biography.ts` — "Hvem er hvem" (Who's Who) reference: full name, aliases, birth/death (`partialDate` — supports year-only or full precision, plus a `circa` flag), nationality, magician references. `sources` is an array of direct references to `source` docs (migrated from free text; see `scripts/migrate-biography-sources.mjs`).
- `biographySubmission.ts` (Studio label: "Endringsforslag (Hvem er hvem)", added 2026-11) — curator proposals for `biography` with required sources, decided by editors in Studio → Kuratorbord (approve writes a biography **draft**). Private `forslag.` ID path in the public `production` dataset: create only via Kuratorbord or the «Foreslå endring» action, never attach assets. Curators have the Contributor role and `biography` is read-only for them (`schemaTypes/roles.ts`). Research findings are imported by `scripts/import-research-submissions.mjs`. See `docs/kuratorbord-concept.md`.
- `legend.ts` (Studio label: "Fordypning") — Unified deep-dive article type: dual-audience wall-panel text (`childText`/`wallText`), free-form article body (`content`, or `detailIntro`/`sections`), an optional multi-part `stations` array, and optional physical-placement metadata (`qrNumber`/`physicalOrder`). Covers everything from short biographical portraits to the Gullalderen wall panels and the Houdini exhibition. A doc with `physicalOrder` and/or `stations` set routes to `/utstillingen`; otherwise to `/tryllehistorie/fordypninger` (see `NOT_UTSTILLING` in `sanity.ts`). Both routes render through `web/src/components/LegendBody.astro`.
- `tvAppearance.ts` — TV show appearances (Got Talent formats, Penn & Teller: Fool Us)
- `historicalClip.ts` — Archival video clips with metadata (synced daily from YouTube via GitHub Actions)
- `youtubeSource.ts` — YouTube channel(s) the daily sync pulls from (`channelId`, `sourceLabel`, `isActive`). Add a document here to subscribe to another channel — no code change needed. `scripts/importYouTubeClips.mjs` matches existing `historicalClip` docs by `youtubeId` (not `_id`), so hand-curated entries get updated in place instead of duplicated. It only writes documents whose content actually changed, because every `historicalClip` write to `production` triggers a test deploy (see "Sanity webhook «Deploy test»" under Deploys).
- `historiskeKlippNb.ts` — Historical newspaper articles (nb.no references, rewritten text, 70-year copyright gating for facsimiles)
- `mediaAppearance.ts` — The museum's own press/media coverage ("I media")
- `book.ts` — Library catalog with author, publication, availability status
- `source.ts` (Studio label: "Kilde") — Reusable citation registry (title, type, author, year, URL, optional `bookRef` link to a `book` doc). `biography.sources` references it directly; `sourceItem` (see Helper Types below) references it via an optional `sourceRef` field for every other content type's `sources` array.
- `event.ts` — Upcoming events/courses with dates, pricing, booking
- `artifact.ts` — Museum objects: origin, materials, condition, gallery images
- `partner.ts` — Sponsors/partners with category grouping
- `signageConfig.ts`, `signageVideo.ts`, `signageQuote.ts` — Content for the physical info screen (`/skjerm.html`)
- `quizConfig.ts`, `quizTheme.ts`, `quizQuestion.ts` — Tryllequiz (`/tryllequiz`): settings singleton with `isActive` master switch, selectable themes, and questions with difficulty + validated answers (see `docs/tryllequiz-concept.md`)
- `kitCollection.ts` (Studio label: "Tryllesett (lukket område)", added 2026-10; "tryllesett" is the umbrella term for both *trylleesker* and *tryllekofferter*) — Content for buyers of the museum's magic kits, shown in the code-protected area `/bak-teppet` (see "Closed area" under Key Patterns). One doc per kit **type** with one shared `accessCode`; no personal data. **Lives in the private `lukket` dataset** (Studio workspace "Bak teppet (lukket)", basePath `/lukket`), not in `production`; see "Closed area" under Key Patterns. **Docs must have an `_id` under the `lukket.` path** — create them only via Studio → Bak teppet (lukket) → "Tryllesett" → "Nytt tryllesett" (or a script with an explicit `lukket.*` ID), never via the global "+ Create" menu (hidden there on purpose). A doc-level validation blocks publishing one without the prefix. Its `tricks` field references `kitTrick` docs (below). The old inline `items` array was removed 2026-10 (no published kit used it).
- `kitTrick.ts` (Studio label: "Tryllebeskrivelse (lukket)", added 2026-10): one trick's instructions, often a Norwegian translation of the sheet that comes with the trick. It's written once and referenced from any number of kits (`kitCollection.tricks`) and other tricks (`relatedTricks`), so nothing is stored twice. The body is a `sections` array (kind = effekt / hemmeligheten / rekvisitter / forberedelse / utforelse / tips / annet; each with rich text (including inline images with captions), a numbered list, figures with optional number markers, and steps). A section with `subsection: true` renders as an `<h3>` under the previous one, or with no heading continues it, and is left out of the table of contents, plus header fields (`originalTitle`, `lead`, `notice`) and source fields (`sourceText`, `sourceFacts`, `rightsNote`). It's private like `kitCollection` (same `lukket` dataset; its rich text has no biography links, since references can't cross datasets): create only via Studio → Bak teppet (lukket) → "Tryllebeskrivelser" → "Ny tryllebeskrivelse". It's rendered at `/bak-teppet/triks/<slug>`. `scripts/import-kit-trick-html.mjs` imports HTML pages in the "Tryllekunst · Bruksanvisning" layout (including embedded images) as `kitTrick` docs; it defaults to the `development` dataset, refuses `production`, is run with `SANITY_DATASET=lukket` for real, won't overwrite an existing trick without `--replace`, and `--kit=<slug>` adds the trick to a tryllesett. The whole workflow (writing in a claude.ai Project with `docs/tryllebeskrivelser/prosjektinstruksjoner.md` + `mal.html`, import, text review) is in `docs/kit-trick-operations-routine.md`; the `import-kit-trick` skill follows it.
- `bakTeppetPage.ts` (Studio label: "Om området (forsiden)", added 2026-10): texts on the `/bak-teppet` entry page (hero, where to find the code, wrong-code message, meta description). Private singleton, ID `lukket.bak-teppet-page` (`BAK_TEPPET_PAGE_ID`), in the `lukket` workspace. Every field is optional; `getBakTeppetPage()` falls back to `BAK_TEPPET_DEFAULTS` in `sanity.ts`. The wording is deliberately general: a "tryllesett" in the closed area can be a kit or a single trick sold in the shop.
- `kitOriginal.ts` (Studio label: "Originalbeskrivelse (lukket)", added 2026-10): the original instruction sheet behind one or more tricks, kept as a PDF in the museum's archive (also private, `lukket` dataset, `lukket.` IDs). Its own type because one sheet can cover several tricks and one trick can have several originals; `kitTrick.originals` references it. `access` decides whether the PDF is ever linked: `archive` (default, never shown), `closed` (linked from the trick page in `/bak-teppet`), `public` (allowed, but no public page uses it yet). Showing a third-party sheet needs `museumOwnsRights` or `permission.granted` (Studio warns otherwise). `getKitTrickBySlug()` filters by access in the query, so archive-only PDF URLs never reach a page. `scripts/add-kit-original.mjs` uploads a PDF and links it to tricks (`--access` defaults to `archive`).
- `magicEffect.ts` (Studio label: "Trylleeffekt", under Arkivet, added 2026-10): public catalogue of magic effects/tricks, Norwegian-produced first (`countries` includes `no`). What the audience sees, history, creators (→ `biography`), producers, year, categories, images, and links to `artifact`/`book`/`sourceItem`. **Never the method** (that's `kitTrick` in the private `lukket` dataset, which can't be referenced from here). Pages: `/tryllehistorie/trylleeffekter` (+ `[slug]`), via `getAllMagicEffects()` / `getMagicEffectBySlug()`. Launch-gated by `siteConfig.trylleeffekterActive` (default `false`: `noindex`, not linked; editors add it to `siteNavigation` on launch). See `docs/trylleeffekter-concept.md`.
- `gameConfig.ts`, `gameChapter.ts` — "Det trettende kabinett" story game (`/det-trettende-kabinett`): settings singleton with `isActive` master switch (plus `englishEnabled` for the in-game language toggle), and one document per room (27) with room copy, facts, optional images, parallel English fields — and, since 2026-10, the **answers**: answer key, hints, answer-dependent replies and the explanation. `gameConfig` is in `production`; **`gameChapter` lives in the private `lukket` dataset** (`lukket.game-room-<key>` IDs, Studio workspace "Bak teppet (lukket)" → "Kabinettet: Rom"), because the repo and the public dataset must never contain the answers. Puzzle mechanics live in the page code; the answers reach players only through `/api/kabinett` (`web/src/lib/kabinett.ts`). Never put answers, hints or explanations back into code or `production` (see `docs/det-trettende-kabinett-concept.md` → "Answers live on the server"). A private singleton `gamePreview` (`lukket.game-preview`, Studio "Kabinettet: Forhåndsvisning") holds the code for the preview link `/det-trettende-kabinett?forhandsvisning=<code>`, which opens the game for one browser (cookie) while `isActive` is off (`web/src/lib/kabinettPreview.ts`)

- `farmGameConfig.ts`, `farmSeason.ts` (Studio labels "Tryllegården: Innstillinger" / "Tryllegården: Sesong", added 2026-11) — the children's farm game "Tryllegården" (`/barn/tryllegarden`, concept and status in `docs/tryllegarden-concept.md`, art brief in `docs/tryllegarden-art-brief.md`). Both in `production`; nothing in them is secret. `farmGameConfig` is the singleton with the `isActive` master switch, `activeSeason` (default `jul`), the farm's name (default **Tryllegården**; a few texts hint at the real place with «(Årvoll gård?)» / «(på Årvoll?)», where Tryllemuseet lives) and the two children's names (texts use `{gard}`, `{jente}`, `{gutt}`, so names change without rewriting texts) and `englishEnabled`. A season pack is data: the Christmas pack is built into `web/src/lib/tryllegardenSeason.ts`, and an optional `farmSeason` document with the same `key` overrides it field by field via `mergeSeason()` (places matched by `key`; a filled-in `items` array replaces the built-in one); a document with a new key is a whole new season, no code needed unless it needs a new mini-game mechanic (`finn`, `rekkefolge`, `husk`, `folg-traden`, `monster`, `flett`, `forandret`, `tenn`, `gjett`, `tell`, `sorter`, `skygge`, `utenfor`, `memory`, `speil` exist; `gjett` shows a riddle from the place's `clues` and the child taps the matching item, `skygge` shows a black silhouette of one item and the child taps the item that casts it, `utenfor` shows items where those with `decoy: true` do not belong and the child taps the odd one, `memory` is a pairs game with one pair per unlocked item, `speil` shows the left half of a two-colour grid and the child fills in the right half as a mirror image; `tannhjul` («Kaninmaskinen», winter Sykkelverkstedet) shows a chain of SVG gears from a crank to a top hat with gaps: the child picks a spare of exactly the gap's size, cranks to see where the chain stops, and finally the rabbit peeks out (`levels.rounds` = missing gears per round; the hat and rabbit are painted images `ting/kaninhatt.webp` and `ting/kanin-titter.webp`); `tankeleser` («Bli tankeleser», used by the winter pack's Tryllemuseet place) lets the child ask limited yes/no questions to find the playing card Jan is thinking of, with cards drawn inline as SVG; `levels.rounds` gives the grid size for `speil`). A second built-in pack, **Vinter på Tryllegården** (`key: 'vinter'`, `web/src/lib/tryllegardenSeasonVinter.ts`, `buildVinter(jul)`; plan and art orders in `docs/tryllegarden-vinter-*.md`, trick/task overview in `docs/tryllegarden-vinter-triks.md`), reuses the Christmas pack's place keys, slots, levels and map positions and has 16 places; select it with `farmGameConfig.activeSeason`. **Season preview**: `/barn/tryllegarden?forhandsvisning=<code>&sesong=vinter` (same code as the Cabinet's preview) lets one browser play another built-in season while the public game shows `activeSeason`: the code sets the preview cookie and redirects to `?sesong=vinter`, the page then serves that season (`no-store`, `noindex`) only to browsers holding a valid cookie, and the game passes its season key to `/api/tryllegarden`, which honours it under the same condition. Anyone else gets the live season. Progress is stored per season key, so test play doesn't touch the Christmas save. The page adds winter-only extras keyed on `season.key === 'vinter'`: falling snow (`.tg-snow`), frost on the cards (`#tg[data-season]`), a snowman the child builds: every finished place earns one part (`SNOW_PARTS`, 16 painted layers on one 1200 × 1600 canvas in `web/public/images/tryllegarden/snomann/<id>.webp`, stacked in `SNOW_Z`; order and delivery notes in `docs/tryllegarden-vinter-bildebestilling-7.md`), the child chooses which to put on or take off on the snowman screen, the choice lives in `SeasonSave.snow` (browser only, not in the save code) the snowman says a short line when a part goes on (`SNOW_SAY`, memory only), «Lagre bilde» downloads the built snowman as a PNG drawn from the layers (`saveSnowPicture()`, nothing leaves the device), and the map shows the built snowman, the four buttons under the map and their headings use painted icons (`web/public/images/tryllegarden/ikon/{snomann,bok,krystall,lupe}.webp`, `ico()` in the page; art order no. 8), and a snow wipe between the map and a place (`snowWipe()`); all of it is switched off by `prefers-reduced-motion`. A season can set `seek` (something hidden at every place that the child taps, shown at each place's `nisseX`/`nisseY`, counted on the map; the winter pack hides a snow globe, `titt/snokule.webp`) — without it the nisse peeks out and the map counts nisse hats. A season can also set `levelIconUrls` for the three level buttons. The Christmas pack has **14 places** (13 plus Tryllemuseet, where Jan, a real museum instructor, swaps playing cards; it has no trick method, its `trickNote` invites to the museum). Winter-only interactivity (the Christmas pack is deliberately untouched until its season ends): a place can carry `pokes` (small invisible tap areas in the scene that show a puff of an emoji and a line of text, no score), the map draws a warm glow under every finished place, and the trick card has «Si trylleordet først» (the season's `showWords`) smarter hints (the hint button glows and the nisse offers a whisper after 22 s without a tap, and a «La oss gjøre det sammen» button appears after the first whisper or the nudge: it lights up the next step with `game.reveal()`, is free, can be pressed again and never lowers the level; in `finn` places hint 1–2 name a thing still missing and roughly where, in order places they say how far the child has come and which step is next, and in pick-one games (`gjett`, `skygge`, `utenfor`) hint 1 crosses out about half of the wrong options; every wrong try goes through `api.miss()`, which in winter also wobbles the scene, floats a small puff and, after every third miss, offers «Skal vi heller gjøre det sammen?» and shows that button (no score, nothing stored); `memory`, `speil`, `tell` and `forandret` also give state-aware whispers), «Hvor så du?» (up to three memory questions built from the places already done, «where did you learn this trick?» or «what did you learn here?»; no score, nothing stored; with at least three finished places it can also be played by two players who take turns on one screen, six questions, friendly summary), «Snøkrystaller» (a free-drawing workshop opened from the map: strokes are mirrored six times and reflected, no score; «Heng i vinduet» keeps up to six crystals as strokes in `SeasonSave.crystals`, browser only), «Mine triks» (a book on the map listing the places done, newest first, with a favourite star, an «I have tried it» tick (`SeasonSave.tried`) and an «I want to practise more» mark (`SeasonSave.practice`) per trick, and a «Lær» button that reopens the trick card; favourites live in `SeasonSave.fav` in the browser and are not part of the save code), dialog `choices` (a line can offer 2–3 tap answers with one short reply each; no score; used at Tunet, Fjøset, Stallen, Stua, Porten, Skogen and Fuglehuset), the finale's «Lag forestillingen» screen (opening line, «Velg for meg», 1–3 acts), followed in winter by the tap-only «Hattetrikset» (`hatShow()`: pick a scarf colour, say the magic word so the colour changes and the snowman's hat jumps, find the rabbit, thanks and the key, with an optional practice card), and a finale screen with equally easy «Spill showet igjen», «Lag et annet show», «Mine triks» and «Ferdig for i dag», the map suggestion that avoids places visited this time round, (the nisse's invitation for each place is `invite`/`inviteButton` on `FarmPlace`/`farmSeason`, e.g. «Jeg sveiver og sveiver. Hvor er kaninen?» with the button «Prøv maskinen»; without them the generic «Hva med …?» / «Gå dit» is used), and, after the secret is shown, «Klar for publikum», which closes it again before the screen is turned. Engine switches are data: `season.features` (`snow`, `snowman`, `play`, see `SeasonFeatures`; the page reads them once as `fx`, never `season.key`) turn on the snow look, the built snowman and the extra interactivity, and a season without `features` plays like the Christmas pack; adding a season is described in `docs/tryllegarden-ny-sesong.md`. **Code layout**: the page `web/src/pages/barn/tryllegarden.astro` holds the markup, the screens (map, dialog, finale, book …) and `playGame()`; the 17 mini-game functions live in `web/src/scripts/tryllegarden/games.ts` (`createGames(ctx)`: the page passes in the few helpers they need, such as `t`, `L`, `level`, `show`), shared types in `types.ts` and pure helpers (`esc`, `shuffle`, `dragify`, `paintify`, `itemArt`) in `util.ts` next to it, and the styles in `web/src/styles/tryllegarden.css` (global, all prefixed `tg-`). A new mini-game goes in `games.ts` and is added to the mechanic switch in `playGame()`. The winter pack sets `features: { snow, snowman, play }` and `anyPlaces: true`: no place is required or an extra, every place looks the same, and any 5 / 8 / 10 of its 16 places (by level; `GOALS` in the page) open the finale, `requiredFor`/`bonus` are ignored, and the Christmas «smørøyne» tally and texts are hidden. In the Christmas pack, which places must be played to open the finale depends on the level: `requiredFor` on a place lists the levels that need it (Christmas: Smånisse 5, Tryllelærling 8, Tryllemester 10 places); without it, places with `bonus: true` are extras and the rest are required. The other places show as extras (dashed ring) on the map. The level can only be changed on the start page and the map, not inside a place. Beyond text and items, a place or season can carry: `iconImage` (map button), `dancer` (a friend in the scene who dances at right answers, mechanic `tell`: Loco, with optional `danceImage` and `idleImages`), `craft` (a «Lag selv» guide after the game, never a trick method), `lookAt` (what the child looks at in `forandret`), `trickNote` (shown when there is no `trickSlug`), and on the season `treeImage` (the big tree on the map, ornaments hang on it) and `loftImage` (picture on the Nisseloftet screen). All of these are editable in Studio and mirrored by built-in values in the code; speakers are `jente`, `gutt`, `nisse`, `forteller` and `jan`. Art needs and what is still missing: `docs/tryllegarden-bildebestilling.md`; the print pamphlet «Jul på Årvoll gård» (PDFs rebuilt by `docs/pamflett/bygg-pamflett.py`): `docs/pamflett/`. **The tricks' methods are never in these types or in code**: each place names a `kitTrick` by `trickSlug`, and the season names its `kitCollection` by `kitSlug` (both in the private `lukket` dataset; the Christmas bundle is `lukket.kit-nissens-tryllesekk`). `trickEffect` is public and must only say what the audience sees.

**Helper Types** (object types used inline by document types):
- `contentSection.ts` — Reusable heading + rich text block
- `partialDate.ts` — Flexible date object (`year` required, `month`/`day` optional, `circa` flag) used by `biography.birthDate`/`deathDate`. Render via `formatBioAge()`/`formatLifespan()` in `sanity.ts`, never inline.
- `sourceItem.ts` — Citation used in `legend`, `whoKnew`, `story`, `magicOrganization`, `trick` `sources` arrays: prefer `sourceRef` (reference to a `source` doc); `label`/`url` remain as free-text fallback for one-off citations or a per-use URL override. (`biography.sources` bypasses this — see `source.ts` above.)

### Query Layer (Sanity Client)

`/web/src/lib/sanity.ts` provides:
- **Client setup**: Uses Sanity API v2024-01-01, CDN in production, preview mode with token locally
- **Type definitions**: TypeScript interfaces for Legend, Event, Artifact, Biography, Book, etc.
- **GROQ queries**: Exported async functions like getAllLegends(), getLegendBySlug(), getUpcomingEvents(), getBooksByUtstillingSlug(), getHomepage(), getSiteConfig(), getAllPartners(), etc.
- **Image URL builder**: urlFor() function for Sanity image optimization (width, format, etc.)

### Web Frontend (Astro)

**Page Structure** (`/web/src/pages`):
- `index.astro` — Homepage: fetches Gullalderen panels, events, homepage config, partners in parallel
- `barn.astro`, `besok.astro`, `arrangementer.astro`, `om-oss.astro`, `kontakt.astro`, `personvern.astro` — Main pages. `barn.astro`'s "Lær et triks" teaser and second hero CTA are gated by `siteConfig.laerEtTriksActive` (default `false`) — same launch-scoping pattern as `quizConfig`/`gameConfig` below, except there's no single page to show a "coming soon" state for since it hides entry points into an otherwise-normal sub-section (`/barn/laer-et-triks/*`, which stays reachable but gets `noindex` while the flag is off)
- `tryllequiz.astro` — Interactive quiz; renders a "coming soon" teaser until `quizConfig.isActive` is on (the nav link in `BaseLayout.astro` follows the same flag)
- `det-trettende-kabinett.astro` — Story game "Det trettende kabinett"; same `isActive`/coming-soon/nav pattern via `gameConfig`. Rendered on demand (reads the rooms from the private dataset; CDN-cached 5 min) and holds no answers: checks, hints, explanations and facts come from `api/kabinett.ts` (see `docs/det-trettende-kabinett-concept.md`)
- `barn/tryllegarden.astro` — Children's game "Tryllegården"; same `isActive`/coming-soon pattern via `farmGameConfig` (the `/barn` teaser follows the flag; `siteNavigation` has a `tryllegarden` feature flag for a menu entry). Rendered on demand because of the preview cookie: the Cabinet's preview code also opens this game (`/barn/tryllegarden?forhandsvisning=<code>`; one `gamePreview` document, Studio "Spill: Forhåndsvisning"). Unlike the Cabinet, the mini-games run entirely in the browser and hold no secrets; only the trick methods come from the server, through `api/tryllegarden.ts` (`web/src/lib/tryllegarden.ts`): `trick` returns one method rendered to HTML plus a plain-text version for the read-aloud button and the trick's `videos` (an "Effekt" video first; embeds only after the child taps "Vis hemmeligheten"; see `web/src/lib/trickMedia.ts`), `finale` returns the closed area's ordinary code link for the season's bundle. The trick card also shows a fold-out «Til voksne» with the adults' advice from the shared `godeRadConfig` document («Gode råd (Lær et triks)»). Video links on a `kitTrick` ask the player for Norwegian subtitles (`withNorwegianCaptions()`), and YouTube Shorts or a video marked `portrait` get a 9:16 player (also on the closed area's trick pages). **Voice**: lines are spoken from recorded clips when `web/public/audio/tryllegarden/manifest.json` has one (id = hash of language and the final text, `web/src/lib/tryllegardenAudio.ts`), else by the browser's speech synthesis, so edited texts fall back automatically; the workflow (line list, AI-voice brief, picking, `build`) is in `docs/tryllegarden-lyd/README.md`. Sound can be switched off in Studio for the whole game (`farmGameConfig.voiceEnabled`) or for single places/screens (`voiceOffScreens`: place keys plus `start`, `kart`, `finale`); the child has «Les for meg» in the top bar. **Progress** lives in the browser (`localStorage` key `tryllegarden-v1`, per season) and can be moved between devices with a **save code** ("lagrekode", `web/src/lib/tryllegardenSave.ts`): `JUL-XXXXX-XXXXX-XXXXX`, 75 bits with a checksum, nothing stored on a server. Places are identified by their fixed `slot` (0–15) on `FarmPlace`/`farmSeason`, so **never change a place's slot** once children may have codes; a place without a slot is not part of the code. After the first ornament the game also asks the browser for persistent storage. The endpoint cannot verify that a place was played (accepted, see the concept) but only hands out tricks that are in the season's own `kitCollection`
- `om-oss/i-media/` — Museum press coverage
- `aktiviteter/`, `ressurser/` — Section landing pages; the library lives at `ressurser/bibliotek.astro` (`/bibliotek` redirects there)
- `utstillingen/` — Exhibition: `index` (shows `tema` cards, then any not-yet-migrated `legend` station exhibits, then the curated "coming" sections), `[slug]` (checks `tema` first via `TemaHub.astro`, then falls back to a `legend` doc with `physicalOrder`/`stations` — Gullalderen panels, Houdini), `artefakter` (+ `[slug]`), `trylleforeningene/` (+ `[slug]`), `tryllebutikken`
- `tryllehistorie/` — Magic history archive:
  - `magiens-hvem-er-hvem` (+ `[slug]`) — biography directory
  - `fordypninger/` (+ `[slug]`) — deep-dive articles, norske og internasjonale (incl. `henrik-ibsen` as a slug); renamed 2026-07 from `norske-legender`, old URL redirects
  - `got-talent/` and `fool-us/` (+ `[slug]`) — TV show archives with filtering/sorting
  - `historiske-opptak/` (+ `[slug]`) — archival TV clips
  - `historiske-artikler/` — press clipping archive
  - `nordisk-tv-magi/` — combined overview; its `[slug]` route 301-redirects to got-talent/fool-us
  - `konkurransehistorie` and `foreningshistorie` — two tabbed pages (`HistoryTabs.astro`) built from `historicalSection` tables (one per table in the book «Mystikk som underholdning»; each section's `tab` field picks page + tab, see `KONKURRANSE_TABS`/`FORENING_TABS` in `sanity.ts`) with `organizationRole`/`competitionResult` rows pointing at their section; Konkurransehistorie also has the FISM tab (`competitionResult` with `competition == 'fism'`) and «Andre» (results without a section). Launch-gated by `siteConfig.historietabellerActive` (off: `noindex` + preview banner, unlinked; `norden-i-fism` stays the public page and only redirects to Konkurransehistorie once the flag is on). `tabeller` (short-lived test URL) redirects to Foreningshistorie. Data import: `scripts/import-mystikk-tabeller.mjs`
- `bak-teppet/` (`index`, `[slug]` for a kit, `triks/[slug]` for a tryllebeskrivelse): closed area for kit buyers. With the two game pages and their endpoints (`api/kabinett.ts`, `api/tryllegarden.ts`), the only on-demand (`prerender = false`) routes on the site. See "Closed area" under Key Patterns.
- `web/public/skjerm.html` — physical info screen; fetches Sanity client-side (live, not SSG) plus Entur bus departures. `/skjerm` redirects to it.
- Legacy/short URL redirects (QR codes, print) are defined in `web/astro.config.mjs` under `redirects`.

**Layout** (`/web/src/layouts`):
- `BaseLayout.astro` — Wrapper with header, nav, footer, global styles, Vercel Analytics

**Environment** (see `web/.env.example`):
- `.env`: Public Sanity config (project ID, dataset)
- `.env.local`: Preview token for draft content (git-ignored)

## Development Workflow

### Setup

Root (Sanity Studio):
```
npm install
npm run dev
```
Studio runs at http://localhost:3333

Web (Astro frontend):
```
cd web
npm install
npm run dev
```
Astro dev server at http://localhost:4321

### Common Tasks

**Content Editing**:
```
npm run dev   # from repo root
# Open http://localhost:3333 — Browse/edit documents
```

**Web Development**:
```
cd web
npm run dev
# Edit pages, components, or lib/sanity.ts queries
```

**Build & Deploy**:
```
# Sanity studio
npm run build        # Compiles to /dist
npm run deploy       # Deploys to Sanity hosting

# Web
cd web
npm run build        # Generates static HTML to ./dist/
npm run preview      # Preview production build locally

npm run deploy-graphql  # Syncs schema to Sanity GraphQL API
```

## Key Patterns

### Content Fetching (Frontend)

All queries in `sanity.ts` are server-side (Astro pages):

```typescript
// In index.astro
const [gullalderenPanels, events, hp, config, partners] = await Promise.all([
  getGullalderenPanels(),
  getUpcomingEvents(3),
  getHomepage(),
  getSiteConfig(),
  getAllPartners(),
])
```

Queries use GROQ (Sanity Query Language):
- `*[_type == "legend"]` — Query by type
- `| order(order asc)` — Sort
- `{ _id, title, "slug": slug.current, ... }` — Project fields
- `[0]` — Get first doc
- `asset->{ _ref, url }` — Expand image references

### Static Generation

Dynamic routes use getStaticPaths():

```typescript
// utstillingen/[slug].astro — Gullalderen panel / exhibition detail page generation
export async function getStaticPaths() {
  return getUtstillingPaths()
}
```

Every `legend` document gets its own HTML file at build time.

### Rich Text (Portable Text)

Content from Sanity (e.g., legend.wallText, legend.sections[].body) is in Portable Text format. Always render it via the shared helper in `sanity.ts` — never import `toHTML` directly in a page:

```typescript
import { portableTextToHtml } from '../lib/sanity'
const html = portableTextToHtml(entry.wallText)  // <p>, <strong>, links, inline images, etc.
```

`portableTextToHtml()` centralizes link/internalLink mark handling and inline image rendering, so every page benefits when it's improved once.

### Read-Aloud (Narration)

Prose-heavy content — anything a visitor might want read aloud instead of just reading (legend entries, biographies, artifacts, magic organizations, TV appearance descriptions, articles, trick instructions) — should get a `<NarrateButton>` next to its main heading, following the pattern in `LegendBody.astro`:

```astro
import NarrateButton from '../components/NarrateButton.astro'
import { portableTextToPlainText } from '../lib/sanity'

<div class="section-head">
  <h2 class="section-heading">Om {entry.title}</h2>
  <NarrateButton text={portableTextToPlainText(entry.wallText)} label={`Les om ${entry.title} høyt`} />
</div>
```

`NarrateButton.astro` renders markup only (`data-narrate="<plain text>"`); the actual speech-synthesis handling (Web Speech API, `nb-NO` voice, play/stop toggle) lives once in `BaseLayout.astro`'s global script via event delegation on `[data-narrate]` — so any page gets working narration for free just by dropping the button in, no per-page script needed. Always pass plain text via `portableTextToPlainText()`, never raw Portable Text or HTML. When adding a new prose-heavy page or content type, add the button then — don't wait for it to be requested separately.

### Image Optimization

```typescript
import { urlFor } from '../lib/sanity'
urlFor(image).width(800).format('webp').url()
```

### Feature Flags

A built, content-complete feature that isn't ready for public launch gets a boolean singleton flag (`quizConfig.isActive`, `gameConfig.isActive`, `farmGameConfig.isActive`, `siteConfig.laerEtTriksActive`, `siteConfig.trylleeffekterActive`, `siteConfig.historietabellerActive`) rather than being deleted or commented out — content, schema, and routes stay fully intact, and turning it on later needs no code change, just a rebuild. See `docs/architecture.md` § Feature Flags for the full list and behavior.

When editor content (`relatedLinks` on `legend`/`comicStory`, `barnPage.hero`) already links into a flagged-off feature, filter those links out at render time rather than asking editors to avoid linking there early:

```typescript
const relatedLinks = (entry.relatedLinks ?? []).filter(l =>
  siteConfig.laerEtTriksActive || !l.path.startsWith('/barn/laer-et-triks')
)
```

This keeps the flag as the single source of truth — editors can write cross-links whenever they want, and the flag alone decides what's actually visible.

### Closed area ("Bak teppet", `/bak-teppet`)

Code-protected pages for people who bought a magic kit. Apart from the game (`/det-trettende-kabinett` and `/api/kabinett`, which read `gameChapter` from the same private dataset), everything else on the site is static; these pages run on demand as a Vercel function via `@astrojs/vercel` (added 2026-10 for this — the adapter changes nothing for prerendered pages, though `astro.config.mjs` redirects are now real 301s in Vercel's routing instead of meta-refresh HTML files).

- **Content privacy** comes from Sanity, not the page: `kitCollection` and `kitTrick` live in the **private `lukket` dataset** (since 2026-10; moved from `production` with `scripts/move-closed-content-to-private-dataset.mjs`). In the public `production` dataset the `lukket.` ID path hid the documents, but **asset documents are listable by anyone**, so every trick image URL could be found with an anonymous `*[_type == "sanity.imageAsset"]` query. In a private dataset neither documents nor assets can be queried without a token; asset files are still served by (unguessable) CDN URL. Queries (`getKitAccessList()`, `getKitBySlug()`, `getKitTrickBySlug()` in `sanity.ts`) use `createPrivateSanityClient()` (dataset `PUBLIC_SANITY_PRIVATE_DATASET`, default `lukket`) and still filter `_id in path("lukket.**")`. Image URLs for this content must use `privateUrlFor()`, and `portableTextToHtml(blocks, privateUrlFor)`: `urlFor()` points at the public dataset. Videos should be YouTube "unlisted" or Vimeo with domain restriction, not Sanity files. Never put closed content in `production` again (the importer refuses it).
- **Access**: `web/src/lib/bakTeppet.ts`. A correct code (typed into the form, or `/bak-teppet?kode=XXXX-XXXX` from a QR code in the box) sets an httpOnly cookie with an HMAC of `<kit id>:<current code>` per unlocked kit. Changing a kit's code in Studio revokes old cookies; setting `isVisible` off disables the kit. The HMAC key is derived from the Sanity token, so there's no separate secret.
- **Env**: `SANITY_PRIVATE_READ_TOKEN` (Sanity API token, Viewer role) must be set in **both** Vercel projects (runtime, via `astro:env/server`). Without it the area shows "ikke tilgjengelig" (HTTP 503); the rest of the site is unaffected. Locally `astro dev` falls back to `SANITY_PREVIEW_TOKEN`.
- **Shared tricks**: a trick page is open to anyone whose cookie unlocks at least one active kit that references it (`kitIds` in `getKitTrickBySlug()`). Visitors without access, and unknown slugs, both get the same redirect to `/bak-teppet?neste=<path>`, so the page doesn't reveal which slugs exist. After a correct code, `?neste=` sends them back to the page (`safeNextPath()` only allows paths inside `/bak-teppet/`). Links to trick pages from anywhere, including other tricks, therefore just work.
- **GROQ gotcha**: filter reference arrays *before* dereferencing (`tricks[<filter on _ref/@->>]->{…}`). `tricks[]->[filter]` returns `null` per element instead of dropping it.
- **Studio**: the private types (`kitCollection`, `kitTrick`, `kitOriginal`, and the game's `gameChapter` and `gamePreview`) are a separate workspace, "Bak teppet (lukket)" (`sanity.config.ts`, `privateSchemaTypes` in `schemaTypes/index.ts`, `privateStructure` in `structure.ts`). Workspace basePaths are `/production` and `/lukket` (Sanity requires equal segment counts). The private types (`PRIVATE_DOC_TYPES`) are hidden from the global "+ Create" menu, and "Duplicate" is removed for them, so IDs keep the `lukket.` prefix.
- **Not searchable**: `noindex` meta + `X-Robots-Tag` header + `Cache-Control: private, no-store`; not in navigation. Deliberately *not* listed in `robots.txt` (that file is public and would advertise the path).

## Important Queries & Types

ALL GROQ queries live in `web/src/lib/sanity.ts` — pages must import query functions from there, never call `sanityClient.fetch()` inline. (Exception: `web/public/skjerm.html`, which queries Sanity client-side by design.)

Key GROQ functions in `sanity.ts`:
- `getGullalderenPanels()` / `getUtstillingDeepDives()` / `getUtstillingEntryBySlug(slug)` / `getUtstillingPaths()` — `legend` docs for `/utstillingen` (physical wall panels and/or `stations`). `getUtstillingDeepDives()` excludes any `legend` already referenced by a `tema` doc, so a wrapped exhibition doesn't also show as its own raw card.
- `getAllTemaer()` / `getTemaBySlug(slug)` / `getTemaPaths()` — `tema` hub docs for `/utstillingen/{slug}`; each item in `Tema.content` carries a pre-computed `cardHref`/`cardImage`/`cardExcerpt` so the hub page can render `legend`/`comicStory`/`quizTheme`/`artifact`/`magicOrganization` cards uniformly without branching per type.
- `getAllLegends()` / `getLegendBySlug(slug)` / `getLegendPaths()` — `legend` docs for `/tryllehistorie/fordypninger` (everything else)
- `getBooksByUtstillingSlug(slug)` — Books linked to a Gullalderen/utstilling entry, via the `legend`'s `biographyRef` matched against `book.authors[].personRef`
- `getHomepage()` — Hero, exhibition focus, sections
- `getUpcomingEvents(limit)` — Upcoming courses/events
- `getAllPartners()` — Sponsors grouped by category
- `getFoolUsAppearances()` / `getGotTalentAppearances()` — TV show archives
- `getAllHistoricalClips()` / `getHistoricalClipBySlug(slug)` — archival clips
- `getBiographyDirectory()` — compact biography list for Hvem er hvem
- Per-type `get*Paths()` helpers for `getStaticPaths()` (all filter `isVisible != false`)

Update TypeScript interfaces in sanity.ts when schema changes.

## Deployment

- **Studio**: Deployed to Sanity hosting (`tryllemuseet-no.sanity.studio`) automatically by `.github/workflows/deploy-sanity-studio.yml` on every push to `main` that touches `schemaTypes/**`, `sanity.config.ts`, `sanity.cli.ts` or `package.json` (also runnable by hand from the Actions tab). It deploys every workspace's schema too. `npm run deploy` works locally for someone logged in with deploy rights; the token in cloud sessions can't deploy the Studio.
- **Web**: Hosted on Vercel. `PUBLIC_VERCEL_ENV` controls CDN usage in production.

### Deploys: test vs production (web)

**Verified 2026-10-10** against Vercel deployment history. This supersedes the older notes kept in the collapsed block below.

| Environment | Vercel project | Code change | Sanity content change |
|---|---|---|---|
| Test: `test.tryllemuseet.no` | `tryllemuseet-web` (root `web/`) | Merge to `main` deploys automatically (git). | Sanity webhook "Deploy test" (dataset `production`) calls the project's deploy hook on every mutation **of the document types in its filter** — not every type; see "Sanity webhook «Deploy test»" below. |
| Production: `www.tryllemuseet.no` | `tryllemuseet-prod` (root `web/`, production branch `prod`) | Release PR `main` → `prod` (e.g. #173, #180); the merge to `prod` deploys automatically (git). | Nightly `.github/workflows/daily-rebuild.yml` (05:30 UTC, or run manually) via the `VERCEL_DEPLOY_HOOK_PROD` secret — **but see open item below**. |

**Git auto-deploy is controlled by the repo-root `vercel.json`, and it applies to both projects**, even though both have root directory `web/`. Earlier notes claimed only the prod project read it; deployment history shows otherwise. From #172 (2026-09-22) until 2026-10-10 it was `deploymentEnabled: false`, so **no** merge triggered a build in either project. Test only updated when the Sanity webhook fired, and production only got manual or hook builds. It is now branch-scoped:

```json
"deploymentEnabled": { "**": false, "main": true, "prod": true }
```

Only `main` and `prod` deploy; other branches (PR branches) get no preview deployments. Because the file is shared, each project also builds the *other* branch as a preview (the test project builds `prod`, the prod project builds `main`). It's harmless but uses build quota. To suppress it, set an "Ignored Build Step" per project in the Vercel dashboard (e.g. `[ "$VERCEL_GIT_COMMIT_REF" != "prod" ]` on `tryllemuseet-prod`, `[ "$VERCEL_GIT_COMMIT_REF" != "main" ]` on `tryllemuseet-web`).

To ship code to production: merge to `main` (live on test within minutes), then open and merge a release PR `main` → `prod`.

**Open items (2026-10-10):**
- **Nightly production rebuild doesn't reach production.** The deploy hook behind `VERCEL_DEPLOY_HOOK_PROD` is bound to `main`, so the nightly run creates a *preview* deployment in `tryllemuseet-prod` instead of a production one. Sanity-only content changes therefore don't reach production until the next code release. Fix (Vercel dashboard + GitHub secret, not code): create a deploy hook for the `prod` branch in `tryllemuseet-prod` and store its URL in the `VERCEL_DEPLOY_HOOK_PROD` secret. (`/bak-teppet` is unaffected; it reads Sanity per request.)
- **Sanity webhook «Deploy test» only fires for some document types** (verified 2026-10-13 with `sanity hooks logs "Deploy test" --project-id n2ynpgty --detailed`). It has a document-type filter, set in sanity.io/manage → project → API → Webhooks → «Deploy test» → Filter. The filter isn't readable with the CLI or the session tokens (`hooks list` shows only name, dataset and URL; reading webhook config needs the `sanity.project.webhooks/read` grant), so check the dashboard for the current list. Observed on 2026-10-13: it **fires** for `omOssPage` (Studio publish) and `historicalClip` (YouTube-sync script writes); it does **not** fire for `organizationRole`, `competitionResult`, `historicalSection` or `source` (~270 script writes that day produced no deploys). `siteConfig` and `siteNavigation` were added to the filter on 2026-10-13 (so launch flags and menu changes rebuild test). Consequences: (1) changes to a type outside the filter don't reach test until the next merge to `main` or a manual redeploy (Vercel → `tryllemuseet-web` → latest deployment → Redeploy); (2) bulk writes to such types cost no builds. When a new content type should show up on test without a code change, add it to the filter.
- **Sanity webhook build storms** (partly fixed 2026-10-12, PR #194). The "Deploy test" webhook fires once per document mutation of a filtered type. The daily YouTube sync used to rewrite all ~23 `historicalClip` docs on every run, which produced ~23 test deployments within two minutes. That wasted Hobby build quota (100 deployments/day), and on 2026-10-12 the burst tripped GitHub's secondary rate limit, so a deploy failed with "Git provider error … 403". `scripts/importYouTubeClips.mjs` now skips unchanged documents, so a run without new or changed clips makes no writes. Other bulk writes to `production` (migration scripts, mass edits) to a type in the webhook filter still fire one deploy per document. The unused `tryllemuseet-deploy-debouncer` Vercel project was probably meant to coalesce these; purpose unconfirmed, left untouched.
- `PUBLIC_VERCEL_ENV === 'production'` checks (Sanity CDN/perspective in `sanity.ts`, "Kommer snart" filtering) treat test as production too, because test builds as "production" in its own project. This is a known quirk; see also "Search indexing" below.

<details>
<summary>Superseded notes (2026-08 and 2026-09; kept for history, no longer accurate)</summary>

#### Deploy hooks (web), as documented 2026-09

**Correction (2026-09, replaces the 2026-08 correction below — verified directly against live Vercel project settings, Sanity webhook config/logs, and Vercel deployment history):** test and production intentionally behave differently now, by design (previously they didn't — see the superseded note underneath):

| Environment | Vercel project | Updates on code push (`main`) | Updates on Sanity content change |
|---|---|---|---|
| Test — `test.tryllemuseet.no` | `tryllemuseet-web` | Immediately — normal Vercel git auto-deploy, untouched | Immediately — two Sanity webhooks ("Vercel Rebuild", dataset `*`, and "Deploy test", dataset `production"`) call `tryllemuseet-web`'s deploy hook directly on every document mutation. Confirmed firing successfully (HTTP 201) via `sanity hooks logs`, including on Studio publishes and the YouTube-sync script's writes. The two are redundant (same target hook); harmless but could be trimmed to one. |
| Production — `tryllemuseet.no` | `tryllemuseet-prod` | **Disabled on purpose.** Repo-root `vercel.json` (`git.deploymentEnabled: false`) turns off Vercel's git auto-deploy for this project only — it has `rootDirectory: null` (repo root), so it's the only project that reads this file; `tryllemuseet-web`'s root directory is `web/`, so it looks for (and doesn't find) its own `web/vercel.json` and keeps auto-deploying as normal. | Never directly — no Sanity webhook targets prod's deploy hook. Only `.github/workflows/daily-rebuild.yml` does, once nightly at 05:30 UTC (or on-demand via **Actions → Nightly production rebuild → Run workflow**), via the `VERCEL_DEPLOY_HOOK_PROD` secret. Deploy hooks are a separate trigger path from git push and are unaffected by `git.deploymentEnabled`, so the nightly/manual rebuild still works with git auto-deploy off. |

**Update 2026-10-05:** `sanity hooks list` now shows only "Deploy test" — "Vercel Rebuild" (`*`) has been removed, so the redundancy noted in the table is gone.

So: a merged PR is live on test within seconds, same as a Sanity publish. Production only picks up **either** kind of change — code or content — at the next nightly rebuild (or a manual workflow run). If you need a fix live in production sooner than the next 05:30 UTC run, trigger `daily-rebuild.yml` manually.

**Open items, not yet resolved — flagged rather than guessed at:**
- `tryllemuseet.no` is not attached as a domain to either Vercel project (`list_project_domains` shows neither has it); it *is* a registered/verified domain+zone in the Vercel team account, but its nameservers point at the registrar (`hyp.net`), not Vercel's. The user confirmed it's handled via DNS, but the exact routing to `tryllemuseet-prod` wasn't verified end-to-end (this sandbox's network access is restricted, so `curl`/`dig` against the live domain aren't reliable here). Verify in a browser or the Vercel dashboard if in doubt.
- A third Vercel project, `tryllemuseet-deploy-debouncer`, exists in the team account with no deployments beyond its initial one and isn't referenced by any known webhook or workflow. Purpose unconfirmed — possibly an abandoned attempt to coalesce the two redundant Sanity webhooks above into one debounced call. Left untouched.

<details>
<summary>Superseded 2026-08 correction (kept for history — no longer accurate as of 2026-09, see above)</summary>

Contrary to what this section previously said, the `tryllemuseet-prod` Vercel project's production deploy hook (`Prod-hook-git`) is bound to the `main` branch, and Vercel's git integration deploys `main` straight to `tryllemuseet.no` on every push (confirmed via the project's `-git-main-` domain alias and a run of `target: "production"` deployments tracking `main` commits directly, including same-day production deploys of merged PRs). So pushing/merging to `main` does ship new code to production — there is no separate promotion step required.
</details>



</details>

### Search indexing and analytics

- **Indexing** is decided in one place: `isIndexable` in `web/src/lib/site.ts`, used by `BaseLayout.astro` (the `noindex` meta tag) and `pages/robots.txt.ts`. A build is indexable only if `PUBLIC_VERCEL_ENV === 'production'` **and** `PUBLIC_VERCEL_PROJECT_PRODUCTION_URL` is `tryllemuseet.no`/`www.tryllemuseet.no`. Both Vercel system variables are set automatically. `VERCEL_ENV` alone isn't enough, because the test project (`test.tryllemuseet.no`) also builds as "production" in its own project; before this check, test was indexable. Previews, test and local builds fail closed (noindex, `Disallow: /`). Don't reintroduce `PUBLIC_VERCEL_ENV === 'production'` checks for indexing.
- **Canonical/OG URLs** use `SITE_ORIGIN` (`https://www.tryllemuseet.no`) from the same file. The apex `tryllemuseet.no` 308-redirects to `www`, so canonicals must point at `www`.
- **Traffic**: `<Analytics />` (Vercel Web Analytics) is in `BaseLayout.astro`. Data is only collected in projects where Web Analytics is enabled in the Vercel dashboard. It is enabled on both `tryllemuseet-web` (test) and `tryllemuseet-prod` (verified 2026-10-17: the production build embeds Vercel's analytics config and the script is served; it wasn't enabled on prod as of 2026-09-24). View traffic in the Vercel dashboard → project → Analytics. The numbers can also be read from a session through Vercel's Web Analytics API (verified 2027-01-01 for `tryllemuseet-prod`):
  - **Access:** it needs a Vercel access token. The cloud environment "tryllemuseet-web" has one as a network secret for `api.vercel.com`, added by the proxy, so send requests without an `Authorization` header and never put the token in code or chat. The Vercel MCP tools (`count_pageviews`, `aggregate_pageviews`) still returned "Web Analytics not found" when last tried (2027-01-01).
  - **Endpoints:** `GET https://api.vercel.com/v1/query/web-analytics/visits/count` and `.../visits/aggregate`, with `projectId`, `teamId`, `since`, `until` (UTC) and, for `aggregate`, `by` (`requestPath`, `country`, `referrerHostname`, `day`) and `limit` (max 100; the rest is summed as `Others`).
  - **Limits:** the Hobby plan only gives the latest 31 days. Use `aggregate` for exact hours: `count` rounded `since`/`until` to whole UTC days. Pause about 5 s between calls; a burst was answered with a 403 "Security Checkpoint", which was gone after about 90 s.
  - **In use:** a daily scheduled Claude task (05:54 Europe/Oslo) reads the last 7 days for the Android widget «Besøk på Tryllemuseet». It stops working when the token expires.
- Other `PUBLIC_VERCEL_ENV === 'production'` checks (Sanity CDN/perspective in `sanity.ts`, "Kommer snart" filtering in `utstillingen/index.astro`) still treat test as production. That's a separate, known quirk and was left unchanged.

**Production release flow (2026-09-24, set up manually outside a Claude Code session):** `tryllemuseet-prod` now builds production from a `prod` branch, released via a PR from `main` into `prod` (e.g. PR #173 "release: sync prod with main"). `tryllemuseet.no` and `www.tryllemuseet.no` are now attached to `tryllemuseet-prod` (apex → 308 → www), which resolves the domain open item above. **Unverified:** after the switch, the nightly `daily-rebuild.yml` run (deploy hook bound to `main`) produced a *preview* deployment instead of a production one. So Sanity-only content changes may no longer reach production nightly until that hook is rebound to `prod`.

## Sanity plan and limits

**As of 2026-10-05 the Sanity project (`n2ynpgty`, org `oV1UWxOsN`) is on the Growth (Non-Profit) plan, $0/month base price.** Earlier code comments and docs that say "free plan" / "gratisplan" / "only one dataset" predate this and are outdated.

Included in the plan (overage prices in parentheses):

| Resource | Included |
|---|---|
| Datasets | 3 |
| Documents | 25k |
| GROQ webhooks | 4 |
| Members | 25 (+$15/extra member) |
| CDN requests | 1M/month (+$1 per 250k) |
| API requests | 250k/month (+$1 per 25k) |
| Assets | 100 GB (+$0.50/GB) |
| Bandwidth | 100 GB/month (+$0.30/GB) |
| History retention | 90 days |

Practical consequences:
- **Datasets:** `production` (public), `development` (private, created 2026-10-05 as an export/import copy of production — `sanity dataset copy` is *not* in the plan) and `lukket` (private, created 2026-10 for Bak teppet). That's **3 of 3**: the plan allows no more, with no overage option, so a new dataset means deleting one or upgrading. Refresh/recreate steps are in `docs/development-dataset-operations-routine.md`. Don't create or delete datasets without asking. `development` is a sandbox for schema changes and bulk scripts, not a staging step — content is never promoted from it to `production`.
- **Webhooks:** 1 of 4 in use as of 2026-10-05 — only "Deploy test" (dataset `production`, filtered by document type, see Deploys) → `tryllemuseet-web` deploy hook. The "Vercel Rebuild" (`*`) hook mentioned under Deploy hooks above no longer exists. Never point a webhook at `*` or `development`: bulk imports into `development` would then trigger one deploy per document.
- **Overage costs real money:** API/CDN requests, bandwidth and assets are billed beyond the quota. Bulk scripts, `skjerm.html` (client-side live queries) and uncached API calls count against the API quota (the info screen is deprioritized as of 2026-10 — the user is looking at a separate solution such as Yodeck, so don't invest further in `skjerm.html` without asking) — prefer the CDN (`useCdn`) for read-only traffic, and check Usage in sanity.io/manage before adding anything that polls.
- **API vs CDN in builds (2026-11-19):** the public client uses the API CDN whenever no `SANITY_PREVIEW_TOKEN` is set, and the uncached API only with a token (drafts). A full build makes thousands of queries, so run local builds and QA without the token unless drafts are needed. In November 2026 local builds, dev-server QA runs and the cross-branch preview builds (each merge to `main` and each release builds the other project's branch as a preview; the test project's previews have a preview token) used 80 % of the monthly API quota in a week. Batch merges and releases when the quota is tight. The private client (`lukket`) always uses the uncached API.
- **History:** document history is kept for 90 days, so accidental edits/deletes can be restored from the Studio's history within that window — but it is not a backup; take a `sanity dataset export` before large migrations.

## Visibility / Unpublish Convention

All content document types (`kitCollection`, `kitTrick`, `kitOriginal`, `magicEffect`, `biography`, `legend`, `event`, `tvAppearance`, `historicalClip`, `book`, `artifact`, `partner`, `quizTheme`, `quizQuestion`, `tema`, `trick`, `comicStory`, `story`, `whoKnew`, `worldRecordTrick`, `competitionResult`, `historiskeKlippNb`, `magicOrganization`, `magicClubEdition`, `mediaAppearance`, `gameChapter`, `farmSeason`) have a boolean field `isVisible` with `initialValue: true`. Config/settings singletons (`siteConfig`, `godeRadConfig`, `signageConfig`, `quizConfig`, `gameConfig`, `farmGameConfig`) use `isActive` instead — same semantics, different name since they're not "content" per se. `siteNavigation` models visibility per nested `navMainArea`/`navSubArea` item rather than on the document itself.

**Rules:**
- Default is always `true` — new documents are visible automatically
- Setting `isVisible` to `false` hides the document from the website without deleting it
- All GROQ queries must include `&& isVisible != false` (not `== true`, so existing docs without the field are still shown)
- When adding a new queryable document type, add `isVisible` as the first field and add the filter to every query for that type
- `getStaticPaths()` calls must also filter by `isVisible != false` so hidden documents do not get their own static pages

## Common Gotchas

1. **Schema Changes**: After editing schema files, redeploy the studio for changes to appear in editor UI and API
2. **Slug Generation**: Slug fields auto-populate from name/title; manually edit if needed
3. **Image Assets**: Upload via Sanity UI; reference via asset->{ _ref, url } in queries
4. **Portable Text**: Always use `portableTextToHtml()` from `web/src/lib/sanity.ts` to render rich text — never import `toHTML` directly in a page
5. **Env Variables**: Public vars prefixed PUBLIC_*; secret vars in .env.local (git-ignored)
6. **Static Generation**: Sanity content changes require web frontend rebuild

## File Locations

| What | Where |
|------|-------|
| Schema definitions | `/schemaTypes/*.ts` |
| Sanity config | `/sanity.config.ts`, `/sanity.cli.ts` |
| Studio navigation (desk structure) | `/structure.ts` — groups the flat document-type list into folders (Utstillingen, Aktiviteter, Arkivet, …) |
| Queries and types | `/web/src/lib/sanity.ts` |
| Pages | `/web/src/pages/*.astro` |
| Dynamic routes | `/web/src/pages/utstillingen/` and similar |
| Layouts | `/web/src/layouts/*.astro` |
| Styles | Scoped in .astro files |
| Env config | `/web/.env`, `/web/.env.local` |

## Git Conventions

Recent commits use patterns:
- `feat: add X` or `feat(section): implement Y`
- `fix: correct Z behavior`
- `feat(sanity): update schema types`
- `feat(pages): add new route`

Messages are concise; use body for detail if needed.

# Prosjektregler (lim inn nederst i generert CLAUDE.md)

## Arbeidsflyt og git

- Commit og push alle endringer ved slutten av hver arbeidsøkt. GitHub main er alltid sannheten.
- Sky-økter (Claude Code on the web) jobber alltid på egen gren og leverer pull request — aldri push direkte til main.
- Skriv beskrivende commit-meldinger på engelsk.
- Ved merge-konflikter eller uventet divergens mellom lokal og remote: stopp og spør, ikke løs automatisk.

## Sanity og innhold

- Produksjonsdatasettet inneholder ekte innhold (bl.a. 231 magikerbiografier per 2026-10-05, bokregister, arrangementer). Test alltid skjemaendringer mot development-datasettet først.
  - Development-datasettet ble opprettet 2026-10-05 (privat, kopi av production per den datoen — se `docs/development-dataset-operations-routine.md` for oppfrisking). Pek Studio/web/skript mot det med `SANITY_STUDIO_DATASET` / `PUBLIC_SANITY_DATASET` / `SANITY_DATASET=development`.
- Skjemaendringer som kan bryte eksisterende dokumenter (felt som fjernes, endrer type eller blir påkrevd): flagg konsekvensene og spør før implementering.
- Ikke slett eller masseoppdater dokumenter i produksjonsdatasettet uten eksplisitt bekreftelse.
- GROQ-spørringer holdes samlet på ett sted i kodebasen (følg eksisterende struktur).

## Språk og innhold

- Alt synlig innhold på nettsiden er på norsk (bokmål).
- Kode, kommentarer og commit-meldinger på engelsk.
- Norske tegn (æ, ø, å) skal håndteres korrekt i URL-er/slugs — bruk eksisterende slug-konvensjon i prosjektet.

## Kvalitet og forsiktighet

- Ved inkonsistenser i eksisterende kode eller konfigurasjon (navn, stier, versjoner som ikke stemmer overens): flagg og spør — aldri rett stille.
- Kjør `astro build` lokalt (eller verifiser at bygget går gjennom) før push, slik at Vercel-deploy ikke knekker.
- Ikke endre Vercel-konfigurasjon, miljøvariabler eller deploy-oppsett uten å spørre.
- Ikke oppgrader avhengigheter (Astro, Sanity-pakker) som del av andre oppgaver — det gjøres som egne, dedikerte oppgaver.

## Dokumentasjon

- Teknisk dokumentasjon skrives på engelsk.
- Bruk begrepet "Operations Routine" for prosedyredokumenter, ikke "runbook" eller "playbook".
