# Vinter på Tryllegården: plan (draft, December 2026)

Status (11 Dec 2026): **first playable pack built** in `web/src/lib/tryllegardenSeasonVinter.ts` (registered as `vinter`; see "Status" at the end). Art, English texts, voice clips and review are still open. Decisions marked **(decide)** need
the museum. All Norwegian texts below are working drafts.

## Goal

A second season pack, `vinter`, on the same farm: **same 14 places** (same
`key`s and `slot`s) **plus two winter-only places, Akebakken and Isdammen**
(slots 14 and 15), **new pictures, new tasks, new tricks**. Christmas ends
13 January 2027 and does not switch off by itself, so the winter pack is the
natural next step (see "Switching" below).

## What stays and what changes

| Stays (engine, no code) | Changes (season pack) |
|---|---|
| Characters, farm name, children, nisse as host | Title, subtitle, intro, finale |
| Place `key`s and `slot`s (never change a slot) | Map art `kart-vinter.webp`, scene art per place, palette |
| Levels (Smånisse/Tryllelærling/Tryllemester) and `requiredFor` | Items, rounds, hints, `done` texts per place |
| Mechanics library | Which mechanic a place uses (may differ from Christmas) |
| Save code (season tag changes automatically: `VINTER-…`) | Tradition texts (winter, not Christmas) |
| Voice pipeline (`docs/tryllegarden-lyd/README.md`) | New lines need new recordings (hash of final text) |

Slots stay the same, so the season tag is what keeps a Christmas code from
loading in winter (`decodeProgress` returns `season`). Children lose their
Christmas progress in winter; that is by design (one save per season).

## Story and collection (decide)

- **Mystery.** Christmas: who eats the porridge. Winter: *who has been
  painting the frost flowers and leaving mittens in the snow?* Working
  subtitle: **«Vinternissens hemmelighet»**. The nisse is still the host (decided 11 Dec 2026: keep him).
  Look, from Norwegian folklore: a small old man, child-sized, in grey
  homespun (vadmel) farm clothes, long grey or white beard and a red
  pointed cap. A barn nisse, not a Santa figure.
- **Collection.** Christmas: ornaments on a tree, crowned by a star.
  Proposed winter: **a snowman built from 16 pieces, crowned by the
  magician's top hat** (ties to the museum). Alternative: frost flowers on a
  window, crowned by a snowflake.
- **Closed-area bundle.** A new `kitCollection`, working name
  **«Vinterens tryllesekk»**, `kitSlug: 'vinterens-tryllesekk'`, in the
  private `lukket` dataset (create via Studio → Bak teppet (lukket)).
- **Tie-in.** Barnas vinterdag på Årvoll gård is a Sunday in February (2026:
  8 Feb). The date for 2027 is unknown **(decide: check with the brukerforum)**;
  the season intro and the Tryllemuseet place should point to it.

## Places: winter variants

Mechanics are the existing ones; no new code is assumed. Task ideas are
drafts. The trick column is a *candidate effect* only: methods live in
`kitTrick` docs in the `lukket` dataset, written through the normal import
routine (`docs/kit-trick-operations-routine.md`), never in code. The Christmas
tricks are listed so we do not repeat them; whether a trick already exists in
`lukket` that could be reused is to be checked in Studio.

| Slot | Place | Mechanic | Winter task (draft) | Christmas trick (replace) | Winter trick candidate (effect only) |
|---|---|---|---|---|---|
| 0 | Tunet | `finn` | Find what the winter nisse left in the snow: sled, scarf, snowball, skis… | Strikken som hopper | Something with a scarf or mitten, e.g. a knot that vanishes |
| 1 | Fjøset | `rekkefolge` | Put the steps of making hot chocolate / warming the animals in order, with decoys | Kanelstanga av gummi | A rubber-or-rope effect with a «frozen» twist |
| 2 | Låven | `husk` | Remember which winter birds come to the feeder (siskin, nuthatch, great spotted woodpecker…) | Fuglen på neket | A paper snowflake / paper-cut effect |
| 3 | Stallen | `folg-traden` | Follow the thread to find whose mitten, boot or hat it is | Den umulige knuten | A rope effect (cut-and-restored) |
| 4 | Bakstehuset | `monster` | Repeat the pattern of **non-Christmas baking**: fastelavnsboller, vafler, lapper, skolebrød, lefser | Pepperkaka som vet svaret | A prediction effect with food-themed cards |
| 5 | Stua | `flett` | Knit/weave a winter pattern in blue and white | Gå gjennom et julekort | A paper-folding effect (hole in a card) |
| 6 | Stabburet | `forandret` | What changed on the shelves: jars of preserves, frozen berries | Klementinen som teller | A counting or number effect with fruit |
| 7 | Lyktestien | `tenn` | Light the lanterns in order, then repeat in winter-sky order | Tankeleser-lysene | A mind-reading effect with candles/lights |
| 8 | Klokketårnet | `husk` | Remember the order of the ringing bells (sleigh bells) | Bjella som lystrer | A «bell obeys» effect |
| 9 | Skogen | `gjett` | Guess the animal from tracks in the snow (clues) | Binders som kobler seg | A linking-objects effect |
| 10 | Porten | `gjett` | Guess who is behind each winter costume (Kjerringa, snowman, ski jumper…) | Mynten bak øret | A coin effect |
| 11 | Sykkelverkstedet | `sorter` | Repair a sled (kjelke): sort the wrenches by size to fix it (see `tryllegarden-neste-steder.md`) | Pendelen som lystrer | A pendulum / balance effect |
| 12 | Fuglehuset | `tell` | Count eggs and hens with Loco, winter feed instead of eggs only | (see Christmas pack) | A counting effect with Loco |
| 13 | Tryllemuseet | `forandret` | Jan swaps cards; add the winter-day card workshop | `trickNote` only | Keep `trickNote`; point to Barnas vinterdag |
| 14 | **Akebakken = Årvollia** (new) | `rekkefolge` | Get ready for a sled ride in the right order (changed from `tell`: no art for counting yet) | none in Christmas | A trick with a «sled» object, e.g. an object that slides or comes back |
| 15 | **Isdammen** (new) | `monster` | Repeat the pattern the skaters draw on the ice (circles, eights, stars) | none in Christmas | An ice/«frozen» effect, e.g. something that is stuck and then released |

Open question for the order of work **(decide)**: do we keep every mechanic
as it is (fastest, lowest risk) or let two or three places change mechanic
for variety? Recommendation: keep all 14 existing places as they are for the first version.

**Slot limit.** The save code holds 16 slots (0–15). Christmas uses 0–13, so
Akebakken and Isdammen fill the last two. Winter cannot get more places
without a new save-code version. Because the season tag differs, winter may
reuse slots 14–15 independently of Christmas.

**Akebakken is Årvollia** (museum, December 2026): the former 20 m ski
jump by «Fagerdalen» east of Årvoll skole, run by Årvoll IL. The jump is
demolished; the hill is used for sledding in winter and paragliding practice
in summer. Draw it as the sledding hill with the remains of the jump
(the winter day also has a mini ski jump, «Ta sjansen»). Name on the map:
**Årvollia**; scene title stays **Akebakken**. A summer pack can reuse it
for paragliders.

**Isdammen** is on the other side of the farm, behind the buildings in the
museum's picture of the area (hiking route: ut.no/turforslag/116815; link not
opened by the assistant). On the map it belongs at the back, away from the
barn; exact percentages are decided when the map is drawn.

## Tricks: check against the closed area (9 December 2026)

Checked against the 46 `kitTrick` docs in `lukket`. Slugs in italics exist.

| # | Winter trick | Already in `lukket`? | Proposal |
|---|---|---|---|
| 1 | Snøfnugget som blir hel | No (nearest: *ga-gjennom-et-julekort*, a different paper effect) | Write new |
| 2 | Vottene bytter farge | Close: *fargeskiftende-torkler*, *pelle-kanin* (colour change) | Reuse *fargeskiftende-torkler* or write a mitten version |
| 3 | Snøballen som forsvinner | Close: *ball-og-vase*, *myntforsvinning* | Reuse *ball-og-vase*, or write new |
| 4 | Tankeleser-votten | Close: *tankeleser-lysene*, *mentalboksen* | Write new only if the method differs |
| 5 | Tauet i skiløypa | Related: *professorens-mareritt*, *tauringene*, *fargetauene* (no cut-and-restored rope) | Write new |
| 6 | Kortet som hopper til toppen | Card tricks exist (*svengali*, *stripper-deck*, *kortesken*), all adult/kit-level | Write a simple new one |
| 7 | Mynten i snøen | Yes: *mynten-bak-oret* (already in Nissens tryllesekk), *myntforsvinning*, *fantom-mynten*, *fakirmynten* | Reuse *mynten-bak-oret* or *myntforsvinning* |
| 8 | Snømannens alder | Same family as *pepperkaka-som-vet-svaret* (secret number) | Replace with another effect |
| 9 | Kakaokoppen som ikke tømmes | Close: *melkeforsvinning*, *begerspillet* | Reuse *melkeforsvinning* or write new |
| 10 | Isbiten som holder | No | Write new |

Reused tricks stay shared (a trick is written once and referenced by many
kits). Cleanly new: 1, 5, 6, 10. Needs a decision: 2, 3, 4, 7, 8, 9.

## Concrete things to draw (first list, decide)

Per place, the loose items the child finds, sorts or repeats. Counts match
the Christmas pack (6 to 10).

- **Tunet:** sled, skis, ski poles, snowball, scarf, mitten, snow shovel, footprints.
- **Fjøset (hot drink in order):** pour milk, heat the pot, stir, add cocoa, pour into cup, marshmallow; decoys: sock, snowball.
- **Låven (winter birds):** siskin, great tit, nuthatch, bullfinch, magpie, great spotted woodpecker.
- **Stallen:** hat, boot, mitten, scarf, horse blanket, sled rope.
- **Bakstehuset:** fastelavnsbolle, vaffel, skolebrød, lapper, lefse, vaniljebolle.
- **Stua:** blue, white, grey and red yarn for a winter pattern (snowflakes, stripes).
- **Stabburet:** preserves, lingonberry jam, frozen berries, dried apples, apple juice, jars of honey, candle, basket, cheese, bread.
- **Lyktestien:** lanterns (4 to 6) along the path, moon, stars.
- **Klokketårnet:** sleigh bells in 5 colours/metals.
- **Skogen (tracks in snow):** hare, fox, deer, squirrel, grouse, elk; shown as footprints only.
- **Porten (costumes):** snowman, skier, ski jumper, sledder, ice dancer, Gamle Marit.
- **Sykkelverkstedet:** six wrenches of increasing size, a kjelke with a broken runner, a spark.
- **Fuglehuset:** hens, eggs, winter feed, Loco in a scarf.
- **Tryllemuseet:** same card table as Christmas; keep.
- **Akebakken (Årvollia):** 6 sleds in different colours, children in hats, the former jump tower.
- **Isdammen:** skates, ice hole with a fishing rod, ducks (if any), a skating pattern of circles, eights and stars.

## Pictures

Everything below is new art; the game falls back to drawn placeholders until
it arrives, so nothing blocks release technically.

- **Map:** `kart-vinter.webp` (same building positions as `kart-jul.webp`,
  see `tryllegarden-bildebestilling.md` for the percentages), plus the
  collection image (snowman and hat) replacing `juletre.webp`.
- **Scenes:** 16 scenes, 16:9, ≥ 1600 × 900, no text, nisse drawn in. Same
  composition as Christmas works; change light and props (clearer winter
  daylight option, thaw and sun in late February).
- **Loose items:** about 8 to 10 per place as transparent webp, same sizes as
  the Christmas items.
- **Ornament images:** 16 snowman pieces (or equivalent) replacing the tree
  ornaments, plus the top hat as the crown.
- **Hero, `loftImage`, Loco poses:** new winter hero; Loco and the nisse can
  be reused with a scarf/hat variant.
- Art brief: extend `docs/tryllegarden-art-brief.md` with a winter section
  once the story is decided.

## Implementation plan

1. **Decide** story, collection, trick list, date for Barnas vinterdag.
2. **Season file.** Add `vinter` as a built-in pack, same shape as `jul` in
   `web/src/lib/tryllegardenSeason.ts` (consider moving each pack into its
   own file; the file is already 1000 lines). Register in `BUILT_IN_SEASONS`.
   `DEFAULT_SEASON_KEY` stays `jul` until winter is ready.
3. **Texts.** Intro, per-place intro/task/hints/done, tradition texts (winter
   customs, not Christmas), finale. English fields too if `englishEnabled`.
4. **Tricks.** Write the new `kitTrick` docs in `lukket`, then the
   `kitCollection` `vinterens-tryllesekk`; point `kitSlug` and each
   `trickSlug` at them.
5. **Audio.** New lines → `docs/tryllegarden-lyd/README.md` workflow.
6. **QA** in the `development` dataset first, then enable in Studio.
7. **Release:** merge to `main`, then release PR `main` → `prod`.

## Switching from Christmas to winter

`activeSeason` in Studio (`farmGameConfig`) is set by hand and nothing
switches it on 13 January. A reminder is scheduled for that day. When the
winter pack is merged and released, change `activeSeason` to `vinter`. Until
then, on 13 January either switch off the game (`isActive`) or leave Christmas
up. The automatic date-window switch described in the concept document is
still unbuilt; with two seasons it may now be worth building.


## Status: first version in code (11 December 2026)

- **File:** `web/src/lib/tryllegardenSeasonVinter.ts`, `buildVinter(jul)`, registered in `BUILT_IN_SEASONS`. Place keys, slots, level rules, map positions and nisse positions are inherited from the Christmas pack. `DEFAULT_SEASON_KEY` is still `jul`; set `activeSeason` to `vinter` in Studio to switch.
- **16 places**, slots 0–15. Akebakken (key `akebakken`, shown as «Årvollia») and Isdammen (`isdammen`) are extras, so the required-place counts per level are unchanged (5 / 8 / 10).
- **Mechanics changed from the plan:** Akebakken uses `rekkefolge` (not `tell`), Isdammen `monster`. Fuglehuset keeps `tell` with the existing hen/egg/Loco pictures. All other places keep their Christmas mechanic.
- **Tricks** (all in the kit `vinterens-tryllesekk`): Tunet Fargeskiftende tørkler, Fjøset Melkeforsvinning, Låven Snøfnugget som blir helt, Stallen Tankeleser-votten, Bakstehuset Pepperkaka som vet svaret, Stua Kortet du tenkte på, Stabburet Ball og vase, Lyktestien Kulene i papirkoppene, Porten Mynten bak øret, Akebakken Skiløypa, Isdammen Isbiten i snora. Klokketårnet, Skogen, Sykkelverkstedet and Fuglehuset have no trick yet (`trickNote`); the museum has no trick by design.
- **Pictures:** none new. Loose items use emoji; season-neutral Christmas scenes and items are reused (marked `TODO(art)` in the file); the map, hero and collection use the engine's drawn placeholders. The collection is named «Snømannen» but is still drawn as the placeholder fir until the snowman art exists.
- **Not done:** English texts, voice clips (new lines fall back to browser speech), kit cover image and contents list, Sanity-side overrides, automatic switch on a date.
- **Before launch:** review all texts and the reused scenes for Christmas details, test every trick physically, set `isVisible` on the kit, set `activeSeason`.
