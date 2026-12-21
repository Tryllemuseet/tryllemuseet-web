// schemaTypes/biographySubmission.ts
//
// "Endringsforslag" for Hvem er hvem (biography): a proposed correction,
// addition, new entry or duplicate flag, always with at least one source.
// Curators (Sanity role Contributor) create them in Studio → Kuratorbord; an
// editor approves or rejects them with the document actions in
// schemaTypes/components/biographySubmissionActions.tsx. Approval writes the
// change into a DRAFT of the biography, which the editor then publishes as
// usual, so nothing reaches the website without an editor.
//
// The same type is meant to carry the self-service proposals from
// docs/min-oppforing-concept.md later (origin "selvbetjening"), and the
// research findings imported by scripts/import-research-submissions.mjs
// (origin "forskning"). See docs/kuratorbord-concept.md.
//
// PRIVACY: these documents live in the PUBLIC production dataset, so they
// get an ID under SUBMISSION_ID_PREFIX ("forslag."). Sanity never serves
// documents whose _id contains a "." to unauthenticated requests (same
// mechanism privateDoc.ts relies on). structure.ts creates them with such an
// ID, and the document validation below blocks publishing one without it.
// Never upload images or files to a submission: asset documents are
// listable by anyone in a public dataset.
import { defineType, defineField, defineArrayMember } from 'sanity'
import type { CustomValidator } from 'sanity'

export const SUBMISSION_ID_PREFIX = 'forslag.'

export function isSubmissionId(id: string | undefined): boolean {
  return (id ?? '').replace(/^drafts\./, '').startsWith(SUBMISSION_ID_PREFIX)
}

const submissionIdValidation: CustomValidator = (_, context) =>
  isSubmissionId(context.document?._id)
    ? true
    : 'Dette forslaget er ikke privat og kan leses av alle. Opprett det på nytt via «Kuratorbord» → «Nytt endringsforslag», og slett dette.'

export const SUBMISSION_STATUSES = [
  { title: 'Til vurdering', value: 'til-vurdering' },
  { title: 'Trenger bedre kilde', value: 'trenger-kilde' },
  { title: 'Godkjent', value: 'godkjent' },
  { title: 'Avvist', value: 'avvist' },
]

export const SUBMISSION_KINDS = [
  { title: 'Retting av en opplysning', value: 'retting' },
  { title: 'Tillegg (ny opplysning)', value: 'tillegg' },
  { title: 'Ny person i registeret', value: 'ny' },
  { title: 'Mulig dublett', value: 'dublett' },
  { title: 'Må kontrolleres (feil uten kjent riktig verdi)', value: 'kontroll' },
  { title: 'Skjul fra nettstedet', value: 'skjul' },
]

/** biography fields a submission may change. "annet" is never applied
 *  automatically; the editor handles it by hand. */
export const CHANGEABLE_FIELDS = [
  { title: 'Fullt navn', value: 'name' },
  { title: 'Kunstnernavn', value: 'artistName' },
  { title: 'Andre navn / pseudonymer (legg til)', value: 'aliases' },
  { title: 'Nasjonalitet', value: 'nationality' },
  { title: 'Født', value: 'birthDate' },
  { title: 'Fødested', value: 'birthPlace' },
  { title: 'Død', value: 'deathDate' },
  { title: 'Leveår / aktiv periode (fritekst)', value: 'years' },
  { title: 'Kortbiografi', value: 'shortBio' },
  { title: 'Fullstendig biografi (nytt avsnitt)', value: 'fullBio' },
  { title: 'Annet (redaktøren gjør endringen selv)', value: 'annet' },
]

export const DATE_FIELDS = ['birthDate', 'deathDate']

export const SOURCE_WEIGHTS = [
  { title: 'Samtidig primærkilde (avis, annonse, program, arkiv)', value: 'primaer' },
  { title: 'Senere sammenstilling (bok, artikkel, oppslagsverk)', value: 'sekundaer' },
  { title: 'Egenpresentasjon (artistens egen fortelling, reklame)', value: 'egenpresentasjon' },
  { title: 'Muntlig opplysning', value: 'muntlig' },
  { title: 'Forskningsnotat (må sjekkes mot kilden)', value: 'forskningsnotat' },
]

export const EVIDENCE_LEVELS = [
  { title: 'Dokumentert', value: 'dokumentert' },
  { title: 'Omstridt (kildene er uenige)', value: 'omstridt' },
  { title: 'Legende / egenpresentasjon', value: 'legende' },
]

export const biographySubmission = defineType({
  name: 'biographySubmission',
  title: 'Endringsforslag (Hvem er hvem)',
  type: 'document',
  icon: () => '📝',

  validation: Rule => Rule.custom(submissionIdValidation),

  fields: [
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      initialValue: 'til-vurdering',
      options: { list: SUBMISSION_STATUSES, layout: 'radio', direction: 'horizontal' },
      description: 'Settes av redaktøren med knappene «Godkjenn», «Trenger bedre kilde» og «Avvis».',
      readOnly: true,
      validation: R => R.required(),
    }),
    defineField({
      name: 'kind',
      title: 'Hva slags forslag',
      type: 'string',
      initialValue: 'retting',
      options: { list: SUBMISSION_KINDS },
      validation: R => R.required(),
    }),
    defineField({
      name: 'biography',
      title: 'Person i Hvem er hvem',
      type: 'reference',
      to: [{ type: 'biography' }],
      hidden: ({ document }) => document?.kind === 'ny',
      validation: R =>
        R.custom((value, context) =>
          context.document?.kind !== 'ny' && !value ? 'Velg personen forslaget gjelder' : true,
        ),
    }),
    defineField({
      name: 'proposedName',
      title: 'Navn på ny person',
      type: 'string',
      description: 'Som i registeret: «Etternavn, Fornavn (Kunstnernavn)». Ukjent sivilt navn: bare kunstnernavnet.',
      hidden: ({ document }) => document?.kind !== 'ny',
      validation: R =>
        R.custom((value, context) =>
          context.document?.kind === 'ny' && !value ? 'Skriv navnet på den nye personen' : true,
        ),
    }),
    defineField({
      name: 'duplicateOf',
      title: 'Mulig samme person som',
      type: 'reference',
      to: [{ type: 'biography' }],
      hidden: ({ document }) => document?.kind !== 'dublett',
    }),
    defineField({
      name: 'changes',
      title: 'Endringer',
      type: 'array',
      description: 'Én linje per felt. Kildene under gjelder alle linjene.',
      hidden: ({ document }) => ['dublett', 'skjul'].includes(document?.kind as string),
      of: [
        defineArrayMember({
          name: 'change',
          type: 'object',
          title: 'Endring',
          fields: [
            defineField({
              name: 'field',
              title: 'Felt',
              type: 'string',
              options: { list: CHANGEABLE_FIELDS },
              validation: R => R.required(),
            }),
            defineField({
              name: 'proposedDate',
              title: 'Foreslått dato',
              type: 'partialDate',
              description: 'For levende personer: bare årstall.',
              hidden: ({ parent }) => !DATE_FIELDS.includes(parent?.field),
            }),
            defineField({
              name: 'proposedText',
              title: 'Foreslått verdi',
              type: 'text',
              rows: 3,
              description: 'Tom verdi betyr «må kontrolleres» (bare for forslag av typen «Må kontrolleres»).',
              hidden: ({ parent }) => DATE_FIELDS.includes(parent?.field),
            }),
            defineField({
              name: 'evidence',
              title: 'Belegg',
              type: 'string',
              initialValue: 'dokumentert',
              options: { list: EVIDENCE_LEVELS, layout: 'radio', direction: 'horizontal' },
            }),
            defineField({
              name: 'previousValue',
              title: 'Verdi før endringen',
              type: 'string',
              readOnly: true,
              description: 'Fylles ut automatisk når forslaget godkjennes.',
            }),
          ],
          preview: {
            select: { field: 'field', text: 'proposedText', year: 'proposedDate.year', evidence: 'evidence' },
            prepare({ field, text, year, evidence }: { field?: string; text?: string; year?: number; evidence?: string }) {
              const label = CHANGEABLE_FIELDS.find(f => f.value === field)?.title ?? field ?? '(felt)'
              const value = year ? String(year) : text ? text.slice(0, 80) : '(må kontrolleres)'
              return { title: `${label}: ${value}`, subtitle: evidence }
            },
          },
        }),
      ],
      validation: R =>
        R.custom((value, context) => {
          const kind = context.document?.kind as string | undefined
          if (['retting', 'tillegg', 'kontroll'].includes(kind ?? '') && (!Array.isArray(value) || value.length === 0)) {
            return 'Legg til minst én endring'
          }
          return true
        }),
    }),
    defineField({
      name: 'rationale',
      title: 'Begrunnelse',
      type: 'text',
      rows: 3,
      description: 'Kort: hva er feil, og hvorfor er forslaget riktigere? Ikke beskriv hvordan triks utføres.',
      validation: R => R.required(),
    }),
    defineField({
      name: 'sources',
      title: 'Kilder',
      type: 'array',
      description: 'Minst én. Avis: «Avis, dato, side» og URN-lenke (https://urn.nb.no/...). Bok: «forfatter, tittel, år, side».',
      of: [
        defineArrayMember({
          name: 'submissionSource',
          type: 'object',
          title: 'Kilde',
          fields: [
            defineField({
              name: 'sourceRef',
              title: 'Kilde fra kilderegisteret',
              type: 'reference',
              to: [{ type: 'source' }],
              description: 'Bruk denne hvis kilden finnes fra før. Ellers: skriv henvisningen under.',
            }),
            defineField({
              name: 'citation',
              title: 'Henvisning',
              type: 'string',
              description: 'F.eks. «Øvre Smaalenene, 7.11.1930, s. 3» eller «Nordheim og Berthelsen, Mystikk som underholdning, 2000, s. 112».',
              validation: R =>
                R.custom((value, context) => {
                  const parent = context.parent as { sourceRef?: { _ref?: string } } | undefined
                  return parent?.sourceRef?._ref || value ? true : 'Velg en kilde fra registeret, eller skriv henvisningen'
                }),
            }),
            defineField({
              name: 'sourceType',
              title: 'Kildetype',
              type: 'string',
              options: {
                list: [
                  { title: 'Avis', value: 'newspaper' },
                  { title: 'Bok', value: 'book' },
                  { title: 'Program / plakat', value: 'program' },
                  { title: 'Fagblad', value: 'magazine' },
                  { title: 'Arkiv / dokument', value: 'archive' },
                  { title: 'Intervju / muntlig', value: 'interview' },
                  { title: 'Nettside / leksikon', value: 'website' },
                  { title: 'Annet', value: 'other' },
                ],
              },
            }),
            defineField({
              name: 'url',
              title: 'Permanent lenke',
              type: 'url',
              description: 'For nb.no: URN-lenken (https://urn.nb.no/...).',
            }),
            defineField({
              name: 'quote',
              title: 'Kort sitat (valgfritt)',
              type: 'string',
              description: 'Maks én setning. Ellers: gjenfortell.',
              validation: R => R.max(300),
            }),
            defineField({
              name: 'weight',
              title: 'Kildevekt',
              type: 'string',
              options: { list: SOURCE_WEIGHTS },
            }),
            defineField({
              name: 'access',
              title: 'Tilgang',
              type: 'string',
              options: {
                list: [
                  { title: 'Åpen', value: 'open' },
                  { title: 'Låst (bare på NB eller i bibliotek)', value: 'restricted' },
                ],
                layout: 'radio',
                direction: 'horizontal',
              },
            }),
          ],
          preview: {
            select: { citation: 'citation', refTitle: 'sourceRef.title', url: 'url', weight: 'weight' },
            prepare({ citation, refTitle, url, weight }: { citation?: string; refTitle?: string; url?: string; weight?: string }) {
              return { title: refTitle ?? citation ?? '(uten kilde)', subtitle: [weight, url].filter(Boolean).join(' · ') }
            },
          },
        }),
      ],
      validation: R => R.required().min(1).error('Et forslag må ha minst én kilde'),
    }),
    defineField({
      name: 'sensitive',
      title: 'Følsom opplysning',
      type: 'boolean',
      initialValue: false,
      description: 'F.eks. dom, sykdom, krigstiden eller private forhold. Publiseres bare etter redaktørens vurdering, og aldri før det er verifisert.',
    }),

    // ── Forslagsstiller og vurdering ─────────────────────────────
    defineField({
      name: 'origin',
      title: 'Kommer fra',
      type: 'string',
      initialValue: 'kurator',
      readOnly: true,
      options: {
        list: [
          { title: 'Kurator', value: 'kurator' },
          { title: 'Forskningsprosjektet', value: 'forskning' },
          { title: 'Selvbetjening (Min oppføring)', value: 'selvbetjening' },
        ],
      },
    }),
    defineField({
      name: 'submittedBy',
      title: 'Foreslått av',
      type: 'string',
      readOnly: true,
      initialValue: (_params, context) => context.currentUser?.name ?? context.currentUser?.email ?? '',
    }),
    defineField({
      name: 'submittedAt',
      title: 'Foreslått',
      type: 'datetime',
      readOnly: true,
      initialValue: () => new Date().toISOString(),
    }),
    defineField({
      name: 'reviewerNote',
      title: 'Redaktørens svar',
      type: 'text',
      rows: 3,
      description: 'Påkrevd ved «Avvis» og «Trenger bedre kilde». Forslagsstilleren ser svaret.',
    }),
    defineField({
      name: 'reviewedBy',
      title: 'Vurdert av',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'reviewedAt',
      title: 'Vurdert',
      type: 'datetime',
      readOnly: true,
    }),
    defineField({
      name: 'createdBiographyId',
      title: 'Ny person opprettet som',
      type: 'string',
      readOnly: true,
      hidden: ({ value }) => !value,
      description: 'ID-en til utkastet som ble laget da forslaget om ny person ble godkjent.',
    }),
    defineField({
      name: 'importKey',
      title: 'Importnøkkel',
      type: 'string',
      readOnly: true,
      hidden: ({ value }) => !value,
      description: 'Satt av importskriptet, så samme funn ikke importeres to ganger.',
    }),
  ],

  preview: {
    select: {
      kind: 'kind',
      status: 'status',
      person: 'biography.name',
      proposedName: 'proposedName',
      field0: 'changes.0.field',
      origin: 'origin',
    },
    prepare({ kind, status, person, proposedName, field0, origin }: Record<string, string | undefined>) {
      const kindTitle = SUBMISSION_KINDS.find(k => k.value === kind)?.title ?? kind
      const statusTitle = SUBMISSION_STATUSES.find(s => s.value === status)?.title ?? status
      const fieldTitle = CHANGEABLE_FIELDS.find(f => f.value === field0)?.title
      return {
        title: person ?? proposedName ?? '(uten person)',
        subtitle: [statusTitle, kindTitle, fieldTitle, origin === 'forskning' ? 'fra forskningen' : undefined]
          .filter(Boolean)
          .join(' · '),
      }
    },
  },

  orderings: [
    { title: 'Nyeste først', name: 'submittedDesc', by: [{ field: 'submittedAt', direction: 'desc' }] },
    { title: 'Eldste først', name: 'submittedAsc', by: [{ field: 'submittedAt', direction: 'asc' }] },
  ],
})
