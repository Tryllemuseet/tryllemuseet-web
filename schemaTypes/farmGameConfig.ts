// schemaTypes/farmGameConfig.ts
//
// Settings for the children's game "Tryllegården" (/barn/tryllegarden).
// Concept: docs/tryllegarden-concept.md. Public dataset: nothing here is
// secret. The game's texts and places are season packs (farmSeason.ts); the
// tricks' methods are tryllebeskrivelser in the "Bak teppet (lukket)"
// workspace.
import { defineType, defineField } from 'sanity'

export const farmGameConfig = defineType({
  name: 'farmGameConfig',
  title: 'Tryllegården: Innstillinger',
  type: 'document',
  icon: () => '🏡',
  description:
    'Én felles innstilling for barnespillet «Tryllegården». Opprett bare ett dokument av denne typen.',
  fields: [
    defineField({
      name: 'isActive',
      title: 'Spillet er aktivt',
      type: 'boolean',
      initialValue: false,
      description:
        'Hovedbryteren. Av: /barn/tryllegarden viser «kommer snart», og spillet er ikke lenket fra barnesiden. På: spillet er åpent for alle. For å teste mens bryteren er av: bruk forhåndsvisningslenken fra «Bak teppet (lukket)» → «Spill: Forhåndsvisning», med adressen /barn/tryllegarden?forhandsvisning=<kode>.',
    }),

    defineField({
      name: 'activeSeason',
      title: 'Sesong som vises',
      type: 'string',
      initialValue: 'jul',
      description:
        'Nøkkelen til sesongen som spilles nå, for eksempel «jul». Julesesongen ligger ferdig i koden; andre sesonger lages som «Tryllegården: Sesong» med samme nøkkel som skrives her.',
      validation: R => R.regex(/^[a-z0-9-]+$/).error('Bare små bokstaver, tall og bindestrek.'),
    }),

    defineField({
      name: 'farmName',
      title: 'Gårdens navn',
      type: 'string',
      initialValue: 'Tryllegården',
      description: 'Settes inn der tekstene har {gard}. Standard er «Tryllegården»; enkelte tekster hinter med «(Årvoll gård?)» eller «(på Årvoll?)» for å knytte spillet til der Tryllemuseet holder til.',
    }),
    defineField({
      name: 'girlName',
      title: 'Navn på tryllejenta',
      type: 'string',
      initialValue: 'Tiril',
      description: 'Settes inn der tekstene har {jente}. Kan byttes når som helst; ingen tekster må skrives om.',
    }),
    defineField({
      name: 'boyName',
      title: 'Navn på tryllegutten',
      type: 'string',
      initialValue: 'Trym',
      description: 'Settes inn der tekstene har {gutt}.',
    }),

    defineField({
      name: 'teaserLabel',
      title: 'Spill-teaser på barnesiden: liten etikett',
      type: 'string',
      description: 'Lille teksten over tittelen i teaseren på /barn. Tomt felt gir «Spill».',
    }),
    defineField({
      name: 'teaserTitle',
      title: 'Spill-teaser på barnesiden: tittel',
      type: 'string',
      description: 'Tomt felt gir sesongens tittel (for eksempel «Jul på Tryllegården»).',
    }),
    defineField({
      name: 'teaserText',
      title: 'Spill-teaser på barnesiden: tekst',
      type: 'text',
      rows: 3,
      description: 'Teksten i teaseren på /barn. Tomt felt gir standardteksten. Endringer vises etter neste bygg av nettstedet.',
    }),
    defineField({
      name: 'teaserButton',
      title: 'Spill-teaser på barnesiden: knappetekst',
      type: 'string',
      description: 'Tomt felt gir «Spill nå».',
    }),

    defineField({
      name: 'voiceEnabled',
      title: 'Stemmer og opplesning er på',
      type: 'boolean',
      initialValue: true,
      description:
        'Hovedbryteren for lyd i spillet: de innspilte stemmene og nettleserens opplesning. Av: ingen lyd noe sted, og høyttaler-knappene og «Les for meg» skjules. Endringen vises etter noen minutter.',
    }),
    defineField({
      name: 'voiceOffScreens',
      title: 'Steder og sider uten lyd',
      type: 'array',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'Startsiden', value: 'start' },
          { title: 'Kartet', value: 'kart' },
          { title: 'Finalen og Nisseloftet', value: 'finale' },
          { title: 'Tunet', value: 'tunet' },
          { title: 'Fjøset', value: 'fjoset' },
          { title: 'Låven', value: 'laven' },
          { title: 'Stallen', value: 'stallen' },
          { title: 'Bakstehuset', value: 'bakstehuset' },
          { title: 'Stua', value: 'stua' },
          { title: 'Stabburet', value: 'stabburet' },
          { title: 'Lyktestien', value: 'lyktestien' },
          { title: 'Klokketårnet', value: 'klokketarnet' },
          { title: 'Skogen', value: 'skogen' },
          { title: 'Porten', value: 'porten' },
          { title: 'Sykkelverkstedet', value: 'sykkelverkstedet' },
          { title: 'Fuglehuset', value: 'honsehuset' },
          { title: 'Tryllemuseet', value: 'tryllemuseet' },
        ],
      },
      description:
        'Kryss av de stedene eller sidene som ikke skal ha lyd, for eksempel mens en stemme ikke er godkjent ennå. Gjelder samtalene, oppgavene, hintene og triksene på stedet. Sider som ikke er avkrysset har lyd så lenge hovedbryteren over er på.',
    }),

    defineField({
      name: 'feedbackUrl',
      title: 'Skjema for tilbakemeldinger (lenke)',
      type: 'url',
      validation: (r) => r.uri({ scheme: ['https'] }),
      description:
        'Lenke til et Microsoft Forms-skjema der voksne kan melde fra om feil og gi tilbakemelding. Tomt felt: knappen «Meld fra om feil» vises ikke. Bruk gjerne en forhåndsutfylt lenke der svarene er plassholdere: {sted}, {niva}, {fremgang}, {enhet}, {nettleser} og {versjon}. Spillet bytter dem ut med det barnet holdt på med. Se docs/tryllegarden-tilbakemelding.md.',
    }),

    defineField({
      name: 'comingSoonTitle',
      title: '«Kommer snart»-tittel',
      type: 'string',
      description: 'Vises mens spillet er av. Tomt felt gir standardteksten.',
    }),
    defineField({
      name: 'comingSoonText',
      title: '«Kommer snart»-tekst',
      type: 'text',
      rows: 3,
    }),

    defineField({
      name: 'englishEnabled',
      title: 'Vis engelsk språkvalg i spillet',
      type: 'boolean',
      initialValue: false,
      description:
        'Knappene i spillet finnes på engelsk, men stedenes tekster må oversettes i sesongen (feltene merket «engelsk») før denne slås på. Tekster uten oversettelse vises på norsk.',
    }),
  ],

  preview: {
    select: { isActive: 'isActive', season: 'activeSeason' },
    prepare({ isActive, season }: { isActive?: boolean; season?: string }) {
      return {
        title: 'Tryllegården: Innstillinger',
        subtitle: `${isActive ? '🟢 Aktivt' : '⚪ Ikke aktivt (kommer snart)'} · sesong: ${season || 'jul'}`,
      }
    },
  },
})
