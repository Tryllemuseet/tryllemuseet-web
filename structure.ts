// structure.ts
//
// Egendefinert Studio-navigasjon. Uten dette viser structureTool() alle 30+
// dokumenttyper som én lang, flat liste (rekkefølgen i schemaTypes/index.ts)
// — det er derfor sidepanelet i Studio i dag ikke skiller mellom «dette
// hører til Utstillingen» og «dette hører til Aktiviteter». Grupperingen her
// speiler kommentarene som allerede fantes i schemaTypes/index.ts, bare løftet
// inn i selve UI-et.
//
// Bruker bevisst S.documentTypeListItem() overalt (også for «singleton»-
// sidene) i stedet for å tvinge et fast dokument-ID — de finnes i dag som
// vanlige dokumenter med auto-generert _id, og å anta et fast ID-mønster her
// ville skjult det eksisterende dokumentet i Studio i stedet for å åpne det.
// Rene UI-/navigasjonsendringer — ingen skjema- eller innholdsendringer.
import type { StructureBuilder, StructureResolver } from 'sanity/structure'
import { PRIVATE_ID_PREFIX } from './schemaTypes/privateDoc'
import { GAME_PREVIEW_ID } from './schemaTypes/gamePreview'
import { BAK_TEPPET_PAGE_ID } from './schemaTypes/bakTeppetPage'
import { SUBMISSION_ID_PREFIX } from './schemaTypes/biographySubmission'

// Tryllesett and tryllebeskrivelser must get an ID under the private
// "lukket." path (see schemaTypes/privateDoc.ts), which the Studio's normal
// "create" flow can't do. So the default create button is replaced with one
// whose intent carries a fresh private ID. The child resolver runs each time
// the list is opened, so every visit gets a new ID.
//
// .initialValueTemplates([]) must be the LAST call: every builder method
// returns a clone, and clone() re-infers the default templates (bringing back
// Sanity's own create button, which makes a public UUID) unless the
// instance it's called on already had templates set explicitly.
const privateListItem = (S: StructureBuilder, schemaType: string, title: string, createTitle: string) =>
  S.listItem()
    .title(title)
    .schemaType(schemaType)
    .child(() =>
      S.documentTypeList(schemaType)
        .title(title)
        .menuItems([
          S.menuItem()
            .title(createTitle)
            .intent({
              type: 'create',
              params: { type: schemaType, id: `${PRIVATE_ID_PREFIX}${crypto.randomUUID()}` },
            })
            .showAsAction(true),
        ])
        .initialValueTemplates([]),
    )

// Arrangement: split into upcoming and past by date, so the list editors
// work in doesn't fill up with old events. Nothing is stored or changed on
// the documents (no "archived" field); an event moves to the archive by
// itself once its end (or start, if no end) has passed. The website is
// unaffected: /aktiviteter already has its own Kommende/Tidligere tabs.
const EVENT_ENDS = 'coalesce(endDate, date)'
const eventList = (S: StructureBuilder, title: string, filter: string, direction: 'asc' | 'desc') =>
  S.documentList()
    .title(title)
    .schemaType('event')
    .apiVersion('2024-01-01')
    .filter(`_type == "event" && (${filter})`)
    .defaultOrdering([{ field: 'date', direction }])

const eventListItem = (S: StructureBuilder) =>
  S.listItem()
    .title('Arrangement')
    .schemaType('event')
    .child(
      S.list()
        .title('Arrangement')
        .items([
          S.listItem()
            .title('Kommende arrangementer')
            .child(() => eventList(S, 'Kommende arrangementer', `${EVENT_ENDS} >= now() || !defined(date)`, 'asc')),
          S.listItem()
            .title('Tidligere arrangementer (arkiv)')
            .child(() => eventList(S, 'Tidligere arrangementer (arkiv)', `${EVENT_ENDS} < now()`, 'desc')),
          S.divider(),
          S.documentTypeListItem('event').title('Alle arrangementer'),
        ]),
    )

// Kuratorbord (docs/kuratorbord-concept.md): the queue of Endringsforslag for
// Hvem er hvem, plus worklists of biographies with known gaps. Submissions
// need an ID under the private "forslag." path, so the create button carries
// one (same trick as privateListItem above; .initialValueTemplates([]) last).
const submissionList = (S: StructureBuilder, title: string, filter: string) =>
  S.documentList()
    .title(title)
    .schemaType('biographySubmission')
    .apiVersion('2024-01-01')
    .filter(`_type == "biographySubmission" && (${filter})`)
    .defaultOrdering([{ field: 'submittedAt', direction: 'asc' }])
    .menuItems([
      S.menuItem()
        .title('Nytt endringsforslag')
        .intent({
          type: 'create',
          params: { type: 'biographySubmission', id: `${SUBMISSION_ID_PREFIX}${crypto.randomUUID()}` },
        })
        .showAsAction(true),
    ])
    .initialValueTemplates([])

const biographyWorklist = (S: StructureBuilder, title: string, filter: string) =>
  S.listItem()
    .title(title)
    .child(
      S.documentList()
        .title(title)
        .schemaType('biography')
        .apiVersion('2024-01-01')
        .filter(`_type == "biography" && (${filter})`)
        .defaultOrdering([{ field: 'name', direction: 'asc' }]),
    )

const kuratorbord = (S: StructureBuilder) =>
  S.listItem()
    .title('Kuratorbord')
    .icon(() => '📝')
    .child(
      S.list()
        .title('Kuratorbord')
        .items([
          S.listItem().title('Til vurdering').child(() => submissionList(S, 'Til vurdering', 'status == "til-vurdering"')),
          S.listItem().title('Trenger bedre kilde').child(() => submissionList(S, 'Trenger bedre kilde', 'status == "trenger-kilde"')),
          S.listItem().title('Fra forskningsprosjektet').child(() => submissionList(S, 'Fra forskningsprosjektet', 'origin == "forskning" && status in ["til-vurdering", "trenger-kilde"]')),
          S.listItem().title('Følsomme forslag').child(() => submissionList(S, 'Følsomme forslag', 'sensitive == true')),
          S.listItem().title('Godkjent').child(() => submissionList(S, 'Godkjent', 'status == "godkjent"')),
          S.listItem().title('Avvist').child(() => submissionList(S, 'Avvist', 'status == "avvist"')),
          S.listItem().title('Alle forslag').child(() => submissionList(S, 'Alle forslag', 'true')),
          S.divider(),
          biographyWorklist(S, 'Personer: trenger oppdatering', 'needsUpdate == true'),
          biographyWorklist(S, 'Personer: uten kilder', '!defined(sources) || count(sources) == 0'),
          biographyWorklist(S, 'Personer: uten fødselsår', '!defined(birthDate.year)'),
          biographyWorklist(S, 'Personer: aldri verifisert', '!defined(lastVerified)'),
        ]),
    )

// Studio workspace "Bak teppet" (private "lukket" dataset, see
// sanity.config.ts): the closed-area types and the game rooms.
export const privateStructure: StructureResolver = (S) =>
  S.list()
    .title('Bak teppet')
    .items([
      // Singleton with a fixed private ID: texts on the /bak-teppet entry page.
      S.listItem()
        .title('Om området (forsiden)')
        .schemaType('bakTeppetPage')
        .child(S.document().schemaType('bakTeppetPage').documentId(BAK_TEPPET_PAGE_ID).title('Om området (forsiden)')),
      S.divider(),
      privateListItem(S, 'kitCollection', 'Tryllesett', 'Nytt tryllesett'),
      privateListItem(S, 'kitTrick', 'Tryllebeskrivelser', 'Ny tryllebeskrivelse'),
      S.divider(),
      privateListItem(S, 'kitOriginal', 'Originalbeskrivelser (arkiv)', 'Ny originalbeskrivelse'),
      S.divider(),
      // Det trettende kabinett: answers, hints and explanations must not be
      // in the public dataset (see schemaTypes/gameChapter.ts).
      privateListItem(S, 'gameChapter', 'Kabinettet: Rom', 'Nytt rom'),
      // Singleton with a fixed private ID: the code for the preview link.
      S.listItem()
        .title('Spill: Forhåndsvisning')
        .schemaType('gamePreview')
        .child(S.document().schemaType('gamePreview').documentId(GAME_PREVIEW_ID).title('Spill: Forhåndsvisning')),
    ])

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Innhold')
    .items([

      kuratorbord(S),

      S.divider(),

      S.listItem()
        .title('Sideinnhold')
        .child(
          S.list()
            .title('Sideinnhold')
            .items([
              S.documentTypeListItem('homepage').title('Forside'),
              S.documentTypeListItem('besokPage').title('Besøk oss'),
              S.documentTypeListItem('kursPage').title('Tryllekurs'),
              S.documentTypeListItem('utstillingPage').title('Utstilling (innledning)'),
              S.documentTypeListItem('tryllebutikkenPage').title('Tryllebutikken'),
              S.documentTypeListItem('barnPage').title('Barnesiden'),
              S.documentTypeListItem('aktiviteterPage').title('Aktiviteter (Hva skjer)'),
              S.documentTypeListItem('tryllehistoriePage').title('Tryllehistorie'),
              S.documentTypeListItem('hvemErHvemPage').title('Magiens Hvem er Hvem'),
              S.documentTypeListItem('ressurserPage').title('Ressurser'),
              S.documentTypeListItem('omOssPage').title('Om oss'),
              S.documentTypeListItem('kontaktPage').title('Kontakt'),
              S.documentTypeListItem('personvernPage').title('Personvern'),
            ]),
        ),

      S.divider(),

      S.listItem()
        .title('Utstillingen')
        .child(
          S.list()
            .title('Utstillingen')
            .items([
              S.documentTypeListItem('tema').title('Tema'),
              S.documentTypeListItem('legend').title('Fordypning'),
              S.documentTypeListItem('artifact').title('Artefakt'),
              S.documentTypeListItem('magicOrganization').title('Trylleforening'),
              S.documentTypeListItem('organizationRole').title('Verv og æresbevisninger'),
              S.documentTypeListItem('historicalSection').title('Historisk seksjon (tabell)'),
              S.documentTypeListItem('qrCode').title('QR-kode'),
            ]),
        ),

      S.listItem()
        .title('Magic Club')
        .child(
          S.list()
            .title('Magic Club')
            .items([
              S.documentTypeListItem('magicClubEdition').title('Magic Club — kveld'),
            ]),
        ),

      S.listItem()
        .title('Aktiviteter')
        .child(
          S.list()
            .title('Aktiviteter')
            .items([
              S.documentTypeListItem('trick').title('Triks (Lær et triks)'),
              S.documentTypeListItem('comicStory').title('Interaktiv historie (tegneserie)'),
              eventListItem(S),
              S.divider(),
              S.documentTypeListItem('quizConfig').title('Quiz: Innstillinger'),
              S.documentTypeListItem('quizTheme').title('Quiz: Tema'),
              S.documentTypeListItem('quizQuestion').title('Quiz: Spørsmål'),
              S.divider(),
              S.documentTypeListItem('gameConfig').title('Kabinettet: Innstillinger'),
              // The rooms (with answers and hints) are in the "Bak teppet
              // (lukket)" workspace (privateStructure above), not here.
              S.divider(),
              S.documentTypeListItem('farmGameConfig').title('Tryllegården: Innstillinger'),
              S.documentTypeListItem('farmSeason').title('Tryllegården: Sesong'),
              // The tricks' methods are tryllebeskrivelser in the "Bak teppet
              // (lukket)" workspace; a season only names them by slug.
              S.divider(),
              S.documentTypeListItem('godeRadConfig').title('Gode råd'),
              // Tryllesett and tryllebeskrivelser are in the "Bak teppet"
              // workspace (privateStructure below), not here.
            ]),
        ),

      S.listItem()
        .title('Arkivet')
        .child(
          S.list()
            .title('Arkivet')
            .items([
              S.documentTypeListItem('biography').title('Magiker — Hvem er hvem'),
              S.documentTypeListItem('whoKnew').title('Visste du at'),
              S.documentTypeListItem('story').title('Historie'),
              S.documentTypeListItem('tvAppearance').title('TV-opptreden'),
              S.documentTypeListItem('historicalClip').title('Historisk TV-opptak'),
              S.documentTypeListItem('youtubeSource').title('YouTube-kilde'),
              S.documentTypeListItem('historiskeKlippNb').title('Historisk avisartikkel'),
              S.documentTypeListItem('worldRecordTrick').title('Verdensrekord-triks'),
              S.documentTypeListItem('competitionResult').title('Konkurranseresultat'),
              S.documentTypeListItem('magicEffect').title('Trylleeffekt'),
              S.documentTypeListItem('book').title('Bok'),
              S.documentTypeListItem('source').title('Kilde'),
            ]),
        ),

      S.listItem()
        .title('Om oss')
        .child(
          S.list()
            .title('Om oss')
            .items([
              S.documentTypeListItem('mediaAppearance').title('Tryllemuseet i media'),
              S.documentTypeListItem('partner').title('Partner / Sponsor'),
            ]),
        ),

      S.listItem()
        .title('Infoskjerm')
        .child(
          S.list()
            .title('Infoskjerm')
            .items([
              S.documentTypeListItem('signageConfig').title('Infoskjerm – konfigurasjon'),
              S.documentTypeListItem('signageQuote').title('Infoskjerm – sitat'),
              S.documentTypeListItem('signageVideo').title('Infoskjerm – video'),
            ]),
        ),

      S.divider(),

      S.documentTypeListItem('siteConfig').title('Globale innstillinger'),
      S.documentTypeListItem('siteNavigation').title('Sitenavigasjon'),

    ])
