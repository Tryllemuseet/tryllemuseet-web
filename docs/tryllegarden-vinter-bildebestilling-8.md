# Vinter på Tryllegården: bestilling nr. 8 (fire ikoner til knappene på kartet)

16. desember 2026. Fire små ikoner til knappene under kartet i vinterspillet. Stil, lys og tekniske krav ellers som i `docs/tryllegarden-vinter-bildebestilling.md`: samme malte, myke tegnestil som resten av vinterbildene, ingen tekst i bildene, webp (eller PNG som vi konverterer) med gjennomsiktig bakgrunn og uten skygge utenfor figuren.

I dag står det en emoji foran hver knapp (⛄ 📖 ❄️ 🔍). Spillet virker som før uten bildene, så hver rad kan leveres for seg og byttes inn uten at noe annet ryker.

## Felles krav

- **Størrelse:** 160 × 160 px, firkantet. Levér gjerne 320 × 320 px med samme innhold, så blir de skarpe på skjermer med høy oppløsning. Vi skalerer ned selv.
- **Les på liten flate:** ikonene vises på ca. 28–36 px på en mobil. Bruk én enkel, tydelig form med god kontur og få detaljer. Tenk «symbol», ikke «illustrasjon».
- **Samme motiv og vinkel på alle fire**, rett forfra, sentrert, med litt luft rundt (ca. 8 px på 160 px-versjonen).
- **Fargene** må vise godt mot både lys og mørk blå bakgrunn (knappene er lyse, men kortene i spillet har blå frostfarge).

## Ikonene

| # | Ikon | Fil (under `web/public/images/tryllegarden/ikon/`) | Knapp | Beskrivelse |
|---|---|---|---|---|
| 21 | Snømann | `snomann.webp` | «Se snømannen» | Hodet og overkroppen til en liten snømann med flosshatt og rødt skjerf. Samme snømann som i spillet, men forenklet til symbol. Smilende. |
| 22 | Tryllebok | `bok.webp` | «Mine triks» | En liten lukket bok med mørkeblå perm, en gul stjerne på forsiden og et rødt bokmerkebånd som stikker ut nederst. Boka er trylleboka til barna, så den kan gjerne se litt gammel og magisk ut. |
| 23 | Snøkrystall | `krystall.webp` | «Snøkrystaller» | Ett stort, symmetrisk seksarmet snøfnugg i lyseblått og hvitt, med fine greiner. Må være lett å skille fra snøfnuggene som alt finnes i spillet, så tegn det litt mer detaljert og tydelig enn et vanlig ❄️. |
| 24 | Forstørrelsesglass | `lupe.webp` | «Hvor så du?» | Et lite forstørrelsesglass med tre eller messing og en glassrute som skimter en liten blå refleksjon. Rolig og enkelt. |

## Hva jeg gjør når bildene kommer

- Bytter emojien foran hver av de fire knappene mot bildet (med `alt=""`, siden teksten på knappen alt sier hva den gjør).
- Bruker samme ikoner der de samme tingene vises andre steder: trylleboka som avatar på «Mine triks»-skjermen (i dag 📖) og i knappen på finalen, snøkrystallen i overskriften på krystallverkstedet.
- Sjekker at knappene fortsatt bryter pent på en smal mobil (320 px) og i engelsk versjon.
- Hvis noen av ikonene mangler, blir emojien stående for de det gjelder.

## Ikke i bestillingen

Alt annet vinterspillet bruker er levert (se bestilling nr. 7). Julepakken er uberørt.

## Status 16. desember 2026

Levert og lagt inn: alle fire ikonene (`ikon/snomann.webp`, `bok.webp`, `krystall.webp`, `lupe.webp`, 320 × 320 px, frilagt fra grå bakgrunn). De brukes på kartknappene, i overskriftene på «Mine triks», snøkrystallverkstedet og «Hvor så du?», og på «Mine triks»-knappen i finalen. Ingenting gjenstår fra denne bestillingen.
