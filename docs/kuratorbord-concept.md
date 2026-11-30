# Kuratorbord — Concept & Technical Design

A closed curator workflow for "Magiens hvem er hvem" (`biography`), "a bit
like Wikipedia": invited curators search the register and propose
corrections, additions and new entries, **always with a source**. An editor
approves or rejects each proposal. Nothing reaches the website until an
editor publishes the biography.

Status (2026-11-30): phase 1 built in Sanity Studio (this document). The
proposal and decision behind it: the project lead chose "Kuratorbord i
Studio" over a separate curator page on the website (planned as phase 2).

## Roles

| Role | Sanity role | Can |
|---|---|---|
| Curator (10–20 invited people) | Contributor | Read everything, create and edit proposals (drafts). `biography` is read-only for them (`readOnly` in `schemaTypes/biography.ts`, via `schemaTypes/roles.ts`). |
| Editor | Editor / Administrator | Approve, reject, publish. |

The project is on Growth (Non-Profit) with 25 members included, so 20
curators fit. Custom roles are not available on this plan, which is why the
Studio enforces the curator limits in the UI (read-only biography, editor-only
actions). The API itself does not stop a contributor from creating biography
drafts; a draft never reaches the website without an editor publishing it.

⚠️ To verify with the first invited curator (test account): that the
Contributor role can create and edit `drafts.forslag.*` documents. If not, the
fallback is to give curators the Editor role and rely on the Studio limits.

## Data model

### `biographySubmission` ("Endringsforslag (Hvem er hvem)")

`schemaTypes/biographySubmission.ts`. One proposal per document:

- `status`: `til-vurdering` → `trenger-kilde` / `godkjent` / `avvist` (set only by the actions)
- `kind`: `retting`, `tillegg`, `ny`, `dublett`, `kontroll` (known error, unknown right value), `skjul`
- `biography` (reference), or `proposedName` for `ny`; `duplicateOf` for `dublett`
- `changes[]`: `{ field, proposedText | proposedDate (partialDate), evidence, previousValue }`. `field` is an allowlist (`CHANGEABLE_FIELDS`); `annet` is never applied automatically. `evidence`: `dokumentert` / `omstridt` / `legende`
- `rationale` (required), `sources[]` (required, min 1): `{ sourceRef → source | citation, sourceType, url (URN for nb.no), quote (≤ 300), weight, access }`
- `sensitive`, `origin` (`kurator` / `forskning` / `selvbetjening`), `submittedBy/At`, `reviewerNote`, `reviewedBy/At`, `createdBiographyId`, `importKey`

**Privacy.** `production` is a public dataset, so proposals get an `_id`
under `forslag.` (`SUBMISSION_ID_PREFIX`). Sanity never serves documents whose
ID contains a `.` to unauthenticated requests (the same mechanism
`privateDoc.ts` describes). They are created only from the Kuratorbord list or
the «Foreslå endring» action; "+ Create" and "Duplicate" are hidden for the
type, and a document validation blocks publishing one without the prefix.
**Never attach images or files to a proposal**: asset documents are listable
by anyone in a public dataset. A separate private dataset was not an option:
the plan allows 3 datasets and all 3 are in use.

No web query reads this type, and it is not in the "Deploy test" webhook
filter, so writing proposals triggers no builds.

### `source` additions

`sourceWeight` (primær / sekundær / egenpresentasjon / muntlig), `access`
(open / restricted), `rightsStatus` (free / clearance needed / not
applicable), and the types `program` and `magazine`. All optional, nothing
existing changes.

## Studio

- **Kuratorbord** (top of the desk, `structure.ts`): Til vurdering, Trenger
  bedre kilde, Fra forskningsprosjektet, Følsomme forslag, Godkjent, Avvist,
  Alle forslag; worklists of biographies that need an update, have no
  sources, no birth year, or were never verified.
- **Actions** (`schemaTypes/components/biographySubmissionActions.tsx`, wired
  in `sanity.config.ts`):
  - On a biography: **Foreslå endring** creates `drafts.forslag.<uuid>` linked
    to the person and opens it.
  - On a submission (editors only): **Godkjenn** creates registry `source`
    documents for free-text citations, writes the change into a **draft** of
    the biography (dates as `partialDate`, aliases appended, `fullBio` gets a
    new paragraph), adds source references, sets `lastVerified`, appends a
    line to `editorNote` (with anything that must be done by hand, including
    disputed values where both versions should be mentioned), stores
    `previousValue` per change, and saves the submission as decided. `ny`
    creates a new draft biography. **Trenger bedre kilde** and **Avvis**
    require `reviewerNote`. The default Publish action is removed for this
    type, so every decision goes through these actions.

The editor then reviews the biography draft and publishes it as usual. Sanity
keeps document history for 90 days; the approved submissions are the
permanent change log (who, when, what, source).

## Research import

`scripts/import-research-submissions.mjs` turns the research project's
person list (`personliste-1900-2026.json`) into proposals with origin
`forskning` and status `til-vurdering`: register errors, death years missing
from `deathDate`, a disputed birth year, possible duplicates, newspaper
activity periods and new people with newspaper evidence (89 proposals as of
2026-11-30). Sensitive leads and names seen only in result lists are left
out. IDs are deterministic and written with `createIfNotExists`. Defaults to
`development`; `production` needs `SANITY_DATASET=production` and
`--production`.

## Relation to "Min oppføring"

`docs/min-oppforing-concept.md` (self-service for magicians) planned its own
`biographySubmission` type. This is that type: self-service submissions
should use `origin: "selvbetjening"` and the same queue and actions.

## Phase 2 (not built)

A «Foreslå rettelse» page on tryllemuseet.no for people who don't use Studio,
writing `biographySubmission` through a server route (see the login and
security design in `min-oppforing-concept.md`), and optional source
footnotes on biography pages.
