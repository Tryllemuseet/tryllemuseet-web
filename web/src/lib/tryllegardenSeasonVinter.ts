// Built-in season pack: Vinter på Tryllegården (first version, December 2026).
//
// Same farm, same place keys and slots as the Christmas pack (so the map,
// levels and save-code layout carry over), new texts, tasks and tricks, plus
// two winter-only places: Akebakken (slot 14) and Isdammen (slot 15).
//
// Plan, open decisions and art needs: docs/tryllegarden-vinter-plan.md
//
// Pictures are NOT drawn yet. Until they are, the pack uses:
//   - emoji for loose items (the engine falls back to `emoji`),
//   - the drawn backdrops / default map and fir,
//   - a few Christmas-pack scenes and items that are season-neutral
//     (snowy yard, stable, shelves, birds, bells, hens, wrenches, trees).
// Look for «TODO(art)» for what to replace. Texts are drafts until reviewed.
//
// All tricks named here are in the kitCollection `vinterens-tryllesekk`
// (private `lukket` dataset); the methods are never in code.

import type { FarmPlace, FarmSeason } from './tryllegardenSeason'

/** Structural fields (slot, level rules, map position, nisse) are inherited from the Christmas place with the same key. */
function inherit(jul: FarmSeason, key: string): Pick<FarmPlace,
  'key' | 'slot' | 'requiredFor' | 'bonus' | 'mechanic' | 'icon' | 'iconImageUrl' | 'mapX' | 'mapY' | 'levels' | 'nisseX' | 'nisseY' | 'nisseInScene'
> {
  const p = jul.places.find(x => x.key === key)
  if (!p) throw new Error(`vinter: no Christmas place "${key}" to inherit from`)
  const { slot, requiredFor, bonus, mechanic, icon, iconImageUrl, mapX, mapY, levels, nisseX, nisseY, nisseInScene } = p
  return { key, slot, requiredFor, bonus, mechanic, icon, iconImageUrl, mapX, mapY, levels, nisseX, nisseY, nisseInScene }
}

const NO_TRICK = {
  trickTitle: 'Flere triks venter',
  trickEffect: 'På noen steder på gården finner du triks. Se etter dem på de andre stedene!',
  trickNote: 'Her har nissen ikke noe triks i dag. Se etter triks på de andre stedene på gården.',
}

/** The nisse's invitation on the map for each place (and the button's label). Texts only: no trick methods. */
const INVITES: Record<string, [string, string, string, string]> = {
  tunet: ['Hvem har gått i snøen i natt? Det ligger ting igjen i sporene.', 'Who walked in the snow last night? Things are lying in the tracks.', 'Finn tingene', 'Find the things'],
  fjoset: ['Noen vil ha varm kakao, men jeg husker ikke rekkefølgen!', 'Someone wants hot cocoa, but I cannot remember the order!', 'Lag kakao', 'Make cocoa'],
  laven: ['Fuglene lander én etter én. Husker du hvem som kom først?', 'The birds land one by one. Do you remember who came first?', 'Se på fuglene', 'Watch the birds'],
  stallen: ['En av sløyfene henger i en lang tråd. Hvilken er det?', 'One of the bows hangs on a long thread. Which one?', 'Følg tråden', 'Follow the thread'],
  bakstehuset: ['Noen har glemt en bit i mønsteret på brettet!', 'Someone left a piece out of the pattern on the tray!', 'Se på brettet', 'Look at the tray'],
  stua: ['Halve strikkemønsteret er ferdig. Kan du strikke resten?', 'Half the knitting pattern is done. Can you finish it?', 'Strikk ferdig', 'Finish the knitting'],
  stabburet: ['Her er det noe som ikke hører hjemme i stabburet.', 'Something here does not belong in the pantry.', 'Undersøk hylla', 'Check the shelf'],
  lyktestien: ['Det er mørkt på stien. Hjelper du meg å tenne lyktene?', 'The path is dark. Will you help me light the lanterns?', 'Tenn lyktene', 'Light the lanterns'],
  klokketarnet: ['Hørte du melodien min? Kan du ringe den etter?', 'Did you hear my tune? Can you ring it back?', 'Spill med meg', 'Play with me'],
  skogen: ['Hvor ble det av haren? Jeg har en ledetråd.', 'Where did the hare go? I have a clue.', 'Følg haren', 'Follow the hare'],
  porten: ['Skyggen min har visst stukket av!', 'My shadow seems to have run away!', 'Finn skyggen', 'Find the shadow'],
  sykkelverkstedet: ['Jeg sveiver og sveiver. Hvor er kaninen?', 'I crank and crank. Where is the rabbit?', 'Prøv maskinen', 'Try the machine'],
  honsehuset: ['Loco vil danse. Kan du hjelpe meg å telle først?', 'Loco wants to dance. Can you help me count first?', 'Besøk Loco', 'Visit Loco'],
  tryllemuseet: ['Jan tenker på et spillekort. Kan du lese tankene hans?', 'Jan is thinking of a playing card. Can you read his mind?', 'Møt Jan', 'Meet Jan'],
  akebakken: ['Noen har lagt kort fra aketuren med bildesiden ned.', 'Someone laid out cards from the sledding trip face down.', 'Finn parene', 'Find the pairs'],
  isdammen: ['Isen er tykk nok i dag. Skal vi skjære ut en isblokk?', 'The ice is thick enough today. Shall we cut out a block?', 'Til isdammen', 'To the pond'],
}

export function buildVinter(jul: FarmSeason): FarmSeason {
  const museum = jul.places.find(p => p.key === 'tryllemuseet')!

  const places: FarmPlace[] = [
    // ── 0 Tunet ────────────────────────────────────────────────
    {
      ...inherit(jul, 'tunet'),
      nisseX: 45, nisseY: 63, nisseInScene: false, // the winter picture has no painted nisse: the game draws him here
      title: 'Tunet',
      pokes: [
        { x: 97, y: 28, r: 10, emoji: '❄️', say: 'Plopp! Det falt snø ned fra grantreet.', sayEn: 'Plop! Snow fell down from the fir tree.' },
        { x: 40, y: 16, r: 14, emoji: '❄️', say: 'Snøen ligger tykt på taket.', sayEn: 'The snow lies thick on the roof.' },
        { x: 4, y: 27, r: 9, emoji: '✨', say: 'Treet er dekket av rim som glitrer.', sayEn: 'The tree is covered in sparkling frost.' },
      ],
      ornament: '❄️',
      ornamentImageUrl: '/images/tryllegarden/pynt/snofnugg.webp',
      backdrop: 'tun',
      sceneImageUrl: '/images/tryllegarden/scene/tunet-vinter.webp',
      sceneAlt: 'Tunet en vinterdag: den røde bygningen, vedstabel, grantrær, gjerde og mye snø. Nissen titter fram over mønet.',
      intro: [
        { who: 'jente', text: 'Se, {gutt}! Det har kommet masse snø i natt.' },
        { who: 'gutt',  text: 'Og noen har gått over tunet. Små fotspor, og tingene ligger igjen i snøen!' },
        // First moment of magic: no wrong answer, every snowball does something.
        { who: 'gutt',  text: 'Vent! Se på de tre snøballene ved trappa. Den lille der blunket! Så du det? Trykk på en av dem.', textEn: 'Wait! Look at the three snowballs by the steps. The little one winked! Did you see it? Tap one of them.', choices: [
          { label: '⚪ Den lille', labelEn: '⚪ The little one', who: 'jente', reply: 'Se! Den blunket til deg! Snøballene her er nok ikke helt vanlige.', replyEn: 'Look! It winked at you! The snowballs here are not quite ordinary.' },
          { label: '⚪ Den i midten', labelEn: '⚪ The middle one', who: 'jente', reply: 'Atsjo! Den nøs, og snøen føk! Den må ha blitt forkjølet.', replyEn: 'Achoo! It sneezed and the snow flew! It must have caught a cold.' },
          { label: '⚪ Den store', labelEn: '⚪ The big one', who: 'jente', reply: 'Den ristet litt på seg. Kanskje den ler av oss?', replyEn: 'It shook a little. Maybe it is laughing at us?' },
        ] },
        { who: 'jente', text: 'Jeg tror det er nissen. Hjelper du oss å finne det han har mistet?', choices: [
          { label: 'Ja, jeg hjelper til!', labelEn: 'Yes, I will help!', who: 'gutt', reply: 'Fint! Da leter vi sammen.', replyEn: 'Great! Then we will search together.' },
          { label: 'Hva har han mistet?', labelEn: 'What did he lose?', who: 'gutt', reply: 'Votten, og kanskje mye mer. Se godt etter i snøen!', replyEn: 'His mitten, and maybe a lot more. Look closely in the snow!' },
        ] },
        { who: 'nisse', text: 'Votten min ligger vel et sted i snøen, og kanskje mer til. Snøen sluker alt, den.' },
        // Both answers lead to the same free search; the nisse's guidance stays.
        { who: 'gutt',  text: 'Skal vi følge sporene, eller se oss rundt først?', textEn: 'Shall we follow the tracks, or look around first?', choices: [
          { label: '👣 Følg sporene', labelEn: '👣 Follow the tracks', who: 'jente', reply: 'Sporene går nedover i snøen. Det ligger noe i dem!', replyEn: 'The tracks go down into the snow. There is something in them!' },
          { label: '👀 Se deg rundt', labelEn: '👀 Look around', who: 'jente', reply: 'Bra! Se godt etter, både ved den røde veggen og langs gjerdet.', replyEn: 'Good! Look carefully, both by the red wall and along the fence.' },
        ] },
      ],
      task: 'Finn alle tingene nissen har mistet i snøen.',
      items: [
        { key: 'fotspor', label: 'Fotsporene',  emoji: '👣', imageUrl: '/images/tryllegarden/ting/fotspor.webp', x: 30, y: 84 },
        { key: 'vott',    label: 'Votten',      emoji: '🧤', imageUrl: '/images/tryllegarden/ting/vott.webp', x: 72, y: 77 },
        { key: 'kjelke',  label: 'Kjelken',     emoji: '🛷', imageUrl: '/images/tryllegarden/ting/kjelke.webp', x: 40, y: 70 },
        { key: 'skjerf',  label: 'Skjerfet',    emoji: '🧣', imageUrl: '/images/tryllegarden/ting/skjerf.webp', x: 14, y: 68, from: 'laerling' },
        { key: 'lykt',    label: 'Lykta',       emoji: '🏮', imageUrl: '/images/tryllegarden/ting/lykt.webp', x: 87, y: 72, from: 'laerling' },
        { key: 'ski',     label: 'Skiene',      emoji: '🎿', imageUrl: '/images/tryllegarden/ting/ski.webp', x: 55, y: 91, from: 'mester' },
        { key: 'gulrot',  label: 'Gulrota',     emoji: '🥕', imageUrl: '/images/tryllegarden/ting/gulrot.webp', x: 8, y: 90, from: 'mester' },
      ],
      hints: [
        'Se nøye i snøen, helt nederst.',
        'Noe ligger ved den røde veggen, og noe ligger ved gjerdet.',
      ],
      done: 'Bra sett! En tryllekunstner må se det ingen andre ser.',
      traditionShort:
        'Nissen er gårdens vokter hele året, ikke bare til jul. Han passer på dyra, også om vinteren.',
      traditionLong:
        'I gamle dager trodde folk at nissen holdt øye med gården i all slags vær. Var det kaldt og mørkt, tenkte man at han fulgte ekstra godt med.',
      trickTitle: 'Se farger med fingrene',
      trickEffect:
        'En venn velger en fargestift i hemmelighet. Du kjenner bare på den med fingrene og røper hvilken farge det er!',
      trickAge: 8,
      trickSlug: 'se-farger-med-fingrene',
    },
    // ── 1 Fjøset ───────────────────────────────────────────────
    {
      ...inherit(jul, 'fjoset'),
      nisseX: 85, nisseY: 64, nisseInScene: false, // the winter picture has no painted nisse: the game draws him peeking over an edge here
      title: 'Fjøset',
      pokes: [
        { x: 17, y: 40, r: 16, emoji: '🐄', say: 'Muuu! Kua er glad for besøk.', sayEn: 'Moo! The cow is glad to have a visitor.' },
        { x: 84, y: 20, r: 12, emoji: '❄️', say: 'Det snør ute. Bra at det er varmt her inne.', sayEn: 'It is snowing outside. Good that it is warm in here.' },
        { x: 45, y: 20, r: 10, emoji: '✨', say: 'Lykta lyser så varmt.', sayEn: 'The lantern glows so warmly.' },
      ],
      ornament: '☕',
      ornamentImageUrl: '/images/tryllegarden/pynt/kakao.webp',
      sceneImageUrl: '/images/tryllegarden/scene/fjoset-vinter.webp',
      sceneAlt: 'Inne i fjøset: en tent lykt, høyballer, en kjele på bordet og en nysgjerrig ku.',
      intro: [
        { who: 'gutt',  text: 'Brrr, så kaldt det er ute! Alle dyra trenger noe varmt.' },
        { who: 'jente', text: 'Nissen vil ha varm kakao etter morgenstellet. Skal vi lage den til ham?', choices: [
          { label: 'Ja, vi lager kakao!', labelEn: 'Yes, let us make cocoa!', who: 'gutt', reply: 'Det blir godt! Men først må vi få alt riktig, steg for steg.', replyEn: 'Lovely! But first we must get it all right, step by step.' },
          { label: 'Har nissen gjort morgenstellet?', labelEn: 'Has the nisse done the morning chores?', who: 'gutt', reply: 'Det har han, før alle andre. Nå fortjener han noe varmt.', replyEn: 'He has, before everyone else. Now he deserves something warm.' },
        ] },
        { who: 'nisse', text: 'Kakao, sier du? Det sier jeg ikke nei til. Jeg har passet dyra her siden før bestefar ble født.' },
        { who: 'gutt',  text: 'Da må vi gjøre alt i riktig rekkefølge. Kan du hjelpe oss?' },
      ],
      task: 'Trykk på det som skal skje først, så det neste, helt til kakaoen er ferdig.',
      items: [
        { key: 'melk',   label: 'Hell melk i kjelen',         emoji: '🥛', imageUrl: '/images/tryllegarden/kort/melk.webp', order: 1 },
        { key: 'varm',   label: 'Varm melken sakte',          emoji: '🔥', imageUrl: '/images/tryllegarden/kort/varme.webp', order: 2, from: 'laerling' },
        { key: 'kakao',  label: 'Rør inn kakaopulver',        emoji: '🥄', imageUrl: '/images/tryllegarden/kort/kakao.webp', order: 3, from: 'laerling' },
        { key: 'kopp',   label: 'Hell den varme drikken i koppen', emoji: '☕', imageUrl: '/images/tryllegarden/kort/kopp.webp', order: 4 },
        { key: 'krem',   label: 'Legg en skje krem på toppen', emoji: '🍦', imageUrl: '/images/tryllegarden/kort/krem.webp', order: 5, from: 'mester' },
        { key: 'ut',     label: 'Bær koppen ut til nissen',   emoji: '🏮', imageUrl: '/images/tryllegarden/kort/ut.webp', order: 6 },
        { key: 'snoball', label: 'Legg en snøball oppi',      emoji: '⚪', imageUrl: '/images/tryllegarden/kort/snoball.webp', decoy: true, from: 'mester',
          wrong: 'En snøball i kakaoen? Nei, da blir den jo kald! Den hører ikke hjemme her.' },
        { key: 'salt',   label: 'Hell i en neve salt',        emoji: '🧂', imageUrl: '/images/tryllegarden/kort/salt.webp', decoy: true, from: 'mester',
          wrong: 'Salt i kakaoen? Fy da! Det hører ikke hjemme her.' },
      ],
      hints: [
        'Melken må varmes før noen kan drikke den.',
        'Kremen kommer til slutt, og helt sist bæres koppen ut.',
      ],
      done: 'Nydelig kakao! En tryllekunstner gjør alltid klart i riktig rekkefølge.',
      traditionShort:
        'Varm drikke etter en lang dag ute i kulda er koselig. Det gjelder både for barn og voksne.',
      traditionLong:
        'På Årvoll gård er det kafé i fjøset, og der kan du ofte få noe godt å spise på kalde dager.',
      trickTitle: 'Den svevende pappkoppen',
      trickEffect:
        'Du holder en pappkopp mellom hendene, og den svever fritt i luften!',
      trickAge: 6,
      trickSlug: 'den-svevende-pappkoppen',
    },
    // ── 2 Låven ────────────────────────────────────────────────
    {
      ...inherit(jul, 'laven'),
      title: 'Låven',
      pokes: [
        { x: 65, y: 70, r: 8, emoji: '✨', say: 'Lykta ved døra er tent.', sayEn: 'The lantern by the door is lit.' },
        { x: 98, y: 35, r: 10, emoji: '❄️', say: 'Plopp! Snø falt ned fra grana.', sayEn: 'Plop! Snow fell down from the fir.' },
      ],
      ornament: '🐦',
      ornamentImageUrl: '/images/tryllegarden/pynt/fugl-bla.webp',
      backdrop: 'lave',
      sceneImageUrl: '/images/tryllegarden/scene/laven-vinter.webp',
      nisseInScene: false,
      sceneAlt: 'Fuglebrettet foran den røde låven en vinterdag.',
      intro: [
        { who: 'jente', text: 'Hysj! Det kommer fugler til fuglebrettet.' },
        { who: 'gutt',  text: 'De trenger mat om vinteren, når alt er dekket av snø. De lander én og én.' },
        { who: 'nisse', text: 'Jeg strør frø hver morgen. Fuglene kjenner meg og tør å komme helt nær.' },
        { who: 'jente', text: 'Klarer du å huske rekkefølgen?' },
      ],
      task: 'Se hvem som lander først. Trykk på fuglene i samme rekkefølge.',
      // Season-neutral birds, same pictures and positions as in the Christmas pack.
      items: [
        { key: 'dompap',    label: 'Dompap',    imageUrl: '/images/tryllegarden/fugler/dompap.webp', x: 34, y: 24, size: 13, colors: ['#5b6470', '#d9423a', '#1b1b1f'] },
        { key: 'kjottmeis', label: 'Kjøttmeis', imageUrl: '/images/tryllegarden/fugler/kjottmeis.webp', x: 66, y: 23, size: 13, colors: ['#6f8f3a', '#f2d13d', '#1b1b1f'] },
        { key: 'graspurv',  label: 'Gråspurv',  imageUrl: '/images/tryllegarden/fugler/graspurv.webp', x: 50, y: 12, size: 13, colors: ['#8a6a4a', '#d8cbb8', '#6b4a2e'] },
        { key: 'blameis',   label: 'Blåmeis',   imageUrl: '/images/tryllegarden/fugler/blameis.webp', x: 31, y: 45, size: 13, colors: ['#5f86b8', '#f2d86a', '#2f6fc0'], from: 'laerling' },
        { key: 'gulspurv',  label: 'Gulspurv',  imageUrl: '/images/tryllegarden/fugler/gulspurv.webp', x: 68, y: 46, size: 13, colors: ['#a07a3c', '#f0cf3a', '#f0cf3a'], from: 'mester' },
        { key: 'skjaere',   label: 'Skjære',    imageUrl: '/images/tryllegarden/fugler/skjaere.webp', x: 45, y: 70, size: 13, colors: ['#1b1b1f', '#ffffff', '#1b1b1f'], from: 'mester' },
      ],
      hints: [
        'Si navnene høyt mens fuglene lander. Da er det lettere å huske.',
        'Trykk på «Vis en gang til» og følg med på den første fuglen.',
      ],
      done: 'Flott! Du holdt styr på alle fuglene. En tryllekunstner husker rekkefølgen.',
      traditionShort:
        'Mange setter ut frø og talg til småfuglene om vinteren. Da klarer de seg bedre i kulda.',
      traditionLong:
        'Fuglene som blir igjen i Norge om vinteren, finner lite mat under snøen. Et fuglebrett med solsikkefrø og meiseboller gjør stor forskjell.',
      trickTitle: 'Snøfnugget som blir helt',
      trickEffect:
        'Du river et papirsnøfnugg i småbiter. Du blåser på bitene, og snøfnugget er helt igjen!',
      trickAge: 9,
      trickSlug: 'snofnugget-som-blir-helt',
    },
    // ── 3 Stallen ──────────────────────────────────────────────
    {
      ...inherit(jul, 'stallen'),
      nisseX: 22, nisseY: 48, nisseInScene: false, // the winter picture has no painted nisse: the game draws him peeking over an edge here
      title: 'Stallen',
      pokes: [
        { x: 55, y: 45, r: 18, emoji: '🐴', say: 'Prrr! Blakken blåser ut i kulda.', sayEn: 'Brrr! Blakken blows out into the cold.' },
        { x: 25, y: 30, r: 8, emoji: '🔔', say: 'Pling! Bjella klinger.', sayEn: 'Ding! The bell rings.' },
        { x: 85, y: 25, r: 12, emoji: '❄️', say: 'Det snør over låven.', sayEn: 'It is snowing over the barn.' },
      ],
      ornament: '🧣',
      ornamentImageUrl: '/images/tryllegarden/pynt/skjerf.webp',
      backdrop: 'stall',
      sceneImageUrl: '/images/tryllegarden/scene/stallen-vinter.webp',
      sceneAlt: 'Inne i stallen. Fjordhesten Blakken står i boksen sin med lang, lys man. Seletøy og lykt henger på veggen, og nissen titter fram bak en høyball.',
      intro: [
        { who: 'gutt',  text: 'Her er det varmt og godt for Blakken! Men noen har hengt klær til tørk i stallen.' },
        { who: 'jente', text: 'Det er nissen. Han har knyttet en tråd til hver ting, så han finner dem igjen.' },
        { who: 'nisse', text: 'Jeg knytter tråd på tingene mine, ellers glemmer jeg hvor jeg la dem. Det er alderen, det.', choices: [
          { label: 'Hvor gammel er du?', labelEn: 'How old are you?', who: 'nisse', reply: 'Gammel nok til å ha glemt det. Følg trådene, så blir du ikke like glemsom som meg!', replyEn: 'Old enough to have forgotten. Follow the threads, and you will not be as forgetful as me!' },
          { label: 'Jeg følger trådene!', labelEn: 'I will follow the threads!', who: 'gutt', reply: 'Bra! Hold øynene på tråden hele veien.', replyEn: 'Good! Keep your eyes on the thread all the way.' },
        ] },
        { who: 'gutt',  text: 'Men trådene går i kryss og krok. Kan du følge dem med øynene?' },
      ],
      task: 'Følg tråden fra sløyfa og helt ned. Trykk på riktig sløyfe.',
      items: [
        { key: 'lue',     label: 'lua',        emoji: '🧢', imageUrl: '/images/tryllegarden/ting/lue.webp' },
        { key: 'vott',    label: 'votten',     emoji: '🧤', imageUrl: '/images/tryllegarden/ting/vott.webp' },
        { key: 'skjerf',  label: 'skjerfet',   emoji: '🧣', imageUrl: '/images/tryllegarden/ting/skjerf-stallen.webp' },
        { key: 'sokk',    label: 'sokken',     emoji: '🧦', imageUrl: '/images/tryllegarden/ting/sokk.webp', from: 'laerling' },
        { key: 'garn',    label: 'garnnøstet', emoji: '🧶', imageUrl: '/images/tryllegarden/ting/garn.webp', from: 'mester' },
        { key: 'stovel',  label: 'støvelen',   emoji: '🥾', imageUrl: '/images/tryllegarden/ting/stovel.webp', from: 'mester' },
      ],
      hints: [
        'Start nederst ved tingen, og følg tråden oppover i stedet.',
        'Følg med fingeren på skjermen, sakte, gjennom alle kryssene.',
      ],
      done: 'Du mistet ikke tråden! En tryllekunstner følger med på én ting, selv når mye skjer.',
      traditionShort:
        'Hester må ha en varm, tørr stall og masse høy om vinteren. Før i tida trakk de også sleder over snøen.',
      traditionLong:
        'Før bilene kom, var hesten viktig hele vinteren. Den trakk ved og varer på slede, og folk passet godt på den.',
      trickTitle: 'Tankeleser-votten',
      trickEffect:
        'Fem votter ligger på rekke. En venn peker på noen av dem, og til slutt er det bare én vott igjen. Du sier at du har lest tankene til vennen!',
      trickAge: 8,
      trickSlug: 'tankeleser-votten',
    },
    // ── 4 Bakstehuset ──────────────────────────────────────────
    {
      ...inherit(jul, 'bakstehuset'),
      nisseX: 60, nisseY: 56, nisseInScene: false, // the winter picture has no painted nisse: the game draws him peeking over an edge here
      title: 'Bakstehuset',
      pokes: [
        { x: 17, y: 45, r: 14, emoji: '🔥', say: 'Det knitrer i bakeovnen.', sayEn: 'The baking oven is crackling.' },
        { x: 58, y: 17, r: 8, emoji: '✨', say: 'Lykta henger rolig over bordet.', sayEn: 'The lantern hangs quietly over the table.' },
        { x: 88, y: 25, r: 12, emoji: '🫙', say: 'Her står mange krukker på hylla.', sayEn: 'Many jars stand on the shelf.' },
      ],
      ornament: '🧇',
      ornamentImageUrl: '/images/tryllegarden/pynt/vaffel.webp',
      backdrop: 'bakst',
      sceneImageUrl: '/images/tryllegarden/scene/bakstehuset-vinter.webp',
      sceneAlt: 'Bakstehuset: bakerovn med glør, et stort bord med mel og kjevle og noe godt som kjøler seg ned.',
      intro: [
        { who: 'jente', text: 'Mmm, det lukter nystekt! Her bakes det i dag.' },
        { who: 'gutt',  text: 'Vafler, lapper og boller skal ligge i mønster i kurven. Men nissen har smakt på noen!' },
        { who: 'nisse', text: 'Jeg smakte bare på én. Eller to. Skjegget mitt luktet så godt av lefse.' },
        { who: 'jente', text: 'Ser du hva som mangler?' },
      ],
      task: 'Se på mønsteret. Trykk på det som skal ligge i den tomme plassen.',
      items: [
        { key: 'vaffel',   label: 'Vaffel',         emoji: '🧇', imageUrl: '/images/tryllegarden/kaker/vaffel.webp' },
        { key: 'lapper',   label: 'Lapper',         emoji: '🥞', imageUrl: '/images/tryllegarden/kaker/lapper.webp' },
        { key: 'lefse',    label: 'Lefse',          emoji: '🫓', imageUrl: '/images/tryllegarden/kaker/lefse.webp' },
        { key: 'fastelavn', label: 'Fastelavnsbolle', emoji: '🥐', imageUrl: '/images/tryllegarden/kaker/fastelavn.webp', from: 'laerling' },
        { key: 'skolebrod', label: 'Skolebrød',      emoji: '🥯', imageUrl: '/images/tryllegarden/kaker/skolebrod.webp', from: 'mester' },
        { key: 'kanelbolle', label: 'Kanelbolle',    emoji: '🍥', imageUrl: '/images/tryllegarden/kaker/kanelbolle.webp', from: 'mester' },
      ],
      hints: [
        'Si navnene høyt, som en regle. Da hører du mønsteret.',
        'Se på de første i raden. Mønsteret begynner på nytt etter dem.',
      ],
      done: 'Alt er på plass! En tryllekunstner ser mønsteret før alle andre.',
      traditionShort:
        'I februar spiser mange fastelavnsboller med krem. Barna kler seg ut og slår katta ut av tønna.',
      traditionLong:
        'Vafler og lapper er hverdagsmat som alle liker. Lefse er flatbrød av potet som mange koser seg med, og skolebrød er en bolle med vaniljekrem og kokos.',
      trickTitle: 'Kjeksen som vet svaret',
      trickEffect:
        'En venn tenker på et hemmelig tall og regner litt i hodet. Så løfter du på en kjeks. Under den ligger en lapp – med svaret!',
      trickAge: 8,
      trickSlug: 'pepperkaka-som-vet-svaret',
    },
    // ── 5 Stua ─────────────────────────────────────────────────
    {
      ...inherit(jul, 'stua'),
      nisseX: 62, nisseY: 39, nisseInScene: false, // the winter picture has no painted nisse: the game draws him peeking over an edge here
      title: 'Stua',
      pokes: [
        { x: 18, y: 40, r: 14, emoji: '🔥', say: 'Peisen varmer så godt.', sayEn: 'The fireplace is so warm.' },
        { x: 52, y: 25, r: 12, emoji: '❄️', say: 'Det snør utenfor vinduet.', sayEn: 'It is snowing outside the window.' },
        { x: 95, y: 60, r: 10, emoji: '🌿', say: 'Den lille planten trives inne i varmen.', sayEn: 'The little plant is happy in the warmth.' },
      ],
      mechanic: 'speil',
      levels: { smanisse: { rounds: [4] }, laerling: { rounds: [4, 6] }, mester: { rounds: [6, 6] } },
      ornament: '🧶',
      ornamentImageUrl: '/images/tryllegarden/pynt/garn.webp',
      backdrop: 'stue',
      sceneImageUrl: '/images/tryllegarden/scene/stua-vinter.webp',
      sceneAlt: 'Stua: peis med varme, et bord med garn og strikkepinner og en lenestol.',
      intro: [
        { who: 'gutt',  text: 'I stua sitter de og strikker varme luer og votter. Se, et mønster med ruter!' },
        { who: 'jente', text: 'Nissen har begynt på en lue, men han rakk bare halve mønsteret.' },
        { who: 'nisse', text: 'Strikking er ikke min sterkeste side. Skjegget kommer stadig i veien.', choices: [
          { label: 'Jeg hjelper deg!', labelEn: 'I will help you!', who: 'nisse', reply: 'Takk, snille deg. Da slipper jeg å strikke skjegget fast i luen.', replyEn: 'Thank you, kind one. Then I will not knit my beard into the hat.' },
          { label: 'Hva slags lue blir det?', labelEn: 'What kind of hat will it be?', who: 'jente', reply: 'En varm lue med røde og hvite ruter. Den må bli lik på begge sider!', replyEn: 'A warm hat with red and white squares. It must look the same on both sides!' },
        ] },
        { who: 'gutt',  text: 'Den andre halvdelen skal strikkes speilvendt, som om du holder et speil ved midten. Kan du strikke den?' },
      ],
      task: 'Halve mønsteret er strikket. Trykk på rutene til høyre så de blir speilvendt av dem til venstre.',
      items: [
        { key: 'blaa', label: 'blå',  colors: ['#2f5da8'] },
        { key: 'hvit', label: 'hvit', colors: ['#ffffff'] },
      ],
      hints: [
        'Tenk deg et speil midt i mønsteret. Den første ruta til høyre ser ut som den første til venstre.',
        'Ta én rad om gangen og snu den som i et speil: ytterst til høyre er som ytterst til venstre.',
      ],
      done: 'For et fint mønster! En tryllekunstner har tålmodige fingre.',
      traditionShort:
        'Å strikke er en gammel måte å lage varme klær på. Norske strikkemønstre er kjent over hele verden.',
      traditionLong:
        'Før i tida strikket folk det meste av klærne selv. Luer, votter og gensere holdt dem varme om vinteren. På Tryllegården kan du finne Strikkeloftet.',
      trickTitle: 'Kortet du tenkte på',
      trickEffect:
        'En venn tenker på ett av 21 kort, uten å si hvilket. Du spør bare hvilken bunke det ligger i, tre ganger, og så finner du kortet!',
      trickAge: 9,
      trickSlug: 'kortet-du-tenkte-pa',
    },
    // ── 6 Stabburet ────────────────────────────────────────────
    {
      ...inherit(jul, 'stabburet'),
      nisseX: 8, nisseY: 54, nisseInScene: false, // the winter picture has no painted nisse: the game draws him peeking over an edge here
      title: 'Stabburet',
      pokes: [
        { x: 73, y: 17, r: 8, emoji: '✨', say: 'Lykta lyser opp stabburet.', sayEn: 'The lantern lights up the storehouse.' },
        { x: 5, y: 88, r: 12, emoji: '🌾', say: 'Kornsekken er full til randen.', sayEn: 'The grain sack is full to the brim.' },
        { x: 82, y: 27, r: 8, emoji: '❄️', say: 'Det ligger snø på den lille ruta.', sayEn: 'Snow lies on the little window pane.' },
      ],
      mechanic: 'utenfor',
      levels: { smanisse: { rounds: [3] }, laerling: { rounds: [4] }, mester: { rounds: [5] } },
      ornament: '🍯',
      ornamentImageUrl: '/images/tryllegarden/pynt/honning.webp',
      backdrop: 'stabbur',
      sceneImageUrl: '/images/tryllegarden/scene/stabburet-vinter.webp',
      sceneAlt: 'Inne i stabburet: to hyller på tømmerveggen og en tent lykt.',
      intro: [
        { who: 'jente', text: 'Her på stabburet står maten som skal vare hele vinteren.' },
        { who: 'gutt',  text: 'Men noen har satt noe på feil sted! Nissen pleier å stikke innom og rote med ting.' },
        { who: 'nisse', text: 'Hi hi! Det er bare for å holde dere våkne.' },
        { who: 'jente', text: 'Se på tingene, og finn den som ikke hører hjemme i stabburet.' },
      ],
      task: 'Én av tingene hører ikke hjemme i stabburet. Trykk på den.',
      items: [
        { key: 'ost',      label: 'Osten',      emoji: '🧀', imageUrl: '/images/tryllegarden/stabbur/ost.webp' },
        { key: 'syltetoy', label: 'Syltetøyet', emoji: '🫙', imageUrl: '/images/tryllegarden/stabbur/syltetoy.webp' },
        { key: 'epler',    label: 'Eplet',      emoji: '🍎', imageUrl: '/images/tryllegarden/stabbur/eple.webp' },
        { key: 'kjeks',    label: 'Kjeksen',    emoji: '🍪', imageUrl: '/images/tryllegarden/stabbur/kjeks.webp' },
        { key: 'brod',     label: 'Brødet',     emoji: '🍞', imageUrl: '/images/tryllegarden/stabbur/brod.webp' },
        { key: 'smor',     label: 'Smøret',     emoji: '🧈', imageUrl: '/images/tryllegarden/stabbur/smor.webp' },
        { key: 'notter',   label: 'Nøttene',    emoji: '🌰', imageUrl: '/images/tryllegarden/stabbur/notter.webp' },
        { key: 'honning',  label: 'Honningen',  emoji: '🍯', imageUrl: '/images/tryllegarden/stabbur/honning.webp' },
        // Things that do not belong in a pantry. Easy ones first, finer ones for the masters.
        { key: 'kjelke',   label: 'Kjelken',    emoji: '🛷', imageUrl: '/images/tryllegarden/ting/kjelke.webp', decoy: true },
        { key: 'ski',      label: 'Skiene',     emoji: '⛷️', imageUrl: '/images/tryllegarden/ting/ski.webp', decoy: true },
        { key: 'lue',      label: 'Lua',        emoji: '🧢', imageUrl: '/images/tryllegarden/ting/lue.webp', decoy: true, from: 'laerling' },
        { key: 'skjerf',   label: 'Skjerfet',   emoji: '🧣', imageUrl: '/images/tryllegarden/ting/skjerf.webp', decoy: true, from: 'laerling' },
        { key: 'lys',      label: 'Lyset',      emoji: '🕯️', imageUrl: '/images/tryllegarden/stabbur/lys.webp', decoy: true, from: 'mester' },
        { key: 'kurv',     label: 'Kurven',     emoji: '🧺', imageUrl: '/images/tryllegarden/stabbur/kurv.webp', decoy: true, from: 'mester' },
      ],
      hints: [
        'Si høyt hva hver ting er. Hva bruker vi det til?',
        'Maten står i stabburet. Hva er ikke mat?',
      ],
      done: 'Godt sett! En tryllekunstner legger merke til det som ikke passer inn.',
      traditionShort:
        'På stabburet oppbevarte gården maten gjennom vinteren. Huset står på stolper, så musene ikke kommer seg inn.',
      traditionLong:
        'Sylte, saft, tørket frukt og kornvarer ble lagret her. Maten måtte vare til våren, så ingenting fikk gå til spille.',
      trickTitle: 'Bananen som skjærer seg selv',
      trickEffect:
        'En venn skreller en banan, og den faller ut av skallet i ferdige, jevne skiver. Du har bare skåret den i luften med en usynlig kniv! Øv på dette trikset sammen med en voksen.',
      trickAge: 7,
      trickSlug: 'bananen-som-skjaerer-seg-selv',
    },
    // ── 7 Lyktestien ───────────────────────────────────────────
    {
      ...inherit(jul, 'lyktestien'),
      title: 'Lyktestien',
      pokes: [
        { x: 24, y: 22, r: 12, emoji: '❄️', say: 'Snøen glitrer i granene.', sayEn: 'The snow sparkles in the fir trees.' },
        { x: 80, y: 12, r: 12, emoji: '🐿️', say: 'Se, et ekorn! Det hoppet bort.', sayEn: 'Look, a squirrel! It hopped away.' },
      ],
      ornament: '🏮',
      ornamentImageUrl: '/images/tryllegarden/pynt/lykt.webp',
      sceneImageUrl: '/images/tryllegarden/scene/lyktestien-vinter.webp',
      nisseInScene: false,
      sceneAlt: 'En snødekt sti mellom snøtunge graner og bjørker, med et gjerde langs stien.',
      intro: [
        { who: 'gutt',  text: 'Om vinteren blir det mørkt tidlig. Da tenner vi lyktene langs stien.' },
        { who: 'jente', text: 'Men nissen har tullet med dem. Noen lykter henger sammen!' },
        { who: 'nisse', text: 'Det var ikke meg. Vel, kanskje litt meg.' },
        { who: 'gutt',  text: 'Klarer du å få alle til å lyse samtidig?' },
      ],
      task: 'Trykk på lyktene til alle lyser.',
      items: [
        { key: 'lykt', label: 'Lykt', emoji: '🏮', imageUrl: '/images/tryllegarden/ting/lykt.webp' },
      ],
      hints: [
        'Trykk på én lykt og se nøye etter hvilke som forandrer seg.',
        'Noen ganger må du slukke en lykt for å få tent en annen.',
      ],
      done: 'Nå lyser hele stien! En tryllekunstner tenker ett steg fram.',
      traditionShort:
        'Om vinteren er det mørkt i mange timer. Lykter og lys gjør det trygt og hyggelig å gå ute.',
      traditionLong:
        'I Norge er det lite dagslys i desember og januar. Derfor setter mange ut lykter og lyskjeder, så mørketida blir koseligere.',
      trickTitle: 'Kulene i papirkoppene',
      trickEffect:
        'Du legger en liten kule på en kopp og setter to kopper oppå. Du banker på toppen, og kula ligger på bordet, rett gjennom bunnen!',
      trickAge: 8,
      trickSlug: 'kulene-i-papirkoppene',
    },
    // ── 8 Klokketårnet ─────────────────────────────────────────
    {
      ...inherit(jul, 'klokketarnet'),
      nisseX: 54, nisseY: 80, nisseInScene: false, // the winter picture has no painted nisse: the game draws him peeking over an edge here
      title: 'Klokketårnet',
      pokes: [
        { x: 57, y: 33, r: 16, emoji: '🔔', say: 'Dong! Den store bjella er for tung å ringe.', sayEn: 'Dong! The big bell is too heavy to ring.' },
        { x: 36, y: 22, r: 8, emoji: '✨', say: 'Lykta svinger i vinden.', sayEn: 'The lantern sways in the wind.' },
        { x: 18, y: 30, r: 14, emoji: '❄️', say: 'Det snør over trærne.', sayEn: 'It is snowing over the trees.' },
      ],
      ornament: '🔔',
      ornamentImageUrl: '/images/tryllegarden/pynt/gullbjelle.webp',
      sceneImageUrl: '/images/tryllegarden/scene/klokketarnet-vinter.webp',
      sceneAlt: 'Inne i det lille klokketårnet: bjeller på en bjelke, et tykt bjelletau, et vindu og en tent lykt. Nissen titter over en bjelke.',
      intro: [
        { who: 'jente', text: 'Hører du det? Noen har ringt med bjellene i klokketårnet!' },
        { who: 'gutt',  text: 'Det er sledebjellene, de fra sledeturene. Nissen øver i hemmelighet.' },
        { who: 'nisse', text: 'Ikke si det til noen! Jeg øver til neste sledetur.' },
        { who: 'jente', text: 'Klarer du å huske hvilken bjelle som ringte først, og hvilken som kom etterpå?' },
      ],
      task: 'Se hvilken bjelle som ringer først. Trykk på bjellene i samme rekkefølge.',
      items: [
        { key: 'gull',   label: 'Gull',         imageUrl: '/images/tryllegarden/klokker/gull.webp',   x: 14, y: 72, size: 14 },
        { key: 'grønn',  label: 'Grønn', imageUrl: '/images/tryllegarden/klokker/gronn.webp',  x: 30, y: 72, size: 14 },
        { key: 'rød',    label: 'Rød',   imageUrl: '/images/tryllegarden/klokker/rod.webp',    x: 64, y: 72, size: 14 },
        { key: 'sølv',   label: 'Sølv',         imageUrl: '/images/tryllegarden/klokker/solv.webp',   x: 80, y: 72, size: 14, from: 'laerling' },
        { key: 'kobber', label: 'Kobber', imageUrl: '/images/tryllegarden/klokker/kobber.webp', x: 44, y: 72, size: 14, from: 'mester' },
      ],
      hints: [
        'Si fargene høyt mens bjellene ringer: gull, grønn, rød …',
        'Trykk på «Vis en gang til» og følg med på den første bjella.',
      ],
      done: 'For en hukommelse! En tryllekunstner husker rekkefølgen, selv når mye skjer.',
      traditionShort:
        'Før i tida hadde hester bjeller på selen når de trakk sleden. Da hørte alle at du kom, selv i snøfokk.',
      traditionLong:
        'Bjellene lød over snøen og varslet at noen var på vei. Sledeturer var en hyggelig måte å komme seg fram om vinteren.',
      trickTitle: 'Tommelen som faller av',
      trickEffect:
        'Du drar av deg tommelen og setter den på plass igjen!',
      trickAge: 6,
      trickSlug: 'tommelen-som-faller-av',
    },
    // ── 9 Skogen ───────────────────────────────────────────────
    {
      ...inherit(jul, 'skogen'),
      nisseX: 66, nisseY: 57, nisseInScene: false, // the winter picture has no painted nisse: the game draws him here
      title: 'Skogen',
      pokes: [
        { x: 14, y: 40, r: 14, emoji: '❄️', say: 'Snøen ligger tungt på grenene.', sayEn: 'The snow lies heavy on the branches.' },
        { x: 70, y: 22, r: 14, emoji: '🐦', say: 'Tvitre-vitt! En liten fugl fløy bort.', sayEn: 'Tweet! A little bird flew away.' },
        { x: 50, y: 85, r: 12, emoji: '👣', say: 'Her har noen gått. Hvem mon det var?', sayEn: 'Someone has walked here. Who could it be?' },
      ],
      ornament: '🌲',
      ornamentImageUrl: '/images/tryllegarden/pynt/gran.webp',
      sceneImageUrl: '/images/tryllegarden/scene/skogen-vinter.webp',
      sceneAlt: 'Skogen en stjerneklar vinternatt. Fotspor i snøen fører til et stort tre, og nissen titter fram bak stammen.',
      intro: [
        { who: 'gutt',  text: 'Haren vil gjemme seg for reven, men han har glemt hvilket tre som er best!' },
        { who: 'jente', text: 'Han har gitt oss små ledetråder. Se godt på trærne og finn det rette.' },
        { who: 'gutt',  text: 'Fotsporene går mellom trærne. Hvem har gått her?', choices: [
          { label: 'Er det reven?', labelEn: 'Is it the fox?', who: 'nisse', reply: 'Nei da, det er mine spor. Reven går mykere på labbene.', replyEn: 'No, those are my tracks. The fox walks softer on his paws.' },
          { label: 'Er det nissen?', labelEn: 'Is it the nisse?', who: 'nisse', reply: 'Ja, det stemmer. Du er skarp, du!', replyEn: 'Yes, that is right. You are sharp!' },
        ] },
        { who: 'nisse', text: 'Det er mine spor, de der. Haren er smart, men jeg har sett hvilket tre han liker best.' },
      ],
      task: 'Les ledetråden. Trykk på treet haren vil ha.',
      // Same tree pictures and answers as the Christmas pack; only the wording is new.
      items: [
        { key: 'tre1', label: 'Tre 1', imageUrl: '/images/tryllegarden/traer/tre-1.webp', anon: true },
        { key: 'tre2', label: 'Tre 2', imageUrl: '/images/tryllegarden/traer/tre-2.webp', anon: true },
        { key: 'tre3', label: 'Tre 3', imageUrl: '/images/tryllegarden/traer/tre-3.webp', anon: true, from: 'laerling' },
        { key: 'tre4', label: 'Tre 4', imageUrl: '/images/tryllegarden/traer/tre-4.webp', anon: true },
        { key: 'tre5', label: 'Tre 5', imageUrl: '/images/tryllegarden/traer/tre-5.webp', anon: true, from: 'mester' },
        { key: 'tre6', label: 'Tre 6', imageUrl: '/images/tryllegarden/traer/tre-6.webp', anon: true, from: 'mester' },
      ],
      clues: [
        { text: 'Haren vil gjemme seg under det høyeste treet.', answer: 'tre1', levels: ['smanisse', 'mester'] },
        { text: 'Haren vil gjemme seg under det laveste treet.', answer: 'tre2' },
        { text: 'Haren vil ha treet med færrest greiner.', answer: 'tre4' },
        { text: 'Haren vil ha et tre som er høyt og tett.', answer: 'tre1', levels: ['laerling'] },
        { text: 'Haren vil ha et lavt og tett tre.', answer: 'tre2', levels: ['laerling'] },
        { text: 'Haren vil ha treet som er midt imellom i høyde, og tett.', answer: 'tre3', levels: ['laerling'] },
        { text: 'Haren vil ha det nest høyeste treet.', answer: 'tre6', levels: ['mester'] },
        { text: 'Haren vil ha det tredje høyeste treet.', answer: 'tre5', levels: ['mester'] },
      ],
      hints: [
        'Se på alle trærne før du velger. Sammenlign toppene.',
        'Se hvor mange greiner hvert tre har, og hvor høyt det rekker.',
      ],
      done: 'Det var det rette treet! En tryllekunstner ser forskjeller andre overser.',
      traditionShort:
        'Dyra i skogen setter spor i snøen. Er du god til å se, kan du lese hvem som har gått forbi.',
      traditionLong:
        'Harer, rev og rådyr går gjerne samme vei hver natt. Spor i nysnø forteller hvem som har vært på tur.',
      trickTitle: 'Den magnetiske blyanten',
      trickEffect:
        'Du legger en blyant i hånden og retter ut fingrene. Blyanten blir hengende fast, som om hånden din er en magnet!',
      trickAge: 5,
      trickSlug: 'den-magnetiske-blyanten',
    },
    // ── 10 Porten ──────────────────────────────────────────────
    {
      ...inherit(jul, 'porten'),
      nisseX: 88, nisseY: 72, nisseInScene: false, // the winter picture has no painted nisse: the game draws him peeking over an edge here
      title: 'Porten',
      pokes: [
        { x: 65, y: 50, r: 12, emoji: '☃️', say: 'Snømannen smiler. Han har lånt kosten til nissen.', sayEn: 'The snowman is smiling. He has borrowed the nisse’s broom.' },
        { x: 78, y: 36, r: 8, emoji: '✨', say: 'Lykta på stolpen er tent.', sayEn: 'The lantern on the post is lit.' },
        { x: 22, y: 50, r: 14, emoji: '🚪', say: 'Porten knirker i kulda.', sayEn: 'The gate creaks in the cold.' },
      ],
      mechanic: 'skygge',
      levels: { smanisse: { rounds: [3] }, laerling: { rounds: [4] }, mester: { rounds: [5] } },
      ornament: '🧹',
      ornamentImageUrl: '/images/tryllegarden/pynt/kost.webp',
      sceneImageUrl: '/images/tryllegarden/scene/porten-vinter.webp',
      sceneAlt: 'Gårdsporten en snøfull dag, med røde hus og lys i vinduene.',
      intro: [
        { who: 'jente', text: 'Det er vinterdag på gården! Mange har kledd seg ut og står i porten.' },
        { who: 'gutt',  text: 'Men solen står lavt, så vi ser bare skyggene deres på snøen.' },
        { who: 'nisse', text: 'Jeg kjente igjen snømannen med én gang. Han har lånt kosten min.', choices: [
          { label: 'Hvorfor lånte han kosten?', labelEn: 'Why did he borrow the broom?', who: 'nisse', reply: 'Han ville se ut som en ekte feier, sa han. Jeg fikk den ikke tilbake.', replyEn: 'He wanted to look like a real sweeper, he said. I never got it back.' },
          { label: 'Jeg finner dem!', labelEn: 'I will find them!', who: 'jente', reply: 'Det tror jeg også. Se godt på formene til skyggene.', replyEn: 'I think so too. Look closely at the shapes of the shadows.' },
        ] },
        { who: 'jente', text: 'Hvem er hvem? Se på skyggen og finn den som kaster den.' },
      ],
      task: 'Se på skyggen. Trykk på den som kaster den.',
      items: [
        { key: 'snomann', label: 'Snømannen',        emoji: '⛄', imageUrl: '/images/tryllegarden/kostymer/snomann.webp' },
        { key: 'ski',     label: 'Skiløperen',       emoji: '⛷️', imageUrl: '/images/tryllegarden/kostymer/skiloper.webp' },
        { key: 'kjelke',  label: 'Akeren',           emoji: '🛷', imageUrl: '/images/tryllegarden/kostymer/aker.webp' },
        { key: 'skoyte',  label: 'Skøyteløperen',    emoji: '⛸️', imageUrl: '/images/tryllegarden/kostymer/skoyteloper.webp', from: 'laerling' },
        { key: 'trylle',  label: 'Tryllekunstneren', emoji: '🎩', imageUrl: '/images/tryllegarden/kostymer/trylle-vinter.webp', from: 'mester' },
        { key: 'brett',   label: 'Brettkjøreren',    emoji: '🏂', imageUrl: '/images/tryllegarden/kostymer/brett.webp', from: 'mester' },
      ],
      hints: [
        'Se på formen. Har de noe på hodet, i hånda eller på beina?',
        'Prøv å se for deg hvem som har lange ski, flosshatt eller en gulrot som nese.',
      ],
      done: 'Du kjente skyggene! En tryllekunstner skjønner hvem som gjemmer seg.',
      traditionShort:
        'Barnas vinterdag på Årvoll gård er en søndag i februar. Da er det trylleshow, sjakkturnering og pølser på bålet.',
      traditionLong:
        'Det kan være rebusløp, kortverksted og en liten hoppbakke der du kan teste «Ta sjansen». Tryllemuseet er åpent hele dagen.',
      traditionLinkUrl: '/aktiviteter',
      traditionLinkLabel: 'Se når vinterdagen er',
      trickTitle: 'Mynten bak øret',
      trickEffect:
        'Du får en mynt til å forsvinne fra hånda – og finner den igjen bak øret til en venn!',
      trickAge: 9,
      trickSlug: 'mynten-bak-oret',
    },
    // ── 11 Sykkelverkstedet ────────────────────────────────────
    {
      ...inherit(jul, 'sykkelverkstedet'),
      nisseX: 6, nisseY: 70, nisseInScene: false, // the winter picture has no painted nisse: the game draws him peeking over an edge here
      title: 'Sykkelverkstedet',
      pokes: [
        { x: 40, y: 20, r: 14, emoji: '❄️', say: 'Det snør utenfor verkstedet.', sayEn: 'It is snowing outside the workshop.' },
        { x: 38, y: 75, r: 14, emoji: '🛷', say: 'Kjelken venter på å bli reparert.', sayEn: 'The sled is waiting to be mended.' },
        { x: 55, y: 15, r: 12, emoji: '🚲', say: 'Ring ring! Sykkelen henger på veggen.', sayEn: 'Ring ring! The bicycle hangs on the wall.' },
      ],
      ornament: '🪛',
      ornamentImageUrl: '/images/tryllegarden/pynt/skrujern.webp',
      sceneImageUrl: '/images/tryllegarden/scene/sykkelverkstedet-vinter.webp',
      sceneAlt: 'Inne i sykkelverkstedet: en sykkel i reparasjonsstativ, en spark, hjul på veggen og en verktøytavle.',
      mechanic: 'tannhjul',
      // Number of missing gears per round (the Christmas screwdriver ranges do not apply).
      levels: { smanisse: { rounds: [1] }, laerling: { rounds: [1, 2] }, mester: { rounds: [2, 3] } },
      intro: [
        { who: 'gutt',  text: 'Se, en maskin i verkstedet! Den har sveiv, tannhjul og en flosshatt.' },
        { who: 'jente', text: 'Den skal få en kanin til å titte opp av hatten. Men noen av tannhjulene mangler.' },
        { who: 'nisse', text: 'Jeg skulle bare smøre litt. Så falt hjulene av, og nå vet jeg ikke hvilke som passer.' },
        { who: 'gutt',  text: 'Hjulene må gripe i hverandre, så de snurrer sammen. Kan du sette dem på plass?' },
      ],
      task: 'Velg riktig tannhjul til hvert tomme sted. Sveiv så kaninen titter fram.',
      items: [],
      hints: [
        'Sveiv først og se hvor hjulene stopper.',
        'Hjulet må være like stort som mellomrommet.',
      ],
      done: 'Kaninen titter ut av hatten! Maskinen går som en klokke.',
      traditionShort:
        'Før i tida reparerte folk tingene sine i stedet for å kjøpe nytt. Om vinteren ble kjelker og sparker satt i stand.',
      traditionLong:
        'Med en kjelke eller en spark kunne barna ake i bakkene hele vinteren. Den som tok godt vare på kjelken sin, kunne bruke den i mange år.',
      trickTitle: 'Perlen som klatrer',
      trickEffect:
        'En perle sitter på en strikk. Du slipper strikken sakte, og perlen klatrer oppover helt av seg selv!',
      trickAge: 5,
      trickSlug: 'perlen-som-klatrer',
    },
    // ── 12 Fuglehuset ──────────────────────────────────────────
    {
      ...inherit(jul, 'honsehuset'),
      nisseX: 50, nisseY: 66, nisseInScene: false, // the winter picture has no painted nisse: the game draws him here
      title: 'Fuglehuset',
      pokes: [
        { x: 29, y: 14, r: 10, emoji: '✨', say: 'Lampa varmer hønene.', sayEn: 'The lamp keeps the hens warm.' },
        { x: 10, y: 32, r: 12, emoji: '🐔', say: 'Bokk, bokk! Hønene koser seg på hylla.', sayEn: 'Cluck, cluck! The hens are cosy on the shelf.' },
        { x: 56, y: 24, r: 9, emoji: '❄️', say: 'Det har snødd på vinduet.', sayEn: 'Snow has gathered on the window.' },
        { x: 88, y: 45, r: 10, emoji: '🪜', say: 'Stigen knirker litt.', sayEn: 'The ladder creaks a little.' },
      ],
      ornament: '🥚',
      ornamentImageUrl: '/images/tryllegarden/honsehus/egg-1.webp',
      sceneImageUrl: '/images/tryllegarden/scene/honsehuset-vinter.webp',
      sceneAlt: 'Inne i fuglehuset: reirkasser med halm og egg, en tent lykt, et vindu mot vinterhimmelen og et trau. Nissen titter fram fra en reirkasse.',
      intro: [
        { who: 'gutt',  text: 'Dette er fuglehuset! Her bor hønene, og en kanin. Det er varmt og godt her inne.' },
        { who: 'jente', text: 'Og der sitter kakaduen Loco! Han liker ikke kulda, så han bor inne om vinteren. Loco danser når han blir glad.', choices: [
          { label: 'Hei, Loco!', labelEn: 'Hello, Loco!', who: 'gutt', reply: 'Loco sier hei tilbake! Se, han vipper med toppfjæra.', replyEn: 'Loco says hello back! Look, he bobs his crest.' },
          { label: 'Hvorfor danser han?', labelEn: 'Why does he dance?', who: 'gutt', reply: 'Han blir glad når noen er snille mot ham. Og når du teller riktig!', replyEn: 'He gets happy when people are kind to him. And when you count right!' },
        ] },
        { who: 'gutt',  text: 'Nissen har prøvd å telle hønene og eggene, men han mister alltid tellingen.' },
        { who: 'nisse', text: 'En, to, tre ... og så glemmer jeg det igjen. Det er mange høner, vet du.' },
        { who: 'jente', text: 'Kan du hjelpe ham? Tell riktig, så danser Loco for deg.' },
      ],
      task: 'Se godt etter. Tell, og trykk på riktig tall.',
      items: [
        { key: 'egg1',  label: 'Egg',        imageUrl: '/images/tryllegarden/honsehus/egg-1.webp' },
        { key: 'egg2',  label: 'Egg',        imageUrl: '/images/tryllegarden/honsehus/egg-2.webp', from: 'laerling' },
        { key: 'hone1', label: 'Hvit høne',  imageUrl: '/images/tryllegarden/honsehus/hone-1.webp', from: 'laerling' },
        { key: 'hone2', label: 'Brun høne',  imageUrl: '/images/tryllegarden/honsehus/hone-2.webp', from: 'laerling' },
        { key: 'hone3', label: 'Rød høne',   imageUrl: '/images/tryllegarden/honsehus/hone-3.webp', from: 'laerling' },
      ],
      hints: [
        'Tell høyt, én og én. Pek med fingeren på skjermen.',
        'Trykk på «Vis en gang til» og tell enda en gang, litt saktere.',
      ],
      done: 'Du teller som en ekte regnemester! En tryllekunstner har god oversikt.',
      traditionShort:
        'Om vinteren trenger fuglene og dyra ekstra varme og ekstra mat. Hønene legger færre egg når det er mørkt.',
      traditionLong:
        'Høner liker lys og varme. Mange bønder satte på en lampe i hønsehuset om vinteren, så hønene ikke fryser.',
      trickTitle: 'Pepperet som rømmer',
      trickEffect:
        'Pepper flyter på vannet i en tallerken. Du stikker fingeren i, og alt pepperet flykter mot kanten!',
      trickAge: 4,
      trickSlug: 'pepperet-som-rommer',
      // The winter scene has no painted Loco, so the game draws him on the perch (and he dances at right answers).
      dancer: { name: 'Loco', imageUrl: '/images/tryllegarden/honsehus/loco.webp', danceImageUrl: '/images/tryllegarden/honsehus/loco-danser.webp', idleImageUrls: ['/images/tryllegarden/honsehus/loco-skra-1.webp', '/images/tryllegarden/honsehus/loco-skra-2.webp'], x: 38, y: 38, size: 18 },
    },
    // ── 13 Tryllemuseet ────────────────────────────────────────
    {
      ...museum,
      pokes: [
        { x: 93, y: 15, r: 8, emoji: '🐦', say: 'Kraaa! Ravnen følger godt med.', sayEn: 'Caw! The raven is watching closely.' },
        { x: 50, y: 55, r: 12, emoji: '🃏', say: 'Kortene ligger klare til Jan.', sayEn: 'The cards are ready for Jan.' },
        { x: 7, y: 45, r: 8, emoji: '⚡', say: 'Zzzap! Lampen gnistrer.', sayEn: 'Zzzap! The lamp is sparking.' },
      ],
      sceneImageUrl: '/images/tryllegarden/scene/tryllemuseet-vinter.webp',
      ornamentImageUrl: '/images/tryllegarden/pynt/spillkort.webp',
      mechanic: 'tankeleser',
      lookAt: undefined,
      lookAtEn: undefined,
      items: [],
      levels: { smanisse: { rounds: [2] }, laerling: { rounds: [2] }, mester: { rounds: [2] } },
      intro: [
        { who: 'jente', text: 'Bak låven, under låvebrua, ligger Tryllemuseet! Der bor tryllekunsten hele året, også om vinteren.' },
        { who: 'jan',   text: 'Hei, jeg heter Jan, og jeg er tryllekunstner her. I dag skal du bli tankeleser.' },
        { who: 'gutt',  text: 'Kan man lese tanker?!' },
        { who: 'jan',   text: 'Nesten. En tankeleser trenger ikke magi. Han stiller smarte spørsmål og tenker godt etter.' },
        { who: 'nisse', text: 'Jeg spør alltid om det er et ess. Det er det aldri.' },
        { who: 'jan',   text: 'Nå tenker jeg på ett kort. Du kan stille noen få spørsmål, og jeg svarer bare ja eller nei. Finner du kortet?' },
      ],
      task: 'Jan tenker på ett kort. Still spørsmål, så finner du kortet hans.',
      hints: [
        'Et godt spørsmål fjerner omtrent halvparten av kortene. Spør heller om farge enn om ett bestemt kort.',
        'Se på kortene som er igjen, og velg spørsmålet som deler dem midt i to.',
      ],
      done: 'Du leste tankene hans! En tankeleser spør smart og lytter godt.',
      trickNote: 'Kom innom Tryllemuseet søndager kl. 12–15, så viser Jan deg hvordan. Barnas vinterdag er en søndag i februar.',
      trickTitle: 'Nøkkelkortet',
      trickEffect:
        'En venn velger et kort og legger det tilbake i bunken. Vennen kutter bunken så mange ganger vennen vil. Likevel finner du akkurat det kortet!',
      trickAge: 9,
      trickSlug: 'nokkelkortet',
    },
    // ── 14 Akebakken ────────────────────────────────
    {
      key: 'akebakken',
      requiredFor: [],
      bonus: true,
      slot: 14,
      title: 'Akebakken',
      pokes: [
        { x: 7, y: 35, r: 12, emoji: '❄️', say: 'Plopp! Snø falt fra grana.', sayEn: 'Plop! Snow fell from the fir.' },
        { x: 95, y: 45, r: 10, emoji: '🌲', say: 'Granene står stille i snøen.', sayEn: 'The firs stand still in the snow.' },
        { x: 40, y: 60, r: 16, emoji: '🛷', say: 'Se, kjelkespor ned bakken!', sayEn: 'Look, sled tracks down the hill!' },
      ],
      mechanic: 'memory',
      icon: '🛷',
      mapX: 7, mapY: 53,
      ornament: '🛷',
      ornamentImageUrl: '/images/tryllegarden/pynt/kjelke.webp',
      backdrop: 'tun',
      sceneImageUrl: '/images/tryllegarden/scene/akebakken.webp',
      sceneAlt: 'Akebakken en vinterdag: en bratt, snødekt bakke der barn aker, og nissen titter fram bak en snøfonn.',
      intro: [
        { who: 'jente', text: 'Her er akebakken! Før var det en hoppbakke her.' },
        { who: 'gutt',  text: 'Nå er det akebakke, og alle på gården kommer hit for å ake.' },
        { who: 'nisse', text: 'Jeg bodde her lenge før hoppbakken kom. Den gang gikk det bare sauer i bakken.' },
        { who: 'jente', text: 'Se, noen har lagt ut kort fra aketuren med bildesiden ned. Kan du finne parene?' },
      ],
      task: 'Snu to kort om gangen. Finn alle parene som er like.',
      items: [
        { key: 'lue',    label: 'Ta på lue og votter',     emoji: '🧤', imageUrl: '/images/tryllegarden/kort/ake-lue.webp' },
        { key: 'kjelke', label: 'Finn kjelken din',        emoji: '🛷', imageUrl: '/images/tryllegarden/kort/ake-kjelke.webp' },
        { key: 'opp',    label: 'Dra kjelken opp bakken',  emoji: '⛰️', imageUrl: '/images/tryllegarden/kort/ake-opp.webp' },
        { key: 'skyv',   label: 'Skyv fra og ake nedover', emoji: '💨', imageUrl: '/images/tryllegarden/kort/ake-skyv.webp' },
        { key: 'sett',   label: 'Sett deg godt til rette', emoji: '🪑', imageUrl: '/images/tryllegarden/kort/ake-sett.webp', from: 'laerling' },
        { key: 'brems',  label: 'Brems med føttene nederst', emoji: '🦶', imageUrl: '/images/tryllegarden/kort/ake-brems.webp', from: 'mester' },
      ],
      hints: [
        'Husk hvor du så kortet første gang.',
        'Start øverst i hjørnet og snu ett kort om gangen. Si høyt hva du ser.',
      ],
      done: 'Alle parene er funnet! En tryllekunstner husker hvor alt ligger.',
      traditionShort:
        'Her var det en liten hoppbakke på 20 meter, drevet av den lokale idrettsklubben.',
      traditionLong:
        'Hoppbakken er revet, men bakken er der fortsatt. Om vinteren brukes den til aking, og om sommeren øver paraglidere der.',
      trickTitle: 'Skiløypa',
      trickEffect:
        'Du viser tre skiløyper av papir og klipper langs midten av hver. Én blir til to, én blir lenger, og én blir til to som henger sammen!',
      trickAge: 8,
      trickSlug: 'skiloypa',
      nisseX: 70, nisseY: 45,
    },
    // ── 15 Isdammen ────────────────────────────────────────────
    {
      key: 'isdammen',
      requiredFor: [],
      bonus: true,
      slot: 15,
      title: 'Isdammen',
      pokes: [
        { x: 62, y: 27, r: 10, emoji: '🏠', say: 'Det lille huset står stille ved dammen.', sayEn: 'The little house stands quietly by the pond.' },
        { x: 30, y: 70, r: 18, emoji: '⛸️', say: 'Isen knirker og synger.', sayEn: 'The ice creaks and sings.' },
        { x: 5, y: 25, r: 12, emoji: '❄️', say: 'Det er rim på trærne.', sayEn: 'There is frost on the trees.' },
      ],
      mechanic: 'rekkefolge',
      icon: '⛸️',
      mapX: 64, mapY: 12,
      ornament: '⛸️',
      ornamentImageUrl: '/images/tryllegarden/pynt/skoyte.webp',
      backdrop: 'sti',
      sceneImageUrl: '/images/tryllegarden/scene/isdammen.webp',
      sceneAlt: 'Isdammen en vinterdag: en frossen dam med blank is, skøytespor og noen trær rundt.',
      intro: [
        { who: 'gutt',  text: 'Bak gården ligger Isdammen. Når det er kaldt nok, fryser den til tykk is.' },
        { who: 'jente', text: 'Før i tida skar folk ut store isblokker her. Isen ble lagret og brukt til å holde maten kald.' },
        { who: 'nisse', text: 'Jeg har skåret is siden før dere ble født. Men husk: voksne må alltid sjekke at isen holder!' },
        { who: 'gutt',  text: 'Skal vi skjære ut en isblokk sammen? Da må vi gjøre alt i riktig rekkefølge.' },
      ],
      task: 'Trykk på det som skal skje først, så det neste, helt til isblokken er hjemme.',
      items: [
        { key: 'sjekk',  label: 'Sjekk at isen er tykk nok',     emoji: '🔍', order: 1 },
        { key: 'merk',   label: 'Tegn en firkant i isen',        emoji: '✏️', order: 2, from: 'laerling' },
        { key: 'sag',    label: 'Sag langs linjene',             emoji: '🪚', order: 3 },
        { key: 'loft',   label: 'Løft blokken opp med isklo',    emoji: '🧊', order: 4 },
        { key: 'kjelke', label: 'Legg blokken på kjelken',       emoji: '🛷', order: 5, from: 'mester' },
        { key: 'dra',    label: 'Dra blokken hjem',              emoji: '🏠', order: 6 },
        { key: 'bal',    label: 'Tenn bål på isen',              emoji: '🔥', decoy: true, from: 'mester',
          wrong: 'Bål på isen? Da smelter jo isen! Det hører ikke hjemme her.' },
        { key: 'saks',   label: 'Klipp isen med saks',           emoji: '✂️', decoy: true, from: 'mester',
          wrong: 'En saks klarer ikke å klippe is! Den hører ikke hjemme her.' },
      ],
      hints: [
        'Før du skjærer, må du være sikker på at isen er sterk nok.',
        'Tegn opp blokken før du sager, og løft blokken opp av vannet før du drar den hjem.',
      ],
      done: 'Fin isblokk! En tryllekunstner sjekker alltid først, og tar ingen sjanser.',
      traditionShort:
        'Isen på dammen må være tykk nok før noen går ut på den. En voksen må alltid sjekke først.',
      traditionLong:
        'Før kjøleskapet kom, skar voksne ut isblokker om vinteren. Blokkene ble lagret under sagflis i et ishus. Der holdt isen seg til langt ut på sommeren, og den ble brukt til å holde maten kald.',
      trickTitle: 'Isbiten i snora',
      trickEffect:
        'En isbit flyter i et glass vann. Du legger en snor over den, venter litt, og så løfter du isbiten opp i snora!',
      trickAge: 8,
      trickSlug: 'isbiten-i-snora',
      nisseX: 85, nisseY: 40,
    },
  ]

  return {
    key: 'vinter',
    features: { snow: true, snowman: true, play: true },
    anyPlaces: true, // any 5 / 8 / 10 of the 16 places open the finale (see the page's GOALS)
    title: 'Vinter på Tryllegården',
    subtitle: 'Vinternissens hemmelighet',
    intro:
      'På {gard} (Årvoll gård?) er det vinter. Det ligger snø på tunet, dammen har frosset, og noen har lagt igjen votter og spor overalt. {jente} og {gutt} tror det bor en nisse her: en liten, gammel mann i grå vadmelsklær, med langt skjegg og rød topplue. Og de tror at han kan trylle! Midt på tunet står en snømann som ikke er ferdig. For hvert sted du hjelper nissen, kommer det en ny bit til snømannen. Når alt er på plass, får han hatt!',
    heroImageUrl: '/images/tryllegarden/vinter-laven.webp',
    heroAlt: 'To tryllebarn i vinterklær står på tunet foran den røde låven. Den ene holder en flosshatt med en hvit kanin i, den andre tryller med en stav.',
    mapImageUrl: '/images/tryllegarden/kart-vinter.webp',
    mapAlt: 'Tryllegården sett ovenfra en vinterdag: de røde byggene i snøen, en frossen dam bak låven og spor over tunet.',
    treeImageUrl: '/images/tryllegarden/snomann.webp',
    loftImageUrl: '/images/tryllegarden/scene/vinterloftet.webp',
    childFaceDir: '/images/tryllegarden/ansikt/vinter',
    nissePeekUrls: ['/images/tryllegarden/titt/titt-vinter-1.webp', '/images/tryllegarden/titt/titt-vinter-2.webp'],
    // A snow globe hides at every place (instead of the nisse peeking out).
    seek: {
      imageUrl: '/images/tryllegarden/titt/snokule.webp',
      label: 'Noe som glitrer', labelEn: 'Something sparkling',
      foundText: 'Se, en snøkule! Det gjemmer seg en på hvert sted.', foundTextEn: 'Look, a snow globe! There is one hiding at every place.',
      tally: 'Snøkuler funnet: {n} av {total}', tallyEn: 'Snow globes found: {n} of {total}',
    },
    nisseFaceUrl: '/images/tryllegarden/ansikt/nisse-vinter.webp',
    nisseWhisperUrl: '/images/tryllegarden/figur/nisse-vinter-hvisker.webp',
    levelIconUrls: {
      smanisse: '/images/tryllegarden/pynt/nivaa-vinter-smanisse.webp',
      laerling: '/images/tryllegarden/pynt/nivaa-vinter-laerling.webp',
      mester: '/images/tryllegarden/pynt/nivaa-vinter-mester.webp',
    },
    palette: { sky: '#cfe3f3', ground: '#f4f8fb', accent: '#2a6f97', accent2: '#1f5c3a', glow: '#f6c453' },
    collectionName: 'Snømannen',
    collectionTop: '🎩',
    collectionTopUrl: '/images/tryllegarden/snomann-hatt.webp',
    loftName: 'Vinterloftet',
    kitSlug: 'vinterens-tryllesekk',
    showWords: ['Hokus pokus', 'Sim sala bim', 'Snipp snapp snute', 'Snø og is og trylleri'],
    places: places.map(p => { const v = INVITES[p.key]; return v ? { ...p, invite: v[0], inviteEn: v[1], inviteButton: v[2], inviteButtonEn: v[3] } : p }),
    finaleTitle: 'Hatten på snømannen',
    finale: [
      { who: 'forteller', text: 'Alle bitene er på plass. Nissen setter hatten på snømannen, og nå står han ferdig på tunet. Nissen smiler fra et vindu.' },
      { who: 'nisse', text: 'Pent gjort, alle sammen. En gammel nisse kjenner god trolldom når han ser den.' },
      { who: 'jente',     text: 'I kveld holder vi vinterforestilling – for alle som bor på {gard}!' },
      { who: 'gutt',      text: 'Og du bestemmer hva vi skal vise.' },
    ],
  }
}
