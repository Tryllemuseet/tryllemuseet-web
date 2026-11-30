// schemaTypes/components/biographySubmissionActions.tsx
//
// Document actions for the curator workflow (docs/kuratorbord-concept.md):
//
// - On a biographySubmission, editors get «Godkjenn», «Trenger bedre kilde»
//   and «Avvis». Approval writes the proposed values into a DRAFT of the
//   biography (never the published document), adds the sources and a line in
//   editorNote, and marks the submission approved. The editor then checks the
//   biography draft and publishes it as usual.
// - On a biography, everyone gets «Foreslå endring», which creates a new
//   submission for that person under the private "forslag." ID path and
//   opens it.
//
// Who counts as editor: see schemaTypes/roles.ts.
import { useState } from 'react'
import { useClient, useCurrentUser } from 'sanity'
import type { DocumentActionComponent, DocumentActionProps, SanityClient } from 'sanity'
import { useRouter } from 'sanity/router'
import { useToast } from '@sanity/ui'
import {
  SUBMISSION_ID_PREFIX,
  DATE_FIELDS,
  CHANGEABLE_FIELDS,
} from '../biographySubmission'

import { isEditorUser } from '../roles'

const API_VERSION = '2024-01-01'

type PartialDate = { _type?: string; year?: number; month?: number; day?: number; circa?: boolean }
type Change = { _key: string; field?: string; proposedText?: string; proposedDate?: PartialDate; evidence?: string; previousValue?: string }
type SubmissionSource = {
  _key: string
  sourceRef?: { _ref: string }
  citation?: string
  sourceType?: string
  url?: string
  quote?: string
  weight?: string
  access?: string
}
type Submission = {
  _id: string
  _type: 'biographySubmission'
  status?: string
  kind?: string
  biography?: { _ref: string }
  proposedName?: string
  duplicateOf?: { _ref: string }
  changes?: Change[]
  rationale?: string
  sources?: SubmissionSource[]
  reviewerNote?: string
  [key: string]: unknown
}
type Biography = {
  _id: string
  _type: 'biography'
  name?: string
  sources?: { _key: string; _ref: string; _type: 'reference' }[]
  aliases?: string[]
  editorNote?: string
  [key: string]: unknown
}

const key = () => Math.random().toString(36).slice(2, 12)
const today = () => new Date().toISOString().slice(0, 10)
const publishedId = (id: string) => id.replace(/^drafts\./, '')

function formatDate(d: PartialDate | undefined): string {
  if (!d?.year) return ''
  const prefix = d.circa ? 'ca. ' : ''
  if (d.month && d.day) return `${prefix}${String(d.day).padStart(2, '0')}.${String(d.month).padStart(2, '0')}.${d.year}`
  if (d.month) return `${prefix}${String(d.month).padStart(2, '0')}.${d.year}`
  return `${prefix}${d.year}`
}

function describe(value: unknown): string {
  if (value == null) return '(tom)'
  if (typeof value === 'string') return value || '(tom)'
  if (Array.isArray(value)) {
    if (!value.length) return '(tom)'
    return value.every(v => typeof v === 'string') ? value.join(', ') : `${value.length} elementer`
  }
  if (typeof value === 'object' && 'year' in (value as PartialDate)) return formatDate(value as PartialDate)
  return JSON.stringify(value).slice(0, 200)
}

// Same convention as existing biography slugs: "Åsum, Arnold (Edini Arnold)"
// → "aasum-arnold" (stage name in parentheses left out, æ/ø/å → ae/oe/aa).
function slugify(name: string): string {
  return name
    .replace(/\(.*\)/g, ' ')
    .toLowerCase()
    .replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/** Current state of a document: its draft if there is one, else the published version. */
async function fetchCurrent<T>(client: SanityClient, id: string): Promise<T | null> {
  const pid = publishedId(id)
  const [draft, published] = await Promise.all([
    client.getDocument<T & { _id: string }>(`drafts.${pid}`),
    client.getDocument<T & { _id: string }>(pid),
  ])
  return (draft ?? published ?? null) as T | null
}

/** Applies the submission to a biography document (in memory) and returns the
 *  changed copy plus the previous values per change. */
export function applyChanges(bio: Biography, submission: Submission, sourceRefs: string[], reviewer: string) {
  const next: Biography = { ...bio }
  const previous: Record<string, string> = {}
  const manual: string[] = []

  for (const change of submission.changes ?? []) {
    const field = change.field
    if (!field) continue
    previous[change._key] = describe(bio[field])
    if (change.evidence === 'omstridt' && field !== 'annet') {
      manual.push(`kildene er uenige om ${field} (tidligere verdi ${previous[change._key]}); nevn begge versjonene i biografien`)
    }
    if (field === 'annet') {
      manual.push(change.proposedText ?? '')
      continue
    }
    if (DATE_FIELDS.includes(field)) {
      if (change.proposedDate?.year) {
        const { _type, ...date } = change.proposedDate
        void _type
        next[field] = { _type: 'partialDate', ...date }
      } else {
        manual.push(`${field}: må kontrolleres`)
      }
      continue
    }
    const text = (change.proposedText ?? '').trim()
    if (!text) {
      manual.push(`${field}: må kontrolleres`)
      continue
    }
    if (field === 'aliases') {
      const existing = Array.isArray(bio.aliases) ? bio.aliases : []
      next.aliases = existing.includes(text) ? existing : [...existing, text]
    } else if (field === 'fullBio') {
      const blocks = Array.isArray(bio.fullBio) ? (bio.fullBio as unknown[]) : []
      next.fullBio = [
        ...blocks,
        {
          _type: 'block',
          _key: key(),
          style: 'normal',
          markDefs: [],
          children: [{ _type: 'span', _key: key(), text, marks: [] }],
        },
      ]
    } else {
      next[field] = text
    }
  }

  if (submission.kind === 'skjul') next.isVisible = false
  if (['dublett', 'kontroll'].includes(submission.kind ?? '') || manual.length) next.needsUpdate = true

  const existingRefs = new Set((bio.sources ?? []).map(s => s._ref))
  const addedRefs = sourceRefs.filter(r => !existingRefs.has(r))
  next.sources = [
    ...(bio.sources ?? []),
    ...addedRefs.map(r => ({ _key: key(), _type: 'reference' as const, _ref: r })),
  ]

  const fields = (submission.changes ?? [])
    .map(c => CHANGEABLE_FIELDS.find(f => f.value === c.field)?.title ?? c.field)
    .join(', ')
  const noteLine =
    `${today()}: Endringsforslag ${publishedId(submission._id)} godkjent av ${reviewer}` +
    (fields ? ` (${fields})` : ` (${submission.kind})`) +
    (manual.length ? `. Gjør for hånd: ${manual.join('; ')}` : '')
  next.editorNote = [bio.editorNote, noteLine].filter(Boolean).join('\n')
  next.lastVerified = today()

  return { next, previous }
}

/** Creates registry entries for sources typed as free text, so the biography
 *  can reference them. Returns all source IDs plus the updated source list. */
async function ensureSources(client: SanityClient, sources: SubmissionSource[]) {
  const ids: string[] = []
  const updated: SubmissionSource[] = []
  for (const s of sources) {
    if (s.sourceRef?._ref) {
      ids.push(s.sourceRef._ref)
      updated.push(s)
      continue
    }
    if (!s.citation) {
      updated.push(s)
      continue
    }
    const weight = ['primaer', 'sekundaer', 'egenpresentasjon', 'muntlig'].includes(s.weight ?? '') ? s.weight : undefined
    const created = await client.create({
      _type: 'source',
      title: s.citation,
      type: s.sourceType,
      url: s.url,
      sourceWeight: weight,
      access: s.access,
      notes: [s.quote ? `Sitat: «${s.quote}»` : '', 'Opprettet fra et godkjent endringsforslag.'].filter(Boolean).join('\n'),
    })
    ids.push(created._id)
    updated.push({ ...s, sourceRef: { _ref: created._id } })
  }
  return { ids, updated }
}

/** Writes the submission as published (submissions are internal, so
 *  "published" just means "decided"), removing any draft. */
async function saveDecision(client: SanityClient, submission: Submission, patch: Partial<Submission>) {
  const id = publishedId(submission._id)
  const { _rev, _createdAt, _updatedAt, ...rest } = submission as Submission & Record<string, unknown>
  void _rev; void _createdAt; void _updatedAt
  await client
    .transaction()
    .createOrReplace({ ...rest, ...patch, _id: id, _type: 'biographySubmission' })
    .delete(`drafts.${id}`)
    .commit()
}

function useReviewer() {
  const user = useCurrentUser()
  return { user, name: user?.name ?? user?.email ?? 'ukjent', isEditor: isEditorUser(user) }
}

export const ApproveSubmissionAction: DocumentActionComponent = (props: DocumentActionProps) => {
  const client = useClient({ apiVersion: API_VERSION })
  const toast = useToast()
  const { name, isEditor } = useReviewer()
  const [busy, setBusy] = useState(false)
  const doc = (props.draft ?? props.published) as Submission | null
  if (!isEditor || !doc) return null
  const decided = doc.status === 'godkjent' || doc.status === 'avvist'

  return {
    label: busy ? 'Godkjenner …' : 'Godkjenn',
    tone: 'positive',
    disabled: busy || decided || (doc.kind !== 'ny' && !doc.biography?._ref),
    title: decided ? 'Forslaget er allerede avgjort' : 'Skriv endringen inn i et utkast av personsiden',
    onHandle: async () => {
      setBusy(true)
      try {
        const { ids, updated } = await ensureSources(client, doc.sources ?? [])
        const submission: Submission = { ...doc, sources: updated }
        let bio: Biography | null
        let createdBiographyId: string | undefined
        if (doc.kind === 'ny') {
          const id = crypto.randomUUID()
          createdBiographyId = id
          const name = doc.proposedName ?? '(uten navn)'
          bio = {
            _id: id,
            _type: 'biography',
            isVisible: true,
            name,
            slug: { _type: 'slug', current: slugify(name) },
          }
        } else {
          bio = await fetchCurrent<Biography>(client, doc.biography!._ref)
          if (!bio) throw new Error('Fant ikke personen i registeret')
        }
        const { next, previous } = applyChanges(bio, submission, ids, name)
        const { _rev, _createdAt, _updatedAt, ...bioRest } = next as Biography & Record<string, unknown>
        void _rev; void _createdAt; void _updatedAt
        await client.createOrReplace({ ...bioRest, _id: `drafts.${publishedId(bio._id)}`, _type: 'biography' })
        await saveDecision(client, submission, {
          status: 'godkjent',
          reviewedBy: name,
          reviewedAt: new Date().toISOString(),
          changes: (submission.changes ?? []).map(c => ({ ...c, previousValue: previous[c._key] ?? c.previousValue })),
          ...(createdBiographyId ? { createdBiographyId } : {}),
        })
        toast.push({
          status: 'success',
          title: 'Godkjent',
          description: 'Endringen ligger nå som utkast på personsiden. Se over og publiser den der.',
        })
        props.onComplete()
      } catch (err) {
        toast.push({ status: 'error', title: 'Kunne ikke godkjenne', description: String((err as Error)?.message ?? err) })
      } finally {
        setBusy(false)
      }
    },
  }
}

function decisionAction(status: 'avvist' | 'trenger-kilde', label: string, tone: 'critical' | 'caution'): DocumentActionComponent {
  const Action: DocumentActionComponent = (props: DocumentActionProps) => {
    const client = useClient({ apiVersion: API_VERSION })
    const toast = useToast()
    const { name, isEditor } = useReviewer()
    const [busy, setBusy] = useState(false)
    const doc = (props.draft ?? props.published) as Submission | null
    if (!isEditor || !doc) return null
    const decided = doc.status === 'godkjent' || doc.status === 'avvist'
    const hasNote = Boolean(doc.reviewerNote?.trim())
    return {
      label,
      tone,
      disabled: busy || decided || doc.status === status || !hasNote,
      title: hasNote ? undefined : 'Skriv først et svar i feltet «Redaktørens svar»',
      onHandle: async () => {
        setBusy(true)
        try {
          await saveDecision(client, doc, { status, reviewedBy: name, reviewedAt: new Date().toISOString() })
          toast.push({ status: 'success', title: label })
          props.onComplete()
        } catch (err) {
          toast.push({ status: 'error', title: `Kunne ikke lagre «${label}»`, description: String((err as Error)?.message ?? err) })
        } finally {
          setBusy(false)
        }
      },
    }
  }
  return Action
}

export const RejectSubmissionAction = decisionAction('avvist', 'Avvis', 'critical')
export const NeedsSourceSubmissionAction = decisionAction('trenger-kilde', 'Trenger bedre kilde', 'caution')

export const ProposeChangeAction: DocumentActionComponent = (props: DocumentActionProps) => {
  const client = useClient({ apiVersion: API_VERSION })
  const router = useRouter()
  const toast = useToast()
  const { name } = useReviewer()
  const [busy, setBusy] = useState(false)
  if (!props.published) return null // only for people already in the register
  return {
    label: 'Foreslå endring',
    title: 'Lag et endringsforslag med kilde for denne personen',
    disabled: busy,
    onHandle: async () => {
      setBusy(true)
      try {
        const id = `${SUBMISSION_ID_PREFIX}${crypto.randomUUID()}`
        await client.create({
          _id: `drafts.${id}`,
          _type: 'biographySubmission',
          status: 'til-vurdering',
          kind: 'retting',
          origin: 'kurator',
          biography: { _type: 'reference', _ref: publishedId(props.id) },
          submittedBy: name,
          submittedAt: new Date().toISOString(),
          sensitive: false,
        })
        router.navigateIntent('edit', { id, type: 'biographySubmission' })
        props.onComplete()
      } catch (err) {
        toast.push({ status: 'error', title: 'Kunne ikke lage forslaget', description: String((err as Error)?.message ?? err) })
      } finally {
        setBusy(false)
      }
    },
  }
}
