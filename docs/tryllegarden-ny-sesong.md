# Tryllegården: adding a new season (Operations Routine)

A season is data plus a few engine switches. This is what to do for e.g. a summer or autumn pack.

1. **Pack**: add `web/src/lib/tryllegardenSeason<Name>.ts` with a `build<Name>(jul)` function, modelled on `buildVinter(jul)`
   (reuses the Christmas pack's place keys, slots, levels and map positions), and register it in `BUILT_IN_SEASONS`
   (`tryllegardenSeason.ts`). **Never change a place's `slot`**: the save code identifies places by it.
2. **Switches**: set `features` on the season (`SeasonFeatures` in `tryllegardenSeason.ts`). Without it the season plays like
   the Christmas pack (ornaments on a tree, butter-eye tally).
   - `snow`: falling snow, frost on the cards, snow wipe between map and places (CSS keyed on `#tg[data-fx~="snow"]`).
   - `snowman`: a built figure that grows with every finished place. The parts are still the snowman's (`SNOW_PARTS`,
     `SNOW_Z` and the painted layers in `web/public/images/tryllegarden/snomann/`); another figure needs its own parts and art.
   - `play`: the extra interactivity (smarter hints, pokes, glow, «Mine triks», workshop, «Hvor så du?», hat-trick finale).
   Another feature (for example a different builder) means one more flag here and one more `fx.` branch in
   `web/src/pages/barn/tryllegarden.astro`; never test `season.key` in the page.
3. **Save codes** are already per season: the prefix is the season key (`JUL-…`, `VINTER-…`), and a code for another season is
   rejected. Progress is stored per key in `localStorage` (`tryllegarden-v1`).
4. **Preview before launch**: `/barn/tryllegarden?forhandsvisning=<code>&sesong=<key>`. Select the live season with
   `farmGameConfig.activeSeason` only when the user decides.
5. **Tricks** must be do-it-yourself from household items; their methods live in the private `lukket` dataset (`kitTrick`),
   never in code or `production`.
6. Run `npm test` (regenerates the voice line lists) and play the season through on a phone width before merging.
