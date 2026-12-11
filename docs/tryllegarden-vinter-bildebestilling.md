# Vinter på Tryllegården – bilder som må tegnes

Bestilling til tegneren, utkast 11. desember 2026. Gjelder bare det **nye**
vinterspillet. Julebildene i `docs/tryllegarden-bildebestilling.md` og
`docs/tryllegarden-art-brief.md` er fasit for stil, figurer og tekniske krav;
dette dokumentet sier hva som er annerledes og hva som må lages.

Planen og spillets oppbygging: `docs/tryllegarden-vinter-plan.md`. Koden:
`web/src/lib/tryllegardenSeasonVinter.ts`. Spillet virker allerede med enkle
reservetegninger (emoji og tegnede bakgrunner), så bildene kan byttes inn ett
og ett.

## Stil og lys (avklar før tegning)

- **Samme tegnestil og figurer** som julespillet: flat bildebokstil, tydelig
  mørk strek, runde ansikter, store øyne, røde kinn.
- **Lys:** vinterdag, ikke julekveld. Klar, lav sol, lange blå skygger i snøen,
  litt tåkete himmel. Varmt lyktelys i vinduer og inne er fortsatt greit.
  Inne-scenene kan se ut som i jul, men **uten julepynt**: ingen julestjerner,
  grankvister, røde sløyfer, pepperkaker, tre med pynt eller adventslys.
- **Farger:** isblått, snøhvitt, låverødt, grangrønt og lyktegult. Ikke
  nattblå som hovedfarge.
- **Hattebånd** på tryllebarna og **nisseantrekk**: forslag er blått hattebånd
  og at nissen har et stripete skjerf (**avklar**).
- **Ingen tekst i bildene.** Ingen gjenkjennelige trylleapparater (kopper og
  kuler, beger), men flosshatt og tryllestav er greit.

## Tekniske krav

Som i julebestillingen. Scener: 16:9, minst 1600 × 900 px, nederste tredel
rolig. Kart: 4:3. Løse ting: gjennomsiktig bakgrunn, gjerne mange per ark.
Lever webp (eller PNG som vi konverterer). Filnavn under er der bildene skal
ligge i `web/public/images/tryllegarden/`, så de kan kobles inn uten at vi
renavner noe.

## 1. Kart, helt og samling (høyest prioritet)

| Bilde | Fil | Format | Innhold |
|---|---|---|---|
| Kart | `kart-vinter.webp` | 4:3 | Gården ovenfra en vinterdag, samme bygg og stier som `kart-jul.webp`, men med snø, frosne vann og ingen julepynt. Plassene under er prosent fra venstre og ovenfra. |
| Samling: snømann | `snomann.webp` | stående, høyde minst 900 px | En stor snømann **uten** hatt og tilbehør, lagt midt på tunet over kartet. Den skal ha god plass rundt seg til små figurer (se punkt 3). |
| Hatten | `snomann-hatt.webp` | gjennomsiktig | Tryllekunstnerens flosshatt, passer på snømannens hode. Er kronen når alt er samlet. |
| Åpningsbilde | `vinter-laven.webp` | 16:9 | Som `jul-laven.webp`: tryllebarna med kaninen i hatten, nissen ser på. Vinterdag, snø på taket. |
| Skjermen på slutten | `scene/vinterloftet.webp` | 16:9 | Som `scene/nisseloftet.webp` (nøkkelen og esken), men vinterlig. |

**Plassene på kartet** (x, y i prosent). Stedene 0–13 står som i dag.

| Sted | x, y | Merknad |
|---|---|---|
| Tunet | 62, 54 | åpen plass der snømannen står |
| Fjøset | 66, 37 | |
| Låven | 19, 38 | fuglebrett ved døra |
| Stallen | 43, 32 | |
| Bakstehuset | 88, 67 | røyk fra pipa |
| Stua | 66, 83 | |
| Stabburet | 42, 56 | |
| Lyktestien | 36, 82 | |
| Klokketårnet | 46, 9 | |
| Skogen | 9, 18 | |
| Porten | 21, 68 | |
| Sykkelverkstedet | 80, 22 | |
| Fuglehuset | 90, 43 | |
| Tryllemuseet | 27, 20 | |
| **Årvollia (akebakken)** | **7, 53** | **ny:** snødekt bakke med rester av det gamle hoppårnet, noen som aker |
| **Isdammen** | **64, 12** | **ny:** frossen dam bak gården, med skøytespor |

Kartknapper (valgfritt, ellers brukes emoji): Sykkelverkstedet og Tryllemuseet
har egne fra før. Resten er ikke tegnet i jul heller.

## 2. Scener (16:9)

Tegn bare det som er nytt. Tallene i kolonnen «Nissen» er hvor spillet venter
at nissen titter fram, i prosent fra venstre og ovenfra. Der det står «—»
legger spillet selv inn en liten nisselue, så nissen trenger ikke tegnes inn.

| Prioritet | Sted | Fil (`scene/`) | Innhold | Nissen |
|---|---|---|---|---|
| 1 | Årvollia | `akebakken.webp` | Bratt, snødekt bakke en vinterdag. Rester av et gammelt hoppårn står øverst. Kjelkespor ned bakken. Nederste tredel er rolig snø. | — |
| 1 | Isdammen | `isdammen.webp` | Frossen dam med blank is, skøytespor i sirkler og åttetall. Snødekte trær rundt, noen steiner ved kanten. Plass til mønsterspillet midt på isen. | — |
| 1 | Låven | `laven-vinter.webp` | Rød låve med snø på taket og et fuglebrett foran døra. Plass til seks fugler (se punkt 3). | — |
| 2 | Lyktestien | (egen bakgrunn) | Snødekt sti mellom trær en vinterdag, plass til fire til seks lykter i en rekke i nederste halvdel. **Ingen lykter i bildet.** | — |
| 2 | Tunet | `tunet-vinter.webp` | Samme tun som i jul, uten julepynt. Plass nederst til åtte løse ting i snøen. | 63, 19 |
| 2 | Stua | `stua-vinter.webp` | Peis, lenestol, kurv med garn og strikkepinner. **Ikke juletre.** | 88, 39 |
| 3 | Fjøset | `fjoset-vinter.webp` | Som i jul, uten julepynt. Kjele på bordet. | 90, 83 |
| 3 | Stallen | `stallen-vinter.webp` | Som i jul. Votter og skjerf henger til tørk på en snor. | 24, 50 |
| 3 | Bakstehuset | `bakstehuset-vinter.webp` | Som i jul, uten julekaker. Vaffeljern og en bolle. | 32, 37 |
| 3 | Stabburet | `stabburet-vinter.webp` | Samme hylleplassering som i jul (hyllene har plass til ti ting på to rader, se punkt 3). Ingen julemat. | 15, 61 |
| 3 | Klokketårnet | `klokketarnet-vinter.webp` | Som i jul. Sledebjeller henger på en bjelke. | 38, 47 |
| 3 | Skogen | `skogen-vinter.webp` | Snødekt skog en vinterdag, **dyrespor** (hare, rev, rådyr) i snøen. Plass til seks trær (se punkt 3). | 79, 56 |
| 3 | Porten | `porten-vinter.webp` | Gårdsporten en vinterdag, en snømann ved grinda. | 35, 71 |
| 3 | Sykkelverkstedet | `sykkelverkstedet-vinter.webp` | Som i jul, men med en **kjelke med bøyd meie** i stativet og en spark på veggen. | 9, 43 |
| 3 | Fuglehuset | `honsehuset-vinter.webp` | Som i jul. Loco kan ha skjerf. | 66, 59 |
| – | Tryllemuseet | (uendret) | Brukes som i jul. | |

«Prioritet 1» er de tre som er helt nye. «2» er stedene uten bilde i dag eller
med juletre/julepynt. «3» er der julebildet kan stå til det er byttet.

## 3. Løse tegninger

Gjennomsiktig bakgrunn. Størrelse som tilsvarende ting i julepakken.

**Nye ting** (emoji brukes til de er tegnet):

| Sted | Ting | Fil (`ting/`, `kort/` osv.) |
|---|---|---|
| Tunet | kjelke, skjerf, ski | `kjelke.webp`, `skjerf.webp`, `ski.webp` |
| Fjøset (seks trinnkort + to som ikke hører hjemme) | melk i kjelen, varm melken, rør inn kakao, hell i koppen, krem på toppen, bær ut koppen. Feil: snøball i koppen, salt | `kort/melk.webp`, `varme.webp`, `kakao.webp`, `kopp.webp`, `krem.webp`, `ut.webp`, `snoball.webp`, `salt.webp` |
| Stallen | lue, skjerf, sokk, støvel | `ting/lue.webp`, `skjerf.webp`, `sokk.webp`, `stovel.webp` |
| Bakstehuset (til mønsterspill) | vaffel, lapper, lefse, fastelavnsbolle, skolebrød, kanelbolle | `kaker/vaffel.webp` m.fl. |
| Stabburet | kjeks | `stabbur/kjeks.webp` |
| Porten (seks utkledninger) | snømann, skiløper, aker på kjelke, skøyteløper, tryllekunstner, brettkjører | `kostymer/snomann.webp` m.fl. |
| Årvollia (åtte trinnkort) | ta på lue og votter, finn kjelken, dra den opp bakken, sett deg til rette, skyv fra og ake, brems med føttene. Feil: badebukse, rulleskøyter | `kort/ake-*.webp` |
| Isdammen (seks figurer til mønster) | sirkel, stjerne, hjerte, snøfnugg, sol, måne, tegnet som spor på is | `isdammen/sirkel.webp` m.fl. |

**Gjenbrukes fra jul, ingen ny tegning nødvendig:** fugler (Låven), trær
(Skogen), bjeller (Klokketårnet), høner, egg og Loco (Fuglehuset), fastnøkler
(Sykkelverkstedet), lykt, vott, garn, gulrot og fotspor, og stabburshyllenes
øvrige ting.

**Valgfritt:** nisse og barn i vinterantrekk (skjerf og blått hattebånd),
Loco med skjerf. Gjelder alle poser; vurder om det er verdt det.

## 4. Pynt til snømannen (16 små tegninger)

Hvert sted gir ett lite bilde som havner på snømannen når barnet har spilt
stedet (som pynten på juletreet). Gjennomsiktig, omtrent 256 × 256 px.

| Sted | Bilde | Gjenbruk? |
|---|---|---|
| Tunet | snøfnugg | nytt |
| Fjøset | kakaokopp | nytt |
| Låven | blå fugl | `pynt/fugl-bla.webp` |
| Stallen | skjerf | nytt |
| Bakstehuset | vaffel | nytt |
| Stua | garnnøste | nytt |
| Stabburet | honningkrukke | nytt |
| Lyktestien | lykt | `pynt/lykt.webp` |
| Klokketårnet | sledebjelle | `pynt/gullbjelle.webp` |
| Skogen | gran | `pynt/gran.webp` |
| Porten | liten snømann | nytt |
| Sykkelverkstedet | fastnøkkel | nytt (sykkelbjella er jul-aktig) |
| Fuglehuset | egg | `honsehus/egg-1.webp` |
| Tryllemuseet | spillkort | nytt (emoji i dag) |
| Årvollia | kjelke | nytt |
| Isdammen | skøyte | nytt |

**Teknisk spørsmål før dere tegner:** i jul henger pynten på et tre, på
steder spillet bestemmer. På en snømann trenger vi i stedet faste plasser. Jeg
foreslår at pynten ligger **rundt** snømannen (som små figurer i en krans eller
på bakken), ikke på ham. Si fra om dere heller vil ha pynten på kroppen; da må
vi tegne snømannen med tydelige plasser og justere koden.

## 5. Trinnbilder til de nye triksene

Ligger i det lukkede området «Bak teppet» og vises først etter «Vis
hemmeligheten», så de skal **ikke** deles åpent. Ett til tre bilder per triks,
4:3, nærbilde av hender og rekvisitter:

1. **Kulene i papirkoppene:** de tre koppene i stabel med kula skjult mellom to av dem; koppene snudd på bordet.
2. **Skiløypa:** tre papirstriper: uten vri, med halv vri, med hel vri.
3. **Snøfnugget som blir helt:** to like snøfnugg, brettet pakke i hånden.
4. **Tankeleser-votten:** fem votter på rekke, den røde utpekt.
5. **Isbiten i snora:** snor over isbit i et glass, salt drysses på.
6. **Kortet du tenkte på:** de to figurene som står i beskrivelsen er enkle skisser jeg har laget; de kan tegnes om i samme stil.

De gjenbrukte triksene (Fargeskiftende tørkler, Ball og vase, Mynten bak øret,
Melkeforsvinning, Pepperkaka som vet svaret) beholder bildene de har.

## Oppsummert

| Hva | Antall |
|---|---|
| Kart, ny versjon | 1 |
| Snømann og hatt | 2 |
| Åpningsbilde og Vinterloftet | 2 |
| Scener (3 helt nye, resten oppdateres) | 15 |
| Nye løse ting | omtrent 45 |
| Pynt til snømannen (11 nye, 5 gjenbrukes) | 11 |
| Trinnbilder til triks | omtrent 10 |

**Foreslått rekkefølge:** (1) figurplansje med vinterantrekk, (2) kart og
snømann, (3) de tre nye scenene, (4) Lyktestien, Tunet og Stua, (5) løse ting
og pynt, (6) resten av scenene, (7) trinnbilder.


## Status: delivered 11 December 2026

Delivered and wired into `tryllegardenSeasonVinter.ts`: `kart-vinter`, `snomann`, `snomann-hatt`, `scene/vinterloftet`, and scenes for Tunet, Låven, Stua, Fjøset, Stallen, Bakstehuset, Stabburet, Klokketårnet, Skogen, Årvollia and Isdammen.

Still missing: opening picture (`vinter-laven`), scenes for Porten, Sykkelverkstedet (with kjelke) and Fuglehuset, the Tryllemuseet scene, and all loose items (emoji for now). The Tunet picture has a wreath on the door, and the ornament and item positions are still tuned for the Christmas pictures: check them in the browser.

### Second delivery (11 December 2026)

Wired in: scenes for Porten, Sykkelverkstedet and the new Skogen (with animal tracks); loose items for Tunet, Stallen, Bakstehuset, Stabburet (kjeks), Porten and Isdammen; step cards for Fjøset and Årvollia; all 11 new ornament pieces (`pynt/`).

Notes: the Stallen scarf (`ting/skjerf-stallen.webp`) is red and green, which reads as Christmas. Still missing: opening picture and the Fuglehuset scene. The six trick step pictures (section 5) were received but are deliberately **not** in the repo, since they show the methods; they belong in the private `lukket` dataset.
