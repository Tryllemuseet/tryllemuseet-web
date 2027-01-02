// Types shared by the Tryllegården page and its modules (see src/pages/barn/tryllegarden.astro).
export type Level = 'smanisse' | 'laerling' | 'mester'
export type Who = 'jente' | 'gutt' | 'nisse' | 'forteller' | 'jan'
export type Pose = 'hei' | 'peker' | 'overrasket' | 'jubler'
export interface Choice { label: string; labelEn?: string; reply: string; replyEn?: string; who?: Who }
/** `say`: what the voice says instead of `text`, in parts, when the sentence is put together from pieces that have a clip each. */
export interface Line { say?: string[]; who: Who; text: string; textEn?: string; pose?: Pose; choices?: Choice[] }
export interface Item {
  key: string; label: string; labelEn?: string; emoji?: string; imageUrl?: string
  x?: number; y?: number; from?: Level; order?: number; decoy?: boolean
  wrong?: string; wrongEn?: string; colors?: string[]; size?: number; filter?: string; anon?: boolean
}
export interface Clue { text: string; textEn?: string; answer: string; levels?: Level[] }
export interface Place {
  key: string; slot?: number; title: string; titleEn?: string
  mechanic: 'finn' | 'rekkefolge' | 'husk' | 'folg-traden' | 'monster' | 'flett' | 'forandret' | 'tenn' | 'gjett' | 'tell' | 'sorter' | 'skygge' | 'utenfor' | 'memory' | 'speil' | 'tankeleser' | 'tannhjul'
  clues?: Clue[]; pokes?: { x: number; y: number; r?: number; emoji: string; say: string; sayEn?: string }[]; bonus?: boolean; requiredFor?: Level[]
  icon: string; iconImageUrl?: string; mapX: number; mapY: number; ornament: string; ornamentImageUrl?: string
  backdrop?: string; sceneImageUrl?: string; sceneAlt?: string
  intro: Line[]; task: string; taskEn?: string; items: Item[]
  levels?: Partial<Record<Level, { rounds?: number[]; reverse?: boolean }>>
  hints: string[]; hintsEn?: string[]; done: string; doneEn?: string
  traditionShort: string; traditionShortEn?: string; traditionLong?: string; traditionLongEn?: string
  traditionLinkUrl?: string; traditionLinkLabel?: string
  trickTitle: string; trickTitleEn?: string; trickEffect: string; trickEffectEn?: string; trickAge?: number
  trickNote?: string; trickNoteEn?: string; invite?: string; inviteEn?: string; inviteButton?: string; inviteButtonEn?: string; lookAt?: string; lookAtEn?: string
  hasTrick: boolean; nisseX?: number; nisseY?: number; nisseInScene?: boolean
  dancer?: { name: string; imageUrl: string; danceImageUrl?: string; idleImageUrls?: string[]; x: number; y: number; size?: number }
  craft?: { title: string; titleEn?: string; needs?: string; needsEn?: string; steps: { text: string; textEn?: string; imageUrl?: string }[] }
}
export interface Season {
  key: string; title: string; titleEn?: string; subtitle?: string; subtitleEn?: string
  intro: string; introEn?: string; heroImageUrl?: string; heroAlt?: string
  mapImageUrl?: string; mapAlt?: string; treeImageUrl?: string; loftImageUrl?: string; nisseFaceUrl?: string; nissePeekUrls?: [string, string]; childFaceDir?: string
  collectionName: string; collectionNameEn?: string; collectionTop: string; collectionTopUrl?: string
  levelIconUrls?: Partial<Record<Level, string>>
  anyPlaces?: boolean
  features?: { snow?: boolean; snowman?: boolean; play?: boolean }
  places: Place[]; finaleTitle: string; finaleTitleEn?: string; finale: Line[]
  loftName: string; loftNameEn?: string
  showWords?: string[]; showWordsEn?: string[]
}
export interface Data {
  season: Season
  names: { jente: string; gutt: string; gard: string }
  adults?: { heading: string; items: string[] } | null
  englishEnabled: boolean
  voice?: { enabled: boolean; offScreens: string[] }
  secrets: boolean
}
export interface Crystal { strokes: { c: number; p: number[] }[] }
export interface SeasonSave { done: Record<string, { smor: boolean; n?: number }>; hats: string[]; finale: boolean; fav?: string[]; tried?: string[]; practice?: string[]; snow?: string[]; crystals?: Crystal[] }
export interface Store { level: Level | null; read: boolean | null; lang?: 'nb' | 'en'; seasons: Record<string, SeasonSave> }
/** `parts`: the same words as `text`, split where a recorded clip ends (see scripts/tryllegarden-winter-lines.mjs). */
export interface GameApi { msg: (text: string, speakIt?: boolean, parts?: string[]) => void; miss: (text: string, speakIt?: boolean) => void; done: () => void; wait: (ms: number) => Promise<void> }
export interface Game { reveal: () => void; /** Optional state-aware whisper for hint step 1 or 2 (winter only). */ hint?: (step: 1 | 2) => string | null }
