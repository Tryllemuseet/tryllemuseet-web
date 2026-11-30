#!/usr/bin/env node
/**
 * import-research-submissions.mjs
 *
 * Turns the research project's person list (personliste-1900-2026.json, made
 * outside this repo by the Tryllehistorie research project) into
 * Endringsforslag (biographySubmission) for the Kuratorbord in Studio. See
 * docs/kuratorbord-concept.md.
 *
 * Nothing is written to any biography. Every finding becomes a proposal with
 * status "til-vurdering" and origin "forskning", which an editor approves or
 * rejects one by one. Research notes are machine-read newspaper OCR and
 * summaries, so their source weight is "forskningsnotat": check the
 * newspaper page before approving.
 *
 * What is imported:
 *   - register errors (death before birth)                 → kind "kontroll"
 *   - death year in the "years" text but no deathDate      → kind "tillegg" (deathDate)
 *   - a birth year that differs from newspapers (Montanus) → kind "retting" (birthDate)
 *   - "Mulig samme som" (possible duplicates)              → kind "dublett"
 *   - activity periods found in newspapers                 → kind "tillegg" (annet)
 *   - new people with newspaper evidence                   → kind "ny"
 * Not imported: names only seen in result/office lists (no newspaper
 * evidence yet), and sensitive notes (convictions etc.), which must be
 * verified before they go anywhere near Sanity.
 *
 * Document IDs are deterministic ("forslag.forskning-<hash>") and written
 * with createIfNotExists, so re-running never duplicates or overwrites a
 * proposal someone has already worked on.
 *
 * Targets the DEVELOPMENT dataset by default and only prints a summary.
 *   --out=<file.ndjson>   write the documents to an NDJSON file
 *   --write               write them to the dataset (token from SANITY_API_TOKEN,
 *                         SANITY_TOKEN, SANITY_AUTH_TOKEN or `sanity login`)
 *   --production          required in addition to SANITY_DATASET=production
 *
 * Usage:
 *   node scripts/import-research-submissions.mjs path/to/personliste-1900-2026.json [--out=x.ndjson] [--write]
 */

import { createClient } from '@sanity/client'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'
import { createHash, randomUUID } from 'crypto'

const args = process.argv.slice(2)
const write = args.includes('--write')
const outFile = args.find(a => a.startsWith('--out='))?.slice('--out='.length) || null
const inputFile = args.find(a => !a.startsWith('--'))
const dataset = process.env.SANITY_DATASET ?? 'development'

if (!inputFile) {
  console.error('Usage: node scripts/import-research-submissions.mjs personliste-1900-2026.json [--out=file.ndjson] [--write]')
  process.exit(1)
}
if (dataset === 'production' && !args.includes('--production')) {
  console.error('Refusing to write to "production" without --production. Try it in "development" first.')
  process.exit(1)
}

const ID_PREFIX = 'forslag.' // must match SUBMISSION_ID_PREFIX in schemaTypes/biographySubmission.ts
const IMPORTED_AT = new Date().toISOString()

// Where the research reports live (private Claude Docs owned by the project lead).
const REPORTS = {
  'Oversikt 1900–1950': 'https://claude.ai/artifact/UtbuSwhmd4onzDfVqUPHPc',
  'Dybderapport 1900–1950': 'https://claude.ai/artifact/XQWHMnDtvKaxXbYfEvvxmg',
  'Oversikt 1950–2000': 'https://claude.ai/artifact/CgSkMcLNmkpsBWoq1Sk2nb',
  'Dybderapport 1950–2000': 'https://claude.ai/artifact/Dwd3fvqR5MVnVQpeUtDWJ8',
}
const PERSON_LIST = 'Tryllehistorie-prosjektet: personliste 1900–2026 (forskningsdata, 30.11.2026)'

// Findings that have a checked primary source of their own.
const KNOWN_SOURCES = {
  'biography-berg-anton-emil': {
    citation: 'Øvre Smaalenene, 7.11.1930, s. 1 og 4',
    sourceType: 'newspaper',
    url: 'https://urn.nb.no/URN:NBN:no-nb_digavis_oevresmaalenene_null_null_19301107_29_255_1',
    weight: 'primaer',
    access: 'open',
  },
}

const key = () => randomUUID().replace(/-/g, '').slice(0, 12)
const docId = importKey => `${ID_PREFIX}forskning-${createHash('sha1').update(importKey).digest('hex').slice(0, 16)}`

function reportSources(row) {
  const fromReports = (row.rapporter ?? []).map(name => ({
    _type: 'submissionSource',
    _key: key(),
    citation: `Tryllehistorie-prosjektet: ${name}`,
    sourceType: 'other',
    url: REPORTS[name],
    weight: 'forskningsnotat',
  }))
  return [
    ...fromReports,
    { _type: 'submissionSource', _key: key(), citation: PERSON_LIST, sourceType: 'other', weight: 'forskningsnotat' },
  ]
}

function submission(importKey, fields) {
  return {
    _id: docId(importKey),
    _type: 'biographySubmission',
    status: 'til-vurdering',
    origin: 'forskning',
    submittedBy: 'Forskningsprosjektet (import)',
    submittedAt: IMPORTED_AT,
    sensitive: false,
    importKey,
    ...fields,
  }
}

const change = (field, extra) => ({ _type: 'change', _key: key(), field, evidence: 'dokumentert', ...extra })
const ref = id => ({ _type: 'reference', _ref: id })

/** "ca. 1952 (20 år i 1972 …)" → { year: 1952, circa: true }. Year only, also for the dead. */
function parseYear(text) {
  const m = String(text ?? '').match(/(1[89]\d\d|20[0-2]\d)/)
  if (!m) return null
  return { _type: 'partialDate', year: Number(m[1]), circa: /ca\.|omkr|\?/i.test(text) }
}

function yearSpan(row) {
  const from = row.aktiv_belagt_fra, to = row.aktiv_belagt_til
  if (!from) return ''
  return to && to !== from ? `${from}–${to}` : `${from}`
}

function registerName(row) {
  const stage = row.kunstnernavn || row.visningsnavn
  const civil = (row.sivilt_navn ?? '').trim()
  if (!civil || /[«(]/.test(civil) || civil === stage) return stage
  const parts = civil.split(/\s+/)
  const last = parts.pop()
  return `${last}, ${parts.join(' ')} (${stage})`
}

const rows = JSON.parse(readFileSync(inputFile, 'utf-8'))
const docs = []
const skipped = { sensitive: 0, listOnly: 0, noBiography: 0 }

for (const row of rows) {
  const notes = row.merknader ?? []
  const bioId = row.sanity_id || null

  for (const note of notes) {
    // Sensitive leads stay out of Sanity until verified.
    if (/dømt|fengsl|byrett|landssvik/i.test(note)) { skipped.sensitive++; continue }

    let m
    if (bioId && (m = note.match(/^Registerfeil: død \((\d{4})\) før fødsel \((\d{4})\)/))) {
      docs.push(submission(`${row.id}:registerfeil`, {
        kind: 'kontroll',
        biography: ref(bioId),
        changes: [change('birthDate'), change('deathDate')],
        rationale: `Registeret har død ${m[1]} og fødsel ${m[2]}, altså død før fødsel. Én av datoene er feil. Riktig verdi er ikke kjent ennå.`,
        sources: [{ _type: 'submissionSource', _key: key(), citation: PERSON_LIST, sourceType: 'other', weight: 'forskningsnotat' }],
      }))
    } else if (bioId && (m = note.match(/^Årstallsfeltet sier «(\d{4})–(\d{4})»/))) {
      docs.push(submission(`${row.id}:dodsaar`, {
        kind: 'tillegg',
        biography: ref(bioId),
        changes: [change('deathDate', { proposedDate: { _type: 'partialDate', year: Number(m[2]) } })],
        rationale: `Fritekstfeltet «Leveår» sier ${m[1]}–${m[2]}, men feltet «Død» er tomt. Forslaget fyller inn dødsåret fra registerets egen tekst. Sjekk gjerne mot nekrolog eller gravminne.`,
        sources: [{ _type: 'submissionSource', _key: key(), citation: 'Registerets eget felt «Leveår» (Hvem er hvem)', sourceType: 'book', weight: 'sekundaer' }],
      }))
    } else if (bioId && (m = note.match(/f\. (\d{4}).*avviker fra registeret \((\d{4})\)/))) {
      const known = KNOWN_SOURCES[bioId]
      docs.push(submission(`${row.id}:fodselsaar`, {
        kind: 'retting',
        biography: ref(bioId),
        changes: [change('birthDate', { proposedDate: { _type: 'partialDate', year: Number(m[1]) }, evidence: 'omstridt' })],
        rationale: `${note}. Kildene er uenige: avisen oppgir ${m[1]}, registeret ${m[2]}. Den samtidige avisen veier tyngst, men begge versjonene bør nevnes.`,
        sources: known ? [{ _type: 'submissionSource', _key: key(), ...known }, ...reportSources(row)] : reportSources(row),
      }))
    } else if ((m = note.match(/^Mulig samme som: .*\((biography-[a-z0-9-]+)\)/))) {
      docs.push(submission(`${row.id}:dublett`, {
        kind: 'dublett',
        biography: ref(m[1]),
        rationale: `Navnet «${row.visningsnavn}» (${yearSpan(row) || 'år ukjent'}) finnes i resultat- eller vervlister og kan være samme person. Sjekk, og legg eventuelt navnet til under «Andre navn».`,
        sources: reportSources(row),
      }))
    } else if (bioId && (m = note.match(/^Periode \(rapport\): (.+)$/))) {
      docs.push(submission(`${row.id}:periode`, {
        kind: 'tillegg',
        biography: ref(bioId),
        changes: [change('annet', { proposedText: `Aktiv periode: ${m[1]}` })],
        rationale: 'Aktiv periode funnet i avisene. Kan brukes i biografien eller i feltet «Leveår / aktiv periode».',
        sources: reportSources(row),
      }))
    }
  }

  // New people with newspaper evidence.
  if (row.status?.startsWith('ny – avisbelagt')) {
    if (notes.some(n => /dømt|fengsl|byrett|landssvik/i.test(n))) { skipped.sensitive++; continue }
    const changes = []
    const year = parseYear(row.fodt)
    if (year) changes.push(change('birthDate', { proposedDate: year }))
    if (row.nasjonalitet) changes.push(change('nationality', { proposedText: row.nasjonalitet }))
    if (row.aktiv_belagt_fra) changes.push(change('years', { proposedText: `aktiv ${yearSpan(row)}` }))
    if (row.kunstnernavn && registerName(row) !== row.kunstnernavn) changes.push(change('artistName', { proposedText: row.kunstnernavn }))
    const living = row.levende_hensyn ? ` Hensyn: ${row.levende_hensyn}.` : ''
    const found = notes.filter(n => !/^Ikke i registeret/.test(n)).map(n => n.replace(/\.?$/, '.')).join(' ')
    docs.push(submission(`${row.id}:ny`, {
      kind: 'ny',
      proposedName: registerName(row),
      changes,
      rationale: `${found || 'Funnet i avisene.'}${living}`,
      sources: reportSources(row),
    }))
  } else if (row.status?.startsWith('ny – bare navn')) {
    skipped.listOnly++
  }
}

const byKind = docs.reduce((acc, d) => ({ ...acc, [d.kind]: (acc[d.kind] ?? 0) + 1 }), {})
console.log(`${docs.length} endringsforslag:`, byKind)
console.log('Ikke importert:', skipped)

if (outFile) {
  writeFileSync(outFile, docs.map(d => JSON.stringify(d)).join('\n') + '\n')
  console.log(`Skrev ${outFile}`)
}

if (write) {
  function getStoredToken() {
    try {
      const config = JSON.parse(readFileSync(join(homedir(), '.config', 'sanity', 'config.json'), 'utf-8'))
      return config?.authToken ?? null
    } catch {
      return null
    }
  }
  const token = process.env.SANITY_API_TOKEN ?? process.env.SANITY_TOKEN ?? process.env.SANITY_AUTH_TOKEN ?? getStoredToken()
  if (!token) {
    console.error('No Sanity token found (SANITY_API_TOKEN / SANITY_TOKEN / SANITY_AUTH_TOKEN or `sanity login`).')
    process.exit(1)
  }
  const client = createClient({ projectId: 'n2ynpgty', dataset, apiVersion: '2024-01-01', useCdn: false, token })
  // biographySubmission is not in the "Deploy test" webhook filter, so these
  // writes trigger no builds. Batches keep the API request count low.
  for (let i = 0; i < docs.length; i += 50) {
    const tx = client.transaction()
    for (const d of docs.slice(i, i + 50)) tx.createIfNotExists(d)
    await tx.commit()
  }
  console.log(`Skrev ${docs.length} dokumenter til «${dataset}» (createIfNotExists).`)
}
