# Vinter på Tryllegården: samlet bestilling (alt som mangler)

Oppdatert 12. desember 2026. Dette er én samlet liste over alle bilder som ennå ikke er levert. Den erstatter ikke bestilling nr. 2 og 3, men samler dem. Stil, lys og tekniske krav står i `docs/tryllegarden-vinter-bildebestilling.md`: samme malte stil, vinterdag, ingen julepynt, ingen tekst i bildene, scener 16:9 minst 1600 × 900 px, gjennomsiktig bakgrunn (webp) på løse ting.

Alle andre bilder som vinterspillet bruker, finnes og er sjekket mot filene i repoet.

## Må lages

| # | Bilde | Fil (under `web/public/images/tryllegarden/`) | Beskrivelse |
|---|---|---|---|
| 1 | Lyktestien, scene | `scene/lyktestien-vinter.webp` | Snødekt sti mellom trær en vinterdag, med en rolig, jevn snøflate i nederste halvdel. **Ingen lykter i bildet**: spillet legger fire til seks lykter i en rekke over snøen. I dag vises en nattehimmel som ikke passer til de andre stedene. Nissen titter fram nederst til venstre, så la den kanten være åpen. |
| 2 | Fuglehuset uten Loco | `scene/honsehuset-vinter.webp` (ny versjon) | Samme vinterbilde som i dag, men **uten papegøyen Loco**. Spillet legger sin egen Loco oppå og lar ham danse; i dag er dansen skrudd av fordi bildet har Loco malt inn. Alternativ: behold bildet og tegn Loco med skjerf i samme stil (`honsehus/loco.webp`, `loco-danser.webp`, `loco-skra-1.webp`, `loco-skra-2.webp`). |
| 3 | Nivåikon Smånisse | `pynt/nivaa-vinter-smanisse.webp` | Votter: ett par røde votter med hvit mansjett, gjerne festet sammen med en snor. |
| 4 | Nivåikon Tryllelærling | `pynt/nivaa-vinter-laerling.webp` | Strikket lue med dusk, blå og hvit (som lua i Tunet). |
| 5 | Nivåikon Tryllemester | `pynt/nivaa-vinter-mester.webp` | Snøkrystall: stor, symmetrisk, seks armer, lys blå med hvit glans. |

Krav til ikonene (3–5): RGBA webp, ca. 220 px høye, uten bakgrunn og skygge. De vises helt ned i ca. 24 px, så de må lese som én enkel silhuett. Trappes opp i «magi»: votter, lue, krystall. Vinterpalett (blå `#2a6f97`, hvit, litt rødt og gult). Detaljer i `docs/tryllegarden-vinter-bildebestilling-3.md`.

## Bør vurderes

| # | Bilde | Fil | Beskrivelse |
|---|---|---|---|
| 6 | Nissens ansikt (se bestilling nr. 5) | `ansikt/nisse.webp` | Er fortsatt julenissen. Tegn om etter folketroen (besluttet 11.12.2026): liten, gammel mann på størrelse med en guttunge, langt grått eller hvitt skjegg, rød topplue, grå vadmelsklær. Ingen julenisse-drakt. |
| 7 | Nissen i full figur, tre poser | `figur/nisse-grubler.webp`, `nisse-klapper.webp`, `nisse-vinker.webp` | Samme utseende som nr. 6, i de samme tre posene som i dag. Bør lages sammen med nr. 6 så de passer. |
| 8 | Barna i vinterantrekk | `figur/gutt-*.webp`, `figur/jente-*.webp` (4 + 4) og `ansikt/gutt-*.webp`, `ansikt/jente-*.webp` (4 + 4) | Blått hattebånd og stripete skjerf. Valgfritt: avgjør om det er verdt arbeidet. Hvis det gjøres, bør alle åtte posene i begge settene byttes samtidig. |

## Rekkefølge

1. Lyktestien (1) og Fuglehuset (2): det er de to stedene der scenen ikke passer.
2. Nivåikonene (3–5): små, raske, og knappene er synlige på alle skjermer.
3. Nissen (6 og 7) samlet.
4. Barna i vinterantrekk (8), hvis ønsket.

## Hva jeg gjør når bildene kommer

- Scener og ikoner: legger filene inn, slår på Loco-dansen i Fuglehuset og legger til `levelIconUrls` på vintersesongen.
- Nissen og barna: bytter filene i `ansikt/` og `figur/`. Siden julespillet bruker de samme filene, lager jeg egne vinterfiler (for eksempel `nisse-vinter.webp`) i stedet for å overskrive dem, slik at julespillet beholder sitt utseende.

## Status 12. desember 2026

Levert og lagt inn: Lyktestien (1), Fuglehuset uten Loco (2; Loco tegnes av spillet og danser igjen) og de tre nivåikonene (3–5). Gjenstår: nissen (6 og 7, se `docs/tryllegarden-vinter-bildebestilling-5.md`) og eventuelt barna i vinterantrekk (8).

## Tillegg 13. desember 2026

Porten bruker midlertidig emojien 🧹 som pynt (snømannen i porten ble byttet ut, siden den ellers ble en snømann rundt en snømann). Bestilling: en **kost** (nissens, av never og kvister) som pynt-ikon: `pynt/kost.webp`, RGBA webp, ca. 220 px høy, uten bakgrunn, i samme stil som `pynt/skjerf.webp`. Når den er levert, settes `ornament`/`ornamentImageUrl` på `porten` i `tryllegardenSeasonVinter.ts`.

**Skrujern i Sykkelverkstedet (13. desember 2026).** Fastnøklene er byttet ut med skrujern, så vinterspillet ikke gjentar julespillets verktøy. Seks hjemmelagde plassholdere ligger i `verktoy/skrujern-1.webp` til `skrujern-6.webp` (høyde 124, 156, 184, 203, 222 og 250 px, loddrett, tuppen opp, i økende lengde) og `pynt/skrujern.webp` (premien, 250 × 256 px, skrått). Bestilling: malte skrujern i samme stil som fastnøklene (`verktoy/nokkel-1.webp` til `-6.webp`), med samme filnavn og mål, så de bare kan erstatte plassholderne.


## Snow globe (replaces the peeking nisse in the winter pack)

A snow globe is hidden at every place instead of the nisse peeking out (`season.seek` in `tryllegardenSeasonVinter.ts`). Current file `web/public/images/tryllegarden/titt/snokule.webp` is a generated placeholder (256×256, transparent background). Replace it with a painted snow globe in the game's style (a small farm with snow inside the glass, a wooden base), same filename and size. The hiding positions are the old `nisseX`/`nisseY` of each place; some may need nudging once the real picture is in.
