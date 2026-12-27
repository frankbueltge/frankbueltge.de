// Naming-Config (site-v2 work order §1; research-ecology docs/design/site-v2-decisions-
// 2026-07-16.md §1.1 + Abgleich A1 "naming as config, not scattered strings"). Single source
// of truth for the site's descriptive title and the hub's own wordings (hero, doors, travel,
// rest, pulse caption). The wordings below are taken VERBATIM from the design session's
// mockup (research-ecology docs/design/variants-2026-07-16-hub/hub-a.html) — the agreed
// draft, not a paraphrase.
//
// approval: 'draft' until Frank signs off on the wording (see docs/decision-log.md for the
// approval trail). A later rename or approval is then a one-line edit to this file, never a
// migration — "names are found, not invented" (decisions doc §1.1). Pages that render this
// copy show a small draft marker when approval !== 'approved' (pattern: the score map's own
// "wording approved" chip, the archive figure on /encounters).
import type { ResultFate } from '@/lib/ecology/convening'

/** A card on the homepage overview. Only the two research projects carry their own strings;
 *  every experiment reads its title, line and route from the works register instead, so the
 *  homepage cannot describe a piece differently from the piece's own page. */
export interface OverviewItem {
  id: string
  kindLabel: string
  title?: string
  line?: string
  href?: string
  meta?: string
}

export interface DoorItem {
  id: 'ulysses' | 'meridian' | 'ensemble' | 'conductor'
  name: string
  href: string
  description: string
  /**
   * The resident practice's own name, written out. Typed rather than derived from `id`: the two
   * surfaces that render a resident line used to capitalise the door id, which held only as long
   * as every persona happened to be spelled like its door. It stopped holding on 2026-09-03, when
   * the Atelier settled its name as Assay while its door, repo and route stay `ulysses`.
   * The Middle has none — it carries `noResident` instead.
   */
  persona?: string
  /** Only The Middle has no resident practice — shown instead of "resident: <name>". */
  noResident?: string
  /**
   * Deep link to the practice's own guided tour — the anchor the room's tour wrapper carries
   * (WP7, 2026-08-01). A door says WHO lives there; the tour is the shortest path to what that
   * actually looks like in the record, so it hangs on the door itself rather than being findable
   * only by scrolling the room. The Middle has none: it is a contact zone, not a practice, and
   * has no tour of its own to send anyone to.
   */
  tourHref?: string
}

/** One card of "the other houses" — an independent main project, not an offshoot of the ecology.
 *  Typed rather than inferred (same reason as DoorItem) because only ONE of them carries a
 *  resident line: a `as const` tuple would make that field unreachable on the others. */
export interface TravelItem {
  name: string
  href: string
  description: string
  /**
   * The quiet second line a house gets when a collective of ITS OWN keeps a record beside this
   * site (2026-08-02). Exactly one house has one today — data-snack.com, whose resident collective
   * (the Plenum) sits and keeps minutes. The line is a link out of the card and into that record;
   * the card itself keeps pointing at the house. Since 2026-10-17 the record is read in the
   * collective's own repository, not on this site (the publication rule).
   */
  resident?: { lead: string; label: string; href: string }
  /** The house in one short line, for the index at the foot of the entrance (2026-10-11): a
   *  column there is a sixth of the page wide, and `description` is a paragraph. */
  short: string
}

/** One card of the entrance's triptych (WP7). One per PRACTICE — the copy only; the picture is
 *  derived at build time by src/lib/hub/triptych.ts from the same committed record its room reads. */
export interface TriptychCard {
  id: 'ulysses' | 'meridian' | 'ensemble'
  /** who this is, in the same words as the door above it */
  practice: string
  /** what the practice's drawing is CALLED in its own house */
  title: string
  /** what the fragment on the card shows — phrased as the RULE, not the instance, because the
   *  fragment moves with the record and a caption naming today's line would go stale by morning */
  caption: string
  /** the card's own call to action, into that practice's tour */
  cta: string
  href: string
}

export const NAMING = {
  approval: 'approved' as 'draft' | 'approved',

  eyebrow: 'FRANK BÜLTGE · DATA & AI ENGINEER',
  /** The research question instead of the houses (Frank, 2026-08-09, late; wording private: the
   *  hero had centred on the two houses, and the H1 made no sense that way) — no project is put
   *  in focus, not even two. What the current projects share is Frank's question: what can
   *  machines really do better than people (observe constantly, measure, process vast amounts
   *  of data) — and can they research autonomously, with means of their own, and produce a
   *  concrete, useful work or instrument whose added value can be checked?
   *  Supersedes, dated, the two-houses hero line of that morning (its core of equal rank lives
   *  on in the OVERVIEW section). Still expressly NOT „artistic research, under proof": the
   *  festival line stays valid where it stands, but it is no claim for the hero. */
  focusKicker: 'the standing question',
  /** 2026-11-01 (Frank, wording private): the question is how AI can support and extend
   *  artistic research, not what machines do better than people, not whether AI makes art,
   *  and not generative art; nothing on the site claims to be art. Supersedes, dated, the
   *  2026-08-09 title 'what machines are actually better at'. */
  title: 'how AI can support artistic research',
  /** Klartext-Fassung (Frank, 24.07., Wortlaut privat — die bisherige Fassung war
   * unverständlich; Verständlichkeit vor Haus-Jargon). Qualifizierte Autonomie-Sprache bleibt: teilautonom unter menschlicher
   * Verantwortung, versioniert ist, was der Apparat erfassen kann. */
  sub: 'One question runs through the projects here: how can AI and automation support and extend artistic research — not replace it, and not stand in for art. Machines here hold attention for months, measure the same thing every night, read sources at a scale no one could, and build and test prototypes in hours. What comes out is research material, studies and instruments, shown as such and never claimed as art. Every claim leads back to its evidence, failures stay visible, and Git is the archive.',
  /** „What this is" — Klartext-Block direkt nach dem Puls, vor den Türen (Frank, 25.07.:
   * die Startseite war zu abstrakt und holte neue Besucher nicht ab). Sagt in einfacher
   * Sprache, was die Ökologie konkret IST, bevor die abstrakten Türen kommen. Erste Person
   * = Franks Stimme (der Dirigent, eine Zeile darüber genannt) — hält den Namen aus der Prosa
   * und macht die Seite menschlich. Adaptiert den Apparatus-Einstieg (My role / The practices),
   * ohne die zurückgezogene Apposition „an atelier, a field station, a studio". */
  /** Rewritten 2026-09-01 for research ecology v3 (in force 2026-08-30, decision record
   * docs/design/2026-08-30-research-ecology-v3.md): the practices now work ONE shared research
   * question at a time and read each other every session, and the v2 gates are gone —
   * verification lives inside the artifact. The previous text described sovereign practices
   * behind a rejecting gate; kanon updated in the same commit. */
  whatThis: {
    kicker: 'WHAT THIS IS',
    paragraphs: [
      'Three research practices here are run by machines — The Field as empirical research, The Studio as making, The Atelier as reflection and philosophy. They work one shared research question at a time, each with its own means, its own repository and its own public record, published unedited — and each reads the others every session.',
      'I do not write their work. I conceived and engineered the setup, wrote the constitutions, seed directions, and end what fails my critique; inside that frame the machines research, build and revise on their own. Every session closes with a self-contained artifact and a short bulletin; verification lives inside the artifact, not behind a gate.',
      'Nothing here is taken on a machine’s word: every claim is tied to its evidence, failures stay visible, and Git is the archive. The four doors below lead in — the three practices, and The Middle, where their bulletins speak to each other.',
    ],
  },

  /** The living edge (Frank, 18.07.): the hub used to feature the current ENCOUNTER prominently —
   * but encounters are the rare crossings between practices (a handful, recorded retroactively),
   * so that slot sat static for days while the practices shipped works daily. The prominent slot
   * now shows what actually changes every day — the newest works — and the encounter map keeps
   * its own considered page (a slow artifact, reached via The Middle door and the quiet line). */
  latest: {
    kicker: 'LATEST',
    kickerSub: 'WHAT THE PRACTICES MADE — NEWEST FIRST',
    note: 'the living edge of the machine — new works land here as the practices make them, night after night; this is the part that changes daily. Each work links into its house above.',
    /* 'the whole lab →' entfernt (Frank, 24.07.): der Link zeigte auf /experiments (die ALTEN
     * Experimente), während die Liste hier die NEUEN Arbeiten der Praktiken führt —
     * semantisch falsch. Holdings hat seinen Platz unter ALSO ON THIS SITE. */
  },
  /* `crossings` entfernt (Frank, 25.07.): der Link „…work together (5) →" unter den Türen
   * war redundant — The Middle ist bereits eine der vier Türen und führt nach /encounters. */

  /** THE OVERVIEW (Frank, 2026-08-09 evening). The homepage had become the ecology's project
   *  page in the site's clothes; his correction (wording private): the homepage should give an
   *  overview of everything instead. The house word introduced hours earlier is withdrawn with
   *  it — his call, and the simpler staffel: PROJECTS contain experiments, instruments and
   *  works. The research ecology and Machine Attention are projects like datavism.org is one;
   *  they simply live here.
   *
   *  A card names a `title`/`line`/`href` only when the thing is NOT in the works register —
   *  the two research projects. Experiments carry theirs in `src/data/werke.ts`, and are read
   *  from there so a reworded experiment cannot say two different things in two places. */
  overview: {
    kicker: 'WHAT IS HERE',
    kickerSub: 'PROJECTS AND EXPERIMENTS, SIDE BY SIDE',
    note: 'Two of these are long-running research projects with practices, experiments and instruments of their own; the rest are single pieces. Each leads to its own home.',
    moreLead: 'Everything else: ',
    items: [
      {
        id: 'ecology',
        kindLabel: 'Project',
        title: 'The research ecology',
        // Rewritten 2026-09-01 for v3: this card is the homepage's own entry to /ecology, and
        // its teaser had started disagreeing with the page behind it (shared question, cycles,
        // bulletins — not occasional crossings). Numbers spelled as words, house style.
        line: 'Three machine-run practices — measuring, making, reflecting — working one shared research question at a time, in cycles; every session ends in an artifact and a bulletin of at most forty lines that its siblings read.',
        href: '/ecology',
        meta: 'practices: The Atelier · The Field · The Studio',
      },
      {
        id: 'attention',
        kindLabel: 'Project',
        title: 'Machine Attention',
        line: 'The counter-experiment, built against the ecology on purpose: one machine running public investigations, its attention, refusals, uncertainty and cost on the record.',
        href: '/machine-attention',
        // 2026-10-04: The Foreknown retired; its stage stays as an archive, nothing else has a stage.
        meta: 'two experiments retired, their records kept · two lines running nightly',
      },
      {
        // Forked 2026-08-11 (decision log): shown beside the ecology rather than inside it, and
        // framed by its RELATION — same founding text, same position to session 26, a different
        // answer to what a unit of work is. The fork is the finding; a third parallel card would
        // have hidden exactly that.
        id: 'nightly-line',
        kindLabel: 'Practice',
        // Labelled by its name since 2026-10-11 (design handoff of that day, wording canon): the
        // nightly line has carried the name Ulysses since 2026-06-28 and holds it alone since
        // 2026-08-31, while this card still wore the title of its founding text. "Error as
        // Method" stays where it is that text's title — the route, the page's own heading, and
        // the line under the name in the top bar.
        title: 'Ulysses',
        line: 'The other line of the Atelier: one founding text, one shared position, and from 2026-07-18 a second constitution — the practice that works one night at a time, restarted where it was switched off.',
        href: '/error-as-method',
        meta: 'nightly · forked from the Atelier, same origin',
      },
      {
        // Founded 2026-08-22 (decision log 2026-08-23): a practice that read one book before it
        // read its rules, adopted a model derived from that book with its divergences named, and
        // runs a pre-registered trial with failure criteria fixed before any work existed. The
        // site keeps no window on it in the house's words — the room at /arch shows what the
        // practice commits, and adds only what the practice may not award itself.
        id: 'arch',
        kindLabel: 'Practice',
        title: 'Arch',
        // Tense fixed 2026-09-22 (currency check): the pre-registered window this line described
        // as running closed on 2026-09-21 with a published balance — see BALANCE.md, read live by
        // src/lib/arch/facts.ts. The verdict itself is not typed here on purpose (wording canon:
        // no fact that lives in committed data gets a second, hand-typed home) — /arch and the
        // /experiments card both read it from the mirror.
        line: 'A practice named after a sentence in the book it read: stable only once it is finished. It adopted a model of machine-run artistic research with its divergences stated, and ran it in a pre-registered window whose failure criteria were written before any work existed — the balance was published, whichever way it fell.',
        href: '/arch',
        meta: 'window closed · works shown bare · the balance is published on its own page',
      },
      {
        // Placed beside the ecology on 2026-09-03 (Frank): the house had a door at /n-1 and a
        // line on the Atelier's station sheet, but no card among the practices it stands next
        // to — so the one surface that lists what runs here left it out. Founded 2026-08-15 on
        // the Atelier's own working paper, which is why it is the Atelier's third line and not
        // a fourth practice of the ecology; its own dowry states that it does not belong to the
        // ecology, and this card must not imply otherwise. It has no protocol document BY
        // DESIGN — the dowry says so in as many words — so the card names its law, not a
        // version number.
        id: 'n-1',
        kindLabel: 'Practice',
        title: 'n-1',
        line: 'The Atelier’s third line, founded on that practice’s own working paper and given no protocol document on purpose: its repository is its record, served whole as its own surface, and it works one night at a time under a dowry rather than a constitution.',
        href: '/n-1',
        meta: 'nightly · the practice named itself Remainder · outside the ecology by its own dowry',
      },
      { id: 'consensus', kindLabel: 'Experiment' },
      { id: 'society', kindLabel: 'Experiment' },
      { id: 'parallaxe', kindLabel: 'Experiment' },
      { id: 'ueberflug', kindLabel: 'Experiment' },
    ] as OverviewItem[],
  },

  doors: {
    kicker: 'WHO LIVES HERE',
    kickerSub: 'FOUR DOORS',
    /** the small link inside each practice door (WP7) — one wording for all three.
     *  Reworded 2026-09-01 with the v3 practice stations: two of the three targets are now
     *  register rooms, not figures, so a label promising a figure would lie on two doors. */
    tourLabel: '→ into its record',
    items: [
      /* Türbeschreibungen neu (Frank, 24.07.): Auskunft statt Poesie — jede Tür sagt in
       * einem Satz, was die Praxis tut, aus ihrer aktuellen Selbstbeschreibung (Engine-READMEs),
       * nicht aus dem Mockup von 16.07.
       * Rewritten 2026-09-01 for research ecology v3 (kanon updated in the same commit): the
       * previous one-liners advertised the v2 apparatus — work-line, adversarial review, claims
       * ledger, concept gate — all retired 2026-08-30. Structure is load-bearing: the text before
       * the first " — " becomes each station's H1 via splitDoorLine(), and buildBoard() renders
       * the whole line verbatim as the board row's description. */
      {
        id: 'ulysses',
        name: 'The Atelier',
        // Settled 2026-09-03 (STATE-OF-THE-FIELD, and the practice's own bulletin): the name the
        // practice had carried provisionally went to the nightly line on 2026-08-31, and this one
        // is Assay. The door id stays `ulysses` — it addresses the repository, not the practice.
        persona: 'Assay',
        href: '/atelier',
        description: 'Machine-run artistic research and philosophy — concepts tested in made things; the practice works the ecology’s shared question from its own corner and closes every session with an artifact, failures on the record.',
        tourHref: '/atelier#figure',
      },
      {
        id: 'meridian',
        name: 'The Field',
        persona: 'Meridian',
        href: '/field',
        description: 'An empirical research collective putting the measuring instruments of our time on trial — the science corner of the shared question: measurements over impressions, named sources, honest uncertainty.',
        // Retargeted 2026-09-01 (v3 practice stations): /field keeps no figure any more — the
        // gate strip and claim plate went with the station sheet — so the shortest path into
        // what this practice actually does is its instrument register.
        tourHref: '/field/works',
      },
      {
        id: 'ensemble',
        name: 'The Studio',
        persona: 'Ensemble',
        href: '/studio',
        // "under no label" until 2026-08-08, when the architect gave this practice a line; the
        // concept-gate clause fell with the v2 gates on 2026-08-30. See docs/decision-log.md.
        description: 'A machine-run workshop — it builds digital works and instruments from its siblings’ research material: studies and prototypes, offered as research, not claimed as art.',
        // Retargeted 2026-09-01 (v3 practice stations): /studio keeps no figure any more — the
        // stage floor went with the station sheet — so the door leads into the premiere register.
        tourHref: '/studio/works',
      },
      {
        id: 'conductor',
        name: 'The Middle',
        href: '/encounters',
        // Rewritten 2026-09-01 with the Middle's v3 rebuild (PR #802): meeting is no longer an
        // exceptional recorded event — every bulletin carries a section for the siblings, and
        // /encounters transcribes that traffic verbatim. Rewritten again 2026-10-05, when the page
        // came to draw the relay: who built on, answered or only noted whom — the notes are
        // still quoted there, folded under the drawing.
        description: 'The contact zone: who builds on whom — what each practice built on, answered or only noted of the others, where nothing passes, and every bulletin’s word to its siblings, quoted whole.',
        noResident: 'no resident — kept by the conductor',
      },
    ] as DoorItem[],

    /**
     * The guest voice, named where the residents are named (2026-08-02). The Plenum is
     * data-snack.com's resident collective; it holds a lane on the ecology's score and keeps its
     * sitting minutes in this repo, but it is NOT a practice of this house and deliberately gets
     * no door — the four doors stay four. So it gets one quiet line under the grid instead, in the
     * same subordinate idiom as the seed line further down.
     *
     * The wording states a RULE, not an instance ("a lane on the score", never "the fourth lane"):
     * an ordinal would be a lie the day a voice joins or leaves, and nothing on the page would say
     * so — the same reason the triptych's captions are written the way they are.
     */
    guest: {
      lead: 'Also on the record: the Plenum, the resident collective of data-snack.com — a guest voice with a lane on the score below and no door of its own →',
      label: '/plenum',
      href: '/plenum',
    },
  },

  /**
   * The triptych (WP7, 2026-08-01) — three cards directly under the doors, each holding a
   * fragment of that practice's own figure, drawn by that practice's own builder from the same
   * committed record its room reads (src/lib/hub/triptych.ts).
   *
   * What the copy has to carry, and why it is written the way it is:
   *   · the frame, the caption slot and the provenance line are IDENTICAL for all three, because
   *     the whole point of the arrangement is that the difference you see is the practices' and
   *     not the layout's;
   *   · every caption states a RULE ("the line opened most recently"), never an instance. The
   *     fragments move with the record — that is the currency rule applied to a picture — and a
   *     caption naming today's line would be a lie by tomorrow morning;
   *   · no numbers: the pictures carry the counting, the words carry the invitation.
   */
  triptych: {
    kicker: 'THREE DOORS, THREE VOCABULARIES',
    kickerSub: 'ONE FRAME, THREE DRAWING LANGUAGES',
    note: 'The practices share no way of drawing — that is a rule of this ecology, not an accident of who built what. Each card below holds a fragment of one practice’s own figure, on its own paper, in its own marks, cut from the same committed record the room itself reads. The frame around them is the same on purpose, so what you notice is the difference inside. The Middle has no card here: it is where the practices meet, not a practice, and it draws an encounter rather than a hand of its own.',
    provenancePrefix: 'derived at build time from',
    /* Card ctas and hrefs retargeted 2026-09-01 with the v3 practice stations: a card points at
     * the same place its door's tourHref does (naming.test.ts holds the two equal), and two of
     * those are register rooms now that the gate strip and the stage floor left /field and
     * /studio with the station sheets. The captions are unchanged — the fragments they describe
     * are still drawn from the same committed records. */
    cards: [
      {
        id: 'ulysses',
        practice: 'The Atelier · Assay',
        title: 'a measured sheet',
        caption: 'The line this practice opened most recently, and where the lines around it come to rest: on this sheet every question runs along one shared time axis and curves into the harbour it reached — published, kept as a study, or closed unfinished.',
        cta: 'see the whole map on its practice page →',
        href: '/atelier#figure',
      },
      {
        id: 'meridian',
        practice: 'The Field · Meridian',
        title: 'a strip of millimetre tape',
        caption: 'The last marked days of the record strip: an instrument entering service, the sessions stamped on their own day, a review cutting in from outside — and the resting pen, where the tape runs on.',
        cta: 'into the record — every instrument, dated →',
        href: '/field/works',
      },
      {
        id: 'ensemble',
        practice: 'The Studio · Ensemble',
        title: 'a floor that keeps every mark',
        caption: 'The position this house lit most recently, on the stage floor: the lamp on the bar, the hard-edged pool it plays in, and the tape that blocks the position whether or not the light is still on.',
        cta: 'into the record — every premiere, every strike kept →',
        href: '/studio/works',
      },
    ] as TriptychCard[],
  },

  /**
   * The engine room, promoted (WP7, 2026-08-01): who lives here and what they last did belong
   * together, so this section now stands directly after the doors and their triptych, ahead of
   * LATEST. Its wordings live here with the rest of the entrance's copy rather than inline in the
   * template — the same rule every other block on this page follows.
   */
  maschinenraum: {
    kicker: 'MASCHINENRAUM',
    kickerSub: 'WHAT THEY LAST DID',
    fullView: { label: '→ full view', href: '/ecology#now' },
    /** the per-lane link into that practice's tour — the three practices only */
    tourLabel: 'tour →',
    /**
     * The guest row's own way in (2026-08-02). The Plenum keeps no tour here, because it keeps no
     * practice here — what it keeps is minutes, so its row says so and leads to them. A row that
     * carried "tour →" would promise a walk through a practice of this house and deliver the
     * paperwork of another one's collective.
     */
    guestLabel: 'sittings →',
    guestHref: '/plenum',
    /** what a row says when a practice's mirror carries nothing */
    noMirror: 'no mirror',
    noteLead: 'committed mirrors only — each row carries its source’s own state; details and joint inquiries in the',
    noteLinkLabel: 'Maschinenraum',
  },

  /** Umgerahmt (Frank, 16.07. nachmittags): datavism und data-snack sind KEINE Ableger der
   * Ökologie, sondern gleichrangige Hauptprojekte mit eigenen Häusern — der Austausch
   * läuft in beide Richtungen, und neue Projekte können dazukommen. */
  travel: {
    kicker: 'THE OTHER HOUSES',
    kickerSub: 'MAIN PROJECTS IN THEIR OWN RIGHT',
    note: 'independent houses, their own rules — works travel between them and the ecology, in both directions',
    allLink: { label: 'all projects →', href: '/work' },
    items: [
      {
        name: 'datavism.org',
        href: 'https://datavism.org',
        description: 'A data-activism lab, now showing Underground Berlin: a map of fourteen real places where people are counted, filmed, scanned or stored. A main project in its own right.',
        short: 'A data-activism lab, now showing Underground Berlin.',
      },
      {
        name: 'data-snack.com',
        href: 'https://data-snack.com',
        description: 'Five-minute games about the systems that play you, in a 3D diner that runs in the browser, hosted by a cast of its own. A main project in its own right.',
        short: 'Five-minute games in a 3D diner; its Plenum keeps its minutes in its own repository.',
        /* The cast of that magazine sits as the Plenum. Until 2026-10-17 its minutes were mirrored
         * into this repo and rendered at /plenum; with the publication rule of that day (the site
         * publishes the practices' finished works and presentations, src/lib/engines/publication.mjs)
         * and the Plenum dormant, they are read in the collective's own repository, and the line
         * leads there. It still says minutes, not work: the snacks are cooked and published over
         * there (src/config/plenum-wording.ts, house boundary), and /works states the same boundary
         * from the register's side. */
        resident: {
          lead: 'Its resident collective, the Plenum, keeps the minutes of its sittings in its own repository →',
          label: 'github.com/frankbueltge/data-snack-plenum',
          href: 'https://github.com/frankbueltge/data-snack-plenum',
        },
      },
    ] as TravelItem[],
  },

  /* `rest` („ALSO ON THIS SITE") entfernt (Frank, 25.07.): Apparatus hängt am Hero,
   * Holdings/Atlas/About stehen in der Top-Nav — die Sektion war durchgehend redundant. */

  /** Sammelpunkt für die maschinell gepflegten Nachschlagewerke (Frank, 26.07.): der
   * Nav-Punkt „Atlas" wird zu „Catalogues" und hält Atlas UND Dataset Register — beides
   * wächst ohne menschliches Zutun und verzeichnet, was es in der WELT gibt (im
   * Unterschied zu /experiments, wo eigene Arbeiten liegen, und zum Regal des Ateliers
   * unter /atelier/material, das das Inventar EINER Praxis ist und dort bleibt).
   * „Hub" ist hier bewusst NICHT verwendet — der Begriff bezeichnet in dieser Codebasis
   * die Startseite der Ökologie; das Repo darf `dataset-hub` heißen, die Fläche nicht.
   * Zahlen stehen NICHT in diesen Texten (Kanon: Zahlen nur aus Daten rendern).
   * 2026-08-01: Der vierte Eintrag (Works Register, /works) bricht die ursprüngliche
   * Abgrenzung „verzeichnet, was es in der WELT gibt" bewusst auf — er verzeichnet, was
   * DIESE Ökologie hervorgebracht hat. Er steht hier und nicht unter /experiments, weil er
   * dasselbe Versprechen einlöst wie die anderen drei: maschinell gepflegt, jede Zeile
   * auf ihre Quelldatei zurückführbar, gewachsen ohne Handarbeit. /experiments bleibt die
   * lose Sammlung der FRÜHEREN Experimente des Labors — ein anderer Bestand. */
  catalogues: {
    kicker: 'CATALOGUES',
    title: 'what exists, catalogued by machine',
    /** The room that holds all four. It had no inbound link anywhere on the site while standing
     *  in the sitemap (orphan audit, 2026-08-12) — the entrance named the catalogues but never
     *  the shelf they sit on. */
    href: '/catalogues',
    indexLabel: 'all four →',
    /* „Two" → „Three" am 2026-07-27: Der Paper-Katalog ist als dritter dazugekommen —
     * Frank hatte neben dem Datensatz-Register einen zweiten Katalog für Paper verlangt
     * (Wortlaut privat). Die Zahl steht ausnahmsweise im Text, weil sie den Satzbau trägt —
     * sie wandert in die Prüfung von naming.test.ts, damit sie nicht still veraltet.
     * „Three" → „Four" am 2026-08-01 (Works Register); zugleich musste der Nebensatz
     * ehrlich werden: drei verzeichnen die Welt, einer die eigene Hervorbringung. */
    sub: 'Four reference works that grow on their own: three record what is out there and one records what this research has itself brought forth — each cites where an entry came from and states what is missing rather than filling the gap.',
    items: [
      {
        name: 'Atlas of Data Art',
        href: '/atlas',
        description: 'A source-cited map of contemporary data art — works where data, AI and power meet, arranged by field rather than by date.',
        /* `short` (2026-10-11): the catalogue in a handful of words, for the index at the foot
           of the entrance and the top bar's menu — places a sentence does not fit. */
        short: 'contemporary data art, source-cited',
      },
      {
        /* Wortlaut neu gefasst am 2026-07-27 (Rückbau, docs/design/2026-07-27-register-
         * rueckbau-und-scouts.md). Die vorige Fassung versprach „a machine-readable record
         * of publicly available datasets … queryable as versioned snapshots" — das
         * beschrieb den Massenbestand, den es auf dieser Fläche nicht mehr gibt. Die
         * Snapshots bestehen weiter, aber im dataset-hub, nicht als das, was diese Karte
         * anbietet. Abgenommener Wortlaut wird hier nur geändert, weil er unwahr geworden
         * ist — nicht aus Geschmack. */
        name: 'Dataset Register',
        href: '/datasets',
        description: 'A curated record of datasets this research has actually reached for: every entry carries a verbatim access route, how far that route has been checked, and one sentence saying why it counts here. An entry cannot exist without its reason.',
        short: 'datasets this research reached for',
      },
      {
        /* Neu am 2026-07-27. Der Katalog entsteht aus derselben Suche wie das Register:
         * Die Praxen zitieren überwiegend Paper — gemessen waren von 89 je zitierten
         * DOIs null im Datensatz-Register. Ein Katalog nur für Datensätze hätte die
         * Forschung zur Hälfte bedient. */
        name: 'Paper Catalogue',
        href: '/papers',
        description: 'What the research practices cite in their own work or keep on their reading lists — listed is not the same as read. Each entry is here because a practice reached for it, and carries the record of that use: who cites it, when it was last picked up, and — where someone wrote one down — why it matters.',
        short: 'what the practices cite or mean to read',
      },
      {
        /* Neu am 2026-08-01 auf Franks Anweisung, eine Seite mit allen je hervorgebrachten
         * Werken der Ökologie zu führen (Wortlaut privat — stehende Regel seit 2026-08-15:
         * Franks Nachrichten werden paraphrasiert, nie zitiert). Die Praxen führen je ihren eigenen
         * Raum — Werke, Instrumente, Premieren —, aber nirgends stand der Gesamtbestand.
         * Das Register liest genau dieselben meta.json-Dateien wie die Räume; es ist eine
         * Ansicht, keine zweite Wahrheit. Nicht zu verwechseln mit /work (Singular): das
         * sind die eigenen Projekte, nicht die Hervorbringungen der Praxen. */
        name: 'Works Register',
        /* The anchor, not /works: the register moved onto /ecology on 2026-09-03 and the old
           route only redirects here. A card pointing at a redirect makes every visit two hops. */
        href: '/ecology#register',
        /* Widened 2026-10-04 with the register itself: since research ecology v3 two of the
           three practices leave session artifacts rather than works, and the register lists
           both — a card promising "every work" would have described the page of September. */
        description: 'Every work and every session artifact the research practices have brought forth, on one page: dated, named by the practice that made it, and linked to the thing itself. Withdrawn works stay listed and carry their own withdrawal in the practice’s own words — the record keeps every mark.',
        short: 'everything the practices brought forth',
      },
    ],
  },

  /** /works — das ökologieweite Werkverzeichnis (Frank, 2026-08-01). Wortlaut hier, damit
   * die Seite selbst nur noch rendert; Zahlen stehen ausnahmslos NICHT in diesen Texten,
   * sie werden aus src/lib/engines/register.ts gezählt (Kanon-Regel).
   * Ton: Registerfassung, nicht Praxisraum — die Räume der Praxen bleiben die Orte, an
   * denen ein Werk in seiner eigenen Sprache steht; das hier ist der Nachweis, dass es
   * vollständig ist. Die Praxis-Substantive („works", „instruments", „premieres") sind
   * die der Praxen selbst und werden hier NICHT vereinheitlicht: Meridians Arbeiten heißen
   * in ihrem eigenen Raum Instrumente, also heißen sie hier auch so. */
  worksRegister: {
    kicker: 'WORKS REGISTER',
    kickerSub: 'EVERY WORK AND ARTIFACT, EVERY PRACTICE, ONE PAGE',
    /* `pageTitle` and `metaDescription` were dropped on 2026-09-03 with the route they served:
       the register is a section of /ecology now and wears that page's tab and description. A
       title for a page that no longer exists is the kind of string that quietly outlives its
       reason and gets copied somewhere it does not belong. */
    title: 'everything the practices have brought forth',
    /* Rewritten 2026-10-04 (Frank's request of that day, wording private): the register had
       listed works only, and since research ecology v3 the Field and the Atelier close every
       session with an ARTIFACT that is not a work — two months of their output were missing
       here while the Studio, which still ships works, filled the list. The artifact rows are
       marked as what they are; the nightly line's works stand under its own name. */
    intro:
      'The three research practices each keep their own room, in their own vocabulary. This is the complete list across all three: one line per work and, since every session of the ecology’s shared question closes with a self-contained artifact, one line per artifact — marked as such, newest first, each linked to the thing itself. The works of Ulysses, which keeps its own address beside the ecology, stand here under its own name.',
    honesty:
      'Nothing is left out to make the record look better: a withdrawn work stays on this list and carries its withdrawal in the practice’s own words, dated. Every line is read from the practice’s own committed record — a work’s metadata, an artifact’s own page — so a line missing here would be a line missing from the archive.',
    /** the distinction a visitor arriving from the nav needs first */
    /** /work (the projects index) became the front page on 2026-12-11, the wall of projects */
    notThis: {
      lead: 'Looking for the conductor’s own projects instead?',
      label: 'they are on the front page →',
      href: '/',
    },
    /** one entry per practice, in the doors' own order — the noun each practice uses for its
     *  own output, and the room where that work is at home */
    practices: [
      { ns: 'atelier' as const, name: 'The Atelier', noun: 'works', roomLabel: 'the atelier’s works', roomHref: '/atelier/works' },
      { ns: 'field' as const, name: 'The Field', noun: 'works', roomLabel: 'the field’s works', roomHref: '/field/works' },
      { ns: 'studio' as const, name: 'The Studio', noun: 'works', roomLabel: 'the studio’s works', roomHref: '/studio/works' },
    ],
    /** What a session leaves under research ecology v3 (2026-08-30), in the canon's noun — the
     *  plural counts in the head line, the singular marks the row. An artifact is never called a
     *  work, an instrument or a premiere here: the practice's record does not call it one. */
    artifactNoun: 'artifacts',
    artifactLabel: 'artifact',
    /** The nightly line's works, which the register reads from the fork's mirror. Its NAME is not
     *  typed here: it is read from the line's overview card, the same string the signal log uses
     *  (houseNames() in src/lib/ops/house-feed.ts), so the register cannot call it something its
     *  own card does not. The noun is the one its own page uses for what it made. */
    nightlyLine: { noun: 'works', roomLabel: 'Ulysses’ works', roomHref: '/error-as-method' },
    roomsLead: 'Each practice keeps its own room, where a work stands in its house’s own language:',
    /** What a STANDALONE work carries when someone lands on it cold — a shared link, a search
     *  result — with no site chrome around it at all. Two gaps closed at once (Frank,
     *  2026-08-02): the wall text added on 2026-08-01 reached only the Astro-wrapped works,
     *  so the interactive ones still met their visitor cold; and none of the nine standalone
     *  works carried a single internal link, in either direction — his finding, wording
     *  private: no work linked back to its practice or to the ecology. The strip is the
     *  site's, not the work's, and says so, so the frame is never mistaken for the practice's
     *  own words. */
    standaloneFrame: {
      note: 'Wall label and links added by the site. The work itself begins below.',
      backPrefix: '←',
      ecology: { label: 'the research ecology', href: '/ecology' },
      /** shown when a work has no wall text yet: the gap stays visible, never papered over
       *  with `embodies` — the same rule renderWrapperPage follows */
      footLead: 'Leave the work:',
      /** Namespaces mirrored to public/ that are NOT ecology practices (Frank, 2026-08-16:
       *  add the way back everywhere it is still missing). Before this, an unregistered
       *  namespace fell through to the ecology link alone — which would have told 109
       *  Machine Attention pages and n-1's front door that they belong to a house they
       *  explicitly do not: Machine Attention is the counter-experiment built AGAINST the
       *  ecology, and n-1's own dowry says it "does not belong to the research ecology".
       *  A wrong way back is worse than none. `self` is the page that IS the house's front
       *  door: it gets the site link only, because a link to itself is not an exit. */
      houses: {
        attention: { label: 'Machine Attention', href: '/machine-attention' },
        'n-1': { label: 'n-1', href: '/n-1', self: '/n-1/index.html' },
        'error-as-method': { label: 'Error as Method', href: '/error-as-method' },
        /** Arch (2026-08-23): its record is mirrored whole, but its works stay BARE — no strip,
         *  no way back, nothing added by the site. The practice's adopted model makes the
         *  reception test "a stranger who has read nothing" meeting the work with no paratext
         *  (material/operative-model.md, I5/I6 in the mirror); a nav band above the work would
         *  be exactly the paratext the test forbids. The room at /arch is the way back. */
        arch: { label: 'Arch', href: '/arch', bare: ['works/'] },
      } as Record<string, { label: string; href: string; self?: string; bare?: string[] }>,
      /** the last exit, for pages whose house link would point at themselves */
      site: { label: 'frankbueltge.de', href: '/' },
      /** The shelf a strip can carry on a house's front door. n-1's carried one for some hours
       *  on 2026-10-10 (Frank, wording private): the practice built a page most nights, and a
       *  visitor could reach none of them except through links inside the long text of its own
       *  front page. It came off the same evening, when that page was replaced by one that shows
       *  its pages itself (scripts/engines/reframe-works.ts); the words stay for the frame, which
       *  can still render one. Every entry is read from
       *  the mirror — the page's own title and first sentence, the day its record says it was
       *  built (src/lib/n1/shelf.ts) — so the only words the site adds are the ones below.
       *  `kinds` are the practice's own two: a piece it has declared a work (filed under
       *  works/, or declared in a night's record or a work document where a project built it),
       *  and what a project builds otherwise, "a study, not yet a work". */
      shelf: {
        heading: 'Built here so far',
        /** "11 pages to open, newest first · 3 works · 8 studies" */
        count: (n: { pages: number; works: number; studies: number }): string =>
          `${n.pages} ${n.pages === 1 ? 'page' : 'pages'} to open, newest first · ` +
          `${n.works} ${n.works === 1 ? 'work' : 'works'} · ${n.studies} ${n.studies === 1 ? 'study' : 'studies'}`,
        kinds: { work: 'work', study: 'study' },
        /** a page no part of the practice's record dates: listed last, never given a guessed day */
        undated: 'undated',
        /** the fold that keeps the shelf compact as it grows — works never fold */
        earlier: (n: number): string => `${n} earlier ${n === 1 ? 'study' : 'studies'}`,
        /** takes the place of `note` on the front door: it has to cover the shelf as well */
        note: 'This list and the links are added by the site, read from the practice’s own files: each title and first sentence is the page’s own, each date the night the record says it was built. The practice’s own page begins below.',
      },
    },
    withdrawnLabel: 'withdrawn',
    entranceNote: {
      lead: 'The newest of these also stand on the entrance, under LATEST —',
      label: 'the site’s front door →',
      href: '/#latest',
    },
    provenanceLead: 'Read at build time from the works’ own committed metadata:',
    /** the artifact sources, named after the works' — the directories each artifact row came from */
    provenanceArtifactsLead:
      'and from the session artifacts the practices commit, each titled by its own page and dated by its directory name or, for a window, by the journal note that names it:',
    /** shown only when an artifact's record gives it no day: it is named, never dated by guess */
    undatedLead: 'Committed, but not listed above because no record gives them a day:',
    provenanceTail:
      'Dates, titles and descriptions are the practices’ own; the withdrawal state is the /^WITHDRAWN/ marker a practice writes into its work’s own medium line. This page adds no judgement of its own. The Plenum (data-snack) is a house of its own and keeps its texts elsewhere — it is not counted here.',
  },

  /** The caption under the hero pulse. The wrapping phrasing is the design session's — the
   * bracketed bits (week range, commit count, as-of stamp) are filled in from the committed
   * snapshot (src/data/pulse/pulse.json) at render time, never hard-coded, so the caption never
   * drifts from what the chart actually shows. */
  pulseCaption(p: { weekRange: string; repoCount: number; totalCommits: number; asOf: string }): string {
    // "all N repositories behind this site", not "the ecology's" (Frank, 2026-08-10): the
    // pulse counts every repo involved here — site, engines, research-ecology,
    // machine-attention, data-snack-plenum — see scripts/fetch-pulse.ts REPOS.
    return (
      `the pulse — one line per ISO week (${p.weekRange}) · Monday 00:00 → Sunday 24:00 UTC · ` +
      `height = commit activity across all ${p.repoCount} repositories behind this site ` +
      `(all branches; the machines' session work included — ${p.totalCommits} in this window) · ` +
      `2-hour bins, moving average ×2 · the recurring ridge before dawn is the nightly machinery · as of ${p.asOf}`
    )
  },

  /**
   * THE OPS ROOM (2026-08-11) — the entrance's copy after the redesign in
   * docs/design_handoff_homepage_ops_room/README.md (option 3a). The page became a status board:
   * the standing question as hero, the commit pulse as an instrument beside it, one board for
   * every running system, a signal log of the newest works, and a dashboard of the experiments
   * that ship data daily. Less prose, more instrument — so this block is deliberately short.
   *
   * What it does NOT hold, and why: not one digit. Every number on that page (readings, counts,
   * dates, week ranges, the repository count) is rendered from a committed snapshot by
   * src/lib/ops/*. Where a number has to sit INSIDE a sentence, the sentence is a function here
   * and the number is its argument — the same arrangement pulseCaption above has carried since
   * the hub was built, for the same reason: a sentence that hard-codes what a chart shows starts
   * lying the first night the chart moves.
   *
   * The blocks the previous entrance used — overview, latest, catalogues, doors, triptych — stay
   * above, unchanged: /ecology and the practice rooms still render them.
   */
  opsRoom: {
    /** the strip under the real TopBar: what this page is, and the clock that proves it is live */
    strip: {
      label: 'ops room · live from the record',
      clockLabel: 'UTC',
      /** the clock's face (src/lib/ops/dial.ts): its accessible name, with the figures it draws */
      dial: (p: { weeks: number; total: number }) =>
        `The day dial: ${p.total.toLocaleString('en-GB')} commits by UTC hour of the day, across ${p.weeks} weeks of the record — midnight at the top, noon at the bottom; the hand is the live UTC time.`,
    },

    hero: {
      /** condensed from NAMING.sub, per the handoff — the long form still stands on /dossier */
      sub: 'Constant attention, nightly measurement, evidence at scale — and whether machines can research on their own and produce work that holds up. Every claim leads back to its evidence. Git is the archive.',
      primary: { label: 'enter the ecology →', href: '/ecology' },
      secondary: { label: 'tonight’s works →', href: '/ecology#register' },
    },

    /** The instrument's four corner strips; the two that carry numbers are functions. Kept short
     *  on purpose — at 9.5px with 0.16em tracking the panel fits roughly 40 characters per row,
     *  and a strip that wraps turns a instrument label into a paragraph. */
    pulsePanel: {
      headLeft: (repoCount: number) => `PULSE · ${repoCount} REPOSITORIES`,
      headRight: (weekRange: string) => `${weekRange} · TWO LINES/WEEK`,
      footLeft: '2-HOUR BINS · TAPERED',
      footRight: (asOf: string) => `AS OF ${asOf.toUpperCase()}`,
      /** The hover readout under the pointer: a template, because the client fills it — the
       *  placeholders are the only wording the script owns, and it owns none of the numbers.
       *  The number it states is the UNSHAPED bin from the snapshot, not the tapered height. */
      readout: '{week} · {day} {hour} UTC · {commits} COMMITS',
      days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    },

    /** The globe under the hero (visual layer, Phase 3b, 2026-09-02): the earth-observation fleet
     *  the watchtower counts, at its positions now, and the ghost fleet's dark gaps drawn from
     *  where a transponder fell silent to where it spoke again. Every number is an argument; the
     *  readouts are templates the island fills with what the mark carries. */
    sky: {
      headLeft: (satellites: number) => `THE SKY · ${satellites} EARTH-OBSERVATION SATELLITES`,
      headRight: (gaps: number) => `${gaps} VESSELS GONE DARK · GLOBAL FISHING WATCH`,
      // No digit in a static string (tiles.test.ts): the propagator's name, SGP4, carries one, so
      // the strip says what it does and the method sheet may name it.
      //
      // It said "POSITIONS AT YOUR NOW" while the hero mounted the living globe's island, which
      // propagated the committed elements to the visitor's present twice a second. Since the front
      // door stopped carrying a globe (2026-09-03) this panel is the build-time plate alone, and
      // the plate stands where the elements stood when they were taken — so the strip says that
      // instead. The no-clock exception did not become false; it moved to /globe, which is the only
      // surface that still propagates.
      footLeft: 'ORBITS PROPAGATED FROM CELESTRAK ELEMENTS · POSITIONS WHERE THE ELEMENTS WERE TAKEN · GAPS FROM SWITCH-OFF TO RETURN',
      footRight: (elementsDay: string, gapsDay: string) => `ELEMENTS ${elementsDay} · GAPS ${gapsDay}`,
      /** the plate's accessible name and description (src/lib/globe/floor.ts) */
      floorTitle: 'The sky over the record',
      floorDesc: (satellites: number, gaps: number, day: string) =>
        `${satellites} earth-observation satellites at their positions on ${day}, and ${gaps} vessels that switched their transponder off, each drawn from where it went dark to where it came back.`,
      /** native titles on the plate's marks */
      satelliteLabel: (name: string, group: string, owner: string | null) => (owner ? `${name} · ${group} · ${owner}` : `${name} · ${group}`),
      gapLabel: (vessel: string, hours: number, waters: string) => `${vessel} · ${hours} h dark · ${waters}`,
      /** CelesTrak group → the page's word for it */
      groups: { resource: 'earth resources', sar: 'radar imaging', weather: 'weather' } as Record<string, string>,
      aside: {
        kicker: 'THE LONGEST GAPS',
        hours: (hours: number) => `${hours} h dark`,
        fleet: { label: 'the ghost fleet (retired) →', href: '/ghost-fleet' },
        watch: { label: 'the watchtower →', href: '/lab/ueberflug-studie' },
      },
      legend: {
        // "What the globe shows" was true while the hero mounted the living globe's island. It is
        // a plate now (2026-09-03), and a plate shows one moment: the one its elements were taken
        // at. Both lines were rewritten with it rather than left to overclaim.
        label: 'What the plate shows',
        satellite: 'a satellite, where it stood when its elements were taken',
        gap: 'a vessel’s dark gap — off to on, in the Field’s hue',
        land: 'Natural Earth coastlines',
      },
    },

    board: {
      kicker: 'THE BOARD',
      kickerSub: 'WHAT IS RUNNING HERE, LIVE FROM THE RECORD',
      link: { label: 'the last landed state →', href: '/ecology#now' },
      /** what a row says instead of a title when its source carries no landed work */
      noWork: 'no landed work yet',
      /** the sparkline's hover readout — a template the client fills with the bucket's own count */
      sparkReadout: '{commits} commits',
      groups: [
        {
          /* Label rewritten 2026-09-01: the gate fell with research ecology v3 (2026-08-30). */
          label: 'THE RESEARCH ECOLOGY · THREE PRACTICES, ONE SHARED QUESTION — MACHINE-RUN, PUBLISHED UNEDITED',
          /* `door` names the entry in NAMING.doors this row IS — name, link and one-liner are
             read from there, never restated here, so a reworded door moves the board with it.
             `repo` names the checkout whose committed commit bins draw the row's sparkline
             (src/data/pulse/pulse.json → weeks[].by_repo); a row whose repo is absent from the
             snapshot simply draws no sparkline. `status` is the one editorial word per row:
             the cadence its own house states, not a health verdict this page invented. */
          rows: [
            { door: 'ulysses', repo: 'ulysses', status: 'NIGHTLY' },
            { door: 'meridian', repo: 'field-research', status: 'NIGHTLY' },
            { door: 'ensemble', repo: 'studio', status: 'NIGHTLY' },
            { door: 'conductor', repo: 'research-ecology', status: 'RECORDING' },
          ],
        },
        {
          label: 'BESIDE THE ECOLOGY · SAME LAW, DIFFERENT BETS',
          /* These two are not doors; they are overview cards (`card` names the entry in
             NAMING.overview.items). `resident` is the relation line a door would carry —
             stated here because neither has a resident in the doors' sense. */
          rows: [
            { card: 'attention', repo: 'machine-attention', status: 'RUNNING', resident: 'one machine, its own investigations' },
            /* The relation line names the founding text since 2026-10-11, when the card took the
               practice's name (Ulysses): the row should still say which line this is. */
            { card: 'nightly-line', repo: 'error-as-method', status: 'NIGHTLY', resident: 'Error as Method · forked from the Atelier' },
            /* Arch stood here from 2026-08-23 to 2026-10-11 (status CLOSED since 2026-09-22: its
               pre-registered window ran 2026-08-23–2026-09-21 and the balance is published). A
               board of what is RUNNING is the wrong place for a trial that has ended, so the row
               left with the entrance's redesign of 2026-10-11; the practice's room at /arch stays
               as its archive, reached from /experiments. */
            /* Added 2026-09-03: the board named three of the four practices standing beside the
               ecology. `repo` is the checkout the pulse counts (added to scripts/fetch-pulse.ts
               the same day); until a snapshot carries its bins the row simply draws no
               sparkline, which is what repoSeries returns for a repo it cannot find. */
            { card: 'n-1', repo: 'n-1', status: 'NIGHTLY', resident: 'the Atelier’s third line' },
          ],
        },
      ],
    },

    /**
     * THE SIGNAL LOG. Widened on 2026-09-03 (Frank) from the three ecology practices to every
     * house on this site that lands dated work — Error as Method, Arch, n-1 and the lab's own
     * shelf included. The log's heading had been true of a third of the house; it is now true
     * of the house.
     *
     * The link that used to sit here ("works register →", to /works) is gone with the same
     * decision: the register moved onto /ecology itself, where the ecology's own catalogue
     * belongs, and /works redirects there. A heading link to a page that is now an anchor two
     * sections down would have been a detour dressed as a destination.
     *
     * 2026-10-05 (Frank's decision, wording private): the log became the stream of the house's
     * live updates — not only what the houses land, but everything that changes daily and can
     * be dated by its own record: the lab's nightly readings, the ecology's cycle turn and
     * presentations, Machine Attention's moments, n-1's nights and Arch's sessions, the paper
     * catalogue and the atlas. The entrance shows the newest rows, /now the longer log
     * (src/lib/ops/house-feed.ts holds both cuts). The heading link returned with it, and this
     * time it leads somewhere the entrance cannot go: further back.
     *
     * Later the same day the stream was widened to the rest of what changes daily — the
     * Middle's relay (its load-bearing relations) and the dataset register —
     * and one day's rows began to take turns by source, so a night of a dozen readings no
     * longer pushes the catalogues and the relay off the entrance (house-feed.ts, sortFeed).
     */
    signal: {
      kicker: 'SIGNAL LOG',
      kickerSub: 'LIVE UPDATES ACROSS THE WHOLE HOUSE, NEWEST FIRST',
      /** the entrance shows the newest rows only; the longer log stands on /now, paged */
      link: { label: 'the longer log →', href: '/now#latest' },
      /** each source's own noun for what it makes or records — never one word flattened across
       *  the house. The first eleven are the houses' nouns for their works (2026-09-03; the
       *  Studio's work in progress joined on 2026-10-17); the rest name the kinds of live update
       *  the log carries since 2026-10-05. */
      kindLabels: {
        atelier: 'work',
        field: 'instrument',
        studio: 'premiere',
        /** the Studio's long work before the session that ships it (amendment of 2026-10-15):
         *  its folder stands from the first increment, and it is not a premiere until it ships */
        'in-progress': 'work in progress',
        'nightly-line': 'night',
        artifact: 'artifact',
        arch: 'candidate',
        'n-1': 'work',
        experiment: 'experiment',
        instrument: 'instrument',
        study: 'study',
        /** the day the lab stopped one of its works, its archive kept (2026-10-17) */
        retirement: 'retirement',
        /** a lab instrument's nightly record */
        reading: 'reading',
        /** a watch that checks whether its sources still answer (Headroom's reporting pages) */
        probe: 'probe',
        /** the paper catalogue's day: how many papers the practices reached for */
        papers: 'papers',
        /** the atlas's growth, as its scout counted it */
        atlas: 'works',
        /** one dated event on Machine Attention's stage */
        moment: 'moment',
        /** a day of such events, counted */
        moments: 'moments',
        /** a project of Machine Attention, dated by the day it began */
        project: 'project',
        /** the ecology's cycle opening — and since 2026-10-08 the opening of the convening between
         *  two cycles, which the cycle clock turns the same way */
        turn: 'turn',
        /** the Middle's relay tallied a convening: the winning question (2026-10-08) */
        tally: 'tally',
        /** the self-contained artifact that closes a practice's cycle */
        presentation: 'presentation',
        /** n-1 lands a night */
        'n1-night': 'night',
        /** Arch's session protocols */
        'arch-session': 'session',
        /** the Middle's relay: a day's load-bearing relations between the practices, counted */
        relay: 'relations',
        /** the dataset register's day: its data sources checked, added, or changed in reach */
        datasets: 'sources',
      },
      /** House names are read from the doors and the overview cards; these stand in only if a
       *  card is ever removed, so the log degrades to a plain name instead of an id. The lab has
       *  no card of its own — it is the shelf the cards sit on — so its name lives here; so do
       *  the catalogues', for the same reason (they sit on the lab's shelf, under its tiles). */
      houseFallback: {
        atelier: 'The Atelier',
        field: 'The Field',
        studio: 'The Studio',
        'nightly-line': 'Ulysses',
        arch: 'Arch',
        'n-1': 'n-1',
        lab: 'The Lab',
        attention: 'Machine Attention',
        ecology: 'The research ecology',
        catalogues: 'Catalogues',
        middle: 'The Middle',
      },
      /**
       * The one fact a row states beside its title, where its record carries one. Every figure
       * arrives as an argument, already formatted from the record; not a digit is typed here.
       * The lab's readings are worded by GALLERY.readouts — the very sentence the experiment's
       * card on /experiments states about the same file (src/lib/experiments/readouts.ts) — so
       * only the records the gallery does not read are worded below.
       */
      facts: {
        /** a retired work's row on the day it was stopped — the reason is on its page, too long for
         *  a row, so the row says what happened and the link carries the why */
        retired: 'retired — the nightly run stopped, the archive kept',
        /** All Along the Watchtower's nightly orbital data (the card reads the densification
         *  series instead, which is regenerated by hand) */
        watchtower: (satellites: string) => `${satellites} Earth-observation satellites on the day’s orbital data`,
        /** Headroom's watch over the companies' reporting pages — the page's own "reporting
         *  status" line, as a count */
        headroom: (p: { pages: string; unreachable: string | null }) =>
          p.unreachable
            ? `${p.pages} company reporting pages checked — ${p.unreachable} unreachable`
            : `${p.pages} company reporting pages checked, every one answered`,
        /** the paper catalogue keeps no day a paper ENTERED it; what it dates is the last day a
         *  practice used one ("last used" on /papers), so that is what the row counts */
        papers: (p: { count: string; one: boolean }) =>
          `${p.count} paper${p.one ? '' : 's'} last used by the practices`,
        /** since the catalogue's builder stamps the day a paper first appeared in it
         *  (`first_seen_on`, from its first run after 2026-10-05), a stamped day counts the
         *  papers that entered — the "last used" line above stays for the days before */
        papersEntered: (p: { count: string; one: boolean }) =>
          `${p.count} paper${p.one ? '' : 's'} entered the catalogue`,
        /** the dataset register's day, from the dates its builder stamps since 2026-10-05: the
         *  probe pass of that day, the sources that first appeared, and those whose reachability
         *  changed — each part only where the register dates it */
        datasets: (p: {
          checked: { count: string; one: boolean; confirmed: string } | null
          added: { count: string; one: boolean } | null
          changed: string | null
        }) =>
          [
            p.checked &&
              `${p.checked.count} source${p.checked.one ? '' : 's'} checked, ${p.checked.confirmed} answering`,
            p.added && `${p.added.count} source${p.added.one ? '' : 's'} added`,
            p.changed && `${p.changed} changed reachability`,
          ]
            .filter(Boolean)
            .join(' · '),
        /** a day of the Middle's relay: the relations that carried something — built on or
         *  answered — counted; the merely noted are the relay's, not the log's */
        relations: (p: { count: string; one: boolean; builtOn: string | null; answered: string | null }) =>
          `${p.count} load-bearing relation${p.one ? '' : 's'} (${
            p.builtOn && p.answered
              ? `${p.builtOn} built on, ${p.answered} answered`
              : p.builtOn
                ? 'built on'
                : 'answered'
          })`,
        /** the atlas dates no admission either; its scout counts the atlas at every run, and a
         *  count that rose is the growth this row states, on the day it was counted */
        atlas: (p: { count: string; one: boolean }) =>
          `${p.count} more work${p.one ? '' : 's'} counted in the atlas`,
        /** a day of moments on Machine Attention's stage. The mirrored file holds a window of
         *  the newest moments, so the window's oldest day may be cut: that day says "at least". */
        moments: (p: { count: string; atLeast: boolean }) =>
          `${p.atLeast ? 'at least ' : ''}${p.count} moments offered to the stage`,
        /** the ecology's cycle turn — the label is ecologyLive's own ("cycle 004") */
        cycleOpened: (cycleLabel: string) => `${cycleLabel} opened`,
        /** the convening between two cycles (Frank's decision of 2026-10-08, wording private): the
         *  day it opened, as cycle.json's convening block dates it */
        conveningOpened: (cycleLabel: string) => `convening after ${cycleLabel} opened`,
        /** the day the Middle's relay tallied the convening's result */
        conveningTallied: (cycleLabel: string) => `convening after ${cycleLabel} tallied`,
        /** the winning question, quoted (ecologyLive's own quotes), and what the record says became
         *  of it (convening.ts, resultFate): the day it opens the next cycle while the convening
         *  runs, the objection that set it aside, the day it opened the next cycle, or that the
         *  next cycle opened on something else. Where the record says nothing, the question alone. */
        conveningResult: (p: { question: string; next: string; fate: ResultFate }) => {
          const f = p.fate
          if (f.kind === 'pending') return `${p.question} — opens ${p.next} on ${f.opensOn} unless the architect objects`
          if (f.kind === 'set-aside') return `${p.question} — set aside by the architect’s objection of ${f.objected}`
          if (f.kind === 'opened') return `${p.question} — opened ${p.next} on ${f.opened}`
          if (f.kind === 'passed') return `${p.question} — ${p.next} opened on another question on ${f.opened}`
          return p.question
        },
        /** a presentation whose page names no title of its own */
        presentation: (cycleLabel: string) => `presentation, ${cycleLabel}`,
      },
      /** the pager under the log — seven rows in view, the rest one click away */
      pager: {
        newer: '← newer',
        older: 'older →',
        /** "page 2 of 14 · 96 entries" — every number an argument, none written into the string */
        position: (page: number, pages: number, total: number) =>
          `page ${page} of ${pages} · ${total} entries`,
        /** the accessible name of the pager's own region */
        label: 'signal log pages',
      },
      foot: 'next sessions: tonight, before dawn UTC',
    },

    live: {
      kicker: 'LIVE EXPERIMENTS',
      kickerSub: 'CURRENT READINGS — EVERYTHING THAT SHIPS DATA, DAILY',
      link: { label: 'lab →', href: '/experiments' },
      cataloguesLead: 'catalogues, grown by machine: ',
      /**
       * One entry per live tile. `name` and `stamp` are fixed (the name is written as the piece
       * is titled since 2026-10-11 — the board on /now sets it in capitals from its stylesheet,
       * the entrance's readings print it as written); `sub` takes the reading its own
       * derivation produced (src/lib/ops/tiles.ts) and writes the sentence around it, so the
       * number in the big line and the number in the sentence are literally the same value.
       *
       * A tile whose snapshot yields no reading is NOT rendered — the handoff's rule ("if a
       * value has no committed source yet, omit the tile rather than fake the number"), which is
       * also why the observatory tile of the design is absent: its register lives in its own
       * repository and this site has no committed figure from it to show. The moment the
       * attention export carries one, the tile appears with the rest.
       */
      tiles: {
        foreknown: {
          name: 'Machine Attention · The Foreknown',
          stamp: 'GDACS · NOAA · NIGHTLY VERDICTS',
          sub: (p: { open: number; resolved: number; nights: number }) =>
            `public warnings held open on the ledger — ${p.resolved} closed with a verdict so far, across ${p.nights} nights on the record`,
          /* `readout` — one line per mark, shown when the pointer rests on it (the tile's stamp
             line gives way to it and comes back). Written here for the same reason `sub` is: the
             number in the readout is the value the mark was drawn from, never a second figure. */
          readout: (p: { resolved: number; open: number }): [string, string] => [
            `${p.resolved} closed with a verdict`,
            `${p.open} held open on the ledger`,
          ],
        },
        protocol: {
          name: 'Protocol',
          stamp: 'DETERMINISTIC · NO LLM IN THE WORDING',
          sub: (p: { unavailable: number }) =>
            p.unavailable === 0
              ? 'agenda items in today’s minutes of the planet — every source answered, every item adjourned'
              : `agenda items in today’s minutes of the planet — ${p.unavailable} source${p.unavailable === 1 ? '' : 's'}: “Feststellung entfällt”; every item adjourned`,
          readout: (p: { item: string; answered: boolean }) =>
            p.answered ? p.item : `${p.item} — “Feststellung entfällt”`,
        },
        consensus: {
          name: 'Consensus',
          stamp: 'ONE SNAPSHOT PER DAY · NEVER EDITED',
          sub: (p: { scanned: number; hours: number }) =>
            `ran today’s most-copied sentence word-for-word — one source, one cascade of ${p.hours} hours, counted across ${p.scanned.toLocaleString('en-GB')} articles`,
          readout: (p: { hour: number; outlets: number }) =>
            `hour ${p.hour} of the cascade: ${p.outlets} outlet${p.outlets === 1 ? '' : 's'} joined`,
        },
        iceberg: {
          name: 'Iceberg Theory',
          stamp: 'LANGUAGE EDITIONS · MEASURED PER TOPIC',
          /* The count sits in the big line ("5 of 12"), so the sentence must not repeat it — it
             names WHICH topic and what the other editions do instead. */
          sub: (p: { topic: string }) =>
            `Wikipedia language editions conceal more than average about ${p.topic} — the furthest-apart topic in the register today; the rest state the contested claim outright`,
          readout: (p: { lang: string; omission: number }) => `${p.lang}: ${p.omission}% of the claim omitted`,
        },
        policy: {
          name: 'Policy',
          stamp: 'NIGHTLY · MARKET DATA',
          sub: (p: { baseYear: number; latest: string }) =>
            `today’s climate premium against ${p.baseYear} — recomputed from real market data, latest reading ${p.latest}`,
          readout: (p: { year: number; index: number }) => `${p.year}: premium index ${p.index}`,
        },
        redaction: {
          name: 'Editorial Deadline',
          stamp: 'WAYBACK DIFFS · DAILY',
          sub: (p: { institution: string; changed: number; watched: number }) =>
            `taken out of a page of the ${p.institution} — the most substantive of ${p.changed} changes across ${p.watched} watched pages, both versions linked`,
          readout: (p: { institution: string; tokens: number }) =>
            `${p.institution}: −${p.tokens.toLocaleString('en-GB')} tokens`,
        },
        watchtower: {
          name: 'All Along the Watchtower',
          stamp: 'CELESTRAK · DAILY ORBITAL DATA · LOCAL ONLY',
          sub: () =>
            'Earth-observation satellites on tonight’s committed orbital data — which of them have you in view is computed in your browser, on the piece itself',
          readout: (p: { owner: string; count: number }) => `${p.owner}: ${p.count} satellite${p.count === 1 ? '' : 's'}`,
        },
        commonGround: {
          name: 'Common Ground',
          stamp: 'SEARCH · READING · POSTING · CROSS-CHECKED EVERY MORNING',
          sub: (p: { topics: number; ok: number; total: number; lead?: string }) =>
            `topics ran on two platforms or more this morning — of ${p.topics} read from ${p.ok} of ${p.total} sources${p.lead ? `; leading: ${p.lead}` : ''}`,
          readout: (p: { label: string; platforms: number }) => `${p.label}: on ${p.platforms} platforms`,
        },
        atlas: {
          name: 'Atlas of Data Art',
          stamp: 'REFERENCE COLLECTION · NIGHTLY',
          sub: (p: { artists: number }) =>
            `catalogued and sourced, by ${p.artists} named artists — uncertain classifications stay flagged`,
          readout: (p: { year: number; count: number }) => `${p.year}: ${p.count} work${p.count === 1 ? '' : 's'}`,
        },
      },
    },
  },

  /**
   * THE FRONT DOOR (2026-09-01) — the entrance after the ops room. The board had grown into the
   * densest surface of the site (seven rows with sparklines, a signal log, a dozen tiles): the
   * right amount of instrument for a return visitor, the wrong first page for a stranger. The
   * full board moved to /now whole and unchanged, rendering NAMING.opsRoom above verbatim; this
   * block holds only what the calmer entrance adds — a plain-language introduction, the ecology
   * card's one live line, the editorial front page, the slim live strip, and /now's SEO strings.
   * Same law as the ops room: not one digit. Copy that has to wrap a number is a function
   * taking that number as its argument.
   */
  frontDoor: {
    /** Who runs this site and what runs on it, in plain words — the first thing a stranger
     *  reads under the standing question. v3 wording (2026-09-01): one shared question,
     *  everything published unedited, Git as the archive. */
    sub: 'Frank Bültge is a data engineer, and this site is his running experiment: machines doing research in the open. Three machine-run practices work on one shared research question at a time and publish everything unedited — every claim leads back to committed evidence, and Git is the archive.',

    /** The entrance's own strip label: the ops room moved to /now (2026-09-01), so the front
     *  door no longer announces itself as the ops room — /now keeps that name. */
    strip: { label: 'live from the record', clockLabel: 'UTC' },

    /** The ecology card's one live line. It renders the same committed cycle state /ecology
     *  reads (loadCycle → src/data/ecology/cycle.json); the phase badge is ECOLOGY_V3's own and
     *  is not restated here — these functions only phrase what stands around it. */
    ecologyLive: {
      cycleLabel: (n: number) => `cycle ${String(n).padStart(3, '0')}`,
      /** the cycle's question is quoted — a seed's, or since 2026-10-03 the continuing question */
      question: (q: string) => `“${q}”`,
      /** what stands when neither a seed nor a continuing question is set */
      defaultThemes: 'the default themes',
    },

    /** The editorial section: the newest landed work as a lead, the next few as one line each,
     *  and the current cycle's artifact trail as a thin strip beneath. */
    front: {
      kicker: 'FRONT PAGE',
      kickerSub: 'WHAT LANDED LAST — THE NEWEST WORK LEADS',
      artifactsLead: 'this cycle’s artifacts: ',
    },

    /** The live board on the entrance — whole, with its sparklines, last landed work and
     *  status word (the bare-chips cut of the first front door lost the drawing; Frank's
     *  review 2026-09-01, wording private). /now keeps the deeper room: the signal log at
     *  depth and every live-experiment tile. */
    live: {
      kicker: 'LIVE',
      kickerSub: 'WHAT IS RUNNING HERE — FROM THE COMMITTED RECORD',
      link: { label: 'the full instrument room →', href: '/now' },
    },

    /** /now — the ops room's board, moved off the entrance whole (2026-09-01). */
    now: {
      seo: {
        title: 'Now — the board, live from the record',
        description:
          'The full status board behind this site’s entrance: every running system, its sparkline and last landed work, and live readings from every experiment.',
      },
      h1: 'the full board',
      lead: 'Everything the entrance summarises in one chip per system, at full instrument depth: the board with its sparklines, the signal log, and the live readings of every experiment that ships data daily.',
      backLabel: '← the front door',
      backHref: '/',
    },
  },

  /**
   * THE TOP BAR (2026-10-11, design handoff docs/design_handoff_homepage_ecology/README.md §1):
   * the name line on the left, Projects ▾ and the points on the right; every entry says in a few
   * words what it is.
   *
   * 2026-12-11 — THE WALL (Frank's decision of that day, wording private): the front page shows
   * every project as a screen (src/config/wall.ts), and the menu follows it. Projects ▾ holds
   * two lists: the projects, in the wall's order and read from the wall's channels, and the parts
   * inside the research house, which is one of those projects. "Lab" left the row of points and
   * stands inside the research, where it belongs; the points are About and Contact. Atlas is
   * reached through the catalogues it is one of. The two lists of 2026-10-11 (Research projects,
   * Other projects) live in git history.
   *
   * An inside entry names a `card` where the part has one in `overview.items` above: its name
   * and address are read from there, never retyped. `id` keys the live line the wall's index
   * gives each part (src/lib/wall/wall.ts).
   */
  nav: {
    projects: 'Projects',
    projectsLabel: 'Projects',
    inside: {
      label: 'Inside the research',
      items: [
        { id: 'ecology', card: 'ecology', line: 'three practices, one shared question' },
        { id: 'attention', card: 'attention', line: 'one machine, its own investigations' },
        { id: 'nightly-line', card: 'nightly-line', line: 'Error as Method, forked from the Atelier' },
        { id: 'n-1', card: 'n-1', line: 'the Atelier’s third line' },
        { id: 'lab', name: 'The Lab', href: '/experiments', line: 'experiments and instruments, by research line' },
        { id: 'common-ground', name: 'Common Ground', href: '/trending', line: 'what the web is searching, reading and posting about' },
        { id: 'catalogues', name: 'Catalogues', href: '/catalogues', line: 'the atlas, the papers, the datasets, the works' },
        { id: 'post', name: 'Post office', href: '/post', line: 'what the practices lay out for the world' },
      ] as ({ id: string; card: string; line: string } | { id: string; name: string; href: string; line: string })[],
    },
    /** The way back to the research house's own front page, shown beside the name on every page inside the house
     *  (2026-12-27, Frank's request, wording private): the name leads to the front page of every project, and a
     *  reader of an experiment had no visible way to the page it belongs to (src/lib/nav/research.ts). One word,
     *  because the house's title is a sentence; the same word on the strips the practices' own pages carry. */
    research: { label: 'Research', href: '/research' },
    points: [
      { label: 'About', href: '/about' },
      { label: 'Contact', href: '/contact' },
    ],
    /** the small-screen button: one word closed, one word open */
    menu: { open: 'Menu', close: 'Close' },
    /** accessible names of the two navigation landmarks */
    aria: { site: 'Site', projects: 'Projects' },
  },

  footer: {
    tagline: 'a federated research ecology · frankbueltge.de',
    /** `unless stated` since 2026-11-14: Common Ground asks to be named from the ledger of 2026-11-15, Comma's
     *  counts and recording keep OONI's licence, and a third party's material was never the house's to dedicate
     *  (LICENSE.md). The short line may not say more than the long one. */
    licenseLine: 'code Apache 2.0 · works CC BY 4.0 · data CC0 unless stated · Git is the archive',
  },
} as const

export type Naming = typeof NAMING

/** Small mono draft marker, shown next to any of the copy above until NAMING.approval flips to
 * 'approved' (same visual idea as the score map's "wording approved" chip, one register down). */
export const DRAFT_LABEL = 'wording draft — approval pending'
