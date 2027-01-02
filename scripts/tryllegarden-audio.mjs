#!/usr/bin/env node
// Operations tool for the voice lines in "Tryllegården".
//
//   node scripts/tryllegarden-audio.mjs list [--lang=nb|en] [--season=jul|vinter]
//       Writes docs/tryllegarden-lyd/replikker-<lang>.md and .json (winter:
//       replikker-vinter-<lang>.*): every line the voices say, with id, speaker,
//       context and the exact words, and -mangler.md/.csv with those not recorded.
//       The winter list is Norwegian only.
//   node scripts/tryllegarden-audio.mjs import <folder> [--variant=v1] [--pick=<id>:v2,<id>:v3] [--lang=nb]
//       Copies <id>_<variant>.mp3 from a delivery folder to
//       web/public/audio/tryllegarden/<lang>/<id>.mp3 (default variant v1,
//       --pick overrides it per line), then runs build. Takes lines of all seasons.
//   node scripts/tryllegarden-audio.mjs build
//       Scans web/public/audio/tryllegarden/<lang>/<id>.<ext>, writes
//       manifest.json, and reports lines without a clip and clips whose line
//       no longer exists.
//
// Reads the built-in season packs only. The winter lines that stand in the
// page's code are listed in tryllegarden-winter-lines.mjs. Lines edited in Studio get a new id and
// therefore fall back to speech synthesis until they are recorded again.
// See docs/tryllegarden-lyd/README.md.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, extname } from 'node:path'
import { BUILT_IN_SEASONS } from '../web/src/lib/tryllegardenSeason.ts'
import { audioKey, audioText } from '../web/src/lib/tryllegardenAudio.ts'
import { PHRASES } from '../web/src/lib/tryllegardenPhrases.ts'
import { winterLines, WINTER_ONLY } from './tryllegarden-winter-lines.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const AUDIO_DIR = join(root, 'web/public/audio/tryllegarden')
const OUT_DIR = join(root, 'docs/tryllegarden-lyd')
const NAMES = { jente: 'Tiril', gutt: 'Trym', gard: 'Tryllegården' }
const AUDIO_EXT = new Set(['.mp3', '.m4a', '.ogg', '.opus', '.wav', '.webm'])

const [cmd = 'list', ...rest] = process.argv.slice(2)
const opt = Object.fromEntries(rest.filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')))
const lang = opt.lang === 'en' ? 'en' : 'nb'
const seasonKey = opt.season ?? 'jul'

const fill = s => String(s ?? '').replace(/\{jente\}/g, NAMES.jente).replace(/\{gutt\}/g, NAMES.gutt).replace(/\{gard\}/g, NAMES.gard)

/** All lines the game says with a voice, in play order. */
export function collectLines(season, lang) {
  const pick = (o, f) => fill((lang === 'en' && o[f + 'En']) || o[f] || '')
  const out = []
  const add = (who, text, where, kind, extra = {}) => {
    const t = audioText(text)
    if (t) out.push({ who, text: t, where, kind, ...extra })
  }
  if (season.features?.play) {
    // The winter lines are Norwegian only so far (no English recording is planned).
    if (lang === 'nb') winterLines(season, (who, text, where, kind, extra) => add(who, fill(text), fill(where), fill(kind), extra))
    return finish(out, lang)
  }
  add('forteller', pick(season, 'intro'), 'Startsiden', 'intro')
  for (const p of season.places) {
    const place = pick(p, 'title') || p.key
    for (const l of p.intro ?? []) add(l.who, pick(l, 'text'), place, 'samtale', { pose: l.pose })
    add('forteller', pick(p, 'task'), place, 'oppgave')
    const hints = (lang === 'en' && p.hintsEn?.length ? p.hintsEn : p.hints ?? [])
    hints.forEach((h, i) => add('nisse', fill(h), place, `hint ${i + 1}`))
    for (const c of p.clues ?? []) add('forteller', pick(c, 'text'), place, 'gåte')
    for (const it of p.items ?? []) if (it.wrong) add('gutt', pick(it, 'wrong'), place, 'feil svar')
    add('jente', pick(p, 'done'), place, 'ferdig', { pose: 'jubler' })
    add('forteller', lang === 'en' ? 'Did you know …' : 'Visste du at …', place, 'tradisjon')
    add('forteller', pick(p, 'traditionShort'), place, 'tradisjon')
    add('forteller', pick(p, 'traditionLong'), place, 'tradisjon (lang)')
    // The trick card is read as two clips: the title, then what the audience sees.
    add('forteller', pick(p, 'trickTitle'), place, 'triks: tittel')
    add('forteller', pick(p, 'trickEffect'), place, 'triks: effekt')
  }
  // The «Lag selv» guide is read in one go, the same text the page builds for its read-aloud button.
  for (const p of season.places) {
    const c = p.craft
    if (!c) continue
    const text = [pick(c, 'needs'), ...(c.steps ?? []).map((st, i) => `${i + 1}. ${pick(st, 'text')}`)].filter(Boolean).join(' ')
    add('forteller', text, pick(p, 'title') || p.key, 'lag selv')
  }
  for (const l of season.finale ?? []) add(l.who, pick(l, 'text'), 'Finalen', 'samtale', { pose: l.pose })
  // The map's counter («3 av 8 pynt henger på treet.»), one clip per count and level size.
  const sizes = new Set(['smanisse', 'laerling', 'mester'].map(l =>
    season.places.filter(p => (p.requiredFor ? p.requiredFor.includes(l) : !p.bonus)).length))
  for (const n of [...sizes].sort((a, b) => a - b)) {
    for (let d = 0; d < n; d++) {
      add('forteller', lang === 'en' ? `${d} of ${n} ornaments are on the tree.` : `${d} av ${n} pynt henger på treet.`, 'Kartet', 'teller')
    }
  }
  // Fixed sentences from the mini-games and the map (web/src/lib/tryllegardenPhrases.ts).
  const MAP_PHRASES = ['hvorVilDuGa', 'stjernaLyserPaToppen', 'nokPyntHengerPaTreet', 'allPyntenHengerNaMangler']
  for (const [key, [nb, en]] of Object.entries(PHRASES)) {
    if (WINTER_ONLY.has(key)) continue
    add('forteller', lang === 'en' ? en : nb, MAP_PHRASES.includes(key) ? 'Kartet' : 'Minispill', 'tilbakemelding')
  }
  return finish(out, lang)
}

/** The same words said in several places need one clip only. */
function finish(out, lang) {
  const seen = new Set()
  return out.filter(l => (seen.has(l.text) ? false : seen.add(l.text))).map((l, i, all) => ({
    id: audioKey(lang, l.text), n: i + 1, ...l, before: all[i - 1]?.text ?? '',
  }))
}

function checkUnique(lines) {
  const ids = new Map()
  for (const l of lines) {
    if (ids.has(l.id)) throw new Error(`Duplicate id ${l.id}: «${ids.get(l.id)}» and «${l.text}»`)
    ids.set(l.id, l.text)
  }
}

const season = BUILT_IN_SEASONS[seasonKey]
if (!season) { console.error(`No built-in season «${seasonKey}»`); process.exit(1) }
const lines = collectLines(season, lang)
/** Lines of every built-in season: one manifest serves them all. */
const everyLine = l => [...new Map(Object.values(BUILT_IN_SEASONS).flatMap(s => collectLines(s, l)).map(x => [`${x.id}|${x.text}`, x])).values()]
checkUnique(everyLine(lang))
const name = `replikker-${seasonKey === 'jul' ? '' : `${seasonKey}-`}${lang}`

if (cmd === 'list') {
  mkdirSync(OUT_DIR, { recursive: true })
  writeFileSync(join(OUT_DIR, `${name}.json`), JSON.stringify({ season: seasonKey, lang, names: NAMES, lines }, null, 2) + '\n')
  const esc = s => s.replace(/\|/g, '\\|')
  const md = [
    `# Replikker: ${seasonKey} (${lang})`,
    '',
    `Laget av \`scripts/tryllegarden-audio.mjs list\`. ${lines.length} replikker, ${lines.reduce((n, l) => n + l.text.length, 0)} tegn.`,
    'Les teksten ordrett. `id` er filnavnet (se brief.md).',
    '',
    '| # | id | Hvem | Hvor | Type | Tekst |',
    '|---|---|---|---|---|---|',
    ...lines.map(l => `| ${l.n} | \`${l.id}\` | ${l.who} | ${esc(l.where)} | ${esc(l.kind)}${l.pose ? ` (${l.pose})` : ''} | ${esc(l.text)} |`),
    '',
  ].join('\n')
  writeFileSync(join(OUT_DIR, `${name}.md`), md)
  // The lines that have no clip yet: the list to send for recording.
  const have = existsSync(join(AUDIO_DIR, 'manifest.json')) ? JSON.parse(readFileSync(join(AUDIO_DIR, 'manifest.json'), 'utf8')).lines : {}
  const missing = lines.filter(l => !have[l.id])
  writeFileSync(join(OUT_DIR, `${name}-mangler.md`), [
    `# Replikker uten innspilling: ${seasonKey} (${lang})`,
    '',
    `Laget av \`scripts/tryllegarden-audio.mjs list\`. ${missing.length} replikker, ${missing.reduce((n, l) => n + l.text.length, 0)} tegn. Samme brief og samme stemmer som før (se brief.md).`,
    'Les teksten ordrett. `id` er filnavnet.',
    '',
    '| # | id | Hvem | Hvor | Type | Tekst |',
    '|---|---|---|---|---|---|',
    ...missing.map((l, i) => `| ${i + 1} | \`${l.id}\` | ${l.who} | ${esc(l.where)} | ${esc(l.kind)}${l.pose ? ` (${l.pose})` : ''} | ${esc(l.text)} |`),
    '',
  ].join('\n'))
  // The same list as a spreadsheet, sorted by voice: one speaker at a time is easiest to record.
  const cell = s => `"${String(s ?? '').replace(/"/g, '""')}"`
  const voices = ['forteller', 'nisse', 'jente', 'gutt', 'jan', 'snomann']
  const byVoice = [...missing].sort((a, b) => voices.indexOf(a.who) - voices.indexOf(b.who) || a.n - b.n)
  writeFileSync(join(OUT_DIR, `${name}-mangler.csv`), '\ufeff' + [['id', 'hvem', 'tekst', 'hvor', 'type', 'pose', 'replikken_foer'], ...byVoice.map(l => [l.id, l.who, l.text, l.where, l.kind, l.pose, l.before])].map(r => r.map(cell).join(';')).join('\r\n') + '\r\n')
  console.log(`${missing.length} lines without a clip -> ${name}-mangler.md and .csv`)
  const byWho = {}
  for (const l of lines) { byWho[l.who] ??= { n: 0, c: 0 }; byWho[l.who].n++; byWho[l.who].c += l.text.length }
  console.log(`${lines.length} lines, ${lines.reduce((n, l) => n + l.text.length, 0)} characters`)
  console.table(byWho)
} else if (cmd === 'import') {
  const dir = rest.find(a => !a.startsWith('--'))
  if (!dir || !existsSync(dir)) { console.error('Usage: import <folder> [--variant=v1] [--pick=id:v2,...]'); process.exit(1) }
  const variant = opt.variant ?? 'v1'
  const picks = Object.fromEntries((opt.pick ?? '').split(',').filter(Boolean).map(x => x.split(':')))
  const known = new Set(everyLine(lang).map(l => l.id))
  const out = join(AUDIO_DIR, lang)
  mkdirSync(out, { recursive: true })
  const files = new Set(readdirSync(dir))
  const ids = [...new Set([...files].map(f => /^([0-9a-z]{7})_v\d\.\w+$/.exec(f)?.[1]).filter(Boolean))]
  let n = 0
  for (const id of ids) {
    if (!known.has(id)) { console.log(`Skipped ${id}: no such line in the game (the text has changed?)`); continue }
    const v = picks[id] ?? variant
    const f = [...files].find(x => x.startsWith(`${id}_${v}.`))
    if (!f) { console.log(`Skipped ${id}: no ${v} file`); continue }
    copyFileSync(join(dir, f), join(out, `${id}${extname(f)}`))
    n++
  }
  console.log(`Copied ${n} clips to ${out}`)
  process.argv[2] = 'build'
  await import(`${import.meta.url}?build`)
} else if (cmd === 'build') {
  const manifest = { version: 1, lines: {} }
  const stale = []
  for (const l of ['nb', 'en']) {
    const dir = join(AUDIO_DIR, l)
    if (!existsSync(dir)) continue
    const ids = new Set(everyLine(l).map(x => x.id))
    for (const f of readdirSync(dir)) {
      if (!AUDIO_EXT.has(extname(f).toLowerCase())) continue
      const id = f.slice(0, f.length - extname(f).length)
      if (ids.has(id)) manifest.lines[id] = `${l}/${f}`
      else stale.push(`${l}/${f}`)
    }
  }
  writeFileSync(join(AUDIO_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
  const have = Object.keys(manifest.lines).length
  console.log(`manifest.json: ${have} clips (${everyLine('nb').length} nb lines in the game)`)
  const missing = everyLine('nb').filter(l => !manifest.lines[l.id])
  if (missing.length) console.log(`Missing (${missing.length}): ` + missing.slice(0, 8).map(l => `${l.id} «${l.text.slice(0, 30)}…»`).join('; ') + (missing.length > 8 ? ' …' : ''))
  if (stale.length) console.log(`Not used (the text has changed or the file is misnamed): ${stale.join(', ')}`)
} else {
  console.error('Usage: tryllegarden-audio.mjs list|build [--lang=nb|en] [--season=jul|vinter]')
  process.exit(1)
}
