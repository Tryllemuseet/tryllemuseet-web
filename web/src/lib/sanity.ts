// src/lib/sanity.ts
import { createClient } from '@sanity/client'
import { createImageUrlBuilder } from '@sanity/image-url'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SanityImageSource = any

// "production" i Vercel prod-miljø, "preview" i preview-bygg, undefined lokalt
const isProd = import.meta.env.PUBLIC_VERCEL_ENV === 'production'

// Drafts are only shown where a preview token is set (locally, and preview
// builds that have one). Everything without a token reads published content
// from the API CDN: CDN requests have a much larger quota (1M/month) than
// uncached API requests (250k/month), and a build makes thousands of queries.
const previewToken = isProd ? undefined : (import.meta.env.SANITY_PREVIEW_TOKEN || undefined)

export const sanityClient = createClient({
  projectId:   import.meta.env.PUBLIC_SANITY_PROJECT_ID ?? 'n2ynpgty',
  dataset:     import.meta.env.PUBLIC_SANITY_DATASET   ?? 'production',
  apiVersion:  '2024-01-01',
  useCdn:      !previewToken,
  perspective: previewToken ? 'drafts' : 'published',
  token:       previewToken,
})

// ── Bildebygger ──────────────────────────────────────────────────
const builder = createImageUrlBuilder(sanityClient)

/**
 * Bygg en optimalisert bilde-URL fra et Sanity-bildeobjekt.
 * Eksempel: urlFor(image).width(800).format('webp').url()
 */
export function urlFor(source: SanityImageSource) {
  return builder.image(source)
}

// ── Typer ────────────────────────────────────────────────────────

export interface Event {
  _id:        string
  title:      string
  slug:       string
  date:       string
  ageGroup?:  string
  price?:     string
  excerpt?:   string
  description?: PortableTextBlock[]
  featured?:  boolean
  image?:     { asset: { _ref: string; url: string }; alt: string }
  bookingUrl?: string
  infoUrl?:   string
}

export interface Artifact {
  _id:              string
  title:            string
  slug:             string
  description?:     string
  year?:            number
  yearNote?:        string
  origin?:          string
  category?:        string
  material?:        string
  dimensions?:      string
  condition?:       string
  provenance?:      any[]
  displayLocation?: string
  ownerType?:       'museum' | 'loan'
  lenderName?:      string
  lenderContact?:   string
  loanFrom?:        string
  loanTo?:          string
  loanReference?:   string
  featured?:        boolean
  order?:           number
  mainImage?:       { asset: { _ref: string; url: string }; alt?: string }
  gallery?:         { asset: { _ref: string; url: string }; alt?: string; caption?: string }[]
  tags?:            string[]
  notes?:           any[]
  childText?:       string
  childContent?:    any[]
}

// ── Spørringer ───────────────────────────────────────────────────

// ── Utstillingen (legend: fysisk plassering + dybdeartikler) ─────
//
// Ett legend-dokument kan dekke veggpanel-dybden (physicalOrder,
// childText/wallText), stasjons-dybden (stations), eller begge — se
// schemaTypes/legend.ts og scripts/migrate-exhibits-to-legend.mjs.
// Erstatter de tidligere separate magician- og exhibitionShow/
// exhibitionStation-baserte spørringene for /utstillingen.

export interface UtstillingEntry {
  _id:            string
  title:          string
  slug:           string
  tagline?:       string
  years?:         string
  physicalOrder?: number
  childText?:     string
  childActivity?: string
  wallText?:      any[]
  detailIntro?:   string
  sections?:      { heading: string; body: any[] }[]
  mainImage?:     { asset: { _ref: string; url: string }; alt?: string }
  gallery?:       { asset: { _ref: string; url: string }; alt?: string; caption?: string }[]
  stations?:      LegendStation[]
  sources?:       SourceRef[]
  relatedLinks?:  LegendRelatedLink[]
  biographyRef?:  { name: string; slug: string; isVisible?: boolean }
}

export interface LegendRelatedLink {
  label: string
  path:  string
}

export interface QrRedirectEntry {
  qrNumber: number
  path:     string
}

// Oppslagstabell for fysiske QR-koder i museet — se web/src/pages/qr/[number].astro
// og det egne qrCode-dokumentet (schemaTypes/qrCode.ts). En qrCode peker enten
// til en legend-artikkel (via referanse — havner under /utstillingen eller
// /tryllehistorie/fordypninger avhengig av NOT_UTSTILLING lenger ned i denne
// filen) eller til en fast side-URL (customPath, f.eks. /tryllehistorie).
// QR-klistremerket peker til den stabile URL-en /qr/{nummer}; denne slår opp
// gjeldende mål på byggetidspunkt, slik at klistremerket ikke må byttes ut
// selv om artikkelen får ny slug eller flyttes.
export async function getQrRedirects(): Promise<QrRedirectEntry[]> {
  const rows = await sanityClient.fetch(`
    *[_type == "qrCode" && defined(qrNumber) && (
      defined(customPath) ||
      (defined(target->slug.current) && target->isVisible != false)
    )] {
      qrNumber,
      customPath,
      "slug": target->slug.current,
      "isUtstilling": defined(target->physicalOrder) || count(target->stations) > 0
    }
  `)
  return rows.map((r: { qrNumber: number; customPath?: string; slug?: string; isUtstilling: boolean }) => ({
    qrNumber: r.qrNumber,
    path: r.customPath ?? (r.isUtstilling ? `/utstillingen/${r.slug}` : `/tryllehistorie/fordypninger/${r.slug}`),
  }))
}

// De fysiske veggfeltene i Gullalderen — til oversiktssiden
export async function getGullalderenPanels(): Promise<UtstillingEntry[]> {
  return sanityClient.fetch(`
    *[_type == "legend" && isVisible != false && defined(physicalOrder)] | order(physicalOrder asc) {
      _id, title, "slug": slug.current,
      physicalOrder, years, tagline, detailIntro,
      mainImage { asset->{ _ref, url }, alt }
    }
  `)
}

export interface UtstillingSummary {
  _id:          string
  title:        string
  slug:         string
  tagline?:     string
  detailIntro?: string
  mainImage?:   { asset: { _ref: string; url: string }; alt?: string }
  stationCount: number
}

// Dybdeartikler med stasjoner — «Aktuell utstilling» på utstillingen/index.astro.
// Ekskluderer artikler som allerede er pakket inn i et Tema (se getAllTemaer
// under), slik at f.eks. Houdini-utstillingen ikke vises både som eget kort
// her OG som del av Tema-kortet — Tema-kortet er da forsiden inn til den.
export async function getUtstillingDeepDives(): Promise<UtstillingSummary[]> {
  return sanityClient.fetch(`
    *[
      _type == "legend" && isVisible != false && count(stations) > 0
      && !(_id in *[_type == "tema" && isVisible != false].content[]._ref)
    ] | order(_createdAt desc) {
      _id, title, "slug": slug.current, tagline, detailIntro,
      mainImage { asset->{ _ref, url }, alt },
      "stationCount": count(stations)
    }
  `)
}

// Én artikkel via slug — dekker både veggfelt og dybdeartikler under /utstillingen
export async function getUtstillingEntryBySlug(slug: string): Promise<UtstillingEntry | null> {
  return sanityClient.fetch(`
    *[_type == "legend" && slug.current == $slug && isVisible != false][0] {
      _id, title, "slug": slug.current,
      tagline, years, physicalOrder,
      childText, childActivity, wallText,
      detailIntro, sections[] { heading, body },
      mainImage { asset->{ _ref, url }, alt },
      gallery[] { asset->{ _ref, url }, alt, caption },
      stations[] {
        title, order, year, image { asset->{ _ref, url }, alt }, textKids,
        textAdults[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        },
        activityPrompt
      },
      sources[] { label, url, sourceRef-> { title, author, type, year, url } },
      relatedLinks[] { label, path },
      "biographyRef": biographyRef->{ name, "slug": slug.current, isVisible }
    }
  `, { slug })
}

// Statiske stier for /utstillingen/[slug] — veggfelt og/eller dybdeartikler
export async function getUtstillingPaths() {
  const entries = await sanityClient.fetch(`
    *[_type == "legend" && isVisible != false && (defined(physicalOrder) || count(stations) > 0)] { "slug": slug.current }
  `)
  return entries
    .filter((e: { slug?: string }) => e.slug)
    .map((e: { slug: string }) => ({ params: { slug: e.slug } }))
}

// ── Tema (samlingsledd over utstillingen/aktivitetene) ────────────
//
// Et tema knytter sammen flere frittstående innholdstyper som hører til
// samme opplevelse i museet — se schemaTypes/tema.ts. cardHref/cardImage/
// cardExcerpt er en felles «kort»-projeksjon på tvers av de fem typene
// temaet kan peke til, så /utstillingen/[slug] (Tema-hub) kan vise dem
// ensartet uten å vite hvilken type hvert element er.

export interface TemaContentItem {
  _type:         'legend' | 'comicStory' | 'quizTheme' | 'artifact' | 'magicOrganization'
  _id:           string
  cardTitle:     string
  cardExcerpt?:  string
  cardImage?:    { asset: { _ref: string; url: string }; alt?: string }
  cardHref:      string
  stationCount?: number
}

// Redaktørstyrt kunngjøring øverst på Tema-huben (se InfoBoxes.astro).
// visTilOgMed er en Sanity-dato, "YYYY-MM-DD".
export interface TemaInfoBoks {
  _key:         string
  tittel:       string
  tekst:        string
  lenkeTekst?:  string
  lenkeUrl?:    string
  visTilOgMed?: string
}

export interface Tema {
  _id:               string
  title:             string
  slug:              string
  icon?:             string
  intro?:            string
  heroImage?:        { asset: { _ref: string; url: string }; alt?: string }
  physicalPresence?: 'none' | 'wallPanel' | 'room'
  infoBokser?:       TemaInfoBoks[]
  content:           TemaContentItem[]
}

// select()-grener med projeksjon inni hver gren (ikke kjedet etter select()
// som helhet) — samme mønster som "images" i historiskKlippProjection lenger
// ned i denne filen, som er bekreftet virkende i denne API-versjonen.
const TEMA_CONTENT_PROJECTION = `
  _type, _id,
  "cardTitle": coalesce(title, name),
  "cardExcerpt": coalesce(tagline, subtitle, ingress, description, excerpt),
  "cardImage": select(
    _type == "comicStory" => scenes[0].image { asset->{ _ref, url }, alt },
    _type == "magicOrganization" => logoHistory[-1].logo { asset->{ _ref, url }, alt },
    mainImage { asset->{ _ref, url }, alt }
  ),
  "cardHref": select(
    _type == "legend" && (defined(physicalOrder) || count(stations) > 0) => "/utstillingen/" + slug.current,
    _type == "legend" => "/tryllehistorie/fordypninger/" + slug.current,
    _type == "comicStory" => "/barn/historier/" + slug.current,
    _type == "quizTheme" => "/tryllequiz?tema=" + slug.current,
    _type == "artifact" => "/utstillingen/artefakter/" + slug.current,
    _type == "magicOrganization" => "/utstillingen/trylleforeningene/" + slug.current
  ),
  "stationCount": count(stations)
`

const TEMA_PROJECTION = `
  _id, title, "slug": slug.current, icon, intro, physicalPresence,
  heroImage { asset->{ _ref, url }, alt },
  infoBokser[]{ _key, tittel, tekst, lenkeTekst, lenkeUrl, visTilOgMed },
  // Drop references that don't resolve (deleted, unpublished, or a draft
  // unreadable without a token in preview builds) before dereferencing;
  // content[]-> would yield null items and crash TemaHub.
  "content": content[defined(@->_id)]->{ ${TEMA_CONTENT_PROJECTION} }
`

// Alle temaer — til temakortene på /utstillingen
export async function getAllTemaer(): Promise<Tema[]> {
  return sanityClient.fetch(`
    *[_type == "tema" && isVisible != false] | order(coalesce(order, 9999) asc, title asc) {
      ${TEMA_PROJECTION}
    }
  `)
}

// Ett tema via slug — til Tema-hub-visningen på /utstillingen/[slug]
export async function getTemaBySlug(slug: string): Promise<Tema | null> {
  return sanityClient.fetch(`
    *[_type == "tema" && slug.current == $slug && isVisible != false][0] {
      ${TEMA_PROJECTION}
    }
  `, { slug })
}

// Statiske stier for temaer — kombineres med getUtstillingPaths() i
// /utstillingen/[slug].astro sin getStaticPaths()
export async function getTemaPaths() {
  const temaer = await sanityClient.fetch(`
    *[_type == "tema" && isVisible != false] { "slug": slug.current }
  `)
  return temaer
    .filter((t: { slug?: string }) => t.slug)
    .map((t: { slug: string }) => ({ params: { slug: t.slug } }))
}

// Kommende arrangementer
export async function getUpcomingEvents(limit = 3): Promise<Event[]> {
  return sanityClient.fetch(`
    *[_type == "event" && date >= now() && isVisible != false] | order(date asc) [0...$limit] {
      _id, title, "slug": slug.current,
      date, ageGroup, price, excerpt, featured,
      image { asset->{ _ref, url }, alt },
      bookingUrl
    }
  `, { limit })
}

// Alle arrangementer (kommende og tidligere) — til aktivitetssiden
export async function getAllEvents(): Promise<Event[]> {
  return sanityClient.fetch(`
    *[_type == "event" && isVisible != false] | order(date asc) {
      _id, title, "slug": slug.current,
      date, ageGroup, price, excerpt, featured,
      description[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      image { asset->{ _ref, url }, alt },
      bookingUrl, infoUrl
    }
  `)
}

// ── Spørringer: Artefakter ───────────────────────────────────────

// Alle artefakter sortert — til oversiktssiden
export async function getAllArtifacts(): Promise<Artifact[]> {
  return sanityClient.fetch(`
    *[_type == "artifact" && isVisible != false] | order(coalesce(order, 9999) asc, title asc) {
      _id, title, "slug": slug.current,
      description, year, yearNote, origin,
      category, material, dimensions, condition,
      featured, order, tags,
      mainImage { asset->{ _ref, url }, alt }
    }
  `)
}

// Én artefakt via slug — til detaljsiden
export async function getArtifactBySlug(slug: string): Promise<Artifact | null> {
  return sanityClient.fetch(`
    *[_type == "artifact" && slug.current == $slug && isVisible != false][0] {
      _id, title, "slug": slug.current,
      description, year, yearNote, origin,
      category, material, dimensions, condition,
      provenance[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      displayLocation,
      ownerType, lenderName, loanFrom, loanTo, loanReference,
      featured, order, tags, childText,
      notes[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      childContent[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      mainImage { asset->{ _ref, url }, alt },
      gallery[] { asset->{ _ref, url }, alt, caption }
    }
  `, { slug })
}

export interface MonthlyArtifactPick {
  _id:          string
  title:        string
  slug:         string
  description?: string
  category?:    string
  mainImage?:   { asset: { _ref: string; url: string }; alt?: string }
}

// «Månedens artefakt» — deterministisk plukk fra artefakter med bilde og
// beskrivelse (for tynt datagrunnlag ellers til en kortere syklus). Stabilt
// gjennom måneden, bytter ved månedsskifte via den daglige rebyggingen.
export async function getMonthlyArtifactPick(): Promise<MonthlyArtifactPick | null> {
  const items: MonthlyArtifactPick[] = await sanityClient.fetch(`
    *[_type == "artifact" && isVisible != false && defined(mainImage) && defined(description)]
      | order(slug.current asc) {
      _id, title, description, category,
      "slug": slug.current,
      mainImage { asset->{ _ref, url }, alt }
    }
  `)
  if (items.length === 0) return null
  return items[new Date().getMonth() % items.length]
}

// ── Typer: Bok ───────────────────────────────────────────────────
export interface BookAuthor {
  name:       string
  slug?:      string
  hasProfile: boolean
  role?:      string
}

export interface Book {
  _id:            string
  title:          string
  subtitle?:      string
  year?:          number
  yearNote?:      string
  language?:      string
  languageNote?:  string
  bookType?:      'norwegian' | 'international' | 'publicDomain'
  section?:       string
  availability?:  'inPrint' | 'freeDownload' | 'checkAvailability' | 'rare'
  externalUrl?:   string
  sourceLabel?:   string
  sourceReference?:    string
  sourceReferenceUrl?: string
  thumbnailUrl?:  string
  coverImage?:    string
  coverImageAlt?: string
  publisher?:     string
  isbn?:          string
  edition?:       string
  featured?:      boolean
  tags?:          string[]
  authors?:       BookAuthor[]
  description?:   any[]
}

// ── Spørringer: Bok ──────────────────────────────────────────────
export async function getAllBooks(): Promise<Book[]> {
  return sanityClient.fetch(`
    *[_type == "book" && isVisible != false] | order(year asc) {
      _id, title, subtitle, year, yearNote,
      language, languageNote, bookType, section,
      availability, externalUrl, sourceLabel,
      sourceReference, sourceReferenceUrl,
      thumbnailUrl,
      "coverImage": coverImage.asset->url,
      "coverImageAlt": coverImage.alt,
      publisher, edition, featured, tags,
      "authors": authors[] {
        role,
        "name": coalesce(personRef->name, nameText),
        "slug": personRef->slug.current,
        "hasProfile": defined(personRef)
      },
      description[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      }
    }
  `)
}

// Bøker knyttet til en /utstillingen-artikkel (legend), via forfatterens
// biografi-oppføring: legend.biographyRef -> biography <- book.authors[].personRef.
export async function getBooksByUtstillingSlug(slug: string): Promise<Book[]> {
  return sanityClient.fetch(`
    *[_type == "book" && isVisible != false
      && references(*[_type == "legend" && slug.current == $slug][0].biographyRef._ref)
    ] | order(year asc) {
      _id, title, year, yearNote, bookType,
      availability, externalUrl, thumbnailUrl,
      "coverImage": coverImage.asset->url,
      tags
    }
  `, { slug })
}



// ── Typer: Forside ───────────────────────────────────────────────
export interface HeroBanner {
  etikett?: string
  tekstLinje1: string
  tekstLinje2?: string
  knappLabel?: string
  href:        string
  bilde?:      { asset: { _ref: string; url: string }; hotspot?: any; alt?: string }
  videoUrl?:   string
}

export interface OppleveKort {
  icon?:        string
  bilde?:       { asset: { _ref: string; url: string }; hotspot?: any; alt?: string }
  label?:       string
  title:        string
  description:  string
  href:         string
  knappTekst?:  string
}

export interface Homepage {
  heroIdentitet?: {
    heading:    string
    sted:       string
    knappLabel: string
    knappHref:  string
  }
  heroBannere?: HeroBanner[]
  oppleveKort?: OppleveKort[]
  fremhevetInnhold: { elementer?: FeaturedItem[] }
  barnSeksjon: {
    heading: string
    ingress: string
  }
  medlemSeksjon: {
    heading:    string
    tekst:      any[]
    knappLabel: string
  }
  kursSeksjon?: {
    heading:    string
    ingress:    string
    knappLabel: string
    knappHref:  string
  }
}

// "Fremhevet innhold" is a polymorphic reference (legend / historiskeKlippNb /
// historicalClip) — same pattern as WhoKnewRelated / whoKnewRelatedHref() below.
export interface FeaturedLegendItem {
  _type:          'legend'
  _id:            string
  title:          string
  slug:           string
  tagline?:       string
  years?:         string
  physicalOrder?: number
  stationCount:   number
  mainImage?:     { asset: { _ref: string; url: string }; alt?: string }
}

export interface FeaturedClipItem {
  _type:          'historicalClip'
  _id:            string
  title:          string
  slug:           string
  year?:          number
  featuredImage?: { asset: { url: string }; alt?: string }
  thumbnailUrl?:  string
}

export type FeaturedItem =
  | FeaturedLegendItem
  | (HistoriskKlippNb & { _type: 'historiskeKlippNb' })
  | FeaturedClipItem

// Mirrors the NOT_UTSTILLING condition (a legend routes to /utstillingen
// when it has a physical placement and/or stations, otherwise to
// /tryllehistorie/fordypninger) — keep the two in sync if that rule changes.
export function featuredItemHref(item: FeaturedItem): string {
  if (item._type === 'legend') {
    return (item.physicalOrder || item.stationCount)
      ? `/utstillingen/${item.slug}`
      : `/tryllehistorie/fordypninger/${item.slug}`
  }
  if (item._type === 'historiskeKlippNb') return `/tryllehistorie/historiske-artikler#artikkel-${item.slug}`
  return `/tryllehistorie/historiske-opptak/${item.slug}`
}

export async function getHomepage(): Promise<Homepage | null> {
  return sanityClient.fetch(`
    *[_type == "homepage"][0] {
      heroIdentitet { heading, sted, knappLabel, knappHref },
      heroBannere[] {
        etikett, tekstLinje1, tekstLinje2, knappLabel, href,
        bilde { asset->{ _ref, url }, hotspot, alt },
        "videoUrl": video.asset->url
      },
      oppleveKort[] {
        icon, label, title, description, href, knappTekst,
        bilde { asset->{ _ref, url }, hotspot, alt }
      },
      fremhevetInnhold {
        elementer[]-> {
          _type,
          _type == "legend" => {
            _id, title, "slug": slug.current, tagline, years,
            physicalOrder, "stationCount": count(stations),
            mainImage { asset->{ _ref, url }, alt }
          },
          _type == "historiskeKlippNb" => { ${historiskKlippProjection} },
          _type == "historicalClip" => {
            _id, title, "slug": slug.current, year,
            featuredImage { asset->{ url }, alt }, thumbnailUrl
          }
        }
      },
      barnSeksjon { heading, ingress },
      medlemSeksjon {
        heading,
        tekst[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        },
        knappLabel
      },
      kursSeksjon { heading, ingress, knappLabel, knappHref }
    }
  `, { publicDomainCutoff: publicDomainCutoffIso() })
}

// ── Typer: Triks (Lær et triks) ───────────────────────────────────
export interface Trick {
  _id: string
  title: string
  slug: string
  difficulty: 'enkel' | 'middels'
  shortDescription: string
  materials?: string[]
  instructions?: any[]
  videoUrl?: string
  externalUrl?: string
  mainImage?: BiographyImage
  gallery?: BiographyImage[]
  links?: { label: string; url?: string }[]
  order?: number
  relatedLinks?: LegendRelatedLink[]
}

// ── Typer: Verdens mest… ──────────────────────────────────────────
export interface WorldRecordTrick {
  _id: string
  category: 'farligste' | 'eldste' | 'norske' | 'kopierte' | 'dyreste' | 'omdiskuterte'
  title: string
  teaserText: string
  fullStory: any[]
  relatedPerson?: { slug: string; name: string }
  sources?: string[]
  needsVerification?: boolean
  order?: number
}

// ── Typer: Konkurranseresultater ──────────────────────────────────
export interface CompetitionResult {
  _id: string
  personName: string
  personRef?: { slug: string; name: string }
  country: 'NO' | 'SE' | 'DK' | 'FI' | 'IS'
  competition: 'fism' | 'nordisk' | 'nordiskKongress' | 'nm' | 'annet'
  year: number
  location?: string
  category?: string
  placement: string
  source?: string
  // Set when the result belongs to a table (historicalSection); such results
  // are shown in that table's tab instead of the FISM/«Andre» tabs
  section?: string
}

// ── Typer: Barn & unge ───────────────────────────────────────────
export interface BarnPage {
  hero: {
    label: string; heading: string; headingEm: string; ingress: string
    cta1Label: string; cta1Href: string; cta2Label: string; cta2Href: string
  }
  aldersgrupper: { alder: string; ikon: string; tekst: string }[]
  aktiviteter:   { tittel: string; beskrivelse: string; ikon: string }[]
  skolebesok: {
    label: string; heading: string; tekst: any[]
    detaljer: string[]; knappLabel: string; knappHref: string
  }
  kursBanner: { visible?: boolean; heading: string; tekst: string; knappLabel: string; knappHref: string }
  laerEtTriksHero?: { label: string; heading: string; ingress: string }
}

// ── Typer: Om oss ────────────────────────────────────────────────
export interface StyreMedlem {
  navn: string
  rolle: string
  kortTekst?: string
  lenke?: string
  bilde?: { asset: { _ref: string; url: string }; alt?: string; hotspot?: any; crop?: any }
  // Null when no biography is linked, or the linked one is hidden.
  biografi?: {
    slug: string
    mainImage?: { asset: { _ref: string; url: string }; alt?: string; hotspot?: any; crop?: any }
  } | null
}

export interface OmOssPage {
  hero: { label: string; heading: string; headingEm: string; ingress: string }
  omMuseet: { historieHeading: string; historieTekst: any[]; formalHeading: string; formalTekst: any[] }
  faktaboks: { stiftet: string; organisasjonsform: string; tilknytning: string; adresse: string; orgnr: string }
  styret: {
    heading: string; ingress: string
    medlemmer: StyreMedlem[]
  }
  medlemskap: {
    heading: string; ingress: string; motivasjonsTekst: any[]
    nivaaer: { type: string; pris: string; anbefalt: boolean; fordeler: string[]; knappLabel: string; knappUrl: string }[]
    vippsInfo: string
  }
  presse: {
    label: string; heading: string; tekst: any[]; knappLabel: string; knappHref: string
    nedlastinger: { emoji: string; tittel: string; beskrivelse: string }[]
    nedlastingsNotat: string
  }
  partnere: { heading: string; liste: { navn: string; beskrivelse: string; url?: string }[] }
  frivillig?: {
    label: string; heading: string; tekst: any[]; knappLabel: string; knappHref: string
  }
}

export async function getBarnPage(): Promise<BarnPage | null> {
  return sanityClient.fetch(`
    *[_type == "barnPage"][0] {
      hero { label, heading, headingEm, ingress, cta1Label, cta1Href, cta2Label, cta2Href },
      aldersgrupper[] { alder, ikon, tekst },
      aktiviteter[] { tittel, beskrivelse, ikon },
      skolebesok {
        label, heading,
        tekst[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        },
        detaljer, knappLabel, knappHref
      },
      kursBanner { visible, heading, tekst, knappLabel, knappHref },
      laerEtTriksHero { label, heading, ingress }
    }
  `)
}

// ── Spørringer: Triks (Lær et triks) ──────────────────────────────

// Alle aktive triks, sortert — til /barn/laer-et-triks
export async function getAllTricks(): Promise<Trick[]> {
  return sanityClient.fetch(`
    *[_type == "trick" && isVisible != false] | order(coalesce(order, 9999) asc, title asc) {
      _id, title, "slug": slug.current,
      difficulty, shortDescription, materials, instructions,
      videoUrl, externalUrl, order,
      mainImage { asset->{ _ref, url }, alt, caption }
    }
  `)
}

// Ett triks via slug — til /barn/laer-et-triks/[slug]
export async function getTrickBySlug(slug: string): Promise<Trick | null> {
  return sanityClient.fetch(`
    *[_type == "trick" && slug.current == $slug && isVisible != false][0] {
      _id, title, "slug": slug.current,
      difficulty, shortDescription, materials, instructions,
      videoUrl, externalUrl, order,
      mainImage { asset->{ _ref, url }, alt, caption },
      gallery[] { asset->{ _ref, url }, alt, caption },
      links[] { label, url },
      relatedLinks[] { label, path }
    }
  `, { slug })
}

// Slugs for getStaticPaths() på /barn/laer-et-triks/[slug]
export async function getTrickPaths() {
  const tricks = await sanityClient.fetch(`
    *[_type == "trick" && isVisible != false] { "slug": slug.current }
  `)
  return tricks
    .filter((t: { slug?: string }) => t.slug)
    .map((t: { slug: string }) => ({ params: { slug: t.slug } }))
}

// ── Typer: ComicStory (interaktive historier, /barn/historier) ─────

export interface ComicImage {
  asset:    { _ref: string; url: string }
  alt?:     string
  caption?: string
  hotspot?: { x: number; y: number }
}

export interface ComicHotspot {
  x:     number
  y:     number
  label: string
  fact:  PortableTextBlock[]
}

export interface ComicDialogueLine {
  speaker: string
  text:    PortableTextBlock[]
}

export interface ComicScene {
  _key:      string
  year?:     string
  chapter:   string
  image:     ComicImage
  caption?:  string
  narration: PortableTextBlock[]
  dialogue?: ComicDialogueLine[]
  hotspots?: ComicHotspot[]
  factBox?:  { title?: string; body?: PortableTextBlock[] }
  extraImages?: ComicImage[]
}

export interface ComicStory {
  _id:          string
  title:        string
  slug:         string
  subtitle?:    string
  intro?:       PortableTextBlock[]
  creditsNote?: PortableTextBlock[]
  scenes:       ComicScene[]
  relatedLinks?: LegendRelatedLink[]
}

const COMIC_SCENE_PROJECTION = `
  _key, year, chapter, caption, narration,
  image { asset->{ _ref, url }, alt, hotspot },
  dialogue[] { speaker, text },
  hotspots[] { x, y, label, fact },
  factBox { title, body },
  extraImages[] { asset->{ _ref, url }, alt, caption, hotspot }
`

// Alle historier — til oversiktssiden /barn/historier
export async function getAllComicStories(): Promise<ComicStory[]> {
  return sanityClient.fetch(`
    *[_type == "comicStory" && isVisible != false] | order(title asc) {
      _id, title, "slug": slug.current, subtitle, intro,
      "scenes": scenes[0...1] { ${COMIC_SCENE_PROJECTION} }
    }
  `)
}

// Én historie via slug — til /barn/historier/[slug]
export async function getComicStoryBySlug(slug: string): Promise<ComicStory | null> {
  return sanityClient.fetch(`
    *[_type == "comicStory" && slug.current == $slug && isVisible != false][0] {
      _id, title, "slug": slug.current, subtitle, intro, creditsNote,
      scenes[] { ${COMIC_SCENE_PROJECTION} },
      relatedLinks[] { label, path }
    }
  `, { slug })
}

// Slugs for getStaticPaths() på /barn/historier/[slug]
export async function getComicStoryPaths() {
  const stories = await sanityClient.fetch(`
    *[_type == "comicStory" && isVisible != false] { "slug": slug.current }
  `)
  return stories
    .filter((s: { slug?: string }) => s.slug)
    .map((s: { slug: string }) => ({ params: { slug: s.slug } }))
}

// ── Typer og spørring: Gode råd (delt boks på triks-sidene) ────────
export interface GodeRadConfig {
  barnHeading:   string
  barnRad:       string[]
  voksneHeading: string
  voksneRad:     string[]
}

export async function getGodeRadConfig(): Promise<GodeRadConfig> {
  const d = await sanityClient.fetch(`
    *[_type == "godeRadConfig"][0] {
      barnHeading, barnRad, voksneHeading, voksneRad
    }
  `)
  return {
    barnHeading: d?.barnHeading ?? 'Til deg som øver',
    barnRad: d?.barnRad ?? [
      'Øv mange ganger foran et speil, eller for en voksen du stoler på, før du viser trikset til andre.',
      'Ta deg god tid — ingen ser at et triks tar litt forberedelse.',
      'Snakk gjerne mens du gjør trikset. Det gjør det morsommere, og får publikum til å se dit du vil.',
      'Ikke vis samme triks to ganger på rad til de samme personene — da er det lettere å gjennomskue.',
      'Avslør aldri hemmeligheten selv. La heller de som ser på få lure litt!',
      'Det er helt normalt å feile mange ganger under øving — selv de beste tryllekunstnerne øvde utrolig mye før de fikk det til.',
    ],
    voksneHeading: d?.voksneHeading ?? 'Til voksne',
    voksneRad: d?.voksneRad ?? [
      'La barnet øve i sitt eget tempo. Press for å «få det til» tar bort gleden.',
      'Noen triks bruker saks eller andre skarpe eller små gjenstander — hjelp til, og følg med underveis.',
      'Vær et godt publikum: la deg overraske, still spørsmål, og ikke avslør hvordan trikset funker selv om du skjønner det.',
      'Å lære et triks er en fin måte å øve seg på å snakke foran andre og bygge selvtillit. Ros gjerne innsatsen, ikke bare resultatet.',
    ],
  }
}

// ── Spørringer: Verdens mest… ──────────────────────────────────────

// Alle synlige oppføringer, gruppert etter kategori på siden selv
export async function getAllWorldRecordTricks(): Promise<WorldRecordTrick[]> {
  return sanityClient.fetch(`
    *[_type == "worldRecordTrick" && isVisible != false] | order(category asc, coalesce(order, 9999) asc) {
      _id, category, title, teaserText,
      fullStory[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      "relatedPerson": relatedPerson-> { "slug": slug.current, name },
      sources, needsVerification, order
    }
  `)
}

// ── Spørringer: Konkurranseresultater ─────────────────────────────

// Alle resultater, nyeste år først — til Konkurransehistorie-siden
export async function getAllCompetitionResults(): Promise<CompetitionResult[]> {
  return sanityClient.fetch(`
    *[_type == "competitionResult" && isVisible != false] | order(year desc) {
      _id, personName,
      "personRef": personRef-> { "slug": slug.current, name },
      country, competition, year, location, category, placement, source,
      "section": section._ref
    }
  `)
}

export async function getOmOssPage(): Promise<OmOssPage | null> {
  return sanityClient.fetch(`
    *[_type == "omOssPage"][0] {
      hero { label, heading, headingEm, ingress },
      omMuseet {
        historieHeading,
        historieTekst[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        },
        formalHeading,
        formalTekst[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        }
      },
      faktaboks { stiftet, organisasjonsform, tilknytning, adresse, orgnr },
      styret {
        heading, ingress,
        medlemmer[] {
          navn, rolle, kortTekst, lenke,
          bilde { asset->{ _ref, url }, alt, hotspot, crop },
          "biografi": select(biografiRef->isVisible != false => biografiRef->{
            "slug": slug.current,
            mainImage { asset->{ _ref, url }, alt, hotspot, crop }
          })
        }
      },
      medlemskap {
        heading, ingress,
        motivasjonsTekst[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        },
        nivaaer[] { type, pris, anbefalt, fordeler, knappLabel, knappUrl },
        vippsInfo
      },
      presse {
        label, heading,
        tekst[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        },
        knappLabel, knappHref, nedlastinger[] { emoji, tittel, beskrivelse }, nedlastingsNotat
      },
      partnere { heading, liste[] { navn, beskrivelse, url } },
      frivillig {
        label, heading,
        tekst[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        },
        knappLabel, knappHref
      }
    }
  `)
}

// ── Typer og spørring: Tryllebutikken ───────────────────────────────
export interface TryllebutikkenKategori {
  emoji?:     string
  tittel:     string
  ingress?:   string
  layout:     'liste' | 'grid'
  produkter:  string[]
}

export interface TryllebutikkenPage {
  hero:       { label: string; heading: string; ingress: string }
  kategorier: TryllebutikkenKategori[]
}

export async function getTryllebutikkenPage(): Promise<TryllebutikkenPage> {
  const d = await sanityClient.fetch(`
    *[_type == "tryllebutikkenPage"][0] {
      hero { label, heading, ingress },
      kategorier[] { emoji, tittel, ingress, layout, produkter }
    }
  `)
  return {
    hero: {
      label:   d?.hero?.label   ?? 'Utstillingen',
      heading: d?.hero?.heading ?? 'Tryllebutikken',
      ingress: d?.hero?.ingress ?? 'Etter besøket kan du ta med deg litt magi hjem. I vår lille butikk finner du trylletriks, rekvisita og bøker — noe for alle nivåer.',
    },
    kategorier: d?.kategorier ?? [
      {
        emoji: '🪄', tittel: 'Trylleposer', layout: 'liste',
        ingress: 'Perfekt for nybegynnere — hver pose inneholder et triks med forklaring og manual på norsk.',
        produkter: ['Pengemaskinen', 'Pengeslukeren', 'Fantommynten', 'Myntforsvinning', 'Spiralen'],
      },
      {
        emoji: '🎩', tittel: 'Triks og rekvisita', layout: 'grid',
        produkter: [
          'Mentalboksen', 'Tauringene', 'Repillusjonen', 'Fargetauene', 'Flygende fyrstikk',
          'Ringspillet', 'Begerspillet', 'Flygende mynter', 'Kulebegeret', 'Kortesken de Luxe',
          'Terningtrikset', 'Fargeskiftende tørkler', 'The secret box', 'Tryllekortstokk',
        ],
      },
      {
        emoji: '📚', tittel: 'Bøker', layout: 'liste',
        produkter: [
          'Mystikk som underholdning', 'I livets manesje — boken om Arnardo',
          'Egelo: Lærebok i humor', 'Kortkunster', 'Tryllekunster',
        ],
      },
    ],
  }
}

// ── Typer: Besøk oss ─────────────────────────────────────────────
export interface BesokPage {
  hero: { label: string; heading: string; ingress: string }
  hurtiginfo: { inngangTekst: string; forestillingerTekst: string }
  apningstider: {
    rader: { dag: string; tid?: string; aapen: boolean }[]
    merknad: string
  }
  priser: {
    rader: { kategori: string; pris: string; gratis: boolean }[]
    merknad: string
  }
  medlemskapSeksjon: { label: string; heading: string; tekst: any[] }
  forestillingerSeksjon: { heading: string; tekst: any[] }
  sporsmalSeksjon: { tekst: string }
  transport: { badge: string; farge: 'rod' | 'blaa'; tekst: string }[]
  familieSeksjon: {
    heading:    string
    tekst:      string
    knappLabel: string
    knappHref:  string
  }
}

export async function getBesokPage(): Promise<BesokPage> {
  const d = await sanityClient.fetch(`
    *[_type == "besokPage"][0] {
      hero { label, heading, ingress },
      hurtiginfo { inngangTekst, forestillingerTekst },
      apningstider { rader[] { dag, tid, aapen }, merknad },
      priser { rader[] { kategori, pris, gratis }, merknad },
      medlemskapSeksjon {
        label, heading,
        tekst[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        }
      },
      forestillingerSeksjon {
        heading,
        tekst[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        }
      },
      familieSeksjon { heading, tekst, knappLabel, knappHref },
      sporsmalSeksjon { tekst },
      transport[] { badge, farge, tekst }
    }
  `)
  return {
    hero: {
      label:   d?.hero?.label   ?? 'Planlegg besøket',
      heading: d?.hero?.heading ?? 'Besøk oss',
      ingress: d?.hero?.ingress ?? 'Vi holder til på Årvoll gård i Oslo — et av byens mest sjarmerende kultursteder. Kom og opplev magi på nært hold.',
    },
    hurtiginfo: {
      inngangTekst:        d?.hurtiginfo?.inngangTekst        ?? 'Gratis inngang for alle',
      forestillingerTekst: d?.hurtiginfo?.forestillingerTekst ?? '3 pr. halvår',
    },
    apningstider: {
      rader: d?.apningstider?.rader ?? [
        { dag: 'Søndag',          tid: '12:00 – 15:00', aapen: true  },
        { dag: 'Mandag – Lørdag', tid: '',               aapen: false },
      ],
      merknad: d?.apningstider?.merknad ?? 'Vi er også åpne ved spesielle arrangementer og etter avtale for grupper og skoler.',
    },
    priser: {
      rader: d?.priser?.rader ?? [
        { kategori: 'Barn (under 16 år)', pris: 'Gratis',       gratis: true  },
        { kategori: 'Voksne',             pris: 'Gratis',       gratis: true  },
        { kategori: 'Familie',            pris: 'Gratis',       gratis: true  },
        { kategori: 'Grupper (10+)',      pris: 'Etter avtale', gratis: false },
      ],
      merknad: d?.priser?.merknad ?? 'Trylleforestillinger kan ha egne priser.',
    },
    medlemskapSeksjon: {
      label:   d?.medlemskapSeksjon?.label   ?? 'Støtt museet',
      heading: d?.medlemskapSeksjon?.heading ?? 'Bli medlem!',
      tekst:   d?.medlemskapSeksjon?.tekst?.length ? d.medlemskapSeksjon.tekst : [ptParagraph('Som medlem støtter du Tryllemuseet og bidrar til å holde magien levende for kommende generasjoner. Medlemskapet er enkelt å tegne.', 'medlemskap-fallback')],
    },
    forestillingerSeksjon: {
      heading: d?.forestillingerSeksjon?.heading ?? 'Trylleforestillinger',
      tekst:   d?.forestillingerSeksjon?.tekst?.length ? d.forestillingerSeksjon.tekst : [ptParagraph('Vi arrangerer tre trylleforestillinger hvert halvår — for familier, barn og alle som elsker magi. Forestillingene holdes på Årvoll gård og er åpne for alle.', 'forestillinger-fallback')],
    },
    familieSeksjon: {
      heading:    d?.familieSeksjon?.heading    ?? 'Kommer du med barn?',
      tekst:      d?.familieSeksjon?.tekst      ?? 'Se hva dere kan prøve, utforske og gjøre på museet.',
      knappLabel: d?.familieSeksjon?.knappLabel ?? 'Se barnesiden →',
      knappHref:  d?.familieSeksjon?.knappHref  ?? '/barn',
    },
    sporsmalSeksjon: {
      tekst: d?.sporsmalSeksjon?.tekst ?? 'Lurer du på noe om besøket, vil booke for en gruppe eller skole, eller ønsker mer informasjon?',
    },
    transport: d?.transport ?? [
      { badge: 'T', farge: 'rod',  tekst: 'T-bane linje 2 eller 3 til Grorud eller Furuset' },
      { badge: 'B', farge: 'blaa', tekst: 'Buss 31 eller 68 — stopp Årvoll' },
    ],
  }
}

// ── Typer: Tryllekurs ────────────────────────────────────────────
export interface KursPage {
  hero:       { label: string; heading: string; ingress: string }
  omKurset:   { heading: string; tekst: any[] }
  detaljer:   string[]
  pris:       { belop: string; label: string }
  fondsBadge?: string
  sitat:      { tekst: string; kilde: string }
  pamelding:  { knappLabel: string; knappHref: string }
}

export async function getKursPage(): Promise<KursPage> {
  const d = await sanityClient.fetch(`
    *[_type == "kursPage"][0] {
      hero { label, heading, ingress },
      omKurset {
        heading,
        tekst[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        }
      },
      detaljer,
      pris { belop, label },
      fondsBadge,
      sitat { tekst, kilde },
      pamelding { knappLabel, knappHref }
    }
  `)
  return {
    hero: {
      label:   d?.hero?.label   ?? 'Hva skjer',
      heading: d?.hero?.heading ?? 'Tryllekurs for barn',
      ingress: d?.hero?.ingress ?? 'Du lærer triks som er enkle å utføre, men som virker meget imponerende. Kursene går over tre ettermiddager annenhver uke.',
    },
    omKurset: {
      heading: d?.omKurset?.heading ?? 'Om kurset',
      tekst:   d?.omKurset?.tekst?.length ? d.omKurset.tekst : [ptParagraph('Du lærer triks som er enkle å utføre, men som virker meget imponerende. Kursene går over tre ettermiddager annenhver uke.', 'omkurset-fallback')],
    },
    detaljer: d?.detaljer ?? [
      'Aldersgrupper: 6–8 år (kl. 17) · 9–12 år (kl. 18.30) · 13+ år (kl. 20)',
      'Kun 14 plasser per kurs — «først til mølla»',
      'Inkluderer kursmateriell og tryllerekvisitter',
    ],
    pris: {
      belop: d?.pris?.belop ?? '50,-',
      label: d?.pris?.label ?? 'pr kurs',
    },
    fondsBadge: d?.fondsBadge ?? 'Støttet av Sparebankstiftelsen DNB',
    sitat: {
      tekst: d?.sitat?.tekst ?? '«Vil bare takke for et utrolig gøyalt tryllekurs — han koste seg!»',
      kilde: d?.sitat?.kilde ?? 'Mor til kursdeltaker, 8 år · Februar 2026',
    },
    pamelding: {
      knappLabel: d?.pamelding?.knappLabel ?? 'Se kommende kurs',
      knappHref:  d?.pamelding?.knappHref  ?? 'https://kurs.tryllemuseet.no',
    },
  }
}

// ── Typer: Kontakt ───────────────────────────────────────────────
export interface KontaktPage {
  hero:      { label: string; heading: string; ingress: string }
  skjemaUrl: string
  faq:       { sporsmal: string; svar: any[] }[]
}

export async function getKontaktPage(): Promise<KontaktPage> {
  const d = await sanityClient.fetch(`
    *[_type == "kontaktPage"][0] {
      hero { label, heading, ingress },
      skjemaUrl,
      faq[] {
        sporsmal,
        svar[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        }
      }
    }
  `)
  return {
    hero: {
      label:   d?.hero?.label   ?? 'Tryllemuseet',
      heading: d?.hero?.heading ?? 'Kontakt oss',
      ingress: d?.hero?.ingress ?? 'Vi svarer på e-post så snart vi kan. Send gjerne spørsmål eller booking-forespørsel.',
    },
    skjemaUrl: d?.skjemaUrl ?? 'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=ntTGX9tmLEuCq9W0nbG7xw-QkId2PUtCgZXNTCF6McdUNjhIWjhENjhaWTA2U1ZCTjBKRjZIUjdSMy4u&embed=true',
    faq: d?.faq ?? [
      { sporsmal: 'Kan vi booke besøk for en skole eller gruppe?',   svar: [ptParagraph('Ja! Vi tar imot grupper og skoleklasser etter avtale. Send oss en melding med antall deltakere og ønsket dato.', 'faq1')] },
      { sporsmal: 'Er museet tilgjengelig for rullestol?',           svar: [ptParagraph('Ta kontakt med oss på forhånd, så sørger vi for at besøket blir best mulig.', 'faq2')] },
      { sporsmal: 'Holdes det bursdagsarrangementer?',               svar: [ptParagraph('Ta kontakt med oss for å høre om mulighetene — vi finner gjerne en magisk løsning!', 'faq3')] },
      { sporsmal: 'Kan vi kjøpe tryllerekvisitter?',                 svar: [ptParagraph('Vi har et lite utvalg i museumsbutikken. Større utvalg finner du hos spesialforretninger som Egelos Crazy Shop.', 'faq4')] },
    ],
  }
}

// ── Typer: Tryllehistorie ─────────────────────────────────────────
export interface TryllehistorieSeksjon {
  href:   string
  emoji:  string
  title:  string
  sub:    string
  desc:   string
  badge:  string
  soon:   boolean
}

export interface TryllehistorieSeksjonMedTekst {
  heading: string
  body:    PortableTextBlock[]
}

export interface TryllehistoriePage {
  hero:               { label: string; heading: string; ingress: string }
  historieIntro:      string
  historieSeksjoner:  TryllehistorieSeksjonMedTekst[]
  seksjoner:          TryllehistorieSeksjon[]
  tidslinjeHeading:   string
  tidslinje:          { aar: string; hendelse: string; siste: boolean }[]
}

// Enkel Portable Text-blokk med ett avsnitt — brukt til å bygge hardkodede
// fallback-verdier for rike tekstfelt (både her og i sidenes egne
// fallback-objekter, f.eks. om-oss.astro/besok.astro/kurs.astro) uten å
// måtte skrive ut hele blokkstrukturen for hånd hvert sted.
export function ptParagraph(text: string, key: string): PortableTextBlock {
  return {
    _type: 'block',
    _key: key,
    style: 'normal',
    markDefs: [],
    children: [{ _type: 'span', _key: `${key}-s`, text, marks: [] }],
  } as PortableTextBlock
}

export async function getTryllehistoriePage(): Promise<TryllehistoriePage> {
  const [d, counts] = await Promise.all([
    sanityClient.fetch(`
    *[_type == "tryllehistoriePage"][0] {
      hero { label, heading, ingress },
      historieIntro,
      historieSeksjoner[] { heading, body },
      seksjoner[] { href, emoji, title, sub, desc, badge, soon },
      tidslinjeHeading,
      tidslinje[] { aar, hendelse, siste }
    }
  `),
    sanityClient.fetch(`{
      "biografier": count(*[_type == "biography" && isVisible != false]),
      "legender":   count(*[_type == "legend" && isVisible != false]),
      "gotTalent":  count(*[_type == "tvAppearance" && show in $shows && isVisible != false]),
      "foolUs":     count(*[_type == "tvAppearance" && show == "fool-us" && isVisible != false]),
      "opptak":     count(*[_type == "historicalClip" && isVisible != false]),
      "artikler":   count(*[_type == "historiskeKlippNb" && isVisible != false && publishedAt <= now()]),
      "magikere":   count(*[_type == "legend" && isVisible != false && defined(physicalOrder)]),
      "hvemSkulleTrodd": count(*[_type == "whoKnew" && isVisible != false]),
      "historier":  count(*[_type == "story" && isVisible != false && publishedAt <= now()])
    }`, { shows: GOT_TALENT_SHOWS }),
  ])

  // Archive-card badges are counted at build time so they never go stale.
  // Cards whose href isn't listed here keep their editor-entered badge.
  const autoBadge: Record<string, string> = {
    '/tryllehistorie/magiens-hvem-er-hvem': `${counts.biografier} biografier`,
    '/tryllehistorie/fordypninger':         `${counts.legender} artikler`,
    '/tryllehistorie/got-talent':           `${counts.gotTalent} opptredener`,
    '/tryllehistorie/fool-us':              `${counts.foolUs} opptredener`,
    '/tryllehistorie/historiske-opptak':    `${counts.opptak} opptak`,
    '/tryllehistorie/historiske-artikler':  `${counts.artikler} artikler`,
    '/utstillingen':                        `${counts.magikere} utstillingsfelt`,
    '/tryllehistorie/hvem-skulle-trodd':    `${counts.hvemSkulleTrodd} oppføringer`,
    '/tryllehistorie/historier':            `${counts.historier} historier`,
  }
  const withAutoBadges = (seksjoner: TryllehistorieSeksjon[]) =>
    seksjoner.map(s => {
      if (s.soon) return s
      const auto = autoBadge[s.href?.replace(/\/+$/, '') ?? '']
      return auto ? { ...s, badge: auto } : s
    })

  return {
    hero: {
      label:   d?.hero?.label   ?? 'Tryllemuseet',
      heading: d?.hero?.heading ?? 'Tryllehistorie',
      ingress: d?.hero?.ingress ?? 'Fra begerspillet i Egypt for 4000 år siden til gullalderens store scenemagikere og norske tryllekunstnere i dag — magiens lange historie.',
    },
    historieIntro: d?.historieIntro ?? 'Tryllekunst er kanskje verdens eldste form for underholdning: kunsten å få andre mennesker til å undres. Fortellingen strekker seg fra faraoenes hoff til dagens talentshow — og hele veien er det den samme gnisten som driver den.',
    historieSeksjoner: d?.historieSeksjoner ?? [
      {
        heading: 'De første undrene',
        body: [ptParagraph('Lenge før det fantes teatre og TV, samlet folk seg rundt gjøglere som fikk små kuler til å forsvinne under begre. Begerspillet — verdens eldste kjente trylletriks — ble avbildet i Egypt for rundt fire tusen år siden, og en gammel nedtegnelse forteller om magikeren Dedi, som skal ha opptrådt for selveste farao Khufu. Trangen til å bli forundret er med andre ord like gammel som sivilisasjonen selv.', 'hs1')],
      },
      {
        heading: 'Gjøglere i farlige tider',
        body: [ptParagraph('I middelalderens Europa levde tryllekunsten på markedsplassene, blant gjøglere og omreisende artister. Men kunsten kunne være livsfarlig: Den som var for flink med hendene, risikerte å bli anklaget for trolldom. Da engelskmannen Reginald Scot i 1584 ga ut «The Discoverie of Witchcraft», var det nettopp for å vise at taskenspillernes triks var fingerferdighet — ikke djevelskap. Boken ble samtidig den første trykte forklaringen på hvordan triksene gjøres.', 'hs2')],
      },
      {
        heading: 'Fra markedsbod til teatersal',
        body: [ptParagraph('Utover 1700- og 1800-tallet flyttet magien innendørs. Den franske urmakeren Jean-Eugène Robert-Houdin åpnet sitt eget teater i Paris i 1845 og kledde tryllekunsten i kjole og hvitt: eleganse, mekaniske underverker og vitenskapens språk i stedet for gjøglerens kappe. Den moderne scenetryllingen var født — og en ung amerikaner valgte senere kunstnernavnet Houdini til ære for ham.', 'hs3')],
      },
      {
        heading: 'Gullalderen',
        body: [ptParagraph('Tiårene fra midten av 1800-tallet til rundt 1930 kalles gjerne magiens gullalder. Herrmann, Kellar, Thurston og Houdini fylte de største scenene i verden, reiste på turné med tonnevis av illusjoner og kjempet om publikums gunst med praktfulle litografiske plakater. Også i Norge lot man seg fortrylle — en ung Henrik Ibsen holdt sine egne trylleforestillinger hjemme i Skien, og verdensstjernene fant veien til norske scener.', 'hs4')],
      },
      {
        heading: 'Nedgang — og nytt liv',
        body: [ptParagraph('Så kom filmen, radioen og etter hvert fjernsynet, og de store illusjonsshowene mistet publikum. Men magien døde ikke — den tilpasset seg. Tryllekunstnerne samlet seg i foreninger som Magiske Cirkel Norge, stiftet i Oslo i 1928, kunsten fant nye hjem i TV-studioer og klubblokaler, og på 1990-tallet førte gatemagien trolldommen helt ut på fortauet igjen — tett på publikum, akkurat som ved markedsbodene tusen år tidligere.', 'hs5')],
      },
      {
        heading: 'Historien fortsetter',
        body: [ptParagraph('I dag lever tryllekunsten i beste velgående — på teaterscener og i talentshow, i bursdagsselskaper og på skjermen. Og på Årvoll gård i Oslo tar Tryllemuseet vare på hele denne fortellingen: gjenstandene, plakatene, bøkene og menneskene som har viet livet til det umulige. Resten av historien finner du i arkivene nedenfor.', 'hs6')],
      },
    ],
    seksjoner: withAutoBadges(d?.seksjoner ?? [
      { href: '/tryllehistorie/magiens-hvem-er-hvem',        emoji: '📖', title: 'Magiens Hvem er Hvem',               sub: 'Norske tryllekunstnere',      desc: 'Biografier over norske tryllekunstnere fra Terje Nordheims standardverk. Søk på navn, kunstnernavn og spesialitet.',                                                                    badge: 'Biografier',  soon: false },
      { href: '/utstillingen',                                emoji: '🎩', title: 'Gullalderen 1845–1930',              sub: 'Internasjonal tryllehistorie', desc: 'Robert-Houdin, Herrmann, Kellar, Thurston og Houdini — magikerne som forandret verden og skapte scenetryllingens gylne epoke.',                                                          badge: '7 utstillingsfelt', soon: false },
      { href: '/tryllehistorie/hvem-skulle-trodd',            emoji: '🎭', title: 'Hvem skulle trodd?',                 sub: 'Kjente ansikter, hemmelig magi',        desc: 'Visste du at Henrik Ibsen tryllet? Fra vitenskap til sport og kultur — kjente personligheter med et hemmelig forhold til magien.',                                                          badge: 'Artikler',         soon: false },
      { href: '/tryllehistorie/historier',                    emoji: '✨', title: 'Små historier fra tryllekunsten',    sub: 'Ukens historie',              desc: 'Korte fortellinger fra magiens historie — én liten historie i uken, fra åndeskap og gullaldermagikere til norske kuriositeter.',                                                            badge: 'Historier',       soon: false },
      { href: '/tryllehistorie/begerspillet',                 emoji: '🏺', title: 'Begerspillet',                       sub: 'Magiens opprinnelse',         desc: 'Verdens eldste kjente trylletriks — avbildet i Egypt for over 4000 år siden. Historien om magiens aller første triks.',                                                                     badge: 'Kommer snart',    soon: true  },
      { href: '/tryllehistorie/fordypninger',                 emoji: '⭐', title: 'Fordypninger',                       sub: 'Portretter og dypdykk',       desc: 'Egelo, Jan Crosby, Arnardo og andre — norske og internasjonale tryllekunstnere som har satt spor. Dyptgående portretter.',                                                                    badge: '8 artikler',      soon: false },
      { href: '/tryllehistorie/got-talent',                   emoji: '🏆', title: 'Got Talent',                         sub: 'Nordisk TV-magi',             desc: 'Norske, svenske, danske og finske tryllekunstnere i Norske Talenter, Talang, Danmark har Talent og Talent Suomi.',                                                                          badge: '35 opptredener',  soon: false },
      { href: '/tryllehistorie/fool-us',                      emoji: '🎯', title: 'Penn & Teller: Fool Us',             sub: 'Nordisk TV-magi',             desc: 'Nordiske magikere som har møtt Penn & Teller i den prestisjetunge fagduellen fra Las Vegas. 7 klarte å lure dem.',                                                                            badge: 'Opptredener',  soon: false },
    ]),
    tidslinjeHeading: d?.tidslinjeHeading ?? '4000 år med magi',
    tidslinje: d?.tidslinje ?? [
      { aar: 'ca. 2500 f.Kr.', hendelse: 'Magikeren Dedi skal ha opptrådt for farao Khufu — historiens eldste navngitte tryllekunstner',    siste: false },
      { aar: 'ca. 2000 f.Kr.', hendelse: 'Begerspillet avbildes i Egypt — verdens eldste kjente trylletriks',                               siste: false },
      { aar: '1584',           hendelse: 'Reginald Scots «The Discoverie of Witchcraft» — den første trykte boken som forklarer trylletriks', siste: false },
      { aar: '1600-tallet',    hendelse: 'Ordet «hokus pokus» dukker opp i England — en gjøglers liksom-latin, laget for å høres magisk ut', siste: false },
      { aar: '1770',           hendelse: 'Kempelens «sjakktyrker» forbløffer Europa — og spiller mot både Napoleon og Benjamin Franklin',    siste: false },
      { aar: 'ca. 1840',       hendelse: 'Unge Henrik Ibsen holder trylleforestillinger for naboene hjemme i Skien',                         siste: false },
      { aar: '1845',           hendelse: 'Robert-Houdin åpner sitt teater i Paris — den moderne scenetryllingens fødsel',                    siste: false },
      { aar: '1848',           hendelse: 'Fox-søstrene lar «åndene» banke i bordet — den moderne spiritismen fødes i USA',                   siste: false },
      { aar: '1856',           hendelse: 'Robert-Houdin stopper et opprør i Algerie — med tryllekunst',                                      siste: false },
      { aar: '1865',           hendelse: '«Sfinksen» vises i London — speilillusjonenes store gjennombrudd',                                 siste: false },
      { aar: '1896',           hendelse: 'Adelaide Herrmann overtar showet etter sin manns død — blir «The Queen of Magic»',                  siste: false },
      { aar: '1896',           hendelse: 'Méliès lar en dame forsvinne på film — trylleriet flytter inn i det nye mediet',                   siste: false },
      { aar: '1908',           hendelse: 'Kellar overrekker tittelen til Thurston — gullalderens store kroningsseremoni',                    siste: false },
      { aar: '1926',           hendelse: 'Houdini dør på Halloween — gullalderens slutt',                                                    siste: false },
      { aar: '1928',           hendelse: 'Magiske Cirkel Norge stiftes i Oslo 21. oktober — opprinnelig som Magisk Cirkel Oslo',             siste: false },
      { aar: '1947',           hendelse: 'Den Magiske Ring stiftes i Oslo — ti unge tryllekunstnere rundt et rundt bord',                    siste: false },
      { aar: '1997',           hendelse: 'David Blaines «Street Magic» — vendepunktet for gatemagien på TV',                                 siste: false },
      { aar: 'I dag',          hendelse: 'Tryllemuseet på Årvoll holder historien levende',                                                  siste: true  },
    ],
  }
}

// ── Typer: Aktiviteter (Hva skjer) ────────────────────────────────
export interface AktiviteterSeksjon {
  href:  string
  emoji: string
  title: string
  sub:   string
  desc:  string
  badge: string
  soon:  boolean
}

export interface AktiviteterPage {
  hero:      { label: string; heading: string; ingress: string }
  seksjoner: AktiviteterSeksjon[]
}

export async function getAktiviteterPage(): Promise<AktiviteterPage> {
  const d = await sanityClient.fetch(`
    *[_type == "aktiviteterPage"][0] {
      hero { label, heading, ingress },
      seksjoner[] { href, emoji, title, sub, desc, badge, soon }
    }
  `)
  return {
    hero: {
      label:   d?.hero?.label   ?? 'Tryllemuseet',
      heading: d?.hero?.heading ?? 'Hva skjer',
      ingress: d?.hero?.ingress ?? 'Kurs, forestillinger og andre magiske opplevelser for barn og voksne – på Tryllemuseet og i tryllemiljøet.',
    },
    seksjoner: d?.seksjoner ?? [
      { href: '/aktiviteter/kurs',           emoji: '🎓', title: 'Tryllekurs',             sub: 'For barn',        desc: 'Lær triks som er enkle å utføre, men som virker meget imponerende — kurs over tre ettermiddager annenhver uke.', badge: 'Kurs',    soon: false },
      { href: '/aktiviteter/tryllekunstnere', emoji: '🎩', title: 'Bestill tryllekunstner', sub: 'Til arrangement', desc: 'Book en tryllekunstner fra Magiske Cirkel Norges tryllekatalog til ditt neste arrangement eller selskap.',        badge: 'Booking', soon: false },
    ],
  }
}

// ── Typer: Ressurser ─────────────────────────────────────────────
export interface RessursKort {
  emoji:       string
  title:       string
  beskrivelse: string
  href:        string
  soon:        boolean
}

export interface RessurserPage {
  hero:      { label: string; heading: string; ingress: string }
  ressurser: RessursKort[]
}

export async function getRessurserPage(): Promise<RessurserPage> {
  const d = await sanityClient.fetch(`
    *[_type == "ressurserPage"][0] {
      hero { label, heading, ingress },
      ressurser[] { emoji, title, beskrivelse, href, soon }
    }
  `)
  return {
    hero: {
      label:   d?.hero?.label   ?? 'Tryllemuseet',
      heading: d?.hero?.heading ?? 'Ressurser',
      ingress: d?.hero?.ingress ?? 'Tryllekatalog, bibliotek, kunstnerregister og mer.',
    },
    ressurser: d?.ressurser ?? [
      { emoji: '📚', title: 'Bibliotek',                  beskrivelse: 'Norske tryllebøker og faglitteratur om illusjonismens kunst.',                                           href: '/ressurser/bibliotek',                                  soon: false },
      { emoji: '🪄', title: 'Hvem er hvem',               beskrivelse: 'Biografiregister over norske og nordiske tryllekunstnere.',                                              href: '/tryllehistorie/magiens-hvem-er-hvem',                  soon: false },
      { emoji: '📺', title: 'Nordiske magikere på TV',    beskrivelse: 'Oversikt over nordiske tryllekunstnere i Got Talent og Penn & Teller: Fool Us.',                        href: '/tryllehistorie/nordisk-tv-magi',                       soon: false },
      { emoji: '🎩', title: 'Tryllekatalogen ↗',          beskrivelse: 'Magiske Cirkel Norges katalog over norske tryllekunstnere.',                                            href: 'https://www.magiskecirkel.no/tryllekatalogen',           soon: false },
      { emoji: '🎭', title: 'Tryllekunstnere',            beskrivelse: 'Register over tryllekunstnere tilknyttet museet og MCN.',                                               href: '',                                                       soon: true  },
      { emoji: '✨', title: 'Magiske øyeblikk',           beskrivelse: 'Høydepunkter og øyeblikk fra museets liv og arrangementer.',                                            href: '',                                                       soon: true  },
      { emoji: '📰', title: 'Historiske avisartikler',    beskrivelse: 'Gamle avisartikler om norsk tryllekunst fra Nasjonalbibliotekets arkiv.',                              href: '/tryllehistorie/historiske-artikler',                    soon: false },
    ],
  }
}


// ── Typer: Utstillingen (side) ────────────────────────────────────
export interface UtstillingPage {
  hero: { eraLabel: string; heading: string; ingress: string }
  kommerSnartSeksjon: { label: string; heading: string }
  seksjoner: { icon: string; label: string; title: string; description: string; slug: string; ready: boolean; showAsComingSoon: boolean }[]
}

export async function getUtstillingPage(): Promise<UtstillingPage> {
  const d = await sanityClient.fetch(`
    *[_type == "utstillingPage"][0] {
      hero { eraLabel, heading, ingress },
      kommerSnartSeksjon { label, heading },
      seksjoner[] { icon, label, title, description, slug, ready, showAsComingSoon }
    }
  `)
  return {
    hero: {
      eraLabel: d?.hero?.eraLabel ?? '1845 – 1930',
      heading:  d?.hero?.heading  ?? 'Utstillingen',
      ingress:  d?.hero?.ingress  ?? 'Tryllekunsten har en rik og fascinerende historie. Her møter du magikerne som formet verden — fra teatersalene i Paris til de store scenene i Amerika. Utforsk gullalderen, norske legender, og museets unike samling.',
    },
    kommerSnartSeksjon: {
      label:   d?.kommerSnartSeksjon?.label   ?? 'Mer å utforske',
      heading: d?.kommerSnartSeksjon?.heading ?? 'I utstillingen',
    },
    seksjoner: d?.seksjoner ?? [
      { icon: '🔮',   label: 'Fast utstilling',      title: 'Tryllekunstens gullalder', description: 'Robert-Houdin, Herrmann, Kellar, Thurston og Houdini — veggpanelene i Gullalder-salen.', slug: 'gullalderen',        ready: true,  showAsComingSoon: false },
      { icon: '⭐',   label: 'Portretter',          title: 'Fordypninger',       description: 'Fra Arnardo til Finn Jon — tryllekunstnerne som satte spor.',                                slug: 'fordypninger',       ready: false, showAsComingSoon: false },
      { icon: '🎩',   label: 'Samlingen',           title: 'Artefakter',         description: 'Sjeldne rekvisitter, historiske gjenstander og mysterier fra museets samling.',              slug: 'artefakter',         ready: true,  showAsComingSoon: false },
      { icon: '♣',    label: 'Organisasjonene',     title: 'Trylleforeningene',  description: 'Magiske Cirkel Norge og Den magiske ring — fellesskapet bak kunsten.',                      slug: 'trylleforeningene',  ready: true,  showAsComingSoon: false },
      { icon: '🛍',   label: 'Butikken',             title: 'Tryllebutikken',     description: 'Bøker, rekvisitter og kuriositeter for den nysgjerrige.',                                   slug: 'tryllebutikken',     ready: true,  showAsComingSoon: false },
    ],
  }
}

// ── Typer: SiteConfig ────────────────────────────────────────────
export interface SiteConfig {
  siteName:          string
  siteTagline:       string
  email:             string
  phone?:            string
  address:           string
  addressShort:      string
  mapUrl:            string
  mapEmbedUrl?:      string
  openingHoursShort: string
  openingHoursNote:  string
  membershipUrl:     string
  vippsNumber:       string
  donationUrl?:      string
  donationLabel:     string
  donationText:      PortableTextBlock[]
  facebook:          string
  instagram:         string
  youtube?:          string
  seoDescription:    string
  laerEtTriksActive: boolean
  trylleeffekterActive: boolean
  // Konkurransehistorie/Foreningshistorie launched (see historicalSection)
  historietabellerActive: boolean
}

// Kun e-post og adresse — til personvernsiden
export async function getSiteContactInfo(): Promise<{ email?: string; address?: string } | null> {
  return sanityClient.fetch(`*[_type == "siteConfig"][0] { email, address }`)
}

export async function getSiteConfig(): Promise<SiteConfig> {
  const config = await sanityClient.fetch(`
    *[_type == "siteConfig"][0] {
      siteName, siteTagline, email, phone,
      address, addressShort, mapUrl, mapEmbedUrl,
      openingHoursShort, openingHoursNote,
      membershipUrl, vippsNumber, donationUrl, donationLabel,
      donationText[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      facebook, instagram, youtube,
      seoDescription, laerEtTriksActive, trylleeffekterActive, historietabellerActive
    }
  `)
  const base = config ?? {
    siteName:          'Tryllemuseet',
    siteTagline:       'Norges minste, merkeligste og mest magiske museum',
    email:             'post@tryllemuseet.no',
    address:           'Årvoll gård, Årvollveien 35\n0590 Oslo',
    addressShort:      'Årvoll gård, Oslo',
    mapUrl:            'https://maps.google.com/?q=Årvollveien+35,+0590+Oslo',
    openingHoursShort: 'Søndager 12–15',
    openingHoursNote:  'og etter avtale',
    membershipUrl:     'https://blimedlem.tryllemuseet.no',
    vippsNumber:       '95626',
    facebook:          'https://www.facebook.com/tryllemuseet',
    instagram:         'https://www.instagram.com/tryllemuseet',
    seoDescription:    'Norges minste, merkeligste og mest magiske museum. Besøk oss på Årvoll gård i Oslo — søndager 12–15. Gratis inngang.',
    laerEtTriksActive: false,
    trylleeffekterActive: false,
    historietabellerActive: false,
  }
  // donationLabel/donationText er nye felter (2026-08) — dekk eksisterende
  // siteConfig-dokumenter som ennå ikke har fylt dem inn i Studio.
  return {
    ...base,
    donationLabel: config?.donationLabel ?? 'Gi en gave →',
    donationText:  config?.donationText?.length ? config.donationText : [ptParagraph('Museet drives i stor grad av frivillige. En gave bidrar til å bevare samlingen, utvikle utstillingene og holde museet gratis og tilgjengelig for alle.', 'donation-fallback')],
    laerEtTriksActive: config?.laerEtTriksActive === true,
    trylleeffekterActive: config?.trylleeffekterActive === true,
    historietabellerActive: config?.historietabellerActive === true,
  }
}

// ── Typer: SiteNavigation (header/mobilmeny/footer) ──────────────
export interface NavSubArea {
  label:        string
  link:         string
  isVisible:    boolean
  featureFlag?: 'none' | 'quiz' | 'game' | 'tryllegarden' | 'historietabeller' | 'historietabellerAv'
}

export interface NavMainArea {
  label:      string
  link:       string
  matchPaths: string[]
  column:     'left' | 'right'
  isVisible:  boolean
  subAreas:   NavSubArea[]
}

export interface SiteNavigation {
  mainAreas: NavMainArea[]
}

// Speiler den tidligere hardkodede menyen i BaseLayout.astro (før 2026-07-19).
// Brukes helt til «siteNavigation»-dokumentet er sådd i Sanity — se
// scripts/seed-site-navigation.mjs — og som sikkerhetsnett dataset != null men tomt.
const DEFAULT_MAIN_AREAS: NavMainArea[] = [
  { label: 'Besøk oss', link: '/besok', matchPaths: ['/besok'], column: 'left', isVisible: true, subAreas: [] },
  {
    label: 'Utstillingen', link: '/utstillingen', matchPaths: ['/utstillingen'], column: 'left', isVisible: true,
    subAreas: [
      { label: 'Oversikt',           link: '/utstillingen',                    isVisible: true },
      { label: 'Artefakter',         link: '/utstillingen/artefakter',         isVisible: true },
      { label: 'Trylleforeningene',  link: '/utstillingen/trylleforeningene',  isVisible: true },
      { label: 'Tryllebutikken',     link: '/utstillingen/tryllebutikken',     isVisible: true },
    ],
  },
  {
    label: 'Hva skjer', link: '/aktiviteter',
    matchPaths: ['/aktiviteter', '/arrangementer', '/barn', '/tryllequiz', '/det-trettende-kabinett'],
    column: 'left', isVisible: true,
    subAreas: [
      { label: 'Oversikt',                 link: '/aktiviteter',                    isVisible: true },
      { label: 'Barn & unge',              link: '/barn',                           isVisible: true },
      { label: 'Tryllekurs',               link: '/aktiviteter/kurs',               isVisible: true },
      { label: 'Tryllequiz',               link: '/tryllequiz',                     isVisible: true, featureFlag: 'quiz' },
      { label: 'Det trettende kabinett',   link: '/det-trettende-kabinett',          isVisible: true, featureFlag: 'game' },
      { label: 'Bestill tryllekunstner',   link: '/aktiviteter/tryllekunstnere',     isVisible: true },
    ],
  },
  {
    label: 'Arkivet', link: '/tryllehistorie',
    matchPaths: ['/tryllehistorie', '/ressurser'],
    column: 'right', isVisible: true,
    subAreas: [
      { label: 'Hvem er hvem',          link: '/tryllehistorie/magiens-hvem-er-hvem', isVisible: true },
      { label: 'Fordypninger',          link: '/tryllehistorie/fordypninger',         isVisible: true },
      { label: 'Hvem skulle trodd?',    link: '/tryllehistorie/hvem-skulle-trodd',    isVisible: true },
      { label: 'Historiske artikler',   link: '/tryllehistorie/historiske-artikler',  isVisible: true },
      { label: 'Historiske opptak',     link: '/tryllehistorie/historiske-opptak',    isVisible: true },
      { label: 'Got Talent',            link: '/tryllehistorie/got-talent',           isVisible: true },
      { label: 'Penn & Teller: Fool Us', link: '/tryllehistorie/fool-us',             isVisible: true },
      { label: 'Verdens mest…',         link: '/tryllehistorie/verdens-mest',         isVisible: true },
      { label: 'Norden i FISM',         link: '/tryllehistorie/norden-i-fism',        isVisible: true, featureFlag: 'historietabellerAv' },
      { label: 'Konkurransehistorie',   link: '/tryllehistorie/konkurransehistorie',  isVisible: true, featureFlag: 'historietabeller' },
      { label: 'Foreningshistorie',     link: '/tryllehistorie/foreningshistorie',    isVisible: true, featureFlag: 'historietabeller' },
      { label: 'Bibliotek',             link: '/ressurser/bibliotek',                 isVisible: true },
      { label: 'Ressurser',             link: '/ressurser',                           isVisible: true },
    ],
  },
  {
    label: 'Om oss', link: '/om-oss', matchPaths: ['/om-oss'], column: 'right', isVisible: true,
    subAreas: [
      { label: 'Om museet', link: '/om-oss',           isVisible: true },
      { label: 'I media',   link: '/om-oss/i-media',   isVisible: true },
    ],
  },
]

export async function getSiteNavigation(): Promise<SiteNavigation> {
  const d = await sanityClient.fetch(`
    *[_type == "siteNavigation"][0] {
      mainAreas[] {
        label, link, matchPaths, column,
        "isVisible": isVisible != false,
        subAreas[] { label, link, "isVisible": isVisible != false, featureFlag }
      }
    }
  `)
  return {
    mainAreas: d?.mainAreas ?? DEFAULT_MAIN_AREAS,
  }
}

export interface UncoveredSubArea {
  label: string
  link:  string
}

// Hub-sider skal ikke være avhengige av at dropdown-menyen er eneste vei inn
// i et underområde (se tryllemuseet_sanity_hubs_automatisk_levende_innhold.md
// § 5–6). Denne henter siteNavigation (samme sannhetskilde som selve menyen)
// og returnerer underområdene til `mainAreaLink` som IKKE allerede er dekket
// av `coveredHrefs` — typisk lenkene en side allerede viser eksplisitte kort
// for. Bruk denne som et sikkerhetsnett etter en håndkuratert kortliste, ikke
// som erstatning for den: den fyller hull, den fjerner ikke redaktørens eget
// utvalg. Funksjonsbryttede underområder (quiz/spill) utelates helt her — vi
// vet ikke uten en ekstra spørring om de er aktive, og et låst kort er verre
// enn intet kort.
export async function getUncoveredSubAreas(mainAreaLink: string, coveredHrefs: string[]): Promise<UncoveredSubArea[]> {
  const nav = await getSiteNavigation()
  const area = nav.mainAreas.find(a => a.link === mainAreaLink)
  if (!area) return []
  const covered = new Set(coveredHrefs)
  return area.subAreas
    .filter(s => s.isVisible !== false && (!s.featureFlag || s.featureFlag === 'none') && !covered.has(s.link))
    .map(s => ({ label: s.label, link: s.link }))
}

// ── Legg til på slutten av src/lib/sanity.ts ────────────────────

// ── Typer: TV-opptreden ──────────────────────────────────────────
export interface TvAppearance {
  _id:           string
  slug:          string
  show:          string
  year:          number
  season?:       number
  episode?:      number
  episodeTitle?: string
  result:        string
  description?:  any[]
  videoUrl?:     string
  featuredImage?: { asset: { _ref: string; url: string }; alt?: string; caption?: string }
  magician: {
    _id:         string
    name:        string
    slug:        string
    artistName?: string
    nationality?: string
    years?:      string
    shortBio?:   string
    tags?:       string[]
    mainImage?:  { asset: { _ref: string; url: string }; alt?: string }
    links?:      { label: string; type?: string; url?: string; internalSlug?: string }[]
  }
}

// ── Hjelpefunksjoner ─────────────────────────────────────────────

export interface ShowMeta {
  label:    string
  category: 'got_talent' | 'fool_us' | 'other'
  country:  string
}

/** Utleder kategori og programland fra show-slug — ingen redundante felt i skjemaet. */
export const showMeta: Record<string, ShowMeta> = {
  'norske-talenter':    { label: 'Norske Talenter',        category: 'got_talent', country: 'Norsk'      },
  'talang':             { label: 'Talang',                  category: 'got_talent', country: 'Svensk'     },
  'fool-us':            { label: 'Penn & Teller: Fool Us',  category: 'fool_us',    country: 'Amerikansk' },
  'danmark-har-talent': { label: 'Danmark har Talent',      category: 'got_talent', country: 'Dansk'      },
  'talent-suomi':       { label: 'Talent Suomi',            category: 'got_talent', country: 'Finsk'      },
  'bgt':                { label: "Britain's Got Talent",    category: 'got_talent', country: 'Britisk'    },
  'das-supertalent':    { label: 'Das Supertalent',         category: 'got_talent', country: 'Tysk'       },
  'annet':              { label: 'Annet',                   category: 'other',      country: ''           },
}

/** Bakoverkompatibel snarvei — brukes der bare etiketten trengs. */
export const showLabels: Record<string, string> = Object.fromEntries(
  Object.entries(showMeta).map(([k, v]) => [k, v.label])
)

export const resultLabels: Record<string, string> = {
  'fooled':         '✅ Fooled Us',
  'winner':         '🥇 Vinner',
  'second':         '🥈 2. plass',
  'third':          '🥉 3. plass',
  'finalist':       '🏅 Finalist',
  'golden-buzzer':  '⭐ Gullknapp',
  'semifinalist':   '🎯 Semifinalist',
  'not_fooled':     '✖️ Not Fooled',
  'participant':    '📋 Deltaker',
}

// ── Spørringer: TV-opptreden ─────────────────────────────────────

/** Show-slugs som regnes som Got Talent-formater. */
export const GOT_TALENT_SHOWS = [
  'norske-talenter', 'talang', 'danmark-har-talent',
  'talent-suomi', 'bgt', 'das-supertalent',
]

// Fool Us-opptredener — til /tryllehistorie/fool-us
export async function getFoolUsAppearances(): Promise<TvAppearance[]> {
  return sanityClient.fetch(`
    *[_type == "tvAppearance" && show == "fool-us" && isVisible != false] | order(year desc, season asc, episode asc) {
      _id,
      "slug": slug.current,
      year, season, episode, episodeTitle,
      result,
      featuredImage { asset->{ url }, alt },
      videoUrl,
      magician-> {
        _id, name, "slug": slug.current,
        artistName, nationality,
        mainImage { asset->{ url }, alt }
      }
    }
  `)
}

// Got Talent-opptredener — til /tryllehistorie/got-talent
export async function getGotTalentAppearances(): Promise<TvAppearance[]> {
  return sanityClient.fetch(`
    *[_type == "tvAppearance" && show in $shows && isVisible != false] | order(year desc, show asc) {
      _id,
      "slug": slug.current,
      show, year, season, episode, episodeTitle,
      result,
      featuredImage { asset->{ url }, alt },
      videoUrl,
      magician-> {
        _id, name, "slug": slug.current,
        artistName, nationality,
        mainImage { asset->{ url }, alt }
      }
    }
  `, { shows: GOT_TALENT_SHOWS })
}

// Én Fool Us-opptreden via slug — til detaljsiden
export async function getFoolUsAppearanceBySlug(slug: string): Promise<TvAppearance | null> {
  return sanityClient.fetch(`
    *[_type == "tvAppearance" && show == "fool-us" && slug.current == $slug && isVisible != false][0] {
      _id, "slug": slug.current,
      show, year, season, episode, episodeTitle,
      result,
      description[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      videoUrl,
      featuredImage { asset->{ url }, alt, caption },
      magician-> {
        _id, name, "slug": slug.current,
        artistName, nationality, years, shortBio, tags,
        mainImage { asset->{ url }, alt },
        links[] { label, type, url, "internalSlug": internalRef->slug.current }
      }
    }
  `, { slug })
}

// Én Got Talent-opptreden via slug — til detaljsiden
export async function getGotTalentAppearanceBySlug(slug: string): Promise<TvAppearance | null> {
  return sanityClient.fetch(`
    *[_type == "tvAppearance" && show in $shows && slug.current == $slug && isVisible != false][0] {
      _id, "slug": slug.current,
      show, year, season, episode, episodeTitle,
      result,
      description[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      videoUrl,
      featuredImage { asset->{ url }, alt, caption },
      magician-> {
        _id, name, "slug": slug.current,
        artistName, nationality, years, shortBio, tags,
        mainImage { asset->{ url }, alt },
        links[] { label, type, url, "internalSlug": internalRef->slug.current }
      }
    }
  `, { slug, shows: GOT_TALENT_SHOWS })
}

// Andre opptredener av samme magiker — sidekolonnen på detaljsidene
export async function getOtherTvAppearances(slug: string, magicianId: string): Promise<{ slug: string; show: string; year?: number; result?: string }[]> {
  return sanityClient.fetch(`
    *[_type == "tvAppearance" && slug.current != $slug && magician._ref == $magicianId && isVisible != false] | order(year asc) {
      "slug": slug.current, show, year, result
    }
  `, { slug, magicianId })
}

// Statiske stier for fool-us/[slug].astro
export async function getFoolUsPaths() {
  const slugs = await sanityClient.fetch(`
    *[_type == "tvAppearance" && show == "fool-us" && isVisible != false] { "slug": slug.current }
  `)
  return slugs
    .filter((s: { slug?: string }) => s.slug)
    .map((s: { slug: string }) => ({ params: { slug: s.slug } }))
}

// Statiske stier for got-talent/[slug].astro
export async function getGotTalentPaths() {
  const slugs = await sanityClient.fetch(`
    *[_type == "tvAppearance" && show in $shows && isVisible != false] { "slug": slug.current }
  `, { shows: GOT_TALENT_SHOWS })
  return slugs
    .filter((s: { slug?: string }) => s.slug)
    .map((s: { slug: string }) => ({ params: { slug: s.slug } }))
}

// Slug + show for alle opptredener — til redirect-ruten nordisk-tv-magi/[slug]
export async function getTvAppearanceSlugsWithShow(): Promise<{ slug: string; show: string }[]> {
  return sanityClient.fetch(`
    *[_type == "tvAppearance" && isVisible != false] {
      "slug": slug.current,
      show
    }
  `)
}

// ── PortableText → HTML ──────────────────────────────────────────
import { toHTML } from '@portabletext/to-html'
import type { PortableTextBlock } from '@portabletext/types'

/**
 * Converts Sanity PortableText (any[]) to an HTML string.
 * Usage:  const html = portableTextToHtml(doc.fullBio)
 * In .astro: <div set:html={html} />
 *
 * Handles: paragraphs, headings (h2–h4), bold, italic,
 * underline, links, bullet lists, numbered lists, blockquotes.
 */
export function portableTextToHtml(
  blocks: PortableTextBlock[] | undefined | null,
  // Content from the private "lukket" dataset passes privateUrlFor, so inline
  // image URLs point at the right dataset.
  imageUrlFor: typeof urlFor = urlFor,
): string {
  if (!blocks?.length) return ''
  return toHTML(blocks, {
    components: {
      types: {
        image: ({ value }: { value?: { asset?: { _ref: string; url?: string }; alt?: string; caption?: string } }) => {
          if (!value?.asset) return ''
          const src = imageUrlFor(value).width(720).format('webp').url()
          const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
          const caption = value.caption ? `<figcaption>${esc(value.caption)}</figcaption>` : ''
          return `<figure class="pt-image"><img src="${src}" alt="${esc(value.alt ?? '')}" loading="lazy" decoding="async" />${caption}</figure>`
        },
      },
      marks: {
        // External links open in a new tab; anything else (relative/internal) navigates normally.
        link: ({ children, value }) => {
          const href = value?.href ?? '#'
          return /^https?:\/\//i.test(href)
            ? `<a href="${href}" target="_blank" rel="noopener noreferrer">${children}</a>`
            : `<a href="${href}">${children}</a>`
        },
        internalLink: ({ children, value }) => {
          const slug = value?.reference?.slug ?? ''
          return slug
            ? `<a href="/tryllehistorie/magiens-hvem-er-hvem/${slug}">${children}</a>`
            : `<span>${children}</span>`
        },
      },
    },
  })
}

/**
 * Slå sammen Portable Text-blokker til ren tekst (ingen HTML/markup) —
 * til bruk der teksten skal leses opp (Web Speech API) i stedet for vises.
 */
export function portableTextToPlainText(blocks: PortableTextBlock[] | undefined | null): string {
  if (!blocks?.length) return ''
  return blocks
    .filter((b): b is PortableTextBlock & { children: { text?: string }[] } => b._type === 'block')
    .map(b => b.children?.map(c => c.text ?? '').join('') ?? '')
    .filter(Boolean)
    .join(' ')
}

// ── Typer: Biography ─────────────────────────────────────────────

export interface BiographyVideo {
  title:        string
  url:          string
  type?:        'tv' | 'intervju' | 'opptreden' | 'annet'
  year?:        number
}

export interface BiographyLink {
  label:         string
  type?:         string
  url?:          string
  internalSlug?: string
}

export interface BiographyImage {
  asset:    { _ref: string; url: string }
  alt?:     string
  caption?: string
}

// Dato som støtter både eksakt dag og "bare årstall" — se schemaTypes/partialDate.ts
export interface PartialDate {
  year:    number
  month?:  number
  day?:    number
  circa?:  boolean
}

export interface BiographySource {
  _id:      string
  title:    string
  type?:    string
  author?:  string
  year?:    number
  url?:     string
  bookRef?: { title: string; slug?: string }
}

// Arkivopptak koblet til denne personen via historicalClip.magician — hentes med
// et omvendt oppslag, ikke et eget referansefelt (se schemaTypes/biography.ts, VIDEOER).
export interface BiographyArchiveClip {
  _id:      string
  title:    string
  slug:     string
  year?:    number
  show?:    string
  broadcaster?: string
}

export interface BiographyDirectoryLegend {
  _id:            string
  title:          string
  slug:           string
  excerpt?:       string
  physicalOrder?: number
  stationCount:   number
  mainImage?:     { asset: { _ref: string; url: string }; alt?: string }
  words?:         number | null
}

export interface Biography {
  _id:         string
  name:        string
  slug:        string
  artistName?: string
  aliases?:    string[]
  nationality?: string
  birthDate?:  PartialDate
  birthPlace?: string
  deathDate?:  PartialDate
  years?:      string
  featured?:   boolean
  tags?:       string[]
  mainImage?:  BiographyImage
  gallery?:    BiographyImage[]
  shortBio?:   string
  fullBio?:    any[]
  videos?:     BiographyVideo[]
  links?:      BiographyLink[]
  legendRef?:    { slug: string }
  // Directory only (getBiographyDirectory): word count of fullBio and the
  // linked, visible legend with just enough data to decide on reading mode.
  fullBioWords?: number | null
  legend?:       BiographyDirectoryLegend | null
  archiveClips?: BiographyArchiveClip[]
  sources?:      BiographySource[]
  lastVerified?: string
  needsUpdate?:  boolean
}

// Formaterer en PartialDate til "1961", "25.12.1961" eller "ca. 1961"
function formatPartialDate(d?: PartialDate): string {
  if (!d?.year) return ''
  const datePart = d.day && d.month
    ? `${String(d.day).padStart(2, '0')}.${String(d.month).padStart(2, '0')}.${d.year}`
    : String(d.year)
  return (d.circa ? 'ca. ' : '') + datePart
}

// Levetid som visningsstreng, f.eks. "1912–1995" eller "f. 1961".
// Faller tilbake til den frie years-strengen der birthDate ikke er fylt ut.
export function formatLifespan(birthDate?: PartialDate, deathDate?: PartialDate, yearsFallback?: string): string {
  if (!birthDate?.year) return yearsFallback ?? ''
  const birth = formatPartialDate(birthDate)
  return deathDate?.year ? `${birth}–${formatPartialDate(deathDate)}` : `f. ${birth}`
}

// Alder ved død, eller alder i dag hvis personen er i live. Bruker 1. jan / 1. i
// måneden der dag/måned ikke er kjent — samme antakelse som tidligere calcAge().
export function calcBioAge(birthDate?: PartialDate, deathDate?: PartialDate): number | null {
  if (!birthDate?.year) return null
  const now = new Date()
  const endYear  = deathDate?.year  ?? now.getFullYear()
  const endMonth = deathDate?.month ?? (now.getMonth() + 1)
  const endDay   = deathDate?.day   ?? now.getDate()
  const birthMonth = birthDate.month ?? 1
  const birthDay   = birthDate.day   ?? 1
  let age = endYear - birthDate.year
  if (endMonth < birthMonth || (endMonth === birthMonth && endDay < birthDay)) age--
  return age
}

// Full visningsstreng inkl. alder, f.eks. "1912–1995 (83 år)" eller "f. 1961 (64 år)".
// Faller tilbake til years-strengen uten alder der birthDate mangler.
export function formatBioAge(birthDate?: PartialDate, deathDate?: PartialDate, yearsFallback?: string): string {
  if (!birthDate?.year) return yearsFallback ?? ''
  const age = calcBioAge(birthDate, deathDate)
  const lifespan = formatLifespan(birthDate, deathDate)
  return age !== null ? `${lifespan} (${age} år)` : lifespan
}

// ── Typer: SourceRef (sourceItem-objekt, ev. med kobling til kilderegisteret) ──

export interface SourceRef {
  label?:  string
  url?:    string
  sourceRef?: {
    title:   string
    author?: string
    type?:   string
    year?:   number
    url?:    string
  }
}

// ── Typer: Legend ────────────────────────────────────────────────

export interface Legend {
  _id:          string
  title:        string
  slug:         string
  excerpt?:     string
  biographyRef?: {
    _id:          string
    name:         string
    slug:         string
    artistName?:  string
    nationality?: string
    birthDate?:   PartialDate
    deathDate?:   PartialDate
    years?:       string
    mainImage?:   BiographyImage
  }
  mainImage?:   BiographyImage
  gallery?:     BiographyImage[]
  content?:     any[]
  videos?:      BiographyVideo[]
  tags?:        string[]
  sources?:     SourceRef[]
  // Utstillingen-felt — se schemaTypes/legend.ts. Kun satt på dokumenter som
  // også har physicalOrder og/eller stasjoner (filtrert bort fra getAllLegends
  // / getLegendBySlug / getLegendPaths under, som er for /tryllehistorie).
  tagline?:       string
  years?:         string
  physicalOrder?: number
  stationCount?:  number
  childText?:     string
  childActivity?: string
  wallText?:      any[]
  detailIntro?:   string
  sections?:      { heading: string; body: any[] }[]
  stations?:      LegendStation[]
  relatedLinks?:  LegendRelatedLink[]
}

export interface LegendStation {
  title:           string
  order?:          number
  year?:           string
  image?:          { asset: { _ref: string; url: string }; alt?: string }
  textKids?:       string
  textAdults?:     any[]
  activityPrompt?: string
}

// ── Spørringer: Biography ────────────────────────────────────────

// Én biografi via slug — til profilsiden
export async function getBiographyBySlug(slug: string): Promise<Biography | null> {
  return sanityClient.fetch(`
    *[_type == "biography" && slug.current == $slug && isVisible != false][0] {
      _id, name, "slug": slug.current,
      artistName, aliases, nationality,
      birthDate { year, month, day, circa }, birthPlace,
      deathDate { year, month, day, circa }, years,
      featured, tags,
      mainImage { asset->{ _ref, url }, alt, caption },
      gallery[] { asset->{ _ref, url }, alt, caption },
      shortBio,
      fullBio[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      videos[] { title, url, type, year },
      links[] {
        label, type, url,
        "internalSlug": internalRef->slug.current
      },
      "legendRef": *[_type == "legend" && biographyRef._ref == ^._id && isVisible != false][0] { "slug": slug.current },
      "archiveClips": *[_type == "historicalClip" && references(^._id) && isVisible != false] | order(year asc) {
        _id, title, "slug": slug.current, year, show, broadcaster
      },
      sources[]-> { _id, title, type, author, year, url, "bookRef": bookRef->{ title, "slug": slug.current } },
      lastVerified, needsUpdate
    }
  `, { slug })
}

// Statiske stier for biography [slug].astro
export async function getBiographyPaths() {
  const bios = await sanityClient.fetch(`
    *[_type == "biography" && isVisible != false] { "slug": slug.current }
  `)
  return bios
    .filter((b: { slug?: string }) => b.slug)
    .map((b: { slug: string }) => ({ params: { slug: b.slug } }))
}

// Kompakt katalogvisning — til /tryllehistorie/magiens-hvem-er-hvem
export async function getBiographyDirectory(): Promise<Biography[]> {
  return sanityClient.fetch(`
    *[_type == "biography" && isVisible != false] | order(name asc) {
      _id,
      name,
      artistName,
      aliases,
      birthDate { year, circa },
      deathDate { year, circa },
      years,
      nationality,
      shortBio,
      tags,
      needsUpdate,
      featured,
      birthPlace,
      "slug": slug.current,
      mainImage { asset->{ _ref, url }, alt },
      "fullBioWords": length(string::split(pt::text(fullBio), " ")),
      "legend": *[_type == "legend" && biographyRef._ref == ^._id && isVisible != false][0] {
        _id, title, "slug": slug.current, excerpt, physicalOrder,
        "stationCount": count(stations),
        mainImage { asset->{ _ref, url }, alt },
        "words": length(string::split(pt::text(content), " "))
      }
    }
  `)
}

// ── Hvem er hvem: display names ────────────────────────────────────
// Most biographies have an empty `artistName`; the stage name is written in
// parentheses at the end of `name`, e.g. "Bråten, Tore Herman (Tore Torell)".

type BioNames = Pick<Biography, 'name' | 'artistName'>

// Only a parenthesis at the END of `name` is a stage name. A parenthesis in the
// middle is part of the real name, e.g. "Nordenstam, (Carl Rudolf) Bernadotte"
// or "Gogstad (Åsum), Nancy Renate" (a maiden name) — those must not become
// stage names.
const TRAILING_PAREN_RE = /\(([^()]*)\)\s*\.?\s*$/

/**
 * Stage name: `artistName` if set, otherwise the text inside the LAST
 * parentheses of `name` when they close the name (trimmed of «», and a
 * trailing "." or " -"), else null.
 *   getStageName({ name: 'Bråten, Tore Herman (Tore Torell)' })       // 'Tore Torell'
 *   getStageName({ name: 'Westlund, Oscar. («2 Calostro»)' })         // '2 Calostro'
 *   getStageName({ name: 'Aune, Tormod (Lurifax -)' })                // 'Lurifax'
 *   getStageName({ name: 'Nordenstam, Carl', artistName: 'Prof. N' }) // 'Prof. N'
 *   getStageName({ name: 'Nordenstam, (Carl Rudolf) Bernadotte' })    // null
 */
export function getStageName(bio: BioNames): string | null {
  const own = bio.artistName?.trim()
  if (own) return own
  const m = bio.name.match(TRAILING_PAREN_RE)
  if (!m) return null
  const cleaned = m[1]
    .replace(/[«»]/g, '')
    .trim()
    .replace(/(\s+-|\.)$/, '')
    .trim()
  return cleaned || null
}

/** True when the stage name had to be read out of `name` (artistName empty). */
export function usesParenthesisStageName(bio: BioNames): boolean {
  return !bio.artistName?.trim() && TRAILING_PAREN_RE.test(bio.name) && getStageName(bio) !== null
}

/**
 * `name` without the trailing stage-name parenthesis, for the alphabetical list.
 *   getListName({ name: 'Bråten, Tore Herman (Tore Torell)' })       // 'Bråten, Tore Herman'
 *   getListName({ name: 'Hurwitz (Isak Axel) Zakken (Ben Hur)' })    // 'Hurwitz (Isak Axel) Zakken'
 *   getListName({ name: 'Nordenstam, (Carl Rudolf) Bernadotte' })    // unchanged
 */
export function getListName(bio: Pick<Biography, 'name'>): string {
  return bio.name.replace(TRAILING_PAREN_RE, '').trim()
}

/**
 * "First Last" from "Last, First". Names without a comma are returned as is;
 * anything after a second comma stays at the end.
 *   getCivilName({ name: 'Bråten, Tore Herman (Tore Torell)' })      // 'Tore Herman Bråten'
 *   getCivilName({ name: 'Feldvoss, Jenny, f. Johansen (Solli)' })   // 'Jenny Feldvoss, f. Johansen'
 *   getCivilName({ name: 'Hurwitz (Isak Axel) Zakken (Ben Hur)' })   // 'Hurwitz (Isak Axel) Zakken'
 */
export function getCivilName(bio: Pick<Biography, 'name'>): string {
  const list = getListName(bio)
  const i = list.indexOf(',')
  if (i === -1) return list
  const last = list.slice(0, i).trim()
  const rest = list.slice(i + 1).trim()
  if (!rest) return last
  const j = rest.indexOf(',')
  if (j === -1) return `${rest} ${last}`
  return `${rest.slice(0, j).trim()} ${last}${rest.slice(j)}`
}

// ── Hvem er hvem: reading mode ─────────────────────────────────────
/** A biography without a linked article qualifies for reading mode at this many words in `fullBio`. */
export const LONG_BIO_MIN_WORDS = 200
/** Reading speed used for the «N min lesing» labels. */
export const WORDS_PER_MINUTE = 200

export interface HvemReadingInfo {
  /** 'article' = linked fordypning legend, 'bio' = long fullBio, null = no reading mode */
  kind:     'article' | 'bio' | null
  minutes:  number
  /** Document id whose Portable Text is fetched for reading mode (legend or biography) */
  textId:   string | null
  /** Set when the linked legend is an exhibition article: link instead of inlining */
  exhibitionHref: string | null
}

export function readingMinutes(words: number): number {
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}

export function getReadingInfo(bio: Biography): HvemReadingInfo {
  const none: HvemReadingInfo = { kind: null, minutes: 0, textId: null, exhibitionHref: null }
  const legend = bio.legend
  let exhibitionHref: string | null = null
  if (legend) {
    // Same routing rule as everywhere else (see featuredItemHref()).
    const href = featuredItemHref({ _type: 'legend', ...legend, stationCount: legend.stationCount ?? 0 } as FeaturedLegendItem)
    if (href.startsWith('/utstillingen/')) {
      exhibitionHref = href
    } else if ((legend.words ?? 0) > 0) {
      return { kind: 'article', minutes: readingMinutes(legend.words!), textId: legend._id, exhibitionHref: null }
    }
  }
  if ((bio.fullBioWords ?? 0) >= LONG_BIO_MIN_WORDS) {
    return { kind: 'bio', minutes: readingMinutes(bio.fullBioWords!), textId: bio._id, exhibitionHref }
  }
  return { ...none, exhibitionHref }
}

export interface HvemLongText {
  /** Rendered text with ids on h2/h3 and a drop-cap class on the first paragraph */
  html:    string
  toc:     { id: string; text: string }[]
  sources: string[]
}

const blockText = (b: any): string =>
  (b?.children ?? []).map((c: any) => c.text ?? '').join('').trim()

/**
 * Prepare Portable Text for the Hvem er hvem reading panel (server side):
 *  - skips a leading h2/h3 that repeats one of `skipTitles` (the panel already shows it)
 *  - adds id="tekst-{slug}-{n}" to real h2/h3 blocks and returns them as a TOC
 *    (paragraphs that merely look like headings are deliberately NOT guessed)
 *  - adds class="dropcap" to the first paragraph only if it starts with a letter
 */
export function prepareLongText(blocks: any[] | undefined | null, slug: string, skipTitles: string[] = []): HvemLongText {
  let list = [...(blocks ?? [])]
  const norm = (t: string) => t.trim().toLowerCase()
  const first = list[0]
  if (first?._type === 'block' && (first.style === 'h2' || first.style === 'h3')
      && skipTitles.some(t => t && norm(t) === norm(blockText(first)))) {
    list = list.slice(1)
  }
  const toc = list
    .filter(b => b?._type === 'block' && (b.style === 'h2' || b.style === 'h3'))
    .map((b, i) => ({ id: `tekst-${slug}-${i + 1}`, text: blockText(b) }))
    .filter(h => h.text)
  let html = portableTextToHtml(list)
  // toHTML renders headings as bare <h2>/<h3>; number them in document order.
  let n = 0
  const headingTexts = list.filter(b => b?._type === 'block' && (b.style === 'h2' || b.style === 'h3'))
  html = html.replace(/<(h[23])>/g, (_m, tag) => {
    n++
    return headingTexts[n - 1] && blockText(headingTexts[n - 1]) ? `<${tag} id="tekst-${slug}-${n}">` : `<${tag}>`
  })
  const firstPara = list.find(b => b?._type === 'block' && (!b.style || b.style === 'normal') && !b.listItem)
  if (firstPara && /^[A-Za-zÆØÅæøåÄÖäö]/.test(blockText(firstPara))) {
    html = html.replace('<p>', '<p class="dropcap">')
  }
  return { html, toc, sources: [] }
}

/**
 * Portable Text for reading mode, fetched only for the people that qualify.
 * `ids` are the document ids from HvemReadingInfo.textId (legend id for
 * articles, biography id for long biographies). Result is keyed by id.
 */
export async function getHvemErHvemLongTexts(ids: string[]): Promise<Record<string, { blocks: any[]; sources: string[] }>> {
  if (!ids.length) return {}
  const rows: { _id: string; _type: string; blocks?: any[]; sources?: { t?: string }[] }[] = await sanityClient.fetch(`
    *[_id in $ids && (_type == "legend" || _type == "biography")] {
      _id, _type,
      "blocks": select(
        _type == "legend" => content[]{ ..., markDefs[]{ ..., "reference": reference->{ "slug": slug.current } } },
        fullBio[]{ ..., markDefs[]{ ..., "reference": reference->{ "slug": slug.current } } }
      ),
      "sources": select(
        _type == "legend" => sources[]{ "t": coalesce(label, sourceRef->title) },
        sources[]->{ "t": title }
      )
    }
  `, { ids })
  const out: Record<string, { blocks: any[]; sources: string[] }> = {}
  for (const r of rows) out[r._id] = { blocks: r.blocks ?? [], sources: (r.sources ?? []).map(x => x?.t ?? '').filter(Boolean) }
  return out
}

// ── Typer og spørring: Magiens Hvem er Hvem (sideinnledning) ──────
export interface HvemErHvemPage {
  hero: { label: string; heading: string; ingress: string }
  kildeNotice: any[]
}

// Fallback som gjenskaper kilde-notisen (fet/kursiv/lenke) slik den sto
// hardkodet i siden før dette feltet ble redigerbart — se ptParagraph()
// for det tilsvarende enkle-avsnitt-mønsteret.
const kildeNoticeFallback = [{
  _type: 'block',
  _key: 'kilde-fallback-0',
  style: 'normal',
  markDefs: [
    { _type: 'link', _key: 'kilde-fallback-link', href: '/kontakt' },
  ],
  children: [
    { _type: 'span', _key: 'k0', text: 'Om kilden: ', marks: ['strong'] },
    { _type: 'span', _key: 'k1', text: 'Denne oversikten er basert på ', marks: [] },
    { _type: 'span', _key: 'k2', text: '«Magiens Hvem er Hvem»', marks: ['em'] },
    { _type: 'span', _key: 'k3', text: ' av Terje Nordheim (2005), og dekker norske tryllekunstnere frem til ca. år 2000 — altså over 25 år gammelt. Oppdateringsarbeid er påbegynt. Kjenner du noen av disse — eller mangler du en person? ', marks: [] },
    { _type: 'span', _key: 'k4', text: 'Ta kontakt med oss', marks: ['kilde-fallback-link'] },
    { _type: 'span', _key: 'k5', text: '.', marks: [] },
  ],
}]

export async function getHvemErHvemPage(): Promise<HvemErHvemPage> {
  const d = await sanityClient.fetch(`
    *[_type == "hvemErHvemPage"][0] {
      hero { label, heading, ingress },
      kildeNotice[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      }
    }
  `)
  return {
    hero: {
      label:   d?.hero?.label   ?? 'Tryllehistorie',
      heading: d?.hero?.heading ?? 'Magiens Hvem er Hvem',
      ingress: d?.hero?.ingress ?? 'Biografisk oversikt over {{antall}} norske tryllekunstnere.',
    },
    kildeNotice: d?.kildeNotice?.length ? d.kildeNotice : kildeNoticeFallback,
  }
}

export interface MonthlyBiographyPick {
  _id:         string
  name:        string
  slug:        string
  artistName?: string
  years?:      string
  shortBio?:   string
  mainImage?:  BiographyImage
}

// «Månedens magiker» — deterministisk plukk fra biografier med bilde og
// kortbio (for tynt datagrunnlag ellers til en kortere syklus). Stabilt
// gjennom måneden, bytter ved månedsskifte via den daglige rebyggingen.
export async function getMonthlyBiographyPick(): Promise<MonthlyBiographyPick | null> {
  const items: MonthlyBiographyPick[] = await sanityClient.fetch(`
    *[_type == "biography" && isVisible != false && defined(mainImage) && defined(shortBio)]
      | order(slug.current asc) {
      _id, name, artistName, years, shortBio,
      "slug": slug.current,
      mainImage { asset->{ _ref, url }, alt, caption }
    }
  `)
  if (items.length === 0) return null
  return items[new Date().getMonth() % items.length]
}

// ── Deterministisk ukentlig rotasjon («auto content») ────────────
//
// Generell mekanisme for innhold som skal bytte automatisk uke for uke uten
// Math.random() (ustabilt mellom bygg) og uten en egen historikk-database.
// Frøet er år+ISO-uke, så resultatet er stabilt innenfor samme uke og endrer
// seg ved ukeskiftet via den daglige rebyggingen (samme mekanisme som de
// månedlige plukkene over). Se docs/architecture.md § Feature Flags-naboen
// «Auto content»/tryllemuseet_sanity_hubs_automatisk_levende_innhold.md.

// year*100 + ISO-ukenummer, f.eks. 202634 for uke 34 i 2026.
export function getIsoWeekSeed(date: Date = new Date()): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = (d.getUTCDay() + 6) % 7 // mandag = 0 … søndag = 6
  d.setUTCDate(d.getUTCDate() - dayNum + 3) // torsdag i inneværende uke
  const isoYear = d.getUTCFullYear()
  const firstThursday = new Date(Date.UTC(isoYear, 0, 4))
  const firstThursdayDayNum = (firstThursday.getUTCDay() + 6) % 7
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstThursdayDayNum + 3)
  const isoWeek = 1 + Math.round((d.getTime() - firstThursday.getTime()) / (7 * 86400000))
  return isoYear * 100 + isoWeek
}

function positiveMod(n: number, m: number): number {
  return ((n % m) + m) % m
}

// Deterministisk plukk fra en liste, gitt et frø (f.eks. getIsoWeekSeed()).
// avoidWindow > 0: hopper videre (fortsatt deterministisk) forbi indekser som
// de siste `avoidWindow` frøene ville plukket, så lenge poolen er stor nok
// til at det finnes et alternativ — «unngå nylig vist» uten historikk-lagring
// (matematisk løsning, se seksjon 10 i kildedokumentet).
export function pickBySeed<T>(items: T[], seed: number, avoidWindow = 0): T | null {
  if (items.length === 0) return null
  if (avoidWindow <= 0 || items.length <= avoidWindow) {
    return items[positiveMod(seed, items.length)]
  }
  const recentlyShown = new Set<number>()
  for (let i = 1; i <= avoidWindow; i++) recentlyShown.add(positiveMod(seed - i, items.length))
  let index = positiveMod(seed, items.length)
  let attempts = 0
  while (recentlyShown.has(index) && attempts < items.length) {
    index = positiveMod(index + 1, items.length)
    attempts++
  }
  return items[index]
}

// «Ukens tryllekunstner» — samme utvalgskriterier som getMonthlyBiographyPick,
// men roterer ukentlig og unngår de 8 siste ukenes plukk (der poolen er stor
// nok til det).
export async function getWeeklyBiographyPick(): Promise<MonthlyBiographyPick | null> {
  const items: MonthlyBiographyPick[] = await sanityClient.fetch(`
    *[_type == "biography" && isVisible != false && defined(mainImage) && defined(shortBio)]
      | order(slug.current asc) {
      _id, name, artistName, years, shortBio,
      "slug": slug.current,
      mainImage { asset->{ _ref, url }, alt, caption }
    }
  `)
  return pickBySeed(items, getIsoWeekSeed(), 8)
}

// ── Spørringer: Legend ───────────────────────────────────────────

// Filter delt av alle spørringer under: ekskluderer utstillingen-artikler
// (fysisk plassert i museet og/eller med stasjoner) — de hører hjemme under
// /utstillingen, se getGullalderenPanels / getUtstillingDeepDives / getUtstillingEntryBySlug.
const NOT_UTSTILLING = `!defined(physicalOrder) && (!defined(stations) || count(stations) == 0)`

// Alle legender — til oversiktssiden. Inkluderer med vilje også
// utstillingen-artikler (physicalOrder/stasjoner) slik at Gullalderens
// personer, Plasma-kulen og filmene er søkbare/synlige for nettbesøkende
// også — men lenken for hvert kort må regnes ut med featuredItemHref()
// (physicalOrder/stationCount), IKKE anta /tryllehistorie/fordypninger/{slug},
// siden de fortsatt bor på /utstillingen/{slug} (unngår duplikatsider).
export async function getAllLegends(): Promise<Legend[]> {
  return sanityClient.fetch(`
    *[_type == "legend" && isVisible != false] | order(title asc) {
      _id, title, "slug": slug.current,
      excerpt, tags,
      physicalOrder, "stationCount": count(stations),
      mainImage { asset->{ _ref, url }, alt },
      biographyRef-> {
        _id, name, "slug": slug.current,
        artistName, nationality, birthDate { year, month, day, circa }, deathDate { year, month, day, circa }, years,
        mainImage { asset->{ _ref, url }, alt }
      }
    }
  `)
}

// Én legende via slug — til artikkelsiden
export async function getLegendBySlug(slug: string): Promise<Legend | null> {
  return sanityClient.fetch(`
    *[_type == "legend" && slug.current == $slug && isVisible != false && ${NOT_UTSTILLING}][0] {
      _id, title, "slug": slug.current,
      excerpt, tags, tagline, years,
      childText, childActivity, wallText,
      detailIntro, sections[] { heading, body },
      mainImage { asset->{ _ref, url }, alt, caption },
      gallery[] { asset->{ _ref, url }, alt, caption },
      content,
      videos[] { title, url, type, year },
      stations[] {
        title, order, year, image { asset->{ _ref, url }, alt }, textKids,
        textAdults[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        },
        activityPrompt
      },
      sources[] { label, url, sourceRef-> { title, author, type, year, url } },
      relatedLinks[] { label, path },
      biographyRef-> {
        _id, name, "slug": slug.current,
        artistName, birthDate { year, month, day, circa }, deathDate { year, month, day, circa }, years,
        mainImage { asset->{ _ref, url }, alt }
      }
    }
  `, { slug })
}

// Statiske stier for legend [slug].astro
export async function getLegendPaths() {
  const legends = await sanityClient.fetch(`
    *[_type == "legend" && isVisible != false && ${NOT_UTSTILLING}] { "slug": slug.current }
  `)
  return legends
    .filter((l: { slug?: string }) => l.slug)
    .map((l: { slug: string }) => ({ params: { slug: l.slug } }))
}

// «Månedens fordypning» — fallback for homepage.fremhevetInnhold når
// redaktøren ikke har kuratert noe der selv. Samme NOT_UTSTILLING-pool som
// getAllLegends(), formet som en FeaturedLegendItem så den kan rendres med
// samme kortmal og featuredItemHref() som det kuraterte innholdet.
export async function getMonthlyLegendPick(): Promise<FeaturedLegendItem | null> {
  const items: FeaturedLegendItem[] = await sanityClient.fetch(`
    *[_type == "legend" && isVisible != false && ${NOT_UTSTILLING} && defined(mainImage)]
      | order(slug.current asc) {
      _type, _id, title, "slug": slug.current, tagline, years,
      physicalOrder, "stationCount": count(stations),
      mainImage { asset->{ _ref, url }, alt }
    }
  `)
  if (items.length === 0) return null
  return items[new Date().getMonth() % items.length]
}

// ── Typer: Magic Club (Oslo, 2015–) ───────────────────────────────
// Én kveld i den faste magikerkvelden «Magic Club», skapt og hostet av
// Davido. Samleartikkelen om selve konseptet er et vanlig Legend-dokument
// (koblet via seriesRef) — se schemaTypes/magicClubEdition.ts.

export interface MagicClubGuestStar {
  name: string
  description?: string
}

export interface MagicClubLineupEntry {
  name: string
  bioRef?: { _id: string; name: string; "slug": string }
}

export interface MagicClubOtherAct {
  category?: string
  names?:    string
}

export interface MagicClubEdition {
  _id:         string
  date:        string
  venue:       string
  slug:        string
  poster?:     { asset: { _ref: string; url: string }; alt?: string }
  guestStars?: MagicClubGuestStar[]
  lineup?:     MagicClubLineupEntry[]
  otherActs?:  MagicClubOtherAct[]
  notes?:      PortableTextBlock[]
  sourceUrl?:  string
  seriesRef?:  { _id: string; title: string; "slug": string }
}

// ── Spørringer: Magic Club ────────────────────────────────────────

const magicClubEditionProjection = `
  _id, date, venue, "slug": slug.current,
  poster { asset->{ _ref, url }, alt },
  guestStars[] { name, description },
  lineup[] { name, bioRef-> { _id, name, "slug": slug.current } },
  otherActs[] { category, names },
  notes[]{
    ...,
    markDefs[]{
      ...,
      "reference": reference->{ "slug": slug.current }
    }
  },
  sourceUrl,
  seriesRef-> { _id, title, "slug": slug.current }
`

// Alle kvelder — til oversiktssiden, nyest først
export async function getMagicClubEditions(): Promise<MagicClubEdition[]> {
  return sanityClient.fetch(`
    *[_type == "magicClubEdition" && isVisible != false] | order(date desc) {
      ${magicClubEditionProjection}
    }
  `)
}

// Én kveld via slug — til detaljsiden
export async function getMagicClubEditionBySlug(slug: string): Promise<MagicClubEdition | null> {
  return sanityClient.fetch(`
    *[_type == "magicClubEdition" && slug.current == $slug && isVisible != false][0] {
      ${magicClubEditionProjection}
    }
  `, { slug })
}

// Statiske stier for magic-club [slug].astro
export async function getMagicClubEditionPaths() {
  const editions = await sanityClient.fetch(`
    *[_type == "magicClubEdition" && isVisible != false] { "slug": slug.current }
  `)
  return editions
    .filter((e: { slug?: string }) => e.slug)
    .map((e: { slug: string }) => ({ params: { slug: e.slug } }))
}

// ── Typer: WhoKnew ────────────────────────────────────────────────

export type WhoKnewCategory = 'vitenskap' | 'politikk' | 'sport' | 'kultur'

export interface WhoKnewRelated {
  _type: 'legend' | 'biography'
  title: string
  slug:  string
}

export interface WhoKnew {
  _id:                string
  name:                string
  slug:                string
  category:            WhoKnewCategory
  hook:                string
  body?:               any[]
  image?:              { asset: { _ref: string; url: string }; alt?: string }
  relatedRef?:         WhoKnewRelated
  sources?:            SourceRef[]
  featureOnFrontpage?: boolean
}

// ── Spørringer: WhoKnew ("Hvem skulle trodd?") ────────────────────

const whoKnewCardProjection = `
  _id, name, "slug": slug.current, category, hook,
  image { asset->{ _ref, url }, alt },
  relatedRef-> { _type, "title": coalesce(title, name), "slug": slug.current }
`

// Fremhevede kort til forsiden
export async function getFrontpageWhoKnew(limit = 3): Promise<WhoKnew[]> {
  return sanityClient.fetch(`
    *[_type == "whoKnew" && isVisible != false && featureOnFrontpage == true]
      | order(frontpageOrder asc, name asc) [0...$limit] {
      ${whoKnewCardProjection}
    }
  `, { limit })
}

// Alle oppføringer — til arkivsiden
export async function getAllWhoKnew(): Promise<WhoKnew[]> {
  return sanityClient.fetch(`
    *[_type == "whoKnew" && isVisible != false] | order(name asc) {
      ${whoKnewCardProjection}
    }
  `)
}

// Én oppføring via slug — til artikkelsiden
export async function getWhoKnewBySlug(slug: string): Promise<WhoKnew | null> {
  return sanityClient.fetch(`
    *[_type == "whoKnew" && slug.current == $slug && isVisible != false][0] {
      ${whoKnewCardProjection},
      body[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      sources[] { label, url, sourceRef-> { title, author, type, year, url } }
    }
  `, { slug })
}

// Lenke til den fulle historien for en relatedRef (legend, magician eller biography)
export function whoKnewRelatedHref(related: WhoKnewRelated): string {
  if (related._type === 'biography') return `/tryllehistorie/magiens-hvem-er-hvem/${related.slug}`
  return `/tryllehistorie/fordypninger/${related.slug}`
}

// Statiske stier for whoKnew [slug].astro
export async function getWhoKnewPaths() {
  const entries = await sanityClient.fetch(`
    *[_type == "whoKnew" && isVisible != false] { "slug": slug.current }
  `)
  return entries
    .filter((e: { slug?: string }) => e.slug)
    .map((e: { slug: string }) => ({ params: { slug: e.slug } }))
}

// ── Typer: HistoricalClip ────────────────────────────────────────

export interface HistoricalClip {
  _id:            string
  slug:           string
  title:          string
  year?:          number
  broadcaster?:   string
  show?:          string
  category?:      string
  description?:   any[]
  videoUrl?:      string
  videoUrlAlt?:   string
  source?:        string
  featuredImage?: { asset: { url: string }; alt?: string; caption?: string }
  magician?: {
    _id:          string
    name:         string
    slug:         string
    artistName?:  string
    nationality?: string
    years?:       string
    shortBio?:    string
    tags?:        string[]
    mainImage?:   { asset: { url: string }; alt?: string }
    links?:       { label: string; type?: string; url?: string }[]
  }
}

// ── Spørringer: HistoricalClip ───────────────────────────────────

// Alle historiske opptak — til oversiktssiden
export async function getAllHistoricalClips(): Promise<HistoricalClip[]> {
  return sanityClient.fetch(`
    *[_type == "historicalClip" && isVisible != false] | order(year asc) {
      _id,
      "slug": slug.current,
      title, year, broadcaster, show, category,
      featuredImage { asset->{ url }, alt },
      videoUrl,
      magician-> {
        _id, name, "slug": slug.current,
        artistName, nationality,
        mainImage { asset->{ url }, alt }
      }
    }
  `)
}

// Ett opptak via slug — til detaljsiden
export async function getHistoricalClipBySlug(slug: string): Promise<HistoricalClip | null> {
  return sanityClient.fetch(`
    *[_type == "historicalClip" && slug.current == $slug && isVisible != false][0] {
      _id, "slug": slug.current,
      title, year, broadcaster, show, category,
      description[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      videoUrl, videoUrlAlt, source,
      featuredImage { asset->{ url }, alt, caption },
      magician-> {
        _id, name, "slug": slug.current,
        artistName, nationality, years, shortBio, tags,
        mainImage { asset->{ url }, alt },
        links[] { label, type, url }
      }
    }
  `, { slug })
}

// Andre opptak av samme magiker — sidekolonnen på detaljsiden
export async function getOtherHistoricalClips(slug: string, magicianId: string): Promise<{ slug: string; title: string; year?: number }[]> {
  return sanityClient.fetch(`
    *[_type == "historicalClip" && slug.current != $slug && magician._ref == $magicianId && isVisible != false] | order(year asc) {
      "slug": slug.current, title, year
    }
  `, { slug, magicianId })
}

// Statiske stier for historiske-opptak/[slug].astro
export async function getHistoricalClipPaths() {
  const slugs = await sanityClient.fetch(`
    *[_type == "historicalClip" && isVisible != false] { "slug": slug.current }
  `)
  return slugs
    .filter((s: { slug?: string }) => s.slug)
    .map((s: { slug: string }) => ({ params: { slug: s.slug } }))
}

// ── Typer: HistoriskKlippNb ───────────────────────────────────────

export interface HistoriskKlippNb {
  _id:          string
  title:        string
  slug:         string
  publishedAt:  string
  featuredDurationDays?: number
  originalDate?: string
  originalKicker?: string
  originalMainTitle?: string
  originalIngress?: string
  sourceName?:  string
  sourceUrl:    string
  copyrightOverride?: 'auto' | 'show' | 'hide'
  images?:      { asset: { _ref: string; url: string }; alt?: string; caption?: string }[]
  teaser:       string
  rewrittenText?: PortableTextBlock[]
  commentary?:  string
  someText?:    string
  category?:    string
  mentionedMagicians?: {
    _id:         string
    name:        string
    slug:        string
    artistName?: string
  }[]
}

// ── Spørringer: HistoriskKlippNb ─────────────────────────────────

// Cutoff date for the 70-year copyright rule, computed at build time.
// The daily rebuild keeps this current without manual work.
function publicDomainCutoffIso(): string {
  const cutoff = new Date()
  cutoff.setFullYear(cutoff.getFullYear() - 70)
  return cutoff.toISOString().split('T')[0] // YYYY-MM-DD
}

// Shared projection. originalFullText is deliberately excluded —
// it must never reach the frontend, regardless of article age.
// Facsimile images are gated in GROQ: editor override wins, otherwise
// the 70-year rule applies; missing originalDate means images stay hidden.
const historiskKlippProjection = `
  _id, title, "slug": slug.current,
  publishedAt, featuredDurationDays,
  originalDate, originalKicker, originalMainTitle, originalIngress,
  sourceName, sourceUrl, copyrightOverride,
  "images": select(
    copyrightOverride == "show" => images[]{ asset->{ _ref, url }, alt, caption },
    copyrightOverride == "hide" => [],
    originalDate < $publicDomainCutoff => images[]{ asset->{ _ref, url }, alt, caption },
    []
  ),
  teaser,
  rewrittenText[]{
    ...,
    markDefs[]{
      ...,
      "reference": reference->{ "slug": slug.current }
    }
  },
  commentary, category,
  mentionedMagicians[]-> { _id, name, "slug": slug.current, artistName }
`

// Newest article within its featured window (default 7 days) — for homepage
export async function getLatestHistoriskKlipp(): Promise<HistoriskKlippNb | null> {
  return sanityClient.fetch(
    `
    *[_type == "historiskeKlippNb" && isVisible != false && publishedAt <= now()
      && (dateTime(now()) - dateTime(publishedAt)) < coalesce(featuredDurationDays, 7) * 86400
    ] | order(publishedAt desc) [0] {
      ${historiskKlippProjection}, someText
    }
    `,
    { publicDomainCutoff: publicDomainCutoffIso() }
  )
}

// All published articles, regardless of featured window — for archive page
export async function getHistoriskKlippArchive(): Promise<HistoriskKlippNb[]> {
  return sanityClient.fetch(
    `
    *[_type == "historiskeKlippNb" && isVisible != false && publishedAt <= now()] | order(publishedAt desc) {
      ${historiskKlippProjection}
    }
    `,
    { publicDomainCutoff: publicDomainCutoffIso() }
  )
}

// «På denne dagen» — avisartikler hvor dag+måned i originalDate matcher
// dagens dato, uansett år. GROQ har ikke egne dag/måned-funksjoner, så
// matchingen gjøres i JS etter henting. Kjøres via den daglige rebyggingen —
// ingen ny automasjon eller nye felt trengs (originalDate finnes allerede).
export async function getOnThisDayClippings(): Promise<HistoriskKlippNb[]> {
  const all: HistoriskKlippNb[] = await sanityClient.fetch(
    `
    *[_type == "historiskeKlippNb" && isVisible != false && publishedAt <= now() && defined(originalDate)] {
      ${historiskKlippProjection}
    }
    `,
    { publicDomainCutoff: publicDomainCutoffIso() }
  )

  const today = new Date()
  return all.filter(c => {
    const d = new Date(c.originalDate!)
    return d.getMonth() === today.getMonth() && d.getDate() === today.getDate()
  })
}

// ── Typer: Story («Små historier fra tryllekunsten») ──────────────

export interface Story {
  _id:          string
  title:        string
  slug:         string
  publishedAt:  string
  featuredDurationDays?: number
  teaser:       string
  body?:        any[]
  image?:       { asset: { _ref: string; url: string }; alt?: string; caption?: string }
  sourceNote?:  string
  sources?:     SourceRef[]
  someText?:    string
  mentionedMagicians?: {
    _id:         string
    name:        string
    slug:        string
    artistName?: string
  }[]
}

// ── Spørringer: Story ─────────────────────────────────────────────

const storyProjection = `
  _id, title, "slug": slug.current,
  publishedAt, featuredDurationDays, teaser,
  image { asset->{ _ref, url }, alt, caption },
  mentionedMagicians[]-> { _id, name, "slug": slug.current, artistName }
`

// Newest story within its featured window (default 7 days) — for homepage.
// Same mechanics as getLatestHistoriskKlipp(): the daily rebuild rotates the
// featured story automatically, and the section disappears when none is fresh.
export async function getLatestStory(): Promise<Story | null> {
  return sanityClient.fetch(`
    *[_type == "story" && isVisible != false && publishedAt <= now()
      && (dateTime(now()) - dateTime(publishedAt)) < coalesce(featuredDurationDays, 7) * 86400
    ] | order(publishedAt desc) [0] {
      ${storyProjection}
    }
  `)
}

// All published stories, regardless of featured window — for archive page
export async function getStoryArchive(): Promise<Story[]> {
  return sanityClient.fetch(`
    *[_type == "story" && isVisible != false && publishedAt <= now()] | order(publishedAt desc) {
      ${storyProjection}
    }
  `)
}

export async function getStoryBySlug(slug: string): Promise<Story | null> {
  return sanityClient.fetch(`
    *[_type == "story" && slug.current == $slug && isVisible != false && publishedAt <= now()][0] {
      ${storyProjection},
      body,
      sourceNote,
      sources[] { label, url, sourceRef-> { title, author, type, year, url } }
    }
  `, { slug })
}

// Statiske stier for story [slug].astro — scheduled stories only get a page
// once their publish date has passed.
export async function getStoryPaths() {
  const entries = await sanityClient.fetch(`
    *[_type == "story" && isVisible != false && publishedAt <= now()] { "slug": slug.current }
  `)
  return entries
    .filter((e: { slug?: string }) => e.slug)
    .map((e: { slug: string }) => ({ params: { slug: e.slug } }))
}

// ── Typer: MediaAppearance ────────────────────────────────────────

export interface MediaAppearance {
  _id:               string
  title:             string
  slug:              string
  type:              'avis' | 'nettavis' | 'tv' | 'radio' | 'podkast'
  publishedAt:       string
  sourceName:        string
  sourceUrl?:        string
  image?:            { asset: { _ref: string; url: string }; alt?: string }
  quote?:            string
  teaser:            string
  videoUrl?:         string
  videoId?:          string
  featureOnFrontpage?: boolean
  frontpageUntil?:   string
}

// ── Spørringer: MediaAppearance ───────────────────────────────────

export async function getMediaAppearances(): Promise<MediaAppearance[]> {
  return sanityClient.fetch(`
    *[_type == "mediaAppearance" && isVisible != false] | order(publishedAt desc) {
      _id, title, "slug": slug.current,
      type, publishedAt, sourceName, sourceUrl,
      image { asset->{ _ref, url }, alt },
      quote, teaser, videoUrl, videoId,
      featureOnFrontpage, frontpageUntil
    }
  `)
}

// Single featured item for the homepage widget — respects frontpageUntil date
export async function getFeaturedMediaAppearance(today: string): Promise<MediaAppearance | null> {
  return sanityClient.fetch(`
    *[
      _type == "mediaAppearance" &&
      isVisible != false &&
      featureOnFrontpage == true &&
      (frontpageUntil == null || frontpageUntil >= $today)
    ] | order(publishedAt desc) [0] {
      _id, title, "slug": slug.current,
      type, publishedAt, sourceName, sourceUrl,
      image { asset->{ _ref, url }, alt },
      quote, teaser, videoUrl, videoId,
      featureOnFrontpage, frontpageUntil
    }
  `, { today })
}

// ── Typer: PersonvernPage ────────────────────────────────────────

export interface PersonvernSection {
  _key:    string
  heading: string
  body?:   any[]
}

export interface PersonvernPage {
  lastUpdated?: string
  intro?:       string
  sections?:    PersonvernSection[]
}

// ── Spørringer: PersonvernPage ───────────────────────────────────

export async function getPersonvernPage(): Promise<PersonvernPage | null> {
  return sanityClient.fetch(`
    *[_type == "personvernPage"][0] {
      lastUpdated, intro,
      sections[] {
        _key, heading,
        body[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        }
      }
    }
  `)
}

// ── Typer: Partner ───────────────────────────────────────────────

export interface Partner {
  _id:          string
  name:         string
  category:     'public' | 'private' | 'org' | 'benefit'
  url?:         string
  logo?:        { asset: { _ref: string; url: string } }
  description?: string
  order?:       number
}

// ── Spørringer: Partner ──────────────────────────────────────────

export async function getAllPartners(): Promise<Partner[]> {
  return sanityClient.fetch(`
    *[_type == "partner" && isVisible != false] | order(coalesce(order, 99) asc, name asc) {
      _id, name, category, url, order, description,
      logo { asset->{ _ref, url } }
    }
  `)
}

// ── Typer: MagicOrganization ─────────────────────────────────────

export interface MagicOrgLogoEntry {
  year?: number
  logo?: { asset: { _ref: string; url: string }; alt?: string }
  note?: string
}

export interface MagicOrgPerson {
  person: { name: string; slug: string }
  role?: string
  years?: string
}

export interface MagicOrgArticle {
  title: string
  articleSlug?: string
  ingress?: string
  body?: any[]
}

export interface MagicOrganization {
  _id:             string
  name:            string
  slug:            string
  abbreviation?:   string
  country?:        string
  foundedYear?:    number
  dissolutionYear?: number
  website?:        string
  ingress?:        string
  logo?:           { asset: { _ref: string; url: string }; alt?: string }
  logoHistory?:    MagicOrgLogoEntry[]
  body?:           any[]
  keyPeople?:      MagicOrgPerson[]
  articles?:       MagicOrgArticle[]
  gallery?:        { asset: { _ref: string; url: string }; alt?: string; caption?: string; year?: number }[]
  sources?:        SourceRef[]
  // Tables (presidents, honours, NM …) tied to this organization; link with historicalSectionHref()
  historicalSections?: { title: string; slug: string; tab?: string }[]
}

// ── Spørringer: MagicOrganization ────────────────────────────────

export async function getAllMagicOrganizations(): Promise<MagicOrganization[]> {
  return sanityClient.fetch(`
    *[_type == "magicOrganization" && isVisible != false] | order(name asc) {
      _id, name, "slug": slug.current,
      abbreviation, country, foundedYear, dissolutionYear,
      website, ingress,
      "logo": logoHistory[-1].logo { asset->{ _ref, url }, alt }
    }
  `)
}

export async function getMagicOrganizationBySlug(slug: string): Promise<MagicOrganization | null> {
  return sanityClient.fetch(`
    *[_type == "magicOrganization" && slug.current == $slug && isVisible != false][0] {
      _id, name, "slug": slug.current,
      abbreviation, country, foundedYear, dissolutionYear,
      website, ingress,
      logoHistory[] {
        year, note,
        logo { asset->{ _ref, url }, alt }
      },
      body[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      keyPeople[] {
        person->{ name, "slug": slug.current },
        role, years
      },
      articles[] {
        title,
        "articleSlug": slug.current,
        ingress,
        body[]{
          ...,
          markDefs[]{
            ...,
            "reference": reference->{ "slug": slug.current }
          }
        }
      },
      gallery[] { asset->{ _ref, url }, alt, caption, year },
      sources[] { label, url, sourceRef-> { title, author, type, year, url } },
      "historicalSections": *[_type == "historicalSection" && isVisible != false
          && relatedOrganization._ref == ^._id
          && count(*[_type in ["organizationRole", "competitionResult"] && isVisible != false && references(^._id)]) > 0]
        | order(order asc) { title, "slug": slug.current, tab }
    }
  `, { slug })
}

export async function getMagicOrganizationPaths() {
  const orgs = await sanityClient.fetch(`
    *[_type == "magicOrganization" && isVisible != false] { "slug": slug.current }
  `)
  return orgs
    .filter((o: { slug?: string }) => o.slug)
    .map((o: { slug: string }) => ({ params: { slug: o.slug } }))
}

// ── Historiske tabeller («Mystikk som underholdning») ────────────
// One historicalSection per table in the book; organizationRole and
// competitionResult rows point at their section. Each section's `tab` places
// it on one of two tabbed pages, Konkurransehistorie or Foreningshistorie
// (the tab values must match the options in schemaTypes/historicalSection.ts).

export const KONKURRANSE_PATH = '/tryllehistorie/konkurransehistorie'
export const FORENING_PATH = '/tryllehistorie/foreningshistorie'

// 'fism' and 'andre' are filled from competitionResult docs without a section.
export const KONKURRANSE_TABS = [
  { id: 'fism',       label: 'FISM' },
  { id: 'nordisk',    label: 'Nordisk mesterskap' },
  { id: 'kongresser', label: 'Nordiske kongresser' },
  { id: 'nm',         label: 'NM' },
  { id: 'junior',     label: 'Junior-NM' },
  { id: 'andre',      label: 'Andre' },
] as const

export const FORENING_TABS = [
  { id: 'ledere',           label: 'Ledere' },
  { id: 'aeresbevisninger', label: 'Æresbevisninger' },
  { id: 'priser',           label: 'Priser' },
  { id: 'besok',            label: 'Utenlandske besøk' },
  { id: 'kilder',           label: 'Kilder' },
] as const

export type HistoryTabId =
  | (typeof KONKURRANSE_TABS)[number]['id']
  | (typeof FORENING_TABS)[number]['id']

// Link to one table: the page its tab lives on, anchored at the section (the
// page's tab script opens the right tab for a section anchor).
export function historicalSectionHref(section: { slug: string; tab?: string }): string {
  const onKonkurranse = KONKURRANSE_TABS.some(t => t.id === section.tab)
  return `${onKonkurranse ? KONKURRANSE_PATH : FORENING_PATH}#${section.slug}`
}

export interface HistoricalTableRole {
  _id:        string
  name:       string
  person?:    { name: string; slug: string }
  roleTitle:  string
  category:   'verv' | 'aeresbevisning'
  yearFrom?:  number
  yearTo?:    number
  country?:   string
  note?:      string
}

export interface HistoricalTableResult {
  _id:        string
  personName: string
  personRef?: { name: string; slug: string }
  country:    string
  year:       number
  location?:  string
  category?:  string
  placement:  string
}

export interface HistoricalSection {
  _id:          string
  title:        string
  slug:         string
  tab?:         HistoryTabId
  order?:       number
  introText?:   PortableTextBlock[]
  footnote?:    string
  organization?: { name: string; abbreviation?: string; slug?: string }
  source?:      { title: string; author?: string; year?: number }
  totalRows:    number   // incl. hidden rows; 0 = text-only section
  roles:        HistoricalTableRole[]
  results:      HistoricalTableResult[]
}

export async function getHistoricalSections(): Promise<HistoricalSection[]> {
  const sections: HistoricalSection[] = await sanityClient.fetch(`
    *[_type == "historicalSection" && isVisible != false] | order(order asc) {
      _id, title, "slug": slug.current, tab, order, footnote,
      introText[]{
        ...,
        markDefs[]{
          ...,
          "reference": reference->{ "slug": slug.current }
        }
      },
      "organization": relatedOrganization->{ name, abbreviation, "slug": slug.current },
      "source": source->{ title, author, year },
      "totalRows": count(*[_type in ["organizationRole", "competitionResult"] && section._ref == ^._id]),
      "roles": *[_type == "organizationRole" && isVisible != false && section._ref == ^._id]
        | order(coalesce(tableOrder, 100000) asc, yearFrom asc, _createdAt asc) {
          _id, roleTitle, category, yearFrom, yearTo, country, note,
          "name": coalesce(personNameFallback, person->name),
          "person": person->{ name, "slug": slug.current }
        },
      "results": *[_type == "competitionResult" && isVisible != false && section._ref == ^._id]
        | order(coalesce(tableOrder, 100000) asc, year asc, _createdAt asc) {
          _id, personName, country, year, location, category, placement,
          "personRef": personRef->{ name, "slug": slug.current }
        }
    }
  `)
  // A table whose rows are all still hidden is left out; text-only sections
  // (foreign visitors, bibliography — no rows at all) only need their text.
  return sections.filter(s =>
    s.roles.length > 0 || s.results.length > 0 || (s.totalRows === 0 && (s.introText?.length ?? 0) > 0),
  )
}

// ── Typer: Tryllequiz ────────────────────────────────────────────

export interface QuizAnswer {
  text:       string
  isCorrect?: boolean
}

export interface QuizQuestion {
  _id:             string
  question:        string
  image?:          { asset: { _ref: string; url: string }; alt?: string }
  answers:         QuizAnswer[]
  explanation?:    string
  learnMoreUrl?:   string
  learnMoreLabel?: string
  difficulty:      'lett' | 'middels' | 'vanskelig'
  themeSlugs?:     string[]
}

export interface QuizTheme {
  _id:          string
  title:        string
  slug:         string
  icon?:        string
  description?: string
  order?:       number
}

export interface QuizResultLevel {
  minPercent: number
  title:      string
  message?:   string
}

export interface QuizConfig {
  isActive?:          boolean
  title?:             string
  intro?:             string
  comingSoonTitle?:   string
  comingSoonText?:    string
  questionsPerRound?: number
  resultLevels?:      QuizResultLevel[]
}

// ── Spørringer: Tryllequiz ───────────────────────────────────────

export async function getQuizConfig(): Promise<QuizConfig | null> {
  return sanityClient.fetch(`
    *[_type == "quizConfig"][0] {
      isActive, title, intro,
      comingSoonTitle, comingSoonText,
      questionsPerRound,
      resultLevels[] { minPercent, title, message }
    }
  `)
}

export async function getAllQuizThemes(): Promise<QuizTheme[]> {
  return sanityClient.fetch(`
    *[_type == "quizTheme" && isVisible != false] | order(order asc, title asc) {
      _id, title, "slug": slug.current, icon, description, order
    }
  `)
}

export async function getAllQuizQuestions(): Promise<QuizQuestion[]> {
  return sanityClient.fetch(`
    *[_type == "quizQuestion" && isVisible != false && defined(difficulty) && count(answers) >= 2] {
      _id, question,
      image { asset->{ _ref, url }, alt },
      answers[] { text, isCorrect },
      explanation, learnMoreUrl, learnMoreLabel,
      difficulty,
      "themeSlugs": themes[]->slug.current
    }
  `)
}

// ── Typer: Det trettende kabinett ────────────────────────────────

export interface GameImage {
  asset:  { _ref: string; url: string }
  alt?:   string
  altEn?: string
}

export interface GameFact {
  text:         string
  textEn?:      string
  linkUrl?:     string
  linkLabel?:   string
  linkLabelEn?: string
  image?:       GameImage
}

export interface GameChapter {
  curiosityImage?: GameImage
  key:          string
  title?:       string
  titleEn?:     string
  intro?:       string
  introEn?:     string
  introRich?:   PortableTextBlock[]
  introRichEn?: PortableTextBlock[]
  image?:       GameImage
}

/** The parts of a room that would let a player skip its puzzle. Server-only:
 *  read by src/lib/kabinett.ts and handed out piecemeal by /api/kabinett. */
export interface GameRoomSecrets {
  solutionImage?: GameImage
  key:         string
  answer?:     string
  hints?:      { text: string; textEn?: string }[]
  responses?:  { when: string; text?: string; textEn?: string }[]
  solution?:   PortableTextBlock[]
  solutionEn?: PortableTextBlock[]
  facts?:      GameFact[]
}

export interface GameConfig {
  isActive?:        boolean
  englishEnabled?:  boolean
  title?:           string
  titleEn?:         string
  intro?:           string
  introEn?:         string
  comingSoonTitle?: string
  comingSoonText?:  string
  teaserLabel?:     string
  teaserTitle?:     string
  teaserText?:      string
  teaserButton?:    string
  voiceEnabled?:    boolean
  voiceOffScreens?: string[]
}

// ── Spørringer: Det trettende kabinett ───────────────────────────

export async function getGameConfig(): Promise<GameConfig | null> {
  return sanityClient.fetch(`
    *[_type == "gameConfig"][0] {
      isActive, englishEnabled,
      title, titleEn, intro, introEn,
      comingSoonTitle, comingSoonText
    }
  `)
}

// The rooms (gameChapter) live in the PRIVATE "lukket" dataset, like the Bak
// teppet content below: their answers, hints, explanations and facts must
// not be readable through the public API. Both queries take the token-bearing
// client from createPrivateSanityClient(); image URLs need privateUrlFor().
const GAME_CHAPTER_FILTER = `_type == "gameChapter" && _id in path("lukket.**") && isVisible != false && defined(key)`

/** Preview link for the game while it is switched off (one private doc,
 *  schemaTypes/gamePreview.ts; see src/lib/kabinettPreview.ts). */
export interface GamePreview {
  isActive?:    boolean
  previewCode?: string
}

export async function getGamePreview(client: SanityClientLike): Promise<GamePreview | null> {
  return client.fetch(`*[_type == "gamePreview" && _id in path("lukket.**")][0] { isActive, previewCode }`)
}

/** Public room copy for the game page: titles, intros, images. */
export async function getAllGameChapters(client: SanityClientLike): Promise<GameChapter[]> {
  return client.fetch(`
    *[${GAME_CHAPTER_FILTER}] {
      key, title, titleEn, intro, introEn,
      introRich[] {
        ...,
        _type == "image" => { ..., asset->{ _ref, url } }
      },
      introRichEn[] {
        ...,
        _type == "image" => { ..., asset->{ _ref, url } }
      },
      image { asset->{ _ref, url }, alt, altEn },
      curiosityImage { asset->{ _ref, url }, alt, altEn }
    }
  `)
}

/** Answers, hints, replies, explanations and facts — server-only. */
export async function getGameRoomSecrets(client: SanityClientLike): Promise<GameRoomSecrets[]> {
  return client.fetch(`
    *[${GAME_CHAPTER_FILTER}] {
      key, answer,
      solutionImage { asset->{ _ref, url }, alt, altEn },
      hints[] { text, textEn },
      responses[] { when, text, textEn },
      solution, solutionEn,
      facts[] {
        text, textEn, linkUrl, linkLabel, linkLabelEn,
        image { asset->{ _ref, url }, alt, altEn }
      }
    }
  `)
}

// ── Bak teppet (lukket kundeområde for tryllesett) ──────────
//
// kitCollection (tryllesett) and kitTrick (tryllebeskrivelse) documents live
// in the PRIVATE "lukket" dataset (Studio workspace "Bak teppet"), so the
// public sanityClient above can't see them or list their images. These
// queries take a token-bearing client from createPrivateSanityClient(); the
// token itself is read server-side only, in src/lib/bakTeppet.ts. Image URLs
// for this content must be built with privateUrlFor() (and passed to
// portableTextToHtml()), since urlFor() points at the public dataset. The
// "lukket." ID path filters are a second line of defence.
//
// PUBLIC_SANITY_PRIVATE_DATASET overrides the dataset locally (e.g.
// "development"); the name isn't secret, only the token is.
const PRIVATE_DATASET = import.meta.env.PUBLIC_SANITY_PRIVATE_DATASET ?? 'lukket'

const privateBuilder = createImageUrlBuilder({
  projectId: sanityClient.config().projectId!,
  dataset:   PRIVATE_DATASET,
})

/** urlFor() for images in the private "lukket" dataset. */
export function privateUrlFor(source: SanityImageSource) {
  return privateBuilder.image(source)
}

type SanityImageRef = { asset: { _ref: string; url: string }; alt?: string }

export interface KitVideo {
  label?: string
  url:    string
  /** Standing (9:16) video; Shorts links are detected without it. */
  portrait?: boolean
}

export interface KitFigure {
  _key:     string
  image?:   SanityImageRef
  caption?: string
  markers?: { _key: string; label: string; top: number }[]
}

export interface KitStep {
  _key:     string
  title?:   string
  text?:    PortableTextBlock[]
  figures?: KitFigure[]
}

export type KitTrickSectionKind = 'effekt' | 'hemmeligheten' | 'rekvisitter' | 'forberedelse' | 'utforelse' | 'tips' | 'annet'

export interface KitTrickSection {
  _key:        string
  kind:        KitTrickSectionKind
  heading?:    string
  subsection?: boolean
  body?:       PortableTextBlock[]
  listItems?:  string[]
  figures?:    KitFigure[]
  steps?:      KitStep[]
  stepLayout?: 'list' | 'cards'
}

/** Card-level fields, used in kit pages and "Se også" lists. */
export interface KitTrickCard {
  _id:            string
  title:          string
  slug:           string
  originalTitle?: string
  lead?:          string
  coverImage?:    SanityImageRef
}

/** An original instruction sheet (kitOriginal) cleared for the closed area. */
export interface KitOriginalLink {
  _id:         string
  title:       string
  publisher?:  string
  year?:       number
  covers?:     string
  languages?:  string[]
  fileUrl:     string
  fileSize?:   number
}

export interface KitTrick extends KitTrickCard {
  notice?:        string
  noticeLabel?:   string
  sections?:      KitTrickSection[]
  videos?:        KitVideo[]
  relatedTricks?: KitTrickCard[]
  sourceText?:    PortableTextBlock[]
  sourceFacts?:   { _key: string; label: string; value: string }[]
  rightsNote?:    string
  /** Only originals with access "closed" or "public"; archive-only ones are never fetched. */
  originals?:     KitOriginalLink[]
  /** IDs of active kits that include this trick — decides who may see it. */
  kitIds:         string[]
}

export interface KitCollection {
  _id:         string
  title:       string
  slug:        string
  coverImage?: SanityImageRef
  intro?:      PortableTextBlock[]
  contents?:   string[]
  tricks?:     KitTrickCard[]
}

export interface KitAccessEntry {
  _id:        string
  title:      string
  slug:       string
  accessCode: string
}

type SanityClientLike = typeof sanityClient

export function createPrivateSanityClient(token: string): SanityClientLike {
  return sanityClient.withConfig({ dataset: PRIVATE_DATASET, token, useCdn: false, perspective: 'published' })
}

const KIT_FILTER = `_type == "kitCollection" && _id in path("lukket.**") && isVisible != false && defined(slug.current) && defined(accessCode)`
const KIT_TRICK_FILTER = `_type == "kitTrick" && _id in path("lukket.**") && isVisible != false && defined(slug.current)`

// Rich-text projection: inline image URLs + internal-link slugs, as
// portableTextToHtml() expects.
const KIT_RICH_TEXT = `
  ...,
  _type == "image" => { ..., asset->{ _ref, url } },
  markDefs[]{ ..., "reference": reference->{ "slug": slug.current } }
`

const KIT_IMAGE = `{ asset->{ _ref, url }, alt }`

const KIT_FIGURE = `{ _key, image ${KIT_IMAGE}, caption, markers[]{ _key, label, top } }`

// Filter for an array of references to kitTrick, applied BEFORE `->`
// (a filter after `->` yields null per element instead of dropping it).
// Drops hidden tricks and any reference to a non-private ID.
const KIT_TRICK_REF_FILTER = `string::startsWith(_ref, "lukket.") && @->_type == "kitTrick" && @->isVisible != false && defined(@->slug.current)`

// Originals (kitOriginal) a trick page may link to. The access check is part
// of the query, so an archive-only PDF's URL never reaches the page. Applied
// before `->` for the same reason as KIT_TRICK_REF_FILTER.
const KIT_ORIGINAL_REF_FILTER = `string::startsWith(_ref, "lukket.") && @->_type == "kitOriginal" && @->isVisible != false && @->access in ["closed", "public"] && defined(@->file.asset)`

// Card-level projection of a trick.
const KIT_TRICK_CARD = `_id, title, "slug": slug.current, originalTitle, lead, coverImage ${KIT_IMAGE}`

// Texts on the /bak-teppet entry page (schemaTypes/bakTeppetPage.ts). Every
// field is optional in Studio, so the page always has these to fall back on.
export interface BakTeppetPage {
  heroTitle: string
  heroIntro: string
  codeHelp: string
  wrongCode: string
  seoDescription: string
}

export const BAK_TEPPET_DEFAULTS: BakTeppetPage = {
  heroTitle: 'Trylletriks og hemmeligheter',
  heroIntro: 'Her finner du forklaringer og videoer til trylletriks fra Tryllemuseet. Skriv inn koden du har fått, så åpnes triksene dine.',
  codeHelp: 'Koden står på kortet du fikk sammen med trikset. Du kan også skanne QR-koden på kortet.',
  wrongCode: 'Koden stemmer ikke. Sjekk at du har skrevet den riktig. Du finner den på kortet du fikk sammen med trikset.',
  seoDescription: 'Lukket område med trylletriks og hemmeligheter fra Tryllemuseet.',
}

export async function getBakTeppetPage(client: SanityClientLike | null): Promise<BakTeppetPage> {
  const doc: Partial<BakTeppetPage> | null = client
    ? await client.fetch(`*[_id == "lukket.bak-teppet-page"][0] { heroTitle, heroIntro, codeHelp, wrongCode, seoDescription }`)
    : null
  const merged = { ...BAK_TEPPET_DEFAULTS }
  for (const key of Object.keys(merged) as (keyof BakTeppetPage)[]) {
    const value = doc?.[key]?.trim()
    if (value) merged[key] = value
  }
  return merged
}

// All active kits with their codes — only ever used server-side to check a
// typed code or a cookie; never rendered.
export async function getKitAccessList(client: SanityClientLike): Promise<KitAccessEntry[]> {
  return client.fetch(`
    *[${KIT_FILTER}] | order(title asc) { _id, title, "slug": slug.current, accessCode }
  `)
}

export async function getKitBySlug(client: SanityClientLike, slug: string): Promise<KitCollection | null> {
  return client.fetch(`
    *[${KIT_FILTER} && slug.current == $slug][0] {
      _id, title, "slug": slug.current,
      coverImage ${KIT_IMAGE},
      intro[] { ${KIT_RICH_TEXT} },
      contents,
      "tricks": tricks[${KIT_TRICK_REF_FILTER}]->{ ${KIT_TRICK_CARD} }
    }
  `, { slug })
}

export async function getKitTrickBySlug(client: SanityClientLike, slug: string): Promise<KitTrick | null> {
  return client.fetch(`
    *[${KIT_TRICK_FILTER} && slug.current == $slug][0] {
      ${KIT_TRICK_CARD},
      notice, noticeLabel,
      sections[] {
        _key, kind, heading, subsection, listItems, stepLayout,
        body[] { ${KIT_RICH_TEXT} },
        figures[] ${KIT_FIGURE},
        steps[] { _key, title, text[] { ${KIT_RICH_TEXT} }, figures[] ${KIT_FIGURE} }
      },
      videos[] { label, url, portrait },
      "relatedTricks": relatedTricks[${KIT_TRICK_REF_FILTER}]->{ ${KIT_TRICK_CARD} },
      sourceText[] { ${KIT_RICH_TEXT} },
      sourceFacts[] { _key, label, value },
      rightsNote,
      "originals": originals[${KIT_ORIGINAL_REF_FILTER}]->{
        _id, title, publisher, year, covers, languages,
        "fileUrl": file.asset->url, "fileSize": file.asset->size
      },
      "kitIds": *[${KIT_FILTER} && ^._id in tricks[]._ref]._id
    }
  `, { slug })
}

// ── Tryllegården (/barn/tryllegarden) ─────────────────────────
//
// The children's farm game (docs/tryllegarden-concept.md). Config and season
// packs are public: they hold no secrets. The tricks' methods are kitTrick
// documents in the private dataset, read through getKitTrickBySlug() by
// src/lib/tryllegarden.ts.

export interface FarmGameConfig {
  isActive?:        boolean
  englishEnabled?:  boolean
  activeSeason?:    string
  farmName?:        string
  girlName?:        string
  boyName?:         string
  comingSoonTitle?: string
  comingSoonText?:  string
}

export async function getFarmGameConfig(): Promise<FarmGameConfig | null> {
  return sanityClient.fetch(`
    *[_type == "farmGameConfig"][0] {
      isActive, englishEnabled, activeSeason,
      farmName, girlName, boyName,
      comingSoonTitle, comingSoonText,
      teaserLabel, teaserTitle, teaserText, teaserButton,
      voiceEnabled, voiceOffScreens
    }
  `)
}

/** A season pack as stored in Sanity. Every field is optional: it is laid on
 *  top of the built-in pack with the same key (mergeSeason() in
 *  src/lib/tryllegardenSeason.ts). Images come back as plain URLs. */
export async function getFarmSeasonDoc(key: string): Promise<Record<string, unknown> | null> {
  const doc = await sanityClient.fetch(`
    *[_type == "farmSeason" && key == $key && isVisible != false][0] {
      key, title, titleEn, subtitle, subtitleEn, intro, introEn,
      "heroImage": heroImage { asset->{ _ref, url }, alt },
      "mapImage": mapImage { asset->{ _ref, url }, alt },
      "treeImage": treeImage { asset->{ _ref, url } },
      "loftImage": loftImage { asset->{ _ref, url } },
      palette { sky, ground, accent, accent2, glow },
      collectionName, collectionNameEn, collectionTop,
      finaleTitle, finaleTitleEn, finale[] { who, text, textEn },
      loftName, loftNameEn, kitSlug, showWords, showWordsEn,
      "hidden": places[isVisible == false].key,
      places[isVisible != false] {
        key, slot, bonus, requiredFor, title, titleEn, mechanic, icon, mapX, mapY, ornament, lookAt, lookAtEn, trickNote, trickNoteEn, invite, inviteEn, inviteButton, inviteButtonEn,
        "iconImage": iconImage { asset->{ _ref, url } },
        dancer { name, x, y, size, "image": image { asset->{ _ref, url } }, "danceImage": danceImage { asset->{ _ref, url } }, "idleImages": idleImages[] { asset->{ _ref, url } } },
        craft { title, titleEn, needs, needsEn, steps[] { text, textEn, "image": image { asset->{ _ref, url } } } },
        clues[] { text, textEn, answer, levels },
        "ornamentImage": ornamentImage { asset->{ _ref, url } },
        "sceneImage": sceneImage { asset->{ _ref, url }, alt },
        intro[] { who, text, textEn },
        task, taskEn,
        items[] {
          key, label, labelEn, emoji, x, y, from, order, decoy, wrong, wrongEn, colors, size, filter, anon,
          "image": image { asset->{ _ref, url } }
        },
        levels { smanisse { rounds, reverse }, laerling { rounds, reverse }, mester { rounds, reverse } },
        hints, hintsEn, done, doneEn,
        traditionShort, traditionShortEn, traditionLong, traditionLongEn,
        traditionLinkUrl, traditionLinkLabel,
        trickTitle, trickTitleEn, trickEffect, trickEffectEn, trickAge, trickSlug,
        nisseX, nisseY, nisseInScene
      }
    }
  `, { key })
  if (!doc) return null

  // Image objects → URLs, so the merged season is plain JSON for the client.
  type Img = { asset?: { _ref: string; url: string }; alt?: string } | null | undefined
  const hero: Img = doc.heroImage
  if (hero?.asset) {
    doc.heroImageUrl = urlFor(hero).width(1400).format('webp').url()
    if (hero.alt) doc.heroAlt = hero.alt
  }
  delete doc.heroImage
  const map: Img = doc.mapImage
  if (map?.asset) {
    doc.mapImageUrl = urlFor(map).width(1800).format('webp').url()
    if (map.alt) doc.mapAlt = map.alt
  }
  delete doc.mapImage
  const tree: Img = doc.treeImage
  if (tree?.asset) doc.treeImageUrl = urlFor(tree).width(700).format('webp').url()
  delete doc.treeImage
  const loft: Img = doc.loftImage
  if (loft?.asset) doc.loftImageUrl = urlFor(loft).width(1264).format('webp').url()
  delete doc.loftImage
  for (const place of (doc.places ?? []) as Record<string, any>[]) {
    const scene: Img = place.sceneImage
    if (scene?.asset) {
      place.sceneImageUrl = urlFor(scene).width(1400).format('webp').url()
      if (scene.alt) place.sceneAlt = scene.alt
    }
    delete place.sceneImage
    const orn: Img = place.ornamentImage
    if (orn?.asset) place.ornamentImageUrl = urlFor(orn).width(200).format('webp').url()
    delete place.ornamentImage
    const icon: Img = place.iconImage
    if (icon?.asset) place.iconImageUrl = urlFor(icon).width(240).format('webp').url()
    delete place.iconImage
    // A dancer needs a picture and a craft guide needs steps, or they are left out.
    const dancer = place.dancer
    if (dancer?.image?.asset) {
      const idle = ((dancer.idleImages ?? []) as Img[]).filter(i => i?.asset).map(i => urlFor(i).width(700).format('webp').url())
      place.dancer = {
        name: dancer.name ?? '', x: dancer.x ?? 50, y: dancer.y ?? 50, size: dancer.size ?? 12,
        imageUrl: urlFor(dancer.image).width(700).format('webp').url(),
        ...(dancer.danceImage?.asset ? { danceImageUrl: urlFor(dancer.danceImage).width(700).format('webp').url() } : {}),
        ...(idle.length ? { idleImageUrls: idle } : {}),
      }
    } else delete place.dancer
    const craft = place.craft
    if (craft?.title && craft.steps?.length) {
      craft.steps = (craft.steps as Record<string, any>[]).map(st => {
        const { image, ...rest } = st
        return image?.asset ? { ...rest, imageUrl: urlFor(image).width(800).format('webp').url() } : rest
      })
    } else delete place.craft
    for (const item of (place.items ?? []) as Record<string, any>[]) {
      if (item.image?.asset) item.imageUrl = urlFor(item.image).width(240).format('webp').url()
      delete item.image
    }
  }
  return doc
}

// ── Trylleeffekter (/tryllehistorie/trylleeffekter) ──────────
//
// Public catalogue of magic effects (magicEffect). Never the method — see
// docs/trylleeffekter-concept.md. Launch-gated by siteConfig.trylleeffekterActive
// (noindex while off; the pages still build so they can be tested).

type MagicEffectImage = { asset: { _ref: string; url: string }; alt?: string; caption?: string }

export interface MagicEffectCard {
  _id:          string
  title:        string
  slug:         string
  summary?:     string
  year?:        number
  yearNote?:    string
  countries?:   string[]
  categories?:  string[]
  image?:       MagicEffectImage
}

export interface MagicEffect extends MagicEffectCard {
  alternativeNames?: string[]
  effect?:      PortableTextBlock[]
  history?:     PortableTextBlock[]
  creators?:    { name: string; slug?: string }[]
  creatorNote?: string
  producers?:   { _key: string; name: string; years?: string; biography?: { name: string; slug?: string } }[]
  images?:      (MagicEffectImage & { _key: string })[]
  artifacts?:   { title: string; slug: string; image?: MagicEffectImage }[]
  books?:       { title: string; year?: number; authors?: (string | null)[] }[]
  sources?:     SourceRef[]
}

const MAGIC_EFFECT_FILTER = `_type == "magicEffect" && isVisible != false && defined(slug.current)`
const MAGIC_EFFECT_CARD = `
  _id, title, "slug": slug.current, summary, year, yearNote, countries, categories,
  "image": images[0]{ asset->{ _ref, url }, alt, caption }
`
const MAGIC_EFFECT_RICH_TEXT = `
  ...,
  _type == "image" => { ..., asset->{ _ref, url } },
  markDefs[]{ ..., "reference": reference->{ "slug": slug.current } }
`

export async function getAllMagicEffects(): Promise<MagicEffectCard[]> {
  return sanityClient.fetch(`
    *[${MAGIC_EFFECT_FILTER}] | order(coalesce(year, 9999) asc, title asc) { ${MAGIC_EFFECT_CARD} }
  `)
}

// Linked docs are fetched with sub-queries so they can be sorted and hidden
// ones (isVisible == false) dropped in one step.
export async function getMagicEffectBySlug(slug: string): Promise<MagicEffect | null> {
  return sanityClient.fetch(`
    *[${MAGIC_EFFECT_FILTER} && slug.current == $slug][0] {
      ${MAGIC_EFFECT_CARD},
      alternativeNames,
      effect[]{ ${MAGIC_EFFECT_RICH_TEXT} },
      history[]{ ${MAGIC_EFFECT_RICH_TEXT} },
      "creators": *[_type == "biography" && _id in ^.creators[]._ref && isVisible != false]{ "name": coalesce(artistName, name), "slug": slug.current },
      creatorNote,
      producers[]{ _key, name, years, "biography": select(biography->isVisible != false => biography->{ "name": coalesce(artistName, name), "slug": slug.current }) },
      images[]{ _key, asset->{ _ref, url }, alt, caption },
      "artifacts": *[_type == "artifact" && _id in ^.artifacts[]._ref && isVisible != false && defined(slug.current)] | order(title asc) { title, "slug": slug.current, "image": mainImage{ asset->{ _ref, url }, alt } },
      "books": *[_type == "book" && _id in ^.books[]._ref && isVisible != false] | order(year asc) { title, year, "authors": authors[]{ "name": coalesce(personRef->name, nameText) }.name },
      sources[] { label, url, sourceRef-> { title, author, type, year, url } }
    }
  `, { slug })
}
