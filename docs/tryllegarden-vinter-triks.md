# Vinter på Tryllegården: tricks per place

Status 12 December 2026. Source of truth: `web/src/lib/tryllegardenSeasonVinter.ts` (`trickSlug`, `trickAge`). The tricks themselves (`kitTrick`) live in the private `lukket` dataset; **no methods are listed here**.

The *task* is the mini-game inside the game. The *trick* is what the child does in real life afterwards and only appears on the trick card.

| Place | Trick | Age | Props |
|---|---|---|---|
| Tunet | Se farger med fingrene | 8 | wax crayons |
| Fjøset | Den svevende pappkoppen | 6 | paper cup |
| Låven | Snøfnugget som blir helt | 9 | paper |
| Stallen | Tankeleser-votten | 8 | 5 mittens |
| Bakstehuset | Kjeksen som vet svaret | 8 | biscuit, note |
| Stua | Knuten som forsvinner | 7 | yarn |
| Stabburet | Bananen som skjærer seg selv | 7 | banana, needle |
| Lyktestien | Kulene i papirkoppene | 8 | paper cups, foil |
| Klokketårnet | Tommelen som faller av | 6 | none |
| Skogen | Den magnetiske blyanten | 5 | pencil |
| Porten | Mynten bak øret | 9 | coin |
| Sykkelverkstedet | Perlen som klatrer | 5 | rubber band, bead |
| Fuglehuset | Pepperet som rømmer | 4 | water, pepper, dish soap |
| Tryllemuseet | Nøkkelkortet | 9 | deck of cards |
| Årvollia | Skiløypa | 8 | paper strips, tape |
| Isdammen | Isbiten i snora | 8 | ice cube, string, salt |

## Rules used

- Every trick in the game must work with household items. Tricks that need bought props (colour-changing scarves, the special cup for the milk trick, ball and vase) are **not** in the game; they stay in the kit `vinterens-tryllesekk` for buyers.
- Winter pack avoids Christmas items (the gingerbread trick became a biscuit trick; the slug `pepperkaka-som-vet-svaret` is unchanged so the link holds).
- `trickAge` is a recommendation shown on the card, set by hand. The game's levels do not change which trick is shown.

## In the kit but not in the game

- `fargeskiftende-torkler`, `melkeforsvinning`, `ball-og-vase` (bought props)
- `tryllekunstnerens-tre-regler` (not linked to a place)
- `kortet-du-tenkte-pa` (was at Stua until 2 January 2027; replaced to have fewer card and mind-reading tricks)

## Not verified

None of the tricks has been tried with real props or with children, and the texts are not yet reviewed by the museum. The kit is visible (`isVisible: true`, checked 2 January 2027); the winter season itself is only open through the preview link until `activeSeason` is switched.

## Tasks (oppgaver) in the game

The task is the mini-game inside the game. The places in bold use mechanics made for winter; the others keep the mechanics shared with the Christmas pack. Level sets the difficulty (Smånisse / Tryllelærling / Tryllemester).

| Place | Mechanic | Task |
|---|---|---|
| Tunet | finn | Find everything the nisse lost in the snow |
| Fjøset | rekkefolge | Put the steps of making cocoa in order |
| Låven | husk | Repeat the order the birds land in |
| Stallen | folg-traden | Follow the thread from the bow |
| Bakstehuset | monster | Which biscuit goes in the empty place |
| Stua | **speil** | Fill in the right half so the pattern mirrors the left half (grid 4×4, then 6×6) |
| Stabburet | **utenfor** | Tap the thing that does not belong in a pantry (4, 5 or 6 things) |
| Lyktestien | tenn | Light all the lanterns |
| Klokketårnet | husk | Repeat the order of the bells |
| Skogen | gjett | Read the clue, tap the tree the hare wants |
| Porten | **skygge** | Tap the costume that casts the shadow (3, 4 or 6 choices) |
| Sykkelverkstedet | **tannhjul** | Put the missing gears in the rabbit machine and crank it |
| Fuglehuset | tell | Count the big eggs or the big hens (Smånisse: eggs only) |
| Tryllemuseet | **tankeleser** | Ask Jan yes/no questions and find the card he is thinking of |
| Årvollia | **memory** | Find the pairs (4, 5 or 6 pairs, using the sledding cards) |
| Isdammen | rekkefolge | Put the steps of cutting an ice block in order |

Not built: sound recognition, mental rotation, reaction tests, "balance the scale" and "connect the path" (see the proposal in the session; they need new art, audio or interfaces).
