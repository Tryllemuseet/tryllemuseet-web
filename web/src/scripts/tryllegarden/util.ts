// Small helpers for Tryllegården that need nothing from the page: markup escaping, random picks, drag and paint input, item pictures.
import type { Item } from './types'

export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms))
export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const shuffle = <T,>(list: T[]): T[] => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)]

/**
 * Makes a button draggable with finger, pen or mouse. A plain tap (and the keyboard) still
 * works as a click, so dragging is an extra and never required. Mouse and pen start after
 * a few pixels; touch starts after a short hold so the page can still be scrolled. The
 * thing follows the pointer and `onDrop(hit)` is told whether it was let go over `target`;
 * on a miss it simply glides back.
 */
export function dragify(el: HTMLElement, target: () => HTMLElement | null, onDrop: (hit: boolean, x: number, y: number) => void) {
  let id = -1, sx = 0, sy = 0, dragging = false, swallow = false, timer = 0
  const over = (x: number, y: number) => {
    const r = target()?.getBoundingClientRect()
    return !!r && x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12
  }
  const begin = () => {
    dragging = true
    el.classList.add('is-dragging')
    try { el.setPointerCapture(id) } catch { /* the pointer is already gone */ }
  }
  el.addEventListener('pointerdown', e => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0) || (el as HTMLButtonElement).disabled) return
    id = e.pointerId; sx = e.clientX; sy = e.clientY
    if (e.pointerType === 'touch') timer = window.setTimeout(begin, 170)
  })
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return
    const dx = e.clientX - sx, dy = e.clientY - sy
    if (!dragging) {
      // Touch that moves before the hold is a scroll, not a drag.
      if (e.pointerType === 'touch') { if (Math.hypot(dx, dy) > 10) window.clearTimeout(timer) }
      else if (Math.hypot(dx, dy) > 8) begin()
      if (!dragging) return
    }
    el.style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`
    target()?.classList.toggle('is-over', over(e.clientX, e.clientY))
  })
  const finish = (e: PointerEvent, cancelled: boolean) => {
    if (e.pointerId !== id) return
    window.clearTimeout(timer)
    id = -1
    if (!dragging) return
    dragging = false
    // The click the browser sends after a drag must not count as a tap.
    swallow = true
    window.setTimeout(() => { swallow = false }, 60)
    el.classList.remove('is-dragging')
    el.style.transform = ''
    target()?.classList.remove('is-over')
    if (!cancelled) onDrop(over(e.clientX, e.clientY), e.clientX, e.clientY)
  }
  el.addEventListener('pointerup', e => finish(e, false))
  el.addEventListener('pointercancel', e => finish(e, true))
  el.addEventListener('click', e => { if (swallow) { e.stopImmediatePropagation(); e.preventDefault() } }, true)
  el.addEventListener('touchmove', e => { if (dragging) e.preventDefault() }, { passive: false })
  el.addEventListener('contextmenu', e => { if (dragging || id !== -1) e.preventDefault() })
  // Pictures inside would start the browser's own image drag and cancel ours.
  el.addEventListener('dragstart', e => e.preventDefault())
}

/**
 * Squares in a grid (`button.tg-sq[data-i]`) can be tapped one by one or painted: press one
 * and drag over the others, and they all get the same colour as the first one became. A tap
 * is handled here too, so the click that follows is skipped (a keyboard or screen-reader
 * click, which has no pointer press before it, still toggles).
 */
export function paintify(grid: HTMLElement, get: (i: number) => boolean, set: (i: number, v: boolean) => void) {
  let painting = false, mode = false, last = -1, skip = false
  const sq = (el: Element | null) => el?.closest<HTMLElement>('button.tg-sq') ?? null
  grid.addEventListener('pointerdown', e => {
    const b = sq(e.target as Element)
    if (!b || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
    const i = Number(b.dataset.i)
    painting = true; mode = !get(i); last = i
    skip = true; window.setTimeout(() => { skip = false }, 500)
    try { grid.setPointerCapture(e.pointerId) } catch { /* fine */ }
    set(i, mode)
  })
  grid.addEventListener('pointermove', e => {
    if (!painting) return
    const b = sq(document.elementFromPoint(e.clientX, e.clientY))
    if (!b || !grid.contains(b)) return
    const i = Number(b.dataset.i)
    if (i === last) return
    last = i
    if (get(i) !== mode) set(i, mode)
  })
  const stop = () => { painting = false }
  grid.addEventListener('pointerup', stop)
  grid.addEventListener('pointercancel', stop)
  grid.addEventListener('click', e => {
    const b = sq(e.target as Element)
    // With pointer capture the click may land on the grid itself: the press already did the work.
    if (!b) { skip = false; return }
    if (skip) { skip = false; return }
    const i = Number(b.dataset.i)
    set(i, !get(i))
  })
  grid.addEventListener('contextmenu', e => { if (painting) e.preventDefault() })
}

export const birdSvg = (c: string[] = []) => {
  const [body = '#777', breast = '#ddd', cap = '#222'] = c
  return `<svg viewBox="0 0 40 34" aria-hidden="true"><path d="M9 22 Q4 13 0 11 Q5 22 9 27Z" fill="${body}"/><ellipse cx="19" cy="20" rx="13" ry="10" fill="${body}"/><ellipse cx="21" cy="23" rx="8.5" ry="6.5" fill="${breast}"/><circle cx="29" cy="11" r="7" fill="${cap}"/><circle cx="30.5" cy="13.5" r="3.6" fill="#fff" opacity=".85"/><circle cx="31.5" cy="10" r="1.5" fill="#fff"/><circle cx="31.9" cy="10" r=".8" fill="#111"/><path d="M35.5 10.5 l4.5 1.6 l-4.5 1.6z" fill="#e0a030"/><path d="M17 30 v3.5 M22 30 v3.5" stroke="#3b2a18" stroke-width="1.3" stroke-linecap="round"/></svg>`
}

export const itemArt = (i: Item) =>
  i.imageUrl ? `<img src="${esc(i.imageUrl)}" alt=""${i.filter && /^[a-z0-9(),.% -]+$/i.test(i.filter) ? ` style="filter:${esc(i.filter)}"` : ''}>`
  : i.colors ? birdSvg(i.colors)
  : `<span aria-hidden="true">${esc(i.emoji ?? '❔')}</span>`
