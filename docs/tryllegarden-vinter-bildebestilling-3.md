# Vinter på Tryllegården: bestilling nr. 3 (nivåikoner)

Oppdatert 12. desember 2026. Gjelder bare de tre nivåknappene. Resten av kunsten står i bestilling nr. 2.

## Hva og hvorfor

Nivåknappene (øverst på skjermen og på startsiden) bruker i dag tre ikoner fra julesettet: en **strømpe** (Smånisse), en **flosshatt** (Tryllelærling) og en **stjerne** (Tryllemester). Strømpen og stjernen er juleaktige. Vi trenger tre vinterikoner i samme stil som resten av vinterbildene.

| Nivå | Alder | Ikon | Filnavn |
|---|---|---|---|
| Smånisse | 4–6 år | **Votter**: ett par røde votter med hvit mansjett, gjerne festet sammen med en snor | `pynt/nivaa-vinter-smanisse.webp` |
| Tryllelærling | 7–9 år | **Lue**: strikket lue med dusk, blå og hvit (som lua i Tunet) | `pynt/nivaa-vinter-laerling.webp` |
| Tryllemester | 10 år og oppover | **Snøkrystall**: stor, symmetrisk, seks armer, lys blå med hvit glans | `pynt/nivaa-vinter-mester.webp` |

Det skal være tydelig at de trappes opp: votter (enklest) → lue → krystall (mest «magisk»).

## Tekniske krav

- **Format:** webp med gjennomsiktig bakgrunn (RGBA).
- **Størrelse:** ca. 220 px høy (som de gamle: strømpe 138×220, hatt 220×189, stjerne 211×220). Større er greit, så lenge de er skarpe når de vises liten.
- **Bruk:** vises 1,5 × teksthøyde i knappene øverst (ca. 24 px) og 3 rem (ca. 48 px) på startsiden. De må derfor lese tydelig som **én enkel silhuett**, uten fine detaljer.
- **Stil:** samme malte, myke stil som `pynt/`-ikonene og vinterbildene. Ingen tekst, ingen ramme.
- **Farger:** holdes til vinterpaletten (blå `#2a6f97`, hvit, litt rødt og gult). Unngå juleaktig rødt og grønt sammen.
- **Ingen bakgrunn eller skygge** utenfor figuren. Spillet legger på en liten skygge selv.

## Hva jeg gjør når bildene kommer

Koden er klargjort (`levelIconUrls` på sesongen). Når de tre filene ligger i `web/public/images/tryllegarden/pynt/`, legger jeg inn tre linjer i `tryllegardenSeasonVinter.ts`. Julespillet beholder de gamle ikonene.
