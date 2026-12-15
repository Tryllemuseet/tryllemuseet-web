# Vinter på Tryllegården: bestilling nr. 7 (snømannen bygges, kaninmaskinen og vinduet)

15. desember 2026. Tre nye ting i vinterspillet trenger malte bilder. Stil, lys og tekniske krav ellers som i `docs/tryllegarden-vinter-bildebestilling.md`: samme malte, myke tegnestil som resten av vinterbildene, ingen tekst i bildene, webp (eller PNG som vi konverterer) med gjennomsiktig bakgrunn og uten skygge utenfor figuren.

Spillet virker allerede med enkle plassholdere (tegnet i kode eller emoji), så hver rad kan leveres for seg og byttes inn uten at noe annet ryker.

## 1. Snømannen som barnet bygger (høyest prioritet)

Barnet får en ny bit for hvert sted det har vært på, og velger selv hva som settes på snømannen. Derfor trenger vi snømannen i **lag**: en tom snømann og seksten deler som kan sitte på ham i vilkårlig rekkefølge.

**Viktig:** alle lagene leveres på **samme lerret, 1200 × 1600 px, gjennomsiktig bakgrunn**, med snømannen på nøyaktig samme sted i alle filene. Da legger vi dem bare oppå hverandre, og ingenting må plasseres for hånd. Hver fil inneholder bare sin egen del.

Snømannen er den samme som i dag (`snomann.webp`: tre runde snøkuler, malt og myk), men **uten ansikt, knapper og armer**. Delene må passe til de tre kulene: nederste kule nederst, midtkulen over, hodet øverst.

| # | Del | Fil (under `web/public/images/tryllegarden/snomann/`) | Beskrivelse |
|---|---|---|---|
| 1 | Nederste kule | `bunn.webp` | Den store nederste kula, med bløt skygge i snøen under. |
| 2 | Midtkule | `midt.webp` | Kula i midten. |
| 3 | Hode | `hode.webp` | Hodet, helt blankt. |
| 4 | Øyne | `oyne.webp` | To runde kullbiter på hodet. |
| 5 | Nese | `nese.webp` | Gulrotnese, peker litt mot høyre og ned. |
| 6 | Munn | `munn.webp` | Smil av små kullbiter. |
| 7 | Knapper | `knapper.webp` | Tre kullknapper på midtkula. |
| 8 | Skjerf | `skjerf.webp` | Stripete skjerf rundt halsen, den ene enden henger ned. Samme striper som nissens skjerf. |
| 9 | Armer | `armer.webp` | To grener, en på hver side av midtkula. |
| 10 | Votter | `votter.webp` | Røde votter på tuppen av grenene. Skal passe til armene (nr. 9), men leveres for seg. |
| 11 | Øreklokker | `orevarmere.webp` | Blå ørevarmere over hodet og ørene, uten å dekke ansiktet. |
| 12 | Kost | `kost.webp` | Nissens kost av never og kvister, lent mot snømannens ene side. Lik `pynt/kost.webp`, men tegnet i full størrelse. |
| 13 | Fugl | `fugl.webp` | En liten fugl (blåmeis eller rødstrupe) som sitter på hodet eller på en arm. |
| 14 | Lykt | `lykt.webp` | En liten lykt med varmt lys som henger på ei gren eller står ved foten. |
| 15 | Snøfnugg | `snofnugg.webp` | Noen store, pene snøfnugg som svever rundt snømannen. |
| 16 | Stjerne | `stjerne.webp` | En liten gul stjerne som svever over hodet. |

Hatten finnes allerede (`snomann-hatt.webp`) og kommer som før på toppen når finalen er spilt, så den skal **ikke** være med her. Sørg for at ingen del dekker stedet der hatten skal sitte (øverst på hodet), bortsett fra stjernen, som svever høyere opp.

Rekkefølge hvis det må deles opp: 1–3 først (uten dem er ikke snømannen noe), så 4–8, så resten.

Tips for tegneren: lag ett lag per del i samme fil, eksporter hvert lag for seg med hele lerretet synlig. Da blir plasseringen riktig av seg selv.

## 2. Kaninmaskinen (Sykkelverkstedet)

Tannhjulene tegnes i kode og trenger ikke bilder. Det som i dag er emoji, er endestasjonen i kjeden:

| # | Bilde | Fil | Størrelse | Beskrivelse |
|---|---|---|---|---|
| 17 | Flosshatt (lukket) | `ting/kaninhatt.webp` | 400 × 400 px | En svart flosshatt sett litt ovenfra, så man ser åpningen. Rolig bakgrunn, ingen kanin. |
| 18 | Kanin som titter opp | `ting/kanin-titter.webp` | 400 × 400 px | Samme hatt (samme vinkel og størrelse som nr. 17) med en hvit kanin som titter opp, ørene opp av hatten og små poter på kanten. Må passe oppå nr. 17. |
| 19 | Kanin som hopper ut | `ting/kanin-hopper.webp` | 300 × 300 px | Kaninen alene, midt i et glad hopp. |

## 3. Snøkrystallvinduet (valgfritt)

Barnet henger opp snøkrystaller de har tegnet, i et vindu. I dag er det en blå flate med en enkel ramme.

| # | Bilde | Fil | Størrelse | Beskrivelse |
|---|---|---|---|---|
| 20 | Vinduskarm | `ting/vindu-ramme.webp` | 1200 × 800 px | Et gammelt trevindu med hvit eller låverød ramme, sett rett forfra. **Selve ruta er gjennomsiktig** (vi legger kodetegnede krystaller bak). Litt rim i hjørnene. En vinterkveld skimtes ikke utenfor, siden ruta er tom. |

## Hva jeg gjør når bildene kommer

- Nr. 1–16: bytter ut kodetegnede deler med bildene. Kommer bare noen av dem, brukes de, og resten blir stående som plassholdere.
- Nr. 17–19: bytter emojien 🎩🐰 mot bildene i kaninmaskinen.
- Nr. 20: bytter rammen i krystallverkstedet.
- Sjekker størrelsene på mobil (en liten skjerm) før jeg legger dem inn.

## Ikke i bestillingen

Alt annet vinterspillet bruker er levert (se bestilling nr. 6). Julepakken er uberørt.

## Status 15. desember 2026

Levert og lagt inn: alle seksten snømannlag (`snomann/*.webp`), flosshatt og kanin i hatt (`ting/kaninhatt.webp`, `ting/kanin-titter.webp`; kaninen skal bli i hatten, så `kanin-hopper.webp` ligger klar men er ikke i bruk ennå) og vinduskarmen (`ting/vindu-ramme.webp`, beskåret i koden). Alt er fra denne bestillingen; ingenting gjenstår.
