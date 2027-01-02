// The 16 mini-games of Tryllegården. Each takes the place, the board to draw in and a small `api` (messages, wrong tries, done)
// and returns what the hint buttons need. They need a few helpers that live in the page (language, level, read-aloud
// markup); the page passes those in once through `createGames(ctx)`.
import { PHRASES, type PhraseKey } from '../../lib/tryllegardenPhrases'
import type { Game, GameApi, Item, Level, Place } from './types'
import { dragify, esc, itemArt, paintify, pick, shuffle, wait } from './util'

export interface GameCtx {
  t: (nb: string, en: string) => string
  ph: (k: PhraseKey) => string
  L: (obj: any, field: string) => string
  level: () => Level
  lang: 'nb' | 'en'
  fx: { snow: boolean; snowman: boolean; play: boolean; tally: boolean }
  forLevel: (items: Item[]) => Item[]
  roundsFor: (place: Place, fallback: Record<Level, number[]>) => number[]
  dragNote: () => string
  paintNote: () => string
  narrowDown: (board: HTMLElement, rightKey: string | undefined) => string | null
  sayBtn: (text: string | string[]) => string
  show: (html: string) => void
  ask: <T>(body: Record<string, unknown>) => Promise<T | null>
}

export function createGames(ctx: GameCtx) {
  const { t, ph, L, level, lang, fx, forLevel, roundsFor, dragNote, paintNote, narrowDown, sayBtn, show, ask } = ctx
  // Minispill 1: finn tingene i bildet.
  function gameFind(place: Place, scene: HTMLElement, board: HTMLElement, api: GameApi): Game {
    const items = forLevel(place.items)
    const found = new Set<string>()
    scene.insertAdjacentHTML('beforeend', items.map(i =>
      `<button type="button" class="tg-thing" data-k="${esc(i.key)}" style="left:${i.x ?? 50}%;top:${i.y ?? 50}%" aria-label="${esc(L(i, 'label'))}">${itemArt(i)}</button>`,
    ).join(''))
    board.innerHTML = `<ul class="tg-checklist">${items.map(i =>
      `<li data-k="${esc(i.key)}">${itemArt(i)} <span>${esc(L(i, 'label'))}</span></li>`).join('')}</ul>`
    scene.querySelectorAll<HTMLButtonElement>('.tg-thing').forEach(btn =>
      btn.addEventListener('click', () => {
        const key = btn.dataset.k!
        if (found.has(key)) return
        found.add(key)
        btn.classList.remove('is-hint')
        btn.classList.add('is-found')
        board.querySelector(`li[data-k="${key}"]`)?.classList.add('is-found')
        const item = items.find(i => i.key === key)!
        const left = items.length - found.size
        api.msg(left === 0
          ? t(`${L(item, 'label')}! Du fant alt!`, `${L(item, 'label')}! You found everything!`)
          : t(`${L(item, 'label')}! ${left} igjen.`, `${L(item, 'label')}! ${left} to go.`), true,
          fx.play ? [`${L(item, 'label')}!`, left === 0 ? t('Du fant alt!', 'You found everything!') : t(`${left} igjen.`, `${left} to go.`)] : undefined)
        if (left === 0) api.done()
      }),
    )
    return {
      reveal() {
        const next = items.find(i => !found.has(i.key))
        if (next) scene.querySelector(`.tg-thing[data-k="${next.key}"]`)?.classList.add('is-hint')
      },
      // Whisper about something that is still missing: first which thing, then roughly where.
      hint(step) {
        const next = items.find(i => !found.has(i.key))
        if (!next) return null
        const name = L(next, 'label')
        if (step === 1) return t(`Du har ikke funnet ${name.toLowerCase()} ennå. Hvor vil du lete?`, `You have not found the ${name.toLowerCase()} yet. Where will you look?`)
        const x = next.x ?? 50, y = next.y ?? 50
        const side = x < 34 ? t('til venstre', 'on the left') : x > 66 ? t('til høyre', 'on the right') : t('i midten', 'in the middle')
        const height = y < 40 ? t('oppe', 'high up') : y > 70 ? t('nede', 'low down') : ''
        return t(`Se ${height ? height + ' ' : ''}${side} etter ${name.toLowerCase()}.`, `Look ${height ? height + ', ' : ''}${side}, for the ${name.toLowerCase()}.`)
      },
    }
  }

  // Minispill 2: riktig rekkefølge.
  function gameOrder(place: Place, board: HTMLElement, api: GameApi): Game {
    const items = forLevel(place.items)
    const steps = items.filter(i => !i.decoy).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    const cards = shuffle(items)
    let next = 0
    let wrong = 0
    board.innerHTML = `
      <ol class="tg-slots">${steps.map((_, n) => `<li class="tg-slot" data-n="${n}"><span class="tg-slot-num">${n + 1}</span><span class="tg-slot-body"></span></li>`).join('')}</ol>
      <div class="tg-cards">${cards.map(i => `<button type="button" class="tg-cardbtn tg-drag" data-k="${esc(i.key)}">${itemArt(i)} <span>${esc(L(i, 'label'))}</span></button>`).join('')}</div>
      ${dragNote()}`
    const cardEl = (key: string) => board.querySelector<HTMLButtonElement>(`.tg-cardbtn[data-k="${key}"]`)
    const reveal = () => { if (steps[next]) cardEl(steps[next].key)?.classList.add('is-hint') }
    // A tap and a drop on the list do the same thing: try this card as the next step.
    const attempt = (btn: HTMLButtonElement) => {
        if (btn.hidden || btn.disabled) return
        const item = items.find(i => i.key === btn.dataset.k)!
        if (item.decoy) {
          btn.disabled = true
          btn.classList.add('is-out')
          api.miss(L(item, 'wrong') || ph('denHorerIkkeHjemmeHer'))
          return
        }
        if (item.key !== steps[next].key) {
          wrong++
          btn.classList.remove('is-shake')
          void btn.offsetWidth
          btn.classList.add('is-shake')
          api.miss(ph('ikkeHeltEnnaHvaMa'))
          // The youngest are shown the way after two tries.
          if (level() === 'smanisse' && wrong >= 2) reveal()
          return
        }
        wrong = 0
        const slot = board.querySelector(`.tg-slot[data-n="${next}"]`)!
        slot.classList.add('is-filled')
        slot.querySelector('.tg-slot-body')!.innerHTML = `${itemArt(item)} <span>${esc(L(item, 'label'))}</span>`
        btn.hidden = true
        next++
        if (next === steps.length) {
          api.msg(ph('ferdigAltIRiktigRekkefolge'))
          api.done()
        } else {
          api.msg(ph('riktigHvaKommerSa'), false)
        }
    }
    board.querySelectorAll<HTMLButtonElement>('.tg-cardbtn').forEach(btn => {
      dragify(btn, () => board.querySelector<HTMLElement>('.tg-slots'), hit => { if (hit) attempt(btn) })
      btn.addEventListener('click', () => attempt(btn))
    })
    return {
      reveal,
      // Say how far the child has come, then which step is next.
      hint(step) {
        if (next >= steps.length) return null
        if (step === 1 && next === 0) return t('Ingenting er på plass ennå. Hva skal skje aller først?', 'Nothing is in place yet. What happens first?')
        if (step === 1) return t(`${next} er på plass. Hva kommer som nummer ${next + 1}?`, `${next} in place. What comes as number ${next + 1}?`)
        return t(`Nummer ${next + 1} er «${L(steps[next], 'label').toLowerCase()}».`, `Number ${next + 1} is “${L(steps[next], 'label').toLowerCase()}”.`)
      },
    }
  }

  // Minispill 3: husk rekkefølgen.
  function gameRemember(place: Place, scene: HTMLElement, board: HTMLElement, api: GameApi): Game {
    const birds = forLevel(place.items)
    const params = place.levels?.[level()] ?? {}
    const rounds = params.rounds?.length ? params.rounds : [2, 3]
    let round = 0
    let seq: Item[] = []
    let pos = 0
    let busy = true
    let alive = true
    const backwards = () => !!params.reverse && round === rounds.length - 1
    const expected = () => (backwards() ? seq[seq.length - 1 - pos] : seq[pos])

    scene.insertAdjacentHTML('beforeend', birds.map(i =>
      `<button type="button" class="tg-bird" data-k="${esc(i.key)}" style="left:${i.x ?? 50}%;top:${i.y ?? 50}%${i.size ? `;width:${i.size}%` : ''}">${itemArt(i)}<span class="tg-bird-name">${esc(L(i, 'label'))}</span></button>`,
    ).join(''))
    board.innerHTML = `<p class="tg-center"><button type="button" class="tg-btn tg-btn--ghost" id="tg-again">🔁 ${t('Vis en gang til', 'Show me again')}</button></p>`
    const el = (key: string) => scene.querySelector<HTMLButtonElement>(`.tg-bird[data-k="${key}"]`)!
    const clearHints = () => scene.querySelectorAll('.is-hint').forEach(b => b.classList.remove('is-hint'))
    // Leaving the place (or changing level) stops a running sequence.
    const here = () => alive && scene.isConnected

    async function play() {
      busy = true
      pos = 0
      clearHints()
      api.msg(ph('seNoyeEtter'))
      await wait(900)
      for (const b of seq) {
        if (!here()) return
        el(b.key).classList.add('is-on')
        await wait(850)
        if (!here()) return
        el(b.key).classList.remove('is-on')
        await wait(300)
      }
      if (!here()) return
      busy = false
      api.msg(backwards()
        ? ph('dinTurDenneGangenBaklengs')
        : ph('dinTurTrykkISammeRekkefolge'))
    }
    function newRound() {
      seq = []
      for (let n = 0; n < rounds[round]; n++) {
        // Never the same bird twice in a row.
        const pool = birds.filter(b => b !== seq[seq.length - 1])
        seq.push(pool[Math.floor(Math.random() * pool.length)])
      }
      void play()
    }
    scene.querySelectorAll<HTMLButtonElement>('.tg-bird').forEach(btn =>
      btn.addEventListener('click', async () => {
        if (busy) return
        clearHints()
        if (btn.dataset.k !== expected().key) {
          busy = true
          api.miss(ph('oiDetBleIkkeHelt'))
          await wait(1400)
          if (here()) void play()
          return
        }
        btn.classList.add('is-ok')
        window.setTimeout(() => btn.classList.remove('is-ok'), 400)
        pos++
        if (pos < seq.length) return
        round++
        busy = true
        if (round === rounds.length) {
          alive = false
          api.msg(ph('duHusketAlleSammen'))
          api.done()
          return
        }
        api.msg(ph('flottEnRundeTilLitt'))
        await wait(1600)
        if (here()) newRound()
      }),
    )
    board.querySelector('#tg-again')!.addEventListener('click', () => { if (!busy) void play() })
    newRound()
    return { reveal() { if (!busy && expected()) el(expected().key).classList.add('is-hint') } }
  }


  // Minispill 4: følg tråden.
  function gameThread(place: Place, board: HTMLElement, api: GameApi): Game {
    const pool = forLevel(place.items)
    const rounds = roundsFor(place, { smanisse: [3, 3], laerling: [4, 4], mester: [5, 6] })
    const COLORS = ['#d9423a', '#2f6fc0', '#3d9a55', '#c08a1e', '#8a4fb0', '#1f8f95']
    let round = 0
    let goal = 0
    let ends: number[] = []
    let locked = false

    function newRound() {
      const n = Math.max(2, Math.min(rounds[round], pool.length))
      const things = shuffle(pool).slice(0, n)
      // ends[i] = which thing the braid from bow i ends at. Never straight down for everyone.
      do { ends = shuffle(things.map((_, i) => i)) } while (n > 2 && ends.every((e, i) => e === i))
      goal = Math.floor(Math.random() * n)
      const xs = things.map((_, i) => ((i + 0.5) * 100) / n)
      const sameColour = level() !== 'smanisse'
      const paths = ends.map((e, i) => {
        // Swing out to another column on the way, so the braids cross.
        const mid = xs[(i * 2 + 1 + round) % n]
        const d = `M${xs[i]} 2 C${xs[i]} 16 ${mid} 14 ${mid} 30 C${mid} 46 ${xs[e]} 44 ${xs[e]} 58`
        const colour = sameColour ? '#d7b46a' : COLORS[i % COLORS.length]
        return `<g class="tg-braid" data-i="${i}"><path d="${d}" stroke="#3b2a18" stroke-width="4.2"/><path d="${d}" stroke="${colour}" stroke-width="2.6"/></g>`
      }).join('')
      board.innerHTML = `
        <div class="tg-thread" style="--n:${n}">
          <div class="tg-thread-row">${things.map((_, i) => `<button type="button" class="tg-bow" data-i="${i}" aria-label="${t(`Sløyfe ${i + 1}`, `Bow ${i + 1}`)}"><span aria-hidden="true">🎀</span><b>${i + 1}</b></button>`).join('')}</div>
          <svg class="tg-thread-svg" viewBox="0 0 100 60" preserveAspectRatio="none" fill="none" stroke-linecap="round" aria-hidden="true">${paths}</svg>
          <div class="tg-thread-row">${things.map((th, i) => `<span class="tg-end${i === goal ? ' is-goal' : ''}">${itemArt(th)}</span>`).join('')}</div>
        </div>`
      const goalLabel = L(things[goal], 'label')
      // The winter place is about threads, the Christmas one about braids.
      api.msg(fx.play ? t(`Hvilken sløyfe har tråden som ender ved ${goalLabel}?`, `Which bow's thread ends at ${goalLabel}?`) : t(`Hvilken sløyfe har fletta som ender ved ${goalLabel}?`, `Which bow's braid ends at ${goalLabel}?`))
      locked = false
      board.querySelectorAll<HTMLButtonElement>('.tg-bow').forEach(btn =>
        btn.addEventListener('click', async () => {
          if (locked) return
          const i = Number(btn.dataset.i)
          board.querySelectorAll('.tg-braid, .tg-bow').forEach(b => b.classList.remove('is-lit', 'is-hint'))
          board.querySelector(`.tg-braid[data-i="${i}"]`)!.classList.add('is-lit')
          if (ends[i] !== goal) {
            api.miss(fx.play ? t(`Den tråden endte ved ${L(things[ends[i]], 'label')}. Prøv en gang til!`, `That thread ended at ${L(things[ends[i]], 'label')}. Try again!`) : t(`Den fletta endte ved ${L(things[ends[i]], 'label')}. Prøv en gang til!`, `That braid ended at ${L(things[ends[i]], 'label')}. Try again!`))
            return
          }
          locked = true
          round++
          if (round === rounds.length) {
            api.msg(fx.play ? t('Riktig! Du fulgte alle trådene.', 'Right! You followed every thread.') : ph('riktigDuFulgteAlleFlettene'))
            api.done()
            return
          }
          api.msg(fx.play ? t('Riktig! Én tråd til.', 'Right! One more thread.') : ph('riktigEnFletteTil'))
          await api.wait(1500)
          if (board.isConnected) newRound()
        }),
      )
    }
    newRound()
    return {
      reveal() {
        const i = ends.indexOf(goal)
        board.querySelector(`.tg-braid[data-i="${i}"]`)?.classList.add('is-hint')
        // «Trykk på det som lyser»: the bow is what can be tapped, so it glows too.
        if (fx.play) board.querySelector(`.tg-bow[data-i="${i}"]`)?.classList.add('is-hint')
      },
    }
  }

  // Minispill 5: fortsett mønsteret.
  function gamePattern(place: Place, board: HTMLElement, api: GameApi): Game {
    const kinds = forLevel(place.items)
    const rounds = roundsFor(place, { smanisse: [6, 6], laerling: [8, 8], mester: [9, 10] })
    // The repeating unit of each row; letters become kinds of biscuit.
    const UNITS: Record<Level, string[]> = {
      smanisse: ['AB', 'AAB', 'ABB'],
      laerling: ['ABC', 'AABB', 'ABBC', 'ABAC'],
      mester:   ['ABCD', 'AABC', 'ABCB', 'ABBCC', 'ABCAD'],
    }
    let round = 0
    let row: Item[] = []
    let holes: number[] = []
    let locked = false

    function newRound() {
      const usable = UNITS[level()].filter(u => new Set(u).size <= kinds.length)
      const unit = pick(usable.length ? usable : ['AB'])
      const cast = shuffle(kinds)
      const length = Math.max(unit.length + 2, rounds[round])
      row = Array.from({ length }, (_, i) => cast[unit.charCodeAt(i % unit.length) - 65])
      // The first unit is always whole, so the pattern can be read.
      const free = row.map((_, i) => i).filter(i => i >= unit.length)
      const want = level() === 'smanisse' ? 1 : level() === 'laerling' ? 2 : 3
      holes = level() === 'smanisse'
        ? [length - 1]
        : shuffle(free).slice(0, Math.min(want, free.length)).sort((a, b) => a - b)
      const choices = shuffle([...new Set(row)].concat(level() === 'mester' ? kinds.filter(k => !row.includes(k)).slice(0, 1) : []))
      board.innerHTML = `
        <div class="tg-row" role="img" aria-label="${esc(row.map((k, i) => (holes.includes(i) ? '?' : L(k, 'label'))).join(', '))}">
          ${row.map((k, i) => `<span class="tg-cell${holes.includes(i) ? ' is-hole' : ''}" data-i="${i}">${holes.includes(i) ? '?' : itemArt(k)}</span>`).join('')}
        </div>
        <div class="tg-cards">${choices.map(k => `<button type="button" class="tg-cardbtn tg-drag" data-k="${esc(k.key)}">${itemArt(k)} <span>${esc(L(k, 'label'))}</span></button>`).join('')}</div>
        ${dragNote()}`
      locked = false
      mark()
      api.msg(ph('hvilkenKakeManglerDerDet'), false)
      // A tap fills the first hole; a drop fills the hole it lands on (or the first, if it lands on the row).
      const attempt = async (btn: HTMLButtonElement, wanted?: number) => {
          if (locked || !holes.length) return
          board.querySelectorAll('.is-hint').forEach(b => b.classList.remove('is-hint'))
          const at = wanted != null && holes.includes(wanted) ? wanted : holes[0]
          if (btn.dataset.k !== row[at].key) {
            btn.classList.remove('is-shake')
            void btn.offsetWidth
            btn.classList.add('is-shake')
            api.miss(ph('ikkeDenSiMonsteretHoyt'))
            return
          }
          const cell = board.querySelector(`.tg-cell[data-i="${at}"]`)!
          cell.classList.remove('is-hole', 'is-now')
          cell.classList.add('is-filled')
          cell.innerHTML = itemArt(row[at])
          holes.splice(holes.indexOf(at), 1)
          if (holes.length) { mark(); return }
          locked = true
          round++
          if (round === rounds.length) {
            api.msg(ph('alleKakeneErPaPlass'))
            api.done()
            return
          }
          api.msg(ph('riktigEnNyRad'))
          await api.wait(1400)
          if (board.isConnected) newRound()
      }
      board.querySelectorAll<HTMLButtonElement>('.tg-cardbtn').forEach(btn => {
        dragify(btn, () => board.querySelector<HTMLElement>('.tg-row'), (hit, x, y) => {
          if (!hit) return
          const cell = document.elementsFromPoint(x, y).find(el => el.classList.contains('is-hole')) as HTMLElement | undefined
          attempt(btn, cell ? Number(cell.dataset.i) : undefined)
        })
        btn.addEventListener('click', () => attempt(btn))
      })
    }
    function mark() {
      board.querySelectorAll('.is-now').forEach(c => c.classList.remove('is-now'))
      board.querySelector(`.tg-cell[data-i="${holes[0]}"]`)?.classList.add('is-now')
    }
    newRound()
    return {
      reveal() {
        if (holes.length) board.querySelector(`.tg-cardbtn[data-k="${row[holes[0]].key}"]`)?.classList.add('is-hint')
      },
    }
  }

  // Minispill 6: flett kurven.
  function gameWeave(place: Place, board: HTMLElement, api: GameApi): Game {
    const rounds = roundsFor(place, { smanisse: [2, 3], laerling: [3, 4], mester: [4, 5] })
    const [on, off] = [place.items[0], place.items[1] ?? place.items[0]]
    const onColour = on?.colors?.[0] ?? '#b3262d'
    const offColour = off?.colors?.[0] ?? '#ffffff'
    const PATTERNS: ((r: number, c: number) => boolean)[] = [
      (r, c) => (r + c) % 2 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => ((r >> 1) + (c >> 1)) % 2 === 0,
      (r, c) => r % 2 === 0,
    ]
    let round = 0
    let size = 2
    let target: boolean[] = []
    let state: boolean[] = []
    let locked = false

    const grid = (cells: boolean[], cls: string, live: boolean) =>
      `<div class="tg-heart ${cls}" style="--on:${onColour};--off:${offColour}"><div class="tg-weave" style="--n:${size}">${cells.map((v, i) => live
        ? `<button type="button" class="tg-sq" data-i="${i}" aria-pressed="${v}" aria-label="${t(`Rad ${Math.floor(i / size) + 1}, rute ${(i % size) + 1}`, `Row ${Math.floor(i / size) + 1}, square ${(i % size) + 1}`)}: ${esc(L(v ? on : off, 'label'))}" style="background:${v ? onColour : offColour}"></button>`
        : `<span class="tg-sq" style="background:${v ? onColour : offColour}"></span>`).join('')}</div></div>`

    function newRound() {
      size = rounds[round]
      // The plain basket weave for the youngest; other weaves for the masters.
      const make = level() === 'mester' ? pick(PATTERNS) : PATTERNS[0]
      target = Array.from({ length: size * size }, (_, i) => make(Math.floor(i / size), i % size))
      state = target.map(() => false)
      board.innerHTML = `<div class="tg-weave-wrap">
        <figure><figcaption>${t('Mønsteret', 'The pattern')}</figcaption>${grid(target, 'tg-heart--small', false)}</figure>
        <figure><figcaption>${t('Kurven din', 'Your basket')}</figcaption>${grid(state, '', true)}</figure>
      </div>
      ${paintNote()}`
      locked = false
      // Set one square (tap, or painted by dragging over it) and see whether the basket is finished.
      const setSquare = async (i: number, v: boolean) => {
          if (locked || state[i] === v) return
          const btn = board.querySelector<HTMLButtonElement>(`button.tg-sq[data-i="${i}"]`)!
          state[i] = v
          btn.classList.remove('is-hint')
          btn.style.background = state[i] ? onColour : offColour
          btn.setAttribute('aria-pressed', String(state[i]))
          btn.setAttribute('aria-label', btn.getAttribute('aria-label')!.replace(/: .*$/, `: ${L(state[i] ? on : off, 'label')}`))
          if (state.some((v, n) => v !== target[n])) return
          locked = true
          round++
          if (round === rounds.length) {
            api.msg(ph('kurvenErFerdigFlettet'))
            api.done()
            return
          }
          api.msg(ph('heltLiktNaEnLitt'))
          await api.wait(1500)
          if (board.isConnected) newRound()
      }
      paintify(board.querySelector('button.tg-sq')!.closest<HTMLElement>('.tg-weave')!, i => state[i], setSquare)
    }
    newRound()
    return {
      reveal() {
        const i = state.findIndex((v, n) => v !== target[n])
        if (i >= 0) board.querySelector(`button.tg-sq[data-i="${i}"]`)?.classList.add('is-hint')
      },
    }
  }

  // Minispill 7: hva er forandret?
  function gameChanged(place: Place, scene: HTMLElement, board: HTMLElement, api: GameApi): Game {
    const pool = forLevel(place.items).filter(i => i.x != null && i.y != null)
    const rounds = roundsFor(place, { smanisse: [3, 4], laerling: [5, 6], mester: [7, 8] })
    let round = 0
    let before: Item[] = []
    let after: Item[] = []
    let changed = 0
    let phase: 'look' | 'guess' | 'busy' = 'look'

    const clear = () => scene.querySelectorAll('.tg-shelf, .tg-curtain').forEach(e => e.remove())
    const draw = (things: Item[], live: boolean) => {
      clear()
      scene.insertAdjacentHTML('beforeend', things.map((th, n) => {
        // A swapped-in thing stands where the old one stood.
        const at = before[n]
        const style = `left:${at.x}%;top:${at.y}%${at.size ? `;width:${at.size}%` : ''}`
        return live
          ? `<button type="button" class="tg-thing tg-shelf" data-n="${n}" style="${style}" aria-label="${esc(L(th, 'label'))}">${itemArt(th)}</button>`
          : `<span class="tg-thing tg-shelf" style="${style}" role="img" aria-label="${esc(L(th, 'label'))}">${itemArt(th)}</span>`
      }).join(''))
      if (live) scene.querySelectorAll<HTMLButtonElement>('button.tg-shelf').forEach(b => b.addEventListener('click', () => guess(Number(b.dataset.n))))
    }
    function look() {
      phase = 'look'
      draw(before, false)
      board.innerHTML = `<p class="tg-center"><button type="button" class="tg-btn" id="tg-ready">${t('Jeg er klar!', 'I am ready!')}</button></p>`
      board.querySelector('#tg-ready')!.addEventListener('click', swap)
      api.msg(lang === 'en' ? `Look closely at ${L(place, 'lookAt') || 'the shelves'}. Tap when you are ready.` : `Se nøye på ${L(place, 'lookAt') || 'hyllene'}. Trykk når du er klar.`)
    }
    async function swap() {
      phase = 'busy'
      board.innerHTML = ''
      clear()
      scene.insertAdjacentHTML('beforeend', `<div class="tg-curtain">${t('Hysj … nissen lister seg inn', 'Shh … the nisse is tiptoeing in')}</div>`)
      api.msg(ph('hysjNissenListerSegInn'))
      await api.wait(1800)
      if (!scene.isConnected) return
      guessing()
    }
    function guessing() {
      phase = 'guess'
      draw(after, true)
      board.innerHTML = `<p class="tg-center"><button type="button" class="tg-btn tg-btn--ghost" id="tg-peek">👀 ${t('Se hvordan det var', 'Show how it was')}</button></p>`
      board.querySelector('#tg-peek')!.addEventListener('click', async () => {
        if (phase !== 'guess') return
        phase = 'busy'
        draw(before, false)
        api.msg(ph('slikStoDetFor'), false)
        await api.wait(2600)
        if (scene.isConnected) guessing()
      })
      api.msg(ph('hvaHarNissenByttetUt'))
    }
    async function guess(n: number) {
      if (phase !== 'guess') return
      if (n !== changed) {
        api.miss(t(`Nei, ${L(after[n], 'label').toLowerCase()} sto der hele tida. Prøv igjen!`, `No, that was there all along. Try again!`))
        return
      }
      phase = 'busy'
      scene.querySelector(`button.tg-shelf[data-n="${n}"]`)?.classList.add('is-found')
      round++
      if (round === rounds.length) {
        api.msg(ph('riktigDegLurerHanIkke'))
        api.done()
        return
      }
      api.msg(ph('riktigEnGangTilMed'))
      await api.wait(1600)
      if (scene.isConnected) newRound()
    }
    function newRound() {
      // One thing must be left over to swap in.
      const n = Math.max(2, Math.min(rounds[round], pool.length - 1))
      const mixed = shuffle(pool)
      before = mixed.slice(0, n)
      changed = Math.floor(Math.random() * n)
      after = [...before]
      after[changed] = mixed[n]
      look()
    }
    newRound()
    return {
      reveal() {
        if (phase === 'guess') scene.querySelector(`button.tg-shelf[data-n="${changed}"]`)?.classList.add('is-hint')
      },
      // Step 2 says roughly where the change is.
      hint(step) {
        if (step !== 2 || phase !== 'guess') return null
        const n = scene.querySelectorAll('button.tg-shelf').length
        if (n < 3) return null
        const pos = changed / (n - 1)
        return t(pos < 0.34 ? 'Nissen har rotet i den venstre delen.' : pos > 0.66 ? 'Nissen har rotet i den høyre delen.' : 'Nissen har rotet et sted i midten.',
                 pos < 0.34 ? 'The nisse fiddled on the left side.' : pos > 0.66 ? 'The nisse fiddled on the right side.' : 'The nisse fiddled somewhere in the middle.')
      },
    }
  }

  // Minispill 8: tenn lyktene.
  function gameLights(place: Place, scene: HTMLElement, board: HTMLElement, api: GameApi): Game {
    const rounds = roundsFor(place, { smanisse: [4], laerling: [4, 4], mester: [4, 5] })
    const art = place.items[0]
    // Smånisse: light them in order. Tryllelærling: a lantern also flips the
    // one to its right. Tryllemester: both neighbours.
    const reach = level() === 'smanisse' ? [0] : level() === 'laerling' ? [0, 1] : [-1, 0, 1]
    let round = 0
    let lit: boolean[] = []
    let locked = false

    const press = (state: boolean[], i: number) => {
      for (const d of reach) if (state[i + d] !== undefined) state[i + d] = !state[i + d]
    }
    /** The fewest lanterns to press from here, by trying every combination. */
    function solution(): number[] {
      const n = lit.length
      let best: number[] | null = null
      for (let mask = 1; mask < 1 << n; mask++) {
        const s = [...lit]
        const presses: number[] = []
        for (let i = 0; i < n; i++) if (mask & (1 << i)) { press(s, i); presses.push(i) }
        if (s.every(Boolean) && (!best || presses.length < best.length)) best = presses
      }
      return best ?? []
    }
    function paint() {
      scene.querySelectorAll<HTMLButtonElement>('.tg-lantern').forEach((b, i) => {
        b.classList.toggle('is-lit', lit[i])
        b.setAttribute('aria-pressed', String(lit[i]))
        b.setAttribute('aria-label', `${t('Lykt', 'Lantern')} ${i + 1}: ${lit[i] ? t('tent', 'lit') : t('slukket', 'dark')}`)
      })
    }
    function newRound() {
      const n = rounds[round]
      lit = Array(n).fill(reach.length === 1 ? false : true)
      if (reach.length > 1) {
        // Scramble from "all lit" with real presses, so it can always be solved.
        do {
          lit = Array(n).fill(true)
          for (let i = 0; i < n; i++) if (Math.random() < 0.5) press(lit, i)
        } while (lit.every(Boolean))
      }
      scene.querySelectorAll('.tg-lantern').forEach(e => e.remove())
      scene.insertAdjacentHTML('beforeend', lit.map((_, i) =>
        `<button type="button" class="tg-lantern" data-i="${i}" style="left:${((i + 0.5) * 100) / n}%;top:62%">${itemArt(art)}<b>${i + 1}</b></button>`).join(''))
      paint()
      locked = false
      scene.querySelectorAll<HTMLButtonElement>('.tg-lantern').forEach(btn =>
        btn.addEventListener('click', async () => {
          if (locked) return
          const i = Number(btn.dataset.i)
          scene.querySelectorAll('.is-hint').forEach(b => b.classList.remove('is-hint'))
          if (reach.length === 1) {
            const next = lit.indexOf(false)
            if (i !== next) {
              api.msg(lit[i]
                ? ph('denLyserAllerede')
                : (fx.play ? t(`Først lykt nummer ${next + 1}. Én lykt om gangen!`, `Lantern number ${next + 1} first. One lantern at a time!`) : t(`Først lykt nummer ${next + 1}. Én søndag om gangen!`, `Lantern number ${next + 1} first. One Sunday at a time!`)))
              return
            }
            lit[i] = true
          } else {
            press(lit, i)
          }
          paint()
          if (!lit.every(Boolean)) return
          locked = true
          round++
          if (round === rounds.length) {
            api.msg(ph('alleLykteneLyser'))
            api.done()
            return
          }
          api.msg(ph('alleLyserNissenTullerTil'))
          await api.wait(1700)
          if (scene.isConnected) newRound()
        }),
      )
    }
    newRound()
    board.innerHTML = ''
    return {
      reveal() {
        const i = reach.length === 1 ? lit.indexOf(false) : solution()[0]
        if (i != null && i >= 0) scene.querySelector(`.tg-lantern[data-i="${i}"]`)?.classList.add('is-hint')
      },
      // The youngest light one lantern at a time; the place's own hints are about lanterns that change each other.
      hint(step) {
        if (reach.length > 1 || lit.every(Boolean)) return null
        const n = lit.indexOf(false) + 1
        return step === 1
          ? t('Se på tallene under lyktene. Begynn med det minste.', 'Look at the numbers under the lanterns. Start with the smallest.')
          : t(`Nå er det lykt nummer ${n} sin tur.`, `Now it is the turn of lantern number ${n}.`)
      },
    }
  }

  // Minispill 9: gjett riktig. A riddle, and the child taps the thing it describes.
  function gameGuess(place: Place, board: HTMLElement, api: GameApi): Game {
    const items = forLevel(place.items)
    const lvl = level()
    const pool = shuffle((place.clues ?? []).filter(c =>
      (!c.levels?.length || c.levels.includes(lvl)) && items.some(i => i.key === c.answer)))
    const wanted = roundsFor(place, { smanisse: [3], laerling: [3], mester: [4] })[0]
    const rounds = Math.max(1, Math.min(wanted, pool.length))
    let round = 0
    let locked = false
    board.innerHTML = `<div class="tg-clue" id="tg-clue"></div>
      <div class="tg-guessrow${items.some(i => i.anon) ? ' tg-guessrow--trees' : ''}">${items.map((i, n) => `<button type="button" class="tg-guess${i.anon ? ' tg-guess--anon' : ''}" data-k="${esc(i.key)}" aria-label="${esc(i.anon ? `${t('Tre', 'Tree')} ${n + 1}` : L(i, 'label'))}">${itemArt(i)}${i.anon ? `<span class="tg-guess-num">${n + 1}</span>` : `<span class="tg-guess-name">${esc(L(i, 'label'))}</span>`}</button>`).join('')}</div>`
    const clueEl = board.querySelector<HTMLElement>('#tg-clue')!
    function show() {
      const text = L(pool[round], 'text')
      clueEl.innerHTML = `<p>${esc(text)}</p>${sayBtn(text)}`
      // Crossed-out options are for this round only: one of them may be the next answer.
      board.querySelectorAll('.is-right, .is-hint, .is-dim').forEach(b => b.classList.remove('is-right', 'is-hint', 'is-dim'))
      locked = false
      api.msg(text)
    }
    if (!pool.length) { api.msg(ph('herManglerDetLedetrader'), false); return { reveal() {} } }
    board.querySelectorAll<HTMLButtonElement>('.tg-guess').forEach(btn =>
      btn.addEventListener('click', async () => {
        if (locked) return
        if (btn.dataset.k !== pool[round].answer) {
          btn.classList.remove('is-shake')
          void btn.offsetWidth
          btn.classList.add('is-shake')
          api.miss(ph('ikkeDenLesLedetradenEn'))
          return
        }
        locked = true
        board.querySelectorAll('.is-hint').forEach(b => b.classList.remove('is-hint'))
        btn.classList.add('is-right')
        round++
        if (round === rounds) {
          api.msg(ph('riktigDuFantDemAlle'))
          api.done()
          return
        }
        api.msg(ph('riktigHerKommerEnNy'), false)
        await api.wait(1500)
        if (board.isConnected) show()
      }),
    )
    show()
    return { reveal() { board.querySelector(`.tg-guess[data-k="${pool[round].answer}"]`)?.classList.add('is-hint') }, hint: step => step === 1 ? narrowDown(board, pool[round].answer) : null }
  }

  // Minispill 11: skyggen. A black silhouette of one thing; tap the thing that
  // casts it. Every unlocked thing is a choice, so the level sets how many.
  function gameShadow(place: Place, board: HTMLElement, api: GameApi): Game {
    const items = forLevel(place.items)
    const rounds = Math.max(1, Math.min(roundsFor(place, { smanisse: [3], laerling: [4], mester: [5] })[0], items.length))
    const order = shuffle(items).slice(0, rounds)
    const choices = shuffle(items)
    let round = 0
    let locked = false
    board.innerHTML = `<div class="tg-shadow" id="tg-shadow" role="img" aria-label="${t('En skygge', 'A shadow')}"></div>
      <div class="tg-guessrow">${choices.map(i => `<button type="button" class="tg-guess" data-k="${esc(i.key)}" aria-label="${esc(L(i, 'label'))}">${itemArt(i)}<span class="tg-guess-name">${esc(L(i, 'label'))}</span></button>`).join('')}</div>`
    const shadowEl = board.querySelector<HTMLElement>('#tg-shadow')!
    function show() {
      shadowEl.classList.remove('is-lit')
      shadowEl.innerHTML = itemArt(order[round])
      // Crossed-out options are for this round only: one of them may be the next answer.
      board.querySelectorAll('.is-right, .is-hint, .is-dim').forEach(b => b.classList.remove('is-right', 'is-hint', 'is-dim'))
      locked = false
      api.msg(ph('hvemKasterDenneSkyggen'))
    }
    board.querySelectorAll<HTMLButtonElement>('.tg-guess').forEach(btn =>
      btn.addEventListener('click', async () => {
        if (locked) return
        if (btn.dataset.k !== order[round].key) {
          btn.classList.remove('is-shake')
          void btn.offsetWidth
          btn.classList.add('is-shake')
          api.miss(ph('ikkeDenSeEnGangTil'))
          return
        }
        locked = true
        board.querySelectorAll('.is-hint').forEach(b => b.classList.remove('is-hint'))
        btn.classList.add('is-right')
        shadowEl.classList.add('is-lit')
        round++
        if (round === rounds) {
          api.msg(ph('riktigDuKjenteAlleSkyggene'))
          api.done()
          return
        }
        api.msg(ph('riktigEnNySkygge'), false)
        await api.wait(1500)
        if (board.isConnected) show()
      }),
    )
    show()
    return { reveal() { board.querySelector(`.tg-guess[data-k="${order[round].key}"]`)?.classList.add('is-hint') }, hint: step => step === 1 ? narrowDown(board, order[round].key) : null }
  }

  // Minispill 15: bli tankeleser. Jan thinks of one playing card; the child asks a
  // limited number of yes/no questions and then points out the card. The deck is a
  // full grid of independent properties (colour, suit pair, high/low, even/odd), so
  // good questions halve what is left. Cards are drawn here, not taken from `items`.
  function gameMindReader(place: Place, board: HTMLElement, api: GameApi): Game {
    type Suit = 's' | 'h' | 'd' | 'c'
    interface Card { suit: Suit; rank: number }
    interface Ask { id: string; nb: string; en: string; test: (c: Card) => boolean }
    const SUIT_SYMBOL: Record<Suit, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
    const SUIT_NAME: Record<Suit, [string, string]> = { s: ['spar', 'spades'], h: ['hjerter', 'hearts'], d: ['ruter', 'diamonds'], c: ['kløver', 'clubs'] }
    const RANK_NAME: Record<number, [string, string]> = { 3: ['tre', 'three'], 4: ['fire', 'four'], 7: ['sju', 'seven'], 8: ['åtte', 'eight'], 9: ['ni', 'nine'] }
    const isRed = (c: Card) => c.suit === 'h' || c.suit === 'd'
    const cardName = (c: Card) => `${t(SUIT_NAME[c.suit][0], SUIT_NAME[c.suit][1])} ${t(RANK_NAME[c.rank][0], RANK_NAME[c.rank][1])}`
    const cardSvg = (c: Card) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="15" y="2" width="70" height="96" rx="7" fill="#fffdf8" stroke="#3a2a1a" stroke-width="2.2"/><text x="22" y="26" font-family="Georgia, serif" font-size="28" font-weight="700" fill="${isRed(c) ? '#b3202a' : '#1b1b2f'}">${c.rank}</text><text x="50" y="72" text-anchor="middle" font-family="'Segoe UI Symbol','DejaVu Sans',Arial,sans-serif" font-size="42" fill="${isRed(c) ? '#b3202a' : '#1b1b2f'}">${SUIT_SYMBOL[c.suit]}</text></svg>`
    const lvl = level()
    // Deck, questions allowed and the question menu for this level.
    const suits: Suit[] = lvl === 'smanisse' ? ['h', 's'] : ['h', 's', 'd', 'c']
    const ranks = lvl === 'mester' ? [3, 4, 7, 8] : [4, 9]
    const budget = lvl === 'smanisse' ? 3 : lvl === 'laerling' ? 4 : 5
    const deck: Card[] = suits.flatMap(suit => ranks.map(rank => ({ suit, rank })))
    const asks: Ask[] = [
      { id: 'rod', nb: 'Er det et rødt kort?', en: 'Is it a red card?', test: isRed },
      ...(suits.length === 4 ? [{ id: 'hjsp', nb: 'Er det hjerter eller spar?', en: 'Is it hearts or spades?', test: (c: Card) => c.suit === 'h' || c.suit === 's' }] : []),
      { id: 'over5', nb: 'Er tallet over fem?', en: 'Is the number above five?', test: (c: Card) => c.rank > 5 },
      ...(lvl === 'mester' ? [{ id: 'par', nb: 'Er tallet et partall?', en: 'Is the number even?', test: (c: Card) => c.rank % 2 === 0 }] : []),
      // Weak questions: they only rule out a few cards.
      ...suits.filter(s => s === 'h' || s === 'c').map(s => ({ id: `suit-${s}`, nb: `Er det ${SUIT_NAME[s][0]}?`, en: `Is it ${SUIT_NAME[s][1]}?`, test: (c: Card) => c.suit === s })),
      { id: `rank-${ranks[ranks.length - 1]}`, nb: `Er det en ${RANK_NAME[ranks[ranks.length - 1]][0]}er?`, en: `Is it a ${RANK_NAME[ranks[ranks.length - 1]][1]}?`, test: (c: Card) => c.rank === ranks[ranks.length - 1] },
    ]
    const rounds = Math.max(1, roundsFor(place, { smanisse: [2], laerling: [2], mester: [2] })[0])
    let won = 0
    let secret = deck[0]
    let alive = new Set<number>()
    let left = budget
    let selected = -1
    let over = false
    let asked = new Set<string>()
    let starts = 0
    function render() {
      board.innerHTML = `<div class="tg-mind">
        <p class="tg-mind-jan" aria-live="polite"><span class="tg-mind-back" aria-hidden="true">🂠</span> ${t('Jan tenker på ett kort', 'Jan is thinking of a card')}</p>
        <div class="tg-mind-cards" role="group" aria-label="${t('Kortene', 'The cards')}">${deck.map((c, n) => `<button type="button" class="tg-mind-card" data-n="${n}" aria-label="${esc(cardName(c))}">${cardSvg(c)}</button>`).join('')}</div>
        <p class="tg-mind-left" id="tg-mind-left"></p>
        <div class="tg-mind-asks">${asks.map(a => `<button type="button" class="tg-btn tg-btn--ghost tg-mind-ask" data-id="${a.id}">${esc(t(a.nb, a.en))}</button>`).join('')}</div>
        <ul class="tg-mind-log" id="tg-mind-log"></ul>
        <p class="tg-center"><button type="button" class="tg-btn" id="tg-mind-guess" disabled>${t('Dette er kortet!', 'This is the card!')}</button></p>
      </div>`
      board.querySelectorAll<HTMLButtonElement>('.tg-mind-card').forEach(b => b.addEventListener('click', () => pickCard(Number(b.dataset.n))))
      board.querySelectorAll<HTMLButtonElement>('.tg-mind-ask').forEach(b => b.addEventListener('click', () => ask(b.dataset.id!)))
      board.querySelector<HTMLButtonElement>('#tg-mind-guess')!.addEventListener('click', guess)
    }
    function refresh() {
      board.querySelectorAll<HTMLButtonElement>('.tg-mind-card').forEach(b => {
        const n = Number(b.dataset.n)
        b.classList.toggle('is-out', !alive.has(n))
        b.classList.toggle('is-picked', n === selected)
        b.disabled = over || !alive.has(n)
      })
      board.querySelectorAll<HTMLButtonElement>('.tg-mind-ask').forEach(b => { b.disabled = over || left <= 0 || asked.has(b.dataset.id!) })
      board.querySelector('#tg-mind-left')!.textContent = `${t('Spørsmål igjen', 'Questions left')}: ${left}`
      board.querySelector<HTMLButtonElement>('#tg-mind-guess')!.disabled = over || selected < 0
    }
    function start() {
      secret = pick(deck)
      alive = new Set(deck.map((_, n) => n))
      left = budget
      selected = -1
      over = false
      asked = new Set()
      render()
      refresh()
      api.msg(ph(starts++ === 0 ? 'janTenkerPaEttKort' : 'janTenkerPaEtNyttKort'))
    }
    function pickCard(n: number) {
      if (over || !alive.has(n)) return
      selected = n
      refresh()
      api.msg(ph('trykkPaEtKortOgGjett'), false)
    }
    function ask(id: string) {
      const a = asks.find(x => x.id === id)
      if (!a || over || left <= 0 || asked.has(id)) return
      asked.add(id)
      left--
      const yes = a.test(secret)
      deck.forEach((c, n) => { if (a.test(c) !== yes) alive.delete(n) })
      if (selected >= 0 && !alive.has(selected)) selected = -1
      board.querySelector('#tg-mind-log')!.insertAdjacentHTML('beforeend', `<li class="${yes ? 'is-yes' : 'is-no'}">${esc(t(a.nb, a.en))} <strong>${yes ? t('Ja', 'Yes') : t('Nei', 'No')}</strong></li>`)
      refresh()
      if (alive.size === 1) { selected = [...alive][0]; refresh(); api.msg(ph(yes ? 'janSierJa' : 'janSierNei')); return }
      if (left <= 0) { api.msg(ph('ingenSporsmalIgjen')); return }
      api.msg(ph(yes ? 'janSierJa' : 'janSierNei'))
    }
    async function guess() {
      if (over || selected < 0) return
      over = true
      const right = deck[selected] === secret
      board.querySelectorAll('.tg-mind-card').forEach((b, n) => {
        if (deck[n] === secret) b.classList.add('is-secret')
        b.classList.remove('is-out')
      })
      refresh()
      if (right) {
        won++
        if (won >= rounds) { api.msg(ph('duLesteJansTanker')); api.done(); return }
        api.msg(ph('duLesteJansTanker'), false)
      } else {
        api.miss(t(`Nesten! Jan tenkte på ${cardName(secret)}. Prøv igjen!`, `Almost! Jan was thinking of ${cardName(secret)}. Try again!`), false)
      }
      await api.wait(2400)
      if (board.isConnected) start()
    }
    start()
    return { reveal() { const n = deck.indexOf(secret); board.querySelectorAll('.tg-mind-card')[n]?.classList.add('is-hint') } }
  }

  // Minispill 12: hva hører ikke hjemme her? Items without `decoy` belong, items
  // with `decoy` do not. Each round shows one that does not belong among the rest.
  function gameOdd(place: Place, board: HTMLElement, api: GameApi): Game {
    const all = forLevel(place.items)
    const belong = all.filter(i => !i.decoy)
    const odd = all.filter(i => i.decoy)
    const lvl = level()
    const shown = lvl === 'smanisse' ? 4 : lvl === 'laerling' ? 5 : 6
    const rounds = Math.max(1, roundsFor(place, { smanisse: [3], laerling: [4], mester: [5] })[0])
    if (!belong.length || !odd.length) { api.msg(ph('herManglerDetLedetrader'), false); return { reveal() {} } }
    let round = 0
    let locked = false
    let answer = odd[0]
    function show() {
      answer = pick(odd)
      const tiles = shuffle([...shuffle(belong).slice(0, Math.min(shown - 1, belong.length)), answer])
      board.innerHTML = `<div class="tg-guessrow">${tiles.map(i => `<button type="button" class="tg-guess" data-k="${esc(i.key)}" aria-label="${esc(L(i, 'label'))}">${itemArt(i)}<span class="tg-guess-name">${esc(L(i, 'label'))}</span></button>`).join('')}</div>`
      locked = false
      api.msg(ph('hvaHorerIkkeHjemmeHer'))
      board.querySelectorAll<HTMLButtonElement>('.tg-guess').forEach(btn =>
        btn.addEventListener('click', async () => {
          if (locked) return
          if (btn.dataset.k !== answer.key) {
            btn.classList.remove('is-shake')
            void btn.offsetWidth
            btn.classList.add('is-shake')
            api.miss(ph('denHorerIkkeHjemmeHer'))
            return
          }
          locked = true
          board.querySelectorAll('.is-hint').forEach(b => b.classList.remove('is-hint'))
          btn.classList.add('is-right')
          round++
          if (round === rounds) {
            api.msg(ph('duFantAlleSomIkkeHorte'))
            api.done()
            return
          }
          api.msg(ph('riktigDenHorteIkkeHjemme'), false)
          await api.wait(1500)
          if (board.isConnected) show()
        }),
      )
    }
    show()
    return { reveal() { board.querySelector(`.tg-guess[data-k="${answer.key}"]`)?.classList.add('is-hint') }, hint: step => step === 1 ? narrowDown(board, answer.key) : null }
  }

  // Minispill 13: memory. Two of each thing face down; turn two at a time. The
  // level sets how many pairs (one for each unlocked picture).
  function gameMemory(place: Place, board: HTMLElement, api: GameApi): Game {
    const pool = forLevel(place.items).filter(i => !i.decoy)
    const wanted = roundsFor(place, { smanisse: [pool.length], laerling: [pool.length], mester: [pool.length] })[0]
    const items = pool.slice(0, Math.max(1, Math.min(wanted, pool.length)))
    const deck = shuffle([...items, ...items])
    const cols = deck.length === 10 ? 5 : deck.length <= 6 ? 3 : 4
    let open: HTMLButtonElement[] = []
    let matched = 0
    let busy = false
    board.innerHTML = `<div class="tg-memory" style="--cols:${cols}">${deck.map((i, n) => `<button type="button" class="tg-mem" data-k="${esc(i.key)}" data-n="${n}" aria-label="${t(`Kort ${n + 1}, ikke snudd`, `Card ${n + 1}, face down`)}"><span class="tg-mem-back" aria-hidden="true">❄️</span><span class="tg-mem-front">${itemArt(i)}</span></button>`).join('')}</div>`
    api.msg(ph('snuToKortOmGangen'))
    const labelOf = (btn: HTMLElement) => L(items.find(i => i.key === btn.dataset.k)!, 'label')
    const close = (btn: HTMLButtonElement) => {
      btn.classList.remove('is-open', 'is-hint')
      btn.setAttribute('aria-label', t(`Kort ${Number(btn.dataset.n) + 1}, ikke snudd`, `Card ${Number(btn.dataset.n) + 1}, face down`))
    }
    board.querySelectorAll<HTMLButtonElement>('.tg-mem').forEach(btn =>
      btn.addEventListener('click', async () => {
        if (busy || btn.classList.contains('is-open') || btn.classList.contains('is-matched')) return
        btn.classList.remove('is-hint')
        btn.classList.add('is-open')
        btn.setAttribute('aria-label', labelOf(btn))
        open.push(btn)
        if (open.length < 2) return
        busy = true
        const [a, b] = open
        open = []
        if (a.dataset.k === b.dataset.k) {
          a.classList.add('is-matched')
          b.classList.add('is-matched')
          matched++
          if (matched === items.length) {
            api.msg(ph('duFantAlleParene'))
            api.done()
            return
          }
          api.msg(ph('etPar'), false)
          busy = false
          return
        }
        api.miss(ph('ikkeLikeProvIgjen'), false)
        await api.wait(1100)
        if (!board.isConnected) return
        close(a)
        close(b)
        busy = false
      }),
    )
    return {
      reveal() {
        const first = Array.from(board.querySelectorAll<HTMLButtonElement>('.tg-mem:not(.is-matched):not(.is-open)'))[0]
        if (!first) return
        board.querySelectorAll<HTMLButtonElement>(`.tg-mem[data-k="${first.dataset.k}"]:not(.is-matched)`).forEach(b => b.classList.add('is-hint'))
      },
      hint(step) {
        if (step !== 1) return null
        const pairs = Math.floor(board.querySelectorAll('.tg-mem:not(.is-matched)').length / 2)
        if (pairs < 1) return null
        return t(pairs === 1 ? 'Det er ett par igjen.' : `Det er ${pairs} par igjen. Husk hvor du har sett dem.`, pairs === 1 ? 'There is one pair left.' : `There are ${pairs} pairs left. Remember where you saw them.`)
      },
    }
  }

  // Minispill 14: speilvend. The left half of a pattern is drawn; fill in the
  // right half so both sides match. The level sets the size of the grid.
  function gameMirror(place: Place, board: HTMLElement, api: GameApi): Game {
    const rounds = roundsFor(place, { smanisse: [4], laerling: [4, 6], mester: [6, 6] })
    const [on, off] = [place.items[0], place.items[1] ?? place.items[0]]
    const onColour = on?.colors?.[0] ?? '#2a6f97'
    const offColour = off?.colors?.[0] ?? '#ffffff'
    let round = 0
    let size = 4
    let target: boolean[] = []
    let state: boolean[] = []
    let locked = false

    function newRound() {
      size = rounds[round]
      const half = size / 2
      let left: boolean[] = []
      const total = size * half
      do {
        left = Array.from({ length: total }, () => Math.random() < 0.5)
      } while (left.filter(Boolean).length < Math.ceil(total * 0.3) || left.filter(Boolean).length > Math.ceil(total * 0.7))
      target = Array.from({ length: size * size }, (_, i) => {
        const r = Math.floor(i / size)
        const c = i % size
        return c < half ? left[r * half + c] : left[r * half + (size - 1 - c)]
      })
      state = target.map((v, i) => (i % size < half ? v : false))
      board.innerHTML = `<div class="tg-weave-wrap"><div class="tg-weave tg-mirror" style="--n:${size}">${state.map((v, i) => {
        const c = i % size
        const mid = c === half - 1 ? ' tg-sq--mid' : ''
        return c < half
          ? `<span class="tg-sq${mid}" style="background:${v ? onColour : offColour}"></span>`
          : `<button type="button" class="tg-sq" data-i="${i}" aria-pressed="false" aria-label="${t(`Rad ${Math.floor(i / size) + 1}, rute ${c + 1}`, `Row ${Math.floor(i / size) + 1}, square ${c + 1}`)}: ${esc(L(off, 'label'))}" style="background:${offColour}"></button>`
      }).join('')}</div></div>
      ${paintNote()}`
      api.msg(ph('tegnDenAndreHalvdelen'))
      locked = false
      const setSquare = async (i: number, v: boolean) => {
          if (locked || state[i] === v) return
          const btn = board.querySelector<HTMLButtonElement>(`button.tg-sq[data-i="${i}"]`)!
          state[i] = v
          btn.classList.remove('is-hint')
          btn.style.background = state[i] ? onColour : offColour
          btn.setAttribute('aria-pressed', String(state[i]))
          btn.setAttribute('aria-label', btn.getAttribute('aria-label')!.replace(/: .*$/, `: ${L(state[i] ? on : off, 'label')}`))
          if (state.some((v, n) => v !== target[n])) return
          locked = true
          round++
          if (round === rounds.length) {
            api.msg(ph('likPaBeggeSider'))
            api.done()
            return
          }
          api.msg(ph('likPaBeggeSiderNaStorre'))
          await api.wait(1500)
          if (board.isConnected) newRound()
      }
      paintify(board.querySelector<HTMLElement>('.tg-weave')!, i => state[i], setSquare)
    }
    newRound()
    return {
      reveal() {
        const i = state.findIndex((v, n) => v !== target[n])
        if (i >= 0) board.querySelector(`button.tg-sq[data-i="${i}"]`)?.classList.add('is-hint')
      },
      hint(step) {
        const wrong = state.reduce((n, v, k) => n + (v !== target[k] ? 1 : 0), 0)
        if (!wrong) return null
        if (step === 1) return t(wrong === 1 ? 'Én rute stemmer ikke ennå.' : `${wrong} ruter stemmer ikke ennå.`, wrong === 1 ? 'One square is still wrong.' : `${wrong} squares are still wrong.`)
        const row = Math.floor(state.findIndex((v, k) => v !== target[k]) / size) + 1
        return t(`Se nøye på rad ${row} ovenfra.`, `Look closely at row ${row} from the top.`)
      },
    }
  }

  // Minispill 10: tell. Hens and eggs are on the floor; how many? Younger
  // children can look as long as they like, older ones see them for a few
  // seconds and can always look again.
  function gameCount(place: Place, scene: HTMLElement, board: HTMLElement, api: GameApi): Game {
    const items = forLevel(place.items)
    const hens = items.filter(i => i.key.startsWith('hone'))
    const eggs = items.filter(i => i.key.startsWith('egg'))
    const lvl = level()
    const rounds = roundsFor(place, { smanisse: [3, 4], laerling: [4, 5, 6], mester: [6, 7, 8, 9] })
    const hideAfter = lvl === 'smanisse' ? 0 : lvl === 'laerling' ? 3500 : 2500
    // Five columns and two rows of places on the floor of the scene.
    const CELLS = [18, 34, 50, 66, 82].flatMap(x => [66, 84].map(y => [x, y]))
    const biggest = Math.max(...rounds)
    let round = 0
    let answer = 0
    let kind: 'egg' | 'hone' = 'egg'
    let locked = false
    let timer = 0

    const clear = () => scene.querySelectorAll('.tg-countitem, .tg-countnum').forEach(e => e.remove())
    // A friend in the scene (Loco the cockatoo) who dances at every right answer.
    const friend = place.dancer
    scene.querySelector('.tg-dancer')?.remove()
    if (friend) scene.insertAdjacentHTML('beforeend', `<img class="tg-dancer" src="${esc(friend.imageUrl)}" alt="${esc(friend.name)}" style="left:${friend.x}%;top:${friend.y}%;width:${friend.size ?? 11}%">`)
    if (friend?.danceImageUrl) new Image().src = friend.danceImageUrl
    let flap = 0
    // While he waits he tilts his head now and then (extra poses in the same frame).
    const idles = friend?.idleImageUrls ?? []
    idles.forEach(u => { new Image().src = u })
    if (friend && idles.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const el0 = scene.querySelector<HTMLImageElement>('.tg-dancer')!
      const idle = window.setInterval(() => {
        if (!el0.isConnected) { clearInterval(idle); return }
        if (el0.classList.contains('is-dancing')) return
        el0.src = pick(idles)
        window.setTimeout(() => { if (el0.isConnected && !el0.classList.contains('is-dancing')) el0.src = friend.imageUrl }, 900)
      }, 2600)
    }
    const dance = (forever = false) => {
      const el = scene.querySelector<HTMLImageElement>('.tg-dancer')
      if (!el || !friend) return
      el.classList.add('is-dancing')
      // With a second pose, swap between the two: wings out, wings in.
      clearInterval(flap)
      if (friend.danceImageUrl) {
        let out = true
        el.src = friend.danceImageUrl
        flap = window.setInterval(() => {
          if (!el.isConnected) { clearInterval(flap); return }
          out = !out
          el.src = out ? friend.danceImageUrl! : friend.imageUrl
        }, 450)
      }
      if (!forever) window.setTimeout(() => {
        clearInterval(flap)
        el.classList.remove('is-dancing')
        el.src = friend.imageUrl
      }, 1800)
    }
    function show() {
      clear()
      clearTimeout(timer)
      const marks = shuffle(CELLS).slice(0, answerTotal)
      scene.insertAdjacentHTML('beforeend', marks.map(([x, y], n) => {
        const it = n < eggCount ? pick(eggs) : pick(hens)
        const wide = it.key.startsWith('hone') ? 17 : fx.play ? 9 : 7
        return `<img class="tg-countitem${fx.play && !it.key.startsWith('hone') ? ' tg-countitem--tap' : ''}" src="${esc(it.imageUrl ?? '')}" alt="" style="left:${x + (Math.random() * 4 - 2)}%;top:${y + (Math.random() * 4 - 2)}%;width:${wide}%">`
      }).join(''))
      if (hideAfter) timer = window.setTimeout(clear, hideAfter)
      // Winter: tapping an egg marks it and says its number («én, to, tre»), so a small child can count one by one.
      if (fx.play) {
        let counted = 0
        const WORDS = [t('én', 'one'), t('to', 'two'), t('tre', 'three'), t('fire', 'four'), t('fem', 'five'), t('seks', 'six'), t('sju', 'seven'), t('åtte', 'eight'), t('ni', 'nine'), t('ti', 'ten')]
        scene.querySelectorAll<HTMLImageElement>('.tg-countitem--tap').forEach(img => img.addEventListener('click', () => {
          if (img.classList.contains('is-counted') || locked) return
          img.classList.add('is-counted')
          counted++
          img.insertAdjacentHTML('afterend', `<span class="tg-countnum" style="left:${img.style.left};top:${img.style.top}">${counted}</span>`)
          api.msg(WORDS[counted - 1] ?? String(counted))
        }))
      }
    }
    let eggCount = 0
    let henCount = 0
    let answerTotal = 0
    function newRound() {
      const max = rounds[round]
      henCount = hens.length ? (lvl === 'mester' ? 2 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 3)) : 0
      eggCount = Math.max(1, Math.min(1 + Math.floor(Math.random() * max), CELLS.length - henCount))
      answerTotal = eggCount + henCount
      kind = henCount && Math.random() < 0.5 ? 'hone' : 'egg'
      answer = kind === 'egg' ? eggCount : henCount
      const q = kind === 'egg' ? (fx.play ? t('Hvor mange store egg har nissen tryllet fram?', 'How many big eggs has the nisse conjured up?') : t('Hvor mange egg er det?', 'How many eggs are there?')) : (fx.play ? t('Hvor mange store høner har nissen tryllet fram?', 'How many big hens has the nisse conjured up?') : t('Hvor mange høner er det?', 'How many hens are there?'))
      const top = Math.min(10, Math.max(biggest, answer) + 1)
      board.innerHTML = `
        <div class="tg-clue" id="tg-clue"><p>${esc(q)}</p>${sayBtn(q)}</div>
        <div class="tg-numbers">${Array.from({ length: top }, (_, n) => `<button type="button" class="tg-num" data-n="${n + 1}">${n + 1}</button>`).join('')}</div>
        ${hideAfter ? `<p class="tg-center"><button type="button" class="tg-btn tg-btn--ghost" id="tg-lookagain">👀 ${t('Vis en gang til', 'Show me again')}</button></p>` : ''}`
      locked = false
      show()
      api.msg(q)
      board.querySelector('#tg-lookagain')?.addEventListener('click', () => { if (!locked) show() })
      board.querySelectorAll<HTMLButtonElement>('.tg-num').forEach(btn =>
        btn.addEventListener('click', async () => {
          if (locked) return
          board.querySelectorAll('.is-hint').forEach(b => b.classList.remove('is-hint'))
          if (Number(btn.dataset.n) !== answer) {
            btn.classList.remove('is-shake')
            void btn.offsetWidth
            btn.classList.add('is-shake')
            api.miss(ph('ikkeHeltSeEnGang'))
            if (hideAfter) show()
            return
          }
          locked = true
          btn.classList.add('is-right')
          round++
          if (round === rounds.length) {
            dance(true)
            api.msg(friend ? t(`Riktig! Du telte alt. Se, ${friend.name} danser!`, `Right! You counted everything. Look, ${friend.name} is dancing!`) : ph('riktigDuTelteAlt'))
            api.done()
            return
          }
          dance()
          api.msg(ph('riktigHerKommerNye'), false)
          await api.wait(1500)
          if (board.isConnected) newRound()
        }),
      )
    }
    newRound()
    return {
      reveal() {
        show()
        board.querySelector(`.tg-num[data-n="${answer}"]`)?.classList.add('is-hint')
      },
      // Cross out about half of the wrong numbers.
      hint(step) {
        // The youngest see everything all the time, so there is no «Vis en gang til» to point at.
        if (step === 2 && !hideAfter) return kind === 'egg'
          ? t('Trykk på de store eggene, ett og ett. Da teller vi sammen.', 'Tap the big eggs one by one. Then we count together.')
          : t('Pek på de store hønene, én og én, og tell høyt.', 'Point at the big hens one by one and count aloud.')
        if (step !== 1) return null
        const wrongs = [...board.querySelectorAll<HTMLButtonElement>('.tg-num')].filter(b => b.dataset.n !== String(answer) && !b.classList.contains('is-dim'))
        if (wrongs.length < 2) return null
        wrongs.slice(0, Math.floor(wrongs.length / 2)).forEach(b => b.classList.add('is-dim'))
        return t('Nissen har strøket over noen tall som ikke stemmer.', 'The nisse crossed out some numbers that are wrong.')
      },
    }
  }

  // Minispill 17: tannhjul (the rabbit machine). A chain of gears runs from a crank to a top hat;
  // some gears are missing. The child picks a spare of the right size for each gap, then cranks:
  // only the connected gears turn, so a gap shows where the chain stops. All drawn as inline SVG.
  function gameGears(place: Place, board: HTMLElement, api: GameApi): Game {
    const gaps = roundsFor(place, { smanisse: [1], laerling: [1, 2], mester: [2, 3] })
    const SIZES = [14, 18, 22, 26]
    const CY = 44
    interface Cog { r: number; gap: boolean }
    interface Spare { id: number; r: number; used: boolean }
    let round = 0
    let chain: Cog[] = []
    let spares: Spare[] = []
    let sel: number | null = null
    let cranked = false
    let locked = false
    let turnTimer = 0

    const teeth = (r: number) => { const n = Math.max(6, Math.round((2 * Math.PI * r) / 9)); const d = (2 * Math.PI * r) / n / 2; return `${d.toFixed(2)} ${d.toFixed(2)}` }
    const cogSvg = (r: number, cx: number, extra = '') =>
      `<circle cx="${cx}" cy="${CY}" r="${r}" fill="none" stroke="#8a5a2b" stroke-width="6" stroke-dasharray="${teeth(r)}"/>
       <circle cx="${cx}" cy="${CY}" r="${r - 3}" fill="#c98a45" stroke="#8a5a2b" stroke-width="1.5"/>
       <circle cx="${cx}" cy="${CY}" r="${Math.max(3, r / 4)}" fill="#8a5a2b"/>
       <line x1="${cx}" y1="${CY}" x2="${cx + r - 6}" y2="${CY}" stroke="#8a5a2b" stroke-width="2.5" stroke-linecap="round"/>${extra}`

    function newRound() {
      const n = gaps[round]
      const radii = Array.from({ length: n + 3 }, () => pick(SIZES))
      const idx = shuffle(Array.from({ length: radii.length - 1 }, (_, k) => k + 1)).slice(0, n)
      chain = radii.map((r, k) => ({ r, gap: idx.includes(k) }))
      const need = chain.filter(c => c.gap).map(c => c.r)
      const spare = need.map(r => r)
      const others = SIZES.filter(s => !need.includes(s))
      if (others.length) spare.push(pick(others))
      if (level() === 'mester' && others.length > 1) spare.push(pick(others.filter(o => o !== spare[spare.length - 1])))
      spares = shuffle(spare).map((r, id) => ({ id, r, used: false }))
      sel = null
      cranked = false
      locked = false
      draw()
      api.msg(t('Her mangler det hjul i maskinen. Sveiv og se hvor hjulene stopper!', 'Some gears are missing in the machine. Turn the crank and see where the gears stop!'))
    }

    function draw() {
      let x = 8
      const cx: number[] = []
      chain.forEach((c, k) => { x += (k ? chain[k - 1].r : 0) + c.r; cx.push(x) })
      const W = x + chain[chain.length - 1].r + 56
      const gears = chain.map((c, k) => {
        const dir = k % 2 ? -1 : 1
        const dur = ((c.r / 22) * 1.6).toFixed(2)
        if (c.gap) {
          return `<g class="tg-gslot" data-i="${k}" role="button" tabindex="0" aria-label="${t('Tomt sted for et tannhjul', 'Empty place for a gear')}">
            <circle cx="${cx[k]}" cy="${CY}" r="${c.r}" fill="rgba(255,255,255,.55)" stroke="#8a5a2b" stroke-width="2.5" stroke-dasharray="5 4"/>
            <circle cx="${cx[k]}" cy="${CY}" r="${c.r + 6}" fill="transparent"/></g>`
        }
        const crank = k === 0 ? `<line x1="${cx[k]}" y1="${CY}" x2="${cx[k] + c.r * 0.8}" y2="${CY - c.r * 0.8}" stroke="#5b3a18" stroke-width="3.5" stroke-linecap="round"/><circle cx="${cx[k] + c.r * 0.8}" cy="${CY - c.r * 0.8}" r="4.5" fill="#d9534f" stroke="#5b3a18"/>` : ''
        return `<g class="tg-gear" data-i="${k}" data-dir="${dir}" style="transform-origin:${cx[k]}px ${CY}px;--dur:${dur}s">${cogSvg(c.r, cx[k], crank)}</g>`
      }).join('')
      const hatX = cx[cx.length - 1] + chain[chain.length - 1].r + 28
      board.innerHTML = `
        <svg class="tg-machine" viewBox="0 0 ${W} 96" role="img" aria-label="${t('Maskin med tannhjul', 'Machine with gears')}">
          ${gears}
          <image href="/images/tryllegarden/ting/kaninhatt.webp" x="${hatX - 34}" y="${CY - 38}" width="68" height="68"/>
          <image class="tg-hat-rabbit" href="/images/tryllegarden/ting/kanin-titter.webp" x="${hatX - 34}" y="${CY - 38}" width="68" height="68"/>
        </svg>
        <p class="tg-center"><button type="button" class="tg-btn" id="tg-crank">🔄 ${t('Sveiv!', 'Crank!')}</button></p>
        <div class="tg-spares" role="group" aria-label="${t('Tannhjul å velge mellom', 'Gears to choose from')}">${spares.filter(s => !s.used).map(s =>
          `<button type="button" class="tg-spare${sel === s.id ? ' is-sel' : ''}" data-id="${s.id}" aria-label="${t('Tannhjul', 'Gear')}" style="width:${(s.r * 2 + 12) * 1.25}px"><svg viewBox="${-(s.r + 6)} ${-(s.r + 6)} ${(s.r + 6) * 2} ${(s.r + 6) * 2}" aria-hidden="true">${cogSvg(s.r, 0).replace(new RegExp(`cy="${CY}"`, 'g'), 'cy="0"').replace(new RegExp(`y1="${CY}"`, 'g'), 'y1="0"').replace(new RegExp(`y2="${CY}"`, 'g'), 'y2="0"')}</svg></button>`).join('')}</div>`
      board.querySelectorAll<SVGGElement>('.tg-gslot').forEach(g => {
        const go = () => place2(Number(g.dataset.i))
        g.addEventListener('click', go)
        g.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); go() } })
      })
      board.querySelectorAll<HTMLButtonElement>('.tg-spare').forEach(b => b.addEventListener('click', () => choose(Number(b.dataset.id))))
      board.querySelector('#tg-crank')!.addEventListener('click', crank)
    }

    const firstGap = () => chain.findIndex(c => c.gap)

    function choose(id: number) {
      if (locked) return
      sel = id
      const open = chain.map((c, k) => (c.gap ? k : -1)).filter(k => k >= 0)
      if (open.length === 1) { place2(open[0]); return }
      draw()
      api.msg(t('Trykk på det tomme stedet der hjulet skal sitte.', 'Tap the empty place where the gear belongs.'))
    }

    function place2(i: number) {
      if (locked) return
      if (sel == null) { api.msg(t('Velg først et tannhjul nederst.', 'First choose a gear at the bottom.')); return }
      const sp = spares.find(s => s.id === sel)!
      const slot = chain[i]
      if (sp.r !== slot.r) {
        const g = board.querySelector(`.tg-gslot[data-i="${i}"]`)
        g?.classList.remove('is-shake'); void (g as SVGGElement | null)?.getBoundingClientRect(); g?.classList.add('is-shake')
        api.miss(sp.r > slot.r ? t('Det hjulet er for stort. Prøv et mindre.', 'That gear is too big. Try a smaller one.') : t('Det hjulet er for lite. Prøv et større.', 'That gear is too small. Try a bigger one.'))
        sel = null
        draw()
        return
      }
      sp.used = true
      slot.gap = false
      sel = null
      draw()
      api.msg(chain.some(c => c.gap) ? t('Det passet! Er det flere hull?', 'It fits! Are there more gaps?') : t('Nå er kjeden hel. Sveiv!', 'The chain is whole now. Crank it!'))
    }

    async function crank() {
      if (locked) return
      cranked = true
      const stop = firstGap()
      const limit = stop < 0 ? chain.length : stop
      board.querySelectorAll('.tg-gear').forEach(g => { if (Number((g as HTMLElement).dataset.i) < limit) g.classList.add('is-turning') })
      window.clearTimeout(turnTimer)
      if (stop >= 0) {
        api.msg(t('Hjulene stopper her. Det mangler et hjul i mellomrommet!', 'The gears stop here. A gear is missing in the gap!'))
        turnTimer = window.setTimeout(() => board.querySelectorAll('.tg-gear').forEach(g => g.classList.remove('is-turning')), 2600)
        return
      }
      locked = true
      board.querySelector('.tg-machine')?.classList.add('is-done')
      api.msg(t('Alle hjulene går rundt! Se, kaninen titter fram!', 'All the gears turn! Look, the rabbit peeks out!'))
      await api.wait(2800)
      if (!board.isConnected) return
      round++
      if (round === gaps.length) { api.msg(t('Kaninmaskinen virker! Ferdig!', 'The rabbit machine works! Done!')); api.done(); return }
      api.msg(t('Bra! Nå en ny maskin.', 'Well done! Now a new machine.'), false)
      await api.wait(1200)
      if (board.isConnected) newRound()
    }

    newRound()
    return {
      reveal() {
        const k = firstGap()
        if (k < 0) return
        board.querySelector(`.tg-gslot[data-i="${k}"]`)?.classList.add('is-hint')
        const sp = spares.find(s => !s.used && s.r === chain[k].r)
        if (sp) board.querySelector(`.tg-spare[data-id="${sp.id}"]`)?.classList.add('is-hint')
      },
      hint(step) {
        if (firstGap() < 0) return null
        if (step === 1) return cranked
          ? t('Se på det første mellomrommet. Hvilket hjul fyller det akkurat?', 'Look at the first gap. Which gear fills it exactly?')
          : t('Sveiv først og se hvor hjulene stopper.', 'Crank first and see where the gears stop.')
        return t('Hjulet må være like stort som mellomrommet.', 'The gear must be exactly as big as the gap.')
      },
    }
  }

  // Minispill 11: sorter. Candles of different lengths; tap them from the
  // shortest to the longest (the last round on Tryllemester: the other way).
  function gameSort(place: Place, board: HTMLElement, api: GameApi): Game {
    const lvl = level()
    const rounds = roundsFor(place, { smanisse: [3], laerling: [4, 5], mester: [5, 6] })
    let round = 0
    let order: { id: number; h: number }[] = []
    let next = 0
    let locked = false
    const backwards = () => lvl === 'mester' && round === rounds.length - 1
    // Candles are the built-in look; any other item (key != 'lys') is drawn as a spanner.
    const tool = !!place.items[0] && place.items[0].key !== 'lys'
    // Drawn things (each with its own picture and `size` = length) replace the built-in candles and spanners.
    const drawn = place.items.filter(i => i.imageUrl && i.size).sort((a, b) => a.size! - b.size!)
    const longest = drawn.length ? drawn[drawn.length - 1].size! : 1
    // Screwdrivers are neuter in Norwegian («det korteste»), spanners and candles are not.
    const neuter = tool && place.items[0].key.startsWith('skrujern')
    const name = tool ? L(place.items[0], 'label') : t('Lys', 'Candle')

    function newRound() {
      const n = rounds[round]
      // Heights spread between 30 and 92; the gap shrinks on Tryllemester.
      const gap = Math.max(7, Math.min((92 - 30) / (n - 1), lvl === 'mester' ? 11 : 20))
      order = Array.from({ length: n }, (_, i) => ({ id: i, h: Math.round(30 + i * gap) }))
      let pics: Item[] = []
      if (drawn.length >= n) {
        // Pick n of the drawn things: spread out for the youngest, neighbours (nearly alike) for the masters.
        const start = lvl === 'mester' ? Math.floor(Math.random() * (drawn.length - n + 1)) : 0
        const step = lvl === 'mester' ? 1 : (drawn.length - 1) / Math.max(1, n - 1)
        pics = Array.from({ length: n }, (_, i) => drawn[Math.round(start + i * step)])
        order = pics.map((p, i) => ({ id: i, h: Math.round(92 * p.size! / longest) }))
      }
      if (backwards()) order.reverse()
      next = 0
      locked = false
      const shown = shuffle(order)
      const q = neuter
        ? (backwards()
          ? t('Nå: trykk fra det lengste til det korteste.', 'Now: tap from the longest to the shortest.')
          : t('Trykk fra det korteste til det lengste.', 'Tap from the shortest to the longest.'))
        : tool
        ? (backwards()
          ? t('Nå: trykk fra den lengste til den korteste.', 'Now: tap from the longest to the shortest.')
          : t('Trykk fra den korteste til den lengste.', 'Tap from the shortest to the longest.'))
        : (backwards()
          ? t('Nå: trykk på lysene fra det lengste til det korteste.', 'Now: tap the candles from the longest to the shortest.')
          : t('Trykk på lysene fra det korteste til det lengste.', 'Tap the candles from the shortest to the longest.'))
      // A banner that stays above the row, so it is clear on a small screen when the order is reversed.
      const dirBanner = backwards()
        ? `<p class="tg-sortdir is-reverse" role="status"><span class="tg-sortdir-flip">${t('NÅ OMVENDT!', 'NOW REVERSED!')}</span> ${t('Lengst først, kortest sist', 'Longest first, shortest last')} ↔</p>`
        : `<p class="tg-sortdir" role="status">${t('Kortest først, lengst sist', 'Shortest first, longest last')} →</p>`
      board.innerHTML = `${dirBanner}<div class="tg-candles">${shown.map((c, k) => `<button type="button" class="tg-candle tg-drag${pics.length ? ' tg-candle--pic' : tool ? ' tg-candle--tool' : ''}" data-id="${c.id}" style="--h:${c.h}" aria-label="${esc(name)} ${k + 1}">${pics.length ? `<img src="${esc(pics[c.id].imageUrl!)}" alt="">` : tool ? '' : '<span class="tg-flame"></span>'}<span class="tg-candle-num"></span></button>`).join('')}</div>
        <ol class="tg-lineup" aria-hidden="true">${order.map((_, k) => `<li class="tg-lineup-slot" data-n="${k}"><span class="tg-lineup-num">${k + 1}</span></li>`).join('')}</ol>
        ${dragNote()}`
      api.msg(q)
      // A tap and a drop on the line-up do the same thing: try this one as the next in the row.
      const attempt = async (btn: HTMLButtonElement) => {
          if (locked || btn.classList.contains('is-taken')) return
          board.querySelectorAll('.is-hint').forEach(b => b.classList.remove('is-hint'))
          if (Number(btn.dataset.id) !== order[next].id) {
            btn.classList.remove('is-shake')
            void btn.offsetWidth
            btn.classList.add('is-shake')
            api.miss(neuter
              ? (backwards() ? ph('finnesDetEtLengreSkrujern') : ph('finnesDetEtKortereSkrujern'))
              : tool
              ? (backwards() ? ph('finnesDetEnSomEr') : ph('finnesDetEnSomEr2'))
              : (backwards() ? ph('finnesDetEtLengreLys') : ph('finnesDetEtKortereLys')))
            return
          }
          next++
          btn.classList.add('is-taken')
          // A copy stands in its place in the line-up; the original stays (hidden) so the row does not shift under the finger.
          const slot = board.querySelector<HTMLElement>(`.tg-lineup-slot[data-n="${next - 1}"]`)
          if (slot) {
            const copy = btn.cloneNode(true) as HTMLElement
            copy.removeAttribute('data-id')
            copy.classList.remove('is-hint', 'is-dragging', 'tg-drag')
            copy.classList.add('is-placed')
            copy.setAttribute('aria-hidden', 'true')
            copy.tabIndex = -1
            copy.style.transform = ''
            copy.querySelector('.tg-candle-num')!.textContent = String(next)
            slot.appendChild(copy)
            slot.classList.add('is-filled')
          }
          btn.style.visibility = 'hidden'
          if (next < order.length) { api.msg(ph('riktigHvaKommerSa'), false); return }
          locked = true
          round++
          if (round === rounds.length) {
            api.msg(tool ? ph('altHengerPaRekke') : ph('alleLyseneStarPaRekke'))
            api.done()
            return
          }
          api.msg(tool ? ph('riktigEnGangTil') : ph('riktigNyeLys'), false)
          await api.wait(1500)
          if (board.isConnected) newRound()
      }
      board.querySelectorAll<HTMLButtonElement>('.tg-candle').forEach(btn => {
        dragify(btn, () => board.querySelector<HTMLElement>('.tg-lineup'), hit => { if (hit) attempt(btn) })
        btn.addEventListener('click', () => attempt(btn))
      })
    }
    newRound()
    return { reveal() { board.querySelector(`.tg-candle[data-id="${order[next]?.id}"]`)?.classList.add('is-hint') } }
  }

  return { gameFind, gameOrder, gameRemember, gameThread, gamePattern, gameWeave, gameChanged, gameLights, gameGuess, gameShadow, gameMindReader, gameOdd, gameMemory, gameMirror, gameCount, gameGears, gameSort }
}
