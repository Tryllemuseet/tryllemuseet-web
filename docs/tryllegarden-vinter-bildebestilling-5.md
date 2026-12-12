# Vinter på Tryllegården: bestilling nr. 5 (fjøsnissen)

12. desember 2026. Nye bilder av nissen, tegnet etter folketroen. Stil og tekniske krav ellers som i `docs/tryllegarden-vinter-bildebestilling.md` (samme malte, myke tegnestil som resten av vinterbildene, ingen tekst i bildene).

## Hvem er han

Fjøsnissen: en liten, gammel mann på størrelse med en guttunge. Han bor på gården, passer dyra og kan være litt slu og tverr, men er snill innerst inne. I spillet er han den som tuller med lyktene, mister tellingen og «røper ingenting» om triksene. Han skal være litt komisk og varm, aldri skummel.

## Utseende (må være likt på alle bildene)

- **Alder og kropp:** gammel, rynket og vennlig ansikt, stor rund nese (litt rød av kulden), små lyse øyne under buskete øyenbryn. Liten og tettbygd, omtrent som et barn på 6–7 år.
- **Skjegg:** langt, **grått eller hvitt**, det dekker haka og brystet. Munnen skal knapt synes under barten.
- **Lue:** **rød, høy og spiss topplue**, litt skeiv, gjerne med en liten lapp eller søm.
- **Klær:** **grå bondeklær av vadmel**: grov grå jakke eller trøye, bukse i samme tøy, tykke grå sokker og tresko eller enkle skinnsko. Litt lappet og slitt, men ren.
- **Ikke:** julenissedrakt, rød pelskant, hvit dott på lua, sekk med gaver, rødt og hvitt «jul». Ingen overdrevet mage.
- **Vinter:** han kan ha et stripete skjerf i blått og hvitt (samme som barna) og strikkede votter. Fortsatt grå vadmelsklær under.
- **Farger:** grått, rødt (lua) og hvitt (skjegget), med litt blått fra skjerfet. Passer til vinterpaletten (`#2a6f97`).

## Bildene

Alle med gjennomsiktig bakgrunn (webp, RGBA), uten skygge utenfor figuren.

| # | Bilde | Fil (under `web/public/images/tryllegarden/`) | Størrelse | Beskrivelse |
|---|---|---|---|---|
| 1 | Ansikt | `ansikt/nisse-vinter.webp` | 400 × 400 px (vises ned til ca. 64 px) | Hode og skuldre, rund utsnitt som barnas ansikter. Han ser litt lur ut og smiler under skjegget. Må lese tydelig i liten størrelse: lue, nese og skjegg. |
| 2 | Full figur: grubler | `figur/nisse-vinter-grubler.webp` | ca. 600 px høy | Står med hånden under haka og ser opp, som om han prøver å huske noe. |
| 3 | Full figur: klapper | `figur/nisse-vinter-klapper.webp` | ca. 600 px høy | Klapper i hendene (votter), blid og fornøyd. |
| 4 | Full figur: vinker | `figur/nisse-vinter-vinker.webp` | ca. 600 px høy | Vinker med en hånd, smiler. |

De tre posene i full figur har samme proporsjoner som i dag (høyde omtrent 1,5 ganger bredde), slik at de passer inn i scenene uten at jeg må flytte dem.

Valgfritt, hvis det er tid: **titter fram** (bare hode og hender, halvt skjult bak en kant) som skal kunne ligge nederst i en scene, og **hvisker** (hånda foran munnen) til knappen «Nissen hvisker».

## Hva jeg gjør når bildene kommer

Siden julespillet bruker de gamle nissebildene, lager jeg egne filnavn for vinter (`-vinter`) i stedet for å overskrive. Jeg legger inn en vinteroverstyring for nissens ansikt og poser i vintersesongen, slik at julespillet beholder sin nisse.

## Status 12. desember 2026

Levert og lagt inn: ansikt (`ansikt/nisse-vinter.webp`, brukt i replikkene via `nisseFaceUrl` på vintersesongen) og de tre posene (`figur/nisse-vinter-grubler|klapper|vinker.webp`). Posene i full figur er lagret, men vises ikke i spillet ennå: vinterspillet bruker egne scener der julespillet bruker figurene. Gjenstår valgfritt: «titter fram» og «hvisker».

**Barna:** vinterversjonene av Trym og Tiril (svart flosshatt med blått bånd, blått skjerf og strikkegenser) er levert som arker med fire poser. Ansiktene er klippet ut og ligger i `ansikt/vinter/` (`gutt|jente-hei|jubler|overrasket|peker.webp`); vintersesongen peker dit via `childFaceDir`. Posene er brukt slik: *hei* = vinker, *jubler* = klapper, *peker* (spørsmål) = grubler, *overrasket* (utrop) = viser fram med tryllestav. Arkene med uteklær (lue og jakke) og med genser uten hatt er ikke brukt.
