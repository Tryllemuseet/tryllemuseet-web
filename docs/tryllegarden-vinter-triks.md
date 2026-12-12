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
| Stua | Kortet du tenkte på | 9 | 21 cards |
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

## Not verified

None of the tricks has been tried with real props or with children, and the texts are not yet reviewed by the museum. The kit is still hidden (`isVisible: false`).
