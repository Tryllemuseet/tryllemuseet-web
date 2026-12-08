# Tryllegården: feedback form (Microsoft Forms)

The game has a small link for grown-ups, «🛠️ Meld fra om feil eller gi oss tilbakemelding (for voksne)». It appears in two places:

- at the bottom of the map (where = `Kartet`)
- on every trick card, inside «Til voksne» (where = `<place title> – triks`)

The link opens a Microsoft Forms form in a new tab. The game stores nothing and sends nothing itself. The form URL is set in Studio → **Tryllegården: Innstillinger** → «Skjema for tilbakemeldinger (lenke)» (`farmGameConfig.feedbackUrl`). If the field is empty, the link is hidden. Only `https://` links are used.

## Placeholders the game fills in

If the URL contains any of these placeholders, the game replaces them with URL-encoded values. They can be raw (`{sted}`) or encoded (`%7Bsted%7D`), and both forms work.

| Placeholder | Example value | What it is |
|---|---|---|
| `{sted}` | `Kartet`, `Fjøset – triks` | where the adult clicked |
| `{niva}` | `Tryllelærling` | chosen level |
| `{fremgang}` | `6 av 14 steder, finale sett (jul)` | progress and season key |
| `{enhet}` | `mobil 390×844` | mobil/nettbrett/PC plus window size |
| `{nettleser}` | `Safari på iOS` | browser and OS (coarse, from the user agent) |
| `{versjon}` | `a1b2c3d` | git commit of the deployment (`lokal` locally) |

None of these values identify a person.

## The form (questions in Norwegian, as shown to respondents)

**Title:** Tryllegården – meld fra om feil eller gi oss tilbakemelding

**Description:**
> Takk for at dere spiller Tryllegården! Dette skjemaet er for voksne. Skriv gjerne hva som skjedde, men **ikke skriv barnets navn** eller andre personopplysninger om barnet. Feltene nederst er fylt ut automatisk av spillet (hvor dere var, nivå og hvilken enhet dere bruker), slik at vi lettere finner feilen. Dere trenger ikke endre dem.

1. **Hva gjelder det?** (Choice, required, multiple answers allowed)
   - Noe virket ikke / spillet hang seg opp
   - Feil i tekst eller stavefeil
   - Lyd eller stemme
   - Et spill var for vanskelig eller for lett
   - Trikset var vanskelig å forstå
   - Ros eller en idé
   - Annet
2. **Fortell hva som skjedde** (Text, long answer, required)
   Subtitle: «Hva gjorde dere, og hva skjedde? Hvis noe ble feil: hva trodde dere skulle skje?»
3. **Hvor gammelt er barnet som spilte?** (Choice, optional): Under 4 år · 4–6 år · 7–9 år · 10–12 år · Eldre
4. **Hvor godt likte barnet spillet?** (Rating, 5 stars, optional)
5. **Hva likte barnet best?** (Text, short, optional)
6. **Var det noe barnet ikke likte, eller ga opp?** (Text, short, optional)
7. **Vil du ha svar fra oss?** (Text, short, optional)
   Subtitle: «Skriv e-postadressen din hvis du vil at vi skal svare. La feltet stå tomt ellers.»

Section heading «Fylles ut automatisk av spillet – trenger ikke endres», then six short text fields, all optional:

8. Sted
9. Nivå
10. Fremgang
11. Enhet
12. Nettleser
13. Versjon

(Microsoft Forms has no true hidden fields. Putting these last under a clear heading is the usual workaround.)

## Settings

- **Who can respond:** «Alle kan svare» (no sign-in). The form must work for parents on their phones without a Microsoft account.
- «Begrens til ett svar»: **off** (that needs sign-in).
- «Registrer navn»: off (not available without sign-in anyway).
- «Vis takkemelding»: on, for example: «Tusen takk! Nissen og tryllekunstnerne på Tryllemuseet leser alt vi får inn.»
- Email notification for each new response: on (Responses → «…» → «Få e-postvarsel for hvert svar»), sent to the person who follows up.
- **File upload is not used.** In Microsoft Forms it requires respondents to sign in, which would stop most parents. Ask for a description instead; follow up by email when a screenshot is needed.
- Optionally set a **closing date** after the season (e.g. 31 January) and reopen it next season.

## Getting the prefilled link

1. Create the form as above.
2. In Forms: «…» (top right) → **«Få forhåndsutfylt URL»** (Get pre-filled URL).
3. Type the placeholders as the answers in the six fields: `{sted}`, `{niva}`, `{fremgang}`, `{enhet}`, `{nettleser}`, `{versjon}`. Leave the other questions empty.
4. Click «Få forhåndsutfylt URL» and copy the link. It ends with something like `&r8=%7Bsted%7D&r9=%7Bniva%7D…`, which is fine.
5. In Studio → Tryllegården: Innstillinger, paste it into «Skjema for tilbakemeldinger (lenke)» and publish. The page is rendered on demand, so the link appears within the CDN cache window without a rebuild.
6. Test it: open the game, go to the map, click the link and check that the six fields are filled in.

## Abuse and privacy

- The form is anonymous; the game sends nothing on its own. Forms has built-in spam protection, and the URL is only shown inside the game.
- If the form gets abused: clear the Studio field (the link disappears) or close the form in Forms. You can make a new form and paste in the new link.
- Delete responses after they are handled, and at the latest after the season, so no personal data (email addresses) is kept longer than needed.
