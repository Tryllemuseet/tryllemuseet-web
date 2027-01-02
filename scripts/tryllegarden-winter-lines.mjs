// Every line the winter game (a season with `features.play`) says aloud, in
// play order, for scripts/tryllegarden-audio.mjs. The season's own texts come
// from the season pack; the sentences written in the page and in games.ts are
// repeated here, because most of them are put together from a number or a name.
//
// web/tests/tryllegarden-audio.test.mjs checks that the fixed sentences still
// stand in the code. A line that is missing here does no harm: the game falls
// back to speech synthesis for it. Norwegian only.
import { PHRASES, PHRASE_SPEAKER } from '../web/src/lib/tryllegardenPhrases.ts'

const LEVELS = ['smanisse', 'laerling', 'mester']
const GOALS = [5, 8, 10]
const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)

/** Phrases the winter game says aloud (the rest belong to Christmas games, or are only shown). */
export const WINTER_PHRASES = {
  start: ['hvorVilDuGa', 'nokBiterPaPlass', 'alleBiterPaPlass', 'snomannenErFerdig'],
  rekkefolge: ['denHorerIkkeHjemmeHer', 'ikkeHeltEnnaHvaMa', 'ferdigAltIRiktigRekkefolge'],
  husk: ['seNoyeEtter', 'dinTurTrykkISammeRekkefolge', 'dinTurDenneGangenBaklengs', 'oiDetBleIkkeHelt', 'flottEnRundeTilLitt', 'duHusketAlleSammen'],
  monster: ['ikkeDenSiMonsteretHoyt', 'riktigEnNyRad', 'alleKakeneErPaPlass'],
  speil: ['tegnDenAndreHalvdelen', 'likPaBeggeSiderNaStorre', 'likPaBeggeSider'],
  utenfor: ['hvaHorerIkkeHjemmeHer', 'duFantAlleSomIkkeHorte'],
  tenn: ['denLyserAllerede', 'alleLyserNissenTullerTil', 'alleLykteneLyser'],
  gjett: ['ikkeDenLesLedetradenEn', 'riktigDuFantDemAlle'],
  skygge: ['hvemKasterDenneSkyggen', 'ikkeDenSeEnGangTil', 'riktigDuKjenteAlleSkyggene'],
  tell: ['ikkeHeltSeEnGang'],
  tankeleser: ['janTenkerPaEttKort', 'janTenkerPaEtNyttKort', 'janSierJa', 'janSierNei', 'ingenSporsmalIgjen', 'duLesteJansTanker'],
  memory: ['snuToKortOmGangen', 'duFantAlleParene'],
}
/** Only said in winter games: kept out of the Christmas list. */
export const WINTER_ONLY = new Set([
  ...['nokBiterPaPlass', 'alleBiterPaPlass', 'snomannenErFerdig', 'riktigEnNySkygge', 'riktigDenHorteIkkeHjemme', 'etPar', 'ikkeLikeProvIgjen', 'trykkPaEtKortOgGjett'],
  ...WINTER_PHRASES.speil, ...WINTER_PHRASES.utenfor, ...WINTER_PHRASES.skygge, ...WINTER_PHRASES.tankeleser, ...WINTER_PHRASES.memory,
])

/** Sentences with no number or name in them: [speaker, text, context]. */
export const FIXED = {
  hint: [
    ['forteller', 'Skal vi heller gjøre det sammen?', 'tilbakemelding'],
    ['forteller', 'Vi gjør det sammen! Se der det lyser. Trykk på det, så tar vi resten etterpå.', 'hjelp'],
    ['forteller', 'Står du fast? Nissen kan hviske et hint, eller vi kan gjøre det sammen.', 'hjelp'],
    ['nisse', 'Nissen har strøket over noen som ikke passer.', 'hint 1'],
  ],
  'folg-traden': [
    ['forteller', 'Riktig! Én tråd til.', 'tilbakemelding'],
    ['forteller', 'Riktig! Du fulgte alle trådene.', 'tilbakemelding'],
  ],
  finn: [['forteller', 'Du fant alt!', 'tilbakemelding']],
  rekkefolge: [['nisse', 'Ingenting er på plass ennå. Hva skal skje aller først?', 'hint 1']],
  tenn: [['nisse', 'Se på tallene under lyktene. Begynn med det minste.', 'hint 1']],
  tell: [
    ['forteller', 'Hvor mange store egg har nissen tryllet fram?', 'oppgave'],
    ['forteller', 'Hvor mange store høner har nissen tryllet fram?', 'oppgave'],
    ['nisse', 'Nissen har strøket over noen tall som ikke stemmer.', 'hint 1'],
    ['nisse', 'Trykk på de store eggene, ett og ett. Da teller vi sammen.', 'hint 2'],
    ['nisse', 'Pek på de store hønene, én og én, og tell høyt.', 'hint 2'],
  ],
  tannhjul: [
    ['forteller', 'Her mangler det hjul i maskinen. Sveiv og se hvor hjulene stopper!', 'oppgave'],
    ['forteller', 'Trykk på det tomme stedet der hjulet skal sitte.', 'tilbakemelding'],
    ['forteller', 'Velg først et tannhjul nederst.', 'tilbakemelding'],
    ['forteller', 'Det hjulet er for stort. Prøv et mindre.', 'tilbakemelding'],
    ['forteller', 'Det hjulet er for lite. Prøv et større.', 'tilbakemelding'],
    ['forteller', 'Det passet! Er det flere hull?', 'tilbakemelding'],
    ['forteller', 'Nå er kjeden hel. Sveiv!', 'tilbakemelding'],
    ['forteller', 'Hjulene stopper her. Det mangler et hjul i mellomrommet!', 'tilbakemelding'],
    ['forteller', 'Alle hjulene går rundt! Se, kaninen titter fram!', 'tilbakemelding'],
    ['forteller', 'Kaninmaskinen virker! Ferdig!', 'tilbakemelding'],
    ['nisse', 'Se på det første mellomrommet. Hvilket hjul fyller det akkurat?', 'hint 1'],
    ['nisse', 'Sveiv først og se hvor hjulene stopper.', 'hint 1'],
    ['nisse', 'Hjulet må være like stort som mellomrommet.', 'hint 2'],
  ],
  memory: [['nisse', 'Det er ett par igjen.', 'hint']],
  speil: [['nisse', 'Én rute stemmer ikke ennå.', 'hint 1']],
  kart: [['forteller', 'Du har biter å sette på snømannen!', 'status']],
  snomann: [
    ['forteller', 'Du får en bit til snømannen for hvert sted du besøker.', 'forklaring'],
    ['forteller', 'Trykk på en bit for å sette den på. Trykk igjen for å ta den av.', 'forklaring'],
    ['forteller', 'Alle bitene du har, er satt på. Besøk flere steder for å få flere!', 'forklaring'],
    ['snomann', 'Nå står jeg støtt!', 'bit settes på'],
    ['snomann', 'Å, jeg vokser!', 'bit settes på'],
    ['snomann', 'Hei! Her oppe er utsikten fin.', 'bit settes på'],
    ['snomann', 'Nå ser jeg deg!', 'bit settes på'],
    ['snomann', 'Mmm, jeg kjenner duften av snø.', 'bit settes på'],
    ['snomann', 'Nå kan jeg smile til deg!', 'bit settes på'],
    ['snomann', 'Så fine knapper!', 'bit settes på'],
    ['snomann', 'Så varmt og godt!', 'bit settes på'],
    ['snomann', 'Endelig kan jeg vinke!', 'bit settes på'],
    ['snomann', 'Nå fryser jeg ikke på fingrene.', 'bit settes på'],
    ['snomann', 'Nå hører jeg alt! Også deg.', 'bit settes på'],
    ['snomann', 'En kost! Jeg skal feie vei for deg.', 'bit settes på'],
    ['snomann', 'Hei, vennen! Du får sitte hos meg.', 'bit settes på'],
    ['snomann', 'Nå blir det lyst, selv om kvelden.', 'bit settes på'],
    ['snomann', 'Det snør rundt meg. Så vakkert!', 'bit settes på'],
    ['snomann', 'Jeg føler meg som en tryllekunstner!', 'bit settes på'],
  ],
  hvile: [
    ['forteller', 'Lyktene trenger litt hvile', 'overskrift'],
    ['forteller', 'Nå har du hjulpet til en god stund. Takk! Nissen gjesper og kryper under teppet. Vil du ta en pause, eller spille litt til?', 'hvile'],
    ['forteller', 'Ha det og takk for hjelpen!', 'overskrift'],
  ],
  hvor: [
    ['forteller', 'Hvor lærte du …', 'spørsmål, første del'],
    ['forteller', 'Hva lærte du på …', 'spørsmål, første del'],
    ['forteller', 'Riktig! Du husker godt.', 'tilbakemelding'],
    ['forteller', 'Nesten! Det var på …', 'tilbakemelding, første del'],
    ['forteller', 'Nesten! Det var …', 'tilbakemelding, første del'],
    ['forteller', 'Du husket alle!', 'tilbakemelding'],
    ['forteller', 'Å øve gjør mester!', 'tilbakemelding'],
    ['forteller', 'Uavgjort! Dere er like gode!', 'tilbakemelding'],
  ],
  forestilling: [
    ['forteller', 'Lyktene dempes. Kua, hesten, sauene og katten sitter helt stille.', 'samtale'],
    ['jente', 'Mine damer og herrer, kuer og sauer!', 'åpning'],
    ['jente', 'Kom nærmere, alle sammen!', 'åpning'],
    ['jente', 'Nå skal dere få se noe helt ufattelig!', 'åpning'],
    ['jente', 'Her kommer det:', 'før triksets navn'],
    ['jente', 'Først:', 'før triksets navn'],
    ['forteller', 'Dyra måper. Katten glemmer å vaske seg.', 'samtale'],
    ['gutt', 'Og nå:', 'før triksets navn'],
    ['jente', 'Til slutt det aller beste:', 'før triksets navn'],
    ['jente', 'Alle sammen:', 'før trylleordet'],
  ],
  hattetrikset: [
    ['forteller', 'Velg et tørkle og legg det i hatten.', 'oppgave'],
    ['forteller', 'Tørkleet ligger i hatten. Si trylleordet:', 'oppgave, før trylleordet'],
    ['forteller', 'Kaninen er ikke i hatten! Trykk der du tror den gjemmer seg.', 'oppgave'],
  ],
  slutt: [['forteller', 'Takk for i dag! Gården sover nå.', 'avslutning']],
}

const THANKS = loft => `Takk for hjelpa! Nå har jeg tryllet for noen for første gang. Vil du vise noen et triks selv? Men husk: En tryllekunstner forteller aldri hvordan det gjøres. Nøkkelen til ${loft} er din.`
const GOODNIGHT = 'Fremgangen din ligger trygt i denne nettleseren. Kom gjerne tilbake i morgen: nissen har alltid noe nytt på gården. Vil du fortsette på en annen mobil eller PC, kan du lagre koden her først.'

/** `add(who, text, where, kind, extra)` is called once per line; the caller fills in names and drops repeats. */
export function winterLines(season, add) {
  const fixed = (key, where) => (FIXED[key] ?? []).forEach(([who, text, kind]) => add(who, text, where, kind))
  const phrases = (key, where) => (WINTER_PHRASES[key] ?? []).forEach(k => add(PHRASE_SPEAKER[k] ?? 'forteller', PHRASES[k][0], where, 'tilbakemelding'))
  const at = (items, l) => (items ?? []).filter(i => !i.from || LEVELS.indexOf(i.from) <= LEVELS.indexOf(l))

  add('forteller', season.intro, 'Startsiden', 'intro')
  phrases('start', 'Kartet')
  for (const goal of GOALS.map(g => Math.min(g, season.places.length))) {
    for (const d of range(0, goal - 1)) add('forteller', `Du har hjulpet nissen på ${d} av ${goal} steder. Besøk ${goal} for å åpne finalen.`, 'Kartet', 'teller')
  }
  for (const n of range(1, Math.max(...GOALS) - Math.min(...GOALS))) add('forteller', `Du har jo nøkkelen min! Vil du prøve ${n} ${n === 1 ? 'sted' : 'steder'} til?`, 'Kartet', 'teller')
  fixed('kart', 'Kartet')
  for (const p of season.places) if (p.invite) add('nisse', p.invite, `Kartet: ${p.title}`, 'invitasjon')

  fixed('hint', 'Alle spill')
  add('forteller', PHRASES.seDerDetLyser[0], 'Alle spill', 'hjelp')
  for (const k of ['velkommenTilbake1', 'velkommenTilbake2', 'velkommenTilbake3', 'flottIgjen1', 'flottIgjen2', 'flottIgjen3']) {
    add(PHRASE_SPEAKER[k], PHRASES[k][0], 'Når barnet spiller et sted igjen', 'samtale')
  }

  for (const p of season.places) {
    const where = p.title
    for (const l of p.intro ?? []) {
      add(l.who, l.text, where, 'samtale', { pose: l.pose })
      for (const c of l.choices ?? []) add(c.who ?? l.who, c.reply, where, `svar når barnet velger «${c.label}»`)
    }
    add('forteller', p.task, where, 'oppgave')
    fixed(p.mechanic, where)
    // The place's own hints are replaced by smart ones in these games.
    if (!['finn', 'rekkefolge', 'speil', 'tannhjul'].includes(p.mechanic)) {
      p.hints?.forEach((h, i) => {
        if (i === 0 && ['gjett', 'skygge', 'utenfor', 'tell', 'memory'].includes(p.mechanic)) return
        add('nisse', h, where, `hint ${i + 1}`)
      })
    }
    for (const c of p.clues ?? []) add('forteller', c.text, where, 'gåte')
    for (const i of p.items ?? []) if (i.wrong) add('gutt', i.wrong, where, 'feil svar')
    if (p.mechanic === 'finn') {
      for (const i of p.items) {
        add('forteller', `${i.label}!`, where, 'funnet')
        add('nisse', `Du har ikke funnet ${i.label.toLowerCase()} ennå. Hvor vil du lete?`, where, 'hint 1')
        const x = i.x ?? 50, y = i.y ?? 50
        const side = x < 34 ? 'til venstre' : x > 66 ? 'til høyre' : 'i midten'
        const height = y < 40 ? 'oppe ' : y > 70 ? 'nede ' : ''
        add('nisse', `Se ${height}${side} etter ${i.label.toLowerCase()}.`, where, 'hint 2')
      }
      for (const n of range(1, p.items.length - 1)) add('forteller', `${n} igjen.`, where, 'tilbakemelding')
    }
    if (p.mechanic === 'rekkefolge') {
      for (const l of LEVELS) {
        const steps = at(p.items, l).filter(i => !i.decoy).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        steps.forEach((s, i) => {
          if (i) add('nisse', `${i} er på plass. Hva kommer som nummer ${i + 1}?`, where, 'hint 1')
          add('nisse', `Nummer ${i + 1} er «${s.label.toLowerCase()}».`, where, 'hint 2')
        })
      }
    }
    if (p.mechanic === 'folg-traden') {
      for (const i of p.items) {
        add('forteller', `Hvilken sløyfe har tråden som ender ved ${i.label}?`, where, 'oppgave')
        add('forteller', `Den tråden endte ved ${i.label}. Prøv en gang til!`, where, 'tilbakemelding')
      }
    }
    if (p.mechanic === 'tenn') {
      for (const n of range(1, 3)) add('forteller', `Først lykt nummer ${n}. Én lykt om gangen!`, where, 'tilbakemelding')
      for (const n of range(1, 4)) add('nisse', `Nå er det lykt nummer ${n} sin tur.`, where, 'hint 2')
    }
    if (p.mechanic === 'tell') {
      for (const w of ['én', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni']) add('forteller', w, where, 'telling')
      if (p.dancer?.name) add('forteller', `Riktig! Du telte alt. Se, ${p.dancer.name} danser!`, where, 'tilbakemelding')
    }
    if (p.mechanic === 'memory') for (const n of range(2, p.items.length)) add('nisse', `Det er ${n} par igjen. Husk hvor du har sett dem.`, where, 'hint')
    if (p.mechanic === 'speil') {
      const size = Math.max(...LEVELS.flatMap(l => p.levels?.[l]?.rounds ?? [6]))
      // A new pattern never has more than 70 % coloured squares.
      for (const n of range(2, Math.ceil(size * size / 2 * 0.7))) add('nisse', `${n} ruter stemmer ikke ennå.`, where, 'hint 1')
      for (const n of range(1, size)) add('nisse', `Se nøye på rad ${n} ovenfra.`, where, 'hint 2')
    }
    phrases(p.mechanic, where)
    add('jente', p.done, where, 'ferdig', { pose: 'jubler' })
    add('forteller', 'Visste du at …', where, 'tradisjon')
    add('forteller', p.traditionShort, where, 'tradisjon')
    add('forteller', p.traditionLong, where, 'tradisjon (lang)')
    add('forteller', p.trickTitle, where, 'triks: tittel')
    add('forteller', p.trickEffect, where, 'triks: effekt')
    if (p.craft) add('forteller', [p.craft.needs, ...p.craft.steps.map((s, i) => `${i + 1}. ${s.text}`)].filter(Boolean).join(' '), where, 'lag selv')
  }

  fixed('snomann', 'Snømannen')
  for (const n of range(1, season.places.length)) add('forteller', `Du kan sette på ${n} ${n === 1 ? 'bit' : 'biter'} til.`, 'Snømannen', 'teller')
  fixed('hvile', 'Hvileskjermen')
  add('forteller', GOODNIGHT, 'Hvileskjermen', 'hvile')
  fixed('hvor', 'Hvor så du?')
  for (const n of [1, 2]) add('forteller', `Spiller ${n} husket flest. Flott av begge to!`, 'Hvor så du?', 'tilbakemelding')
  for (const p of season.places) add('forteller', p.title, 'Hvor så du?', 'stedets navn, etter «Hva lærte du på …»')
  for (const l of season.finale ?? []) add(l.who, l.text, 'Finalen', 'samtale', { pose: l.pose })
  fixed('forestilling', 'Vinterforestillingen')
  for (const w of season.showWords ?? []) add('jente', `${w}!`, 'Vinterforestillingen og trikskortene', 'trylleord')
  fixed('hattetrikset', 'Hattetrikset')
  add('nisse', THANKS(season.loftName), 'Hattetrikset', 'samtale')
  fixed('slutt', 'Finalen')
}
