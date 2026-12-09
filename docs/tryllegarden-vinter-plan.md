# Vinter på Tryllegården: plan (draft, December 2026)

Status: **planning only, nothing built.** Decisions marked **(decide)** need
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
  subtitle: **«Vinternissens hemmelighet»**. The nisse is still the host.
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
| 4 | Bakstehuset | `monster` | Repeat the pattern of waffles, buns and cocoa cups | Pepperkaka som vet svaret | A prediction effect with food-themed cards |
| 5 | Stua | `flett` | Knit/weave a winter pattern in blue and white | Gå gjennom et julekort | A paper-folding effect (hole in a card) |
| 6 | Stabburet | `forandret` | What changed on the shelves: jars of preserves, frozen berries | Klementinen som teller | A counting or number effect with fruit |
| 7 | Lyktestien | `tenn` | Light the lanterns in order, then repeat in winter-sky order | Tankeleser-lysene | A mind-reading effect with candles/lights |
| 8 | Klokketårnet | `husk` | Remember the order of the ringing bells (sleigh bells) | Bjella som lystrer | A «bell obeys» effect |
| 9 | Skogen | `gjett` | Guess the animal from tracks in the snow (clues) | Binders som kobler seg | A linking-objects effect |
| 10 | Porten | `gjett` | Guess who is behind each winter costume (Kjerringa, snowman, ski jumper…) | Mynten bak øret | A coin effect |
| 11 | Sykkelverkstedet | `sorter` | Sort sleds and kicksleds by size (spark/kjelke, see `tryllegarden-neste-steder.md`) | Pendelen som lystrer | A pendulum / balance effect |
| 12 | Fuglehuset | `tell` | Count eggs and hens with Loco, winter feed instead of eggs only | (see Christmas pack) | A counting effect with Loco |
| 13 | Tryllemuseet | `forandret` | Jan swaps cards; add the winter-day card workshop | `trickNote` only | Keep `trickNote`; point to Barnas vinterdag |
| 14 | **Akebakken** (new) | `tell` | Count the sledders on each run, then which sled came last | none in Christmas | A trick with a «sled» object, e.g. an object that slides or comes back |
| 15 | **Isdammen** (new) | `monster` | Repeat the pattern the skaters draw on the ice (circles, eights, stars) | none in Christmas | An ice/«frozen» effect, e.g. something that is stuck and then released |

Open question for the order of work **(decide)**: do we keep every mechanic
as it is (fastest, lowest risk) or let two or three places change mechanic
for variety? Recommendation: keep all 14 existing places as they are for the first version.

**Slot limit.** The save code holds 16 slots (0–15). Christmas uses 0–13, so
Akebakken and Isdammen fill the last two. Winter cannot get more places
without a new save-code version. Because the season tag differs, winter may
reuse slots 14–15 independently of Christmas.

**Isdammen** is on the other side of the farm, behind the buildings in the
museum's picture of the area (hiking route: ut.no/turforslag/116815). On the
map it belongs at the back, top, away from the barn; exact percentages are
decided when the map is drawn. Akebakken (the sledding hill) is the winter
counterpart of the tunet and should sit on a slope at the edge of the map.
**(decide)** whether to keep Akebakken as a real hill on the farm or a generic one.

## Trick suggestions (decide)

Effects only, kid-friendly (age 6+), cheap props, and a winter theme. Pick
about ten for the kit; about five can be shared with other kits.

1. **Snøfnugget som blir hel** (paper snowflake cut and restored)
2. **Vottene bytter farge** (colour change with scarf or mitten)
3. **Snøballen som forsvinner** (ball vanishing)
4. **Tankeleser-votten** (prediction with mittens/cards)
5. **Tauet i skiløypa** (cut and restored rope)
6. **Kortet som hopper til toppen** (card trick, links to Tryllemuseet)
7. **Mynten i snøen** (coin vanishing)
8. **Snømannens alder** (number trick with a guaranteed answer)
9. **Kakaokoppen som ikke tømmes** (cup effect)
10. **Isbiten som holder** (an object that stays stuck, for Isdammen)

Check Studio → Bak teppet (lukket) → Tryllebeskrivelser for which of these
(or close variants) already exist as `kitTrick` before writing new ones.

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
