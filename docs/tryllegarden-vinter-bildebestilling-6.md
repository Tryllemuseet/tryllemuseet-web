# Vinter på Tryllegården: bestilling nr. 6 (plassholdere som skal males)

14. desember 2026. Dette er alt som i dag er en generert plassholder eller en emoji, og som bør erstattes med malte bilder. Stil, lys og tekniske krav ellers som i `docs/tryllegarden-vinter-bildebestilling.md`: samme malte, myke tegnestil som resten av vinterbildene, ingen tekst i bildene, RGBA webp med gjennomsiktig bakgrunn og uten skygge utenfor figuren.

Hver rad kan leveres for seg. Filnavn og mål står i tabellen; leveres de med samme navn og mål, bytter jeg bare filen. Unntaket er kartknappen (nr. 5), der jeg må endre litt kode når bildet kommer.

| # | Bilde | Fil (under `web/public/images/tryllegarden/`) | Størrelse | Beskrivelse |
|---|---|---|---|---|
| 1 | Snøkule (skjult på hvert sted) | `titt/snokule.webp` | 256 × 256 px | En liten snøkule: rund glasskule med en snødekt gård (rødt hus, en eller to graner) og snø som danser inni, på en trebase. Skal lese tydelig ned til ca. 44 px og glitre litt, siden barnet skal finne den skjult i scenene. |
| 2 | Skrujern, seks lengder | `verktoy/skrujern-1.webp` til `skrujern-6.webp` | høyde 124, 156, 184, 203, 222 og 250 px, loddrett, tuppen opp | Samme skrujern i seks lengder, i samme stil som fastnøklene (`verktoy/nokkel-1.webp` til `-6.webp`). Skaft av tre eller rødt plast, stålspiss. Samme farge og form på alle, bare lengden er ulik (barnet skal sortere etter lengde). |
| 3 | Skrujern, premie | `pynt/skrujern.webp` | 250 × 256 px, skrått | Ett skrujern som pynt-ikon, skrått, i samme stil som `pynt/skjerf.webp`. |
| 4 | Kost (premie i Porten) | `pynt/kost.webp` | ca. 220 px høy | Nissens kost av never og kvister, som pynt-ikon i samme stil som `pynt/skjerf.webp`. Når den er levert, setter jeg `ornamentImageUrl` på Porten. |
| 5 | Kartknapp (øverst til venstre) | `ikon/kart.webp` (ny) | 160 × 160 px | Et lite brettet kart med en rød nål eller et rødt kryss, gjerne en stiplet sti. Må lese tydelig ned til ca. 28 px og passe både i vinter og jul, så hold paletten nøytral (pergamentbeige, blå dam, grønne og røde detaljer). I dag er det emojien 🗺️. |

## Valgfritt, hvis det er tid

- **Nissen hvisker** (hånda foran munnen) til knappen «Nissen hvisker»: `figur/nisse-vinter-hvisker.webp`, ca. 600 px høy, samme utseende som de andre vinterposene av nissen (`docs/tryllegarden-vinter-bildebestilling-5.md`).

## Hva jeg gjør når bildene kommer

Nr. 1–4: bytter filene (samme navn og mål), ingen kodeendring. Nr. 5: legger inn bildet i toppknappen med emojien som reserve. Hvis posisjonen til snøkulen på et sted ser rar ut med det ferdige bildet (den ligger der nissen tittet fram fra før), justerer jeg den.

## Ikke i bestillingen

Alt annet vinterspillet bruker er levert og lagt inn (se status i bestilling nr. 1 og 5).

## Status 14. desember 2026

Alt i bestillingen er levert og lagt inn: snøkulen (`titt/snokule.webp`), de seks skrujernene (`verktoy/skrujern-1` til `-6`, nå 137–250 px høye og smalere enn plassholderne; `size` i vinterpakken er justert til de nye høydene), skrujern som premie, kosten (Porten bruker `pynt/kost.webp`), kartknappen (`ikon/kart.webp`, brukt i toppknappen i alle sesonger) og den hviskende nissen (`figur/nisse-vinter-hvisker.webp`, vises på knappen «Nissen hvisker» i vinterpakken via `nisseWhisperUrl`).
