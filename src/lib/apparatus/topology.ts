// src/lib/apparatus/topology.ts — the apparatus as data: every repository, workflow, pipeline,
// store, service and deploy hop of the federated research ecology, and the mechanism that wires
// each pair together. Spec: docs/superpowers/specs/2026-08-03-apparatus-map.md.
//
// The claim this module exists to make checkable (werkgruppe-design §2, "Messinstrumente statt
// Visualisierungen"): EVERY WORKFLOW THAT COMMITS TO THIS REPOSITORY REACHES PRODUCTION, AND
// EVERY EDGE OF THE FEDERATION IS A MECHANISM WRITTEN DOWN IN A COMMITTED FILE. It is
// falsifiable, and on 2026-08-03 it was false in three places (see the spec's §1) — which is the
// whole reason this file is data with a guard rather than prose on a page.
//
// topology.test.ts is the machine-checked half of it: it reads .github/workflows/*.yml with
// node:fs and fails when a declared workflow name, cron, dispatch type or file path drifts from
// what is written here. Same split as src/lib/redirects.test.ts, which guards
// docs/redirect-matrix-site-v2.md against public/_redirects. The prose page this replaces said
// of itself: "it is prose, not a build-time report against the workflow files."
//
// What this module is NOT (ADR 0001, "no canonical global graph"): a map of authored relations.
// It carries no edge between research CONTENTS — no work citing a work, no practice influencing
// a practice, no ranking among the practices. Its edges are mechanics anyone can read out of a
// committed file. The ADR forbids making interpretive edges look factual; here the edges ARE
// facts, and the ones that cannot be machine-checked say so in `checked`.
//
// Appearance lives nowhere in this file (ADR 0010) — no colour, no coordinate, no size.

import pulse from '@/data/pulse/pulse.json'
import type { VoiceId } from '@/lib/partitur'

/** What the pulse snapshot says it counts, read from the snapshot itself. The Puls node used to
 *  say "five repositories, binned into eight weeks" and "clones four siblings" in typed words,
 *  while the snapshot lists nine repositories over thirteen weeks and the workflow clones eight
 *  siblings (found 2026-10-17). The number a workflow adds to the snapshot is the number this
 *  page states. */
const PULSE_REPOS = pulse.repos.length
const PULSE_WEEKS = pulse.weeks.length

/** Who a node belongs to. The four voices carry identity colour from the `ecology-voices`
 *  palette set; `shared` takes that set's declared neutral — the same greyness The Middle
 *  already wears, and for the same reason: no resident. */
export type Owner = VoiceId | 'shared'

/**
 * Where a node sits in the flow. The ecology has TWO inflows into its archive, not one, and the
 * layering says so: the world enters through instruments (measurement), the practices enter
 * through gates (research). Both converge on the same committed files, and everything leaves
 * through one delivery chain.
 *
 * `oversight` is deliberately outside that flow — watchdogs, issues and the conductor act ON the
 * apparatus rather than passing material through it.
 */
export type Layer =
  | 'world'
  | 'instruments'
  | 'practices'
  | 'gates'
  | 'archive'
  | 'delivery'
  | 'oversight'

/** What a node is. Drives mark shape in the figure — never colour. */
export type NodeKind =
  | 'source' // something outside the ecology that is read
  | 'pipeline' // code in this repo that turns a source into a committed file
  | 'repo' // a sovereign repository (ADR 0003)
  | 'gate' // a workflow that admits foreign material under checks
  | 'store' // committed files: "Git ist das Archiv"
  | 'service' // something that runs at request time, not at build time
  | 'host' // where the built site is served from
  | 'person' // the conductor

/** One member of a group node, listed in the detail panel and in the table floor. Members are
 *  what keeps the figure at ~35 marks while the record stays complete. */
export interface GroupMember {
  label: string
  /** one line: what it does */
  what: string
  /** repo-relative path (existence-tested) or an external URL */
  ref?: string
  /** declared `name:` of a workflow — checked against the file it names */
  workflowName?: string
  /** cron expressions exactly as declared — checked against the file */
  cron?: string[]
  /** secret names this member needs; never values */
  secrets?: string[]
}

export interface ApparatusNode {
  id: string
  label: string
  layer: Layer
  kind: NodeKind
  owner: Owner
  /** one sentence, plain language: what this is */
  what: string
  /** repo-relative path or external URL. In-repo paths are existence-tested. */
  ref?: string
  /** the identity this node commits under, where it commits (the `@…invalid` / persona rule) */
  commitsAs?: string
  members?: GroupMember[]
}

/** How one node reaches another. Plain enough to print in the readout, precise enough that a
 *  reader can go and find it: "workflow_run after nightly" beats "automatically". */
export type MechanismKind =
  | 'repository_dispatch'
  | 'workflow_run'
  | 'cron'
  | 'push'
  | 'https'
  | 'clone'
  | 'commit'
  | 'github-api'
  | 'deploy'
  | 'issue'
  | 'human'

/**
 * `derived` — topology.test.ts reads this edge out of the file named in `ref` and fails if it
 * changes. `declared` — asserted here and only structurally checked (the file exists, the ids
 * resolve). The figure draws the difference, because a map that hid it would be making the
 * weaker claim look like the stronger one.
 */
export type Checked = 'derived' | 'declared'

export interface ApparatusEdge {
  from: string
  to: string
  kind: MechanismKind
  /** the mechanism in one printable line */
  mechanism: string
  checked: Checked
  /** repo-relative file the mechanism is written in */
  ref?: string
  /** set when this wiring is currently broken; the figure severs the line and prints this.
   *  Not a status colour — a statement of fact with its evidence beside it. */
  severed?: string
}

// ─────────────────────────────────────────────────────────────────── nodes

export const NODES: readonly ApparatusNode[] = [
  // ── the world ──────────────────────────────────────────────────────────
  {
    id: 'src-earth',
    label: 'Earth observation',
    layer: 'world',
    kind: 'source',
    owner: 'shared',
    what: 'Public measurements of the physical world, read over HTTPS by the nightly instruments.',
    members: [
      { label: 'NOAA GML', what: 'global CO₂ trend', ref: 'pipelines/protokoll/src/protokoll/adapters/co2.py' },
      { label: 'NSIDC G02135', what: 'daily sea-ice extent, both poles', ref: 'pipelines/protokoll/src/protokoll/adapters/seaice.py' },
      { label: 'Climate Reanalyzer', what: 'sea-surface temperature (OISST 2.1)', ref: 'pipelines/protokoll/src/protokoll/adapters/sst.py' },
      { label: 'NASA FIRMS', what: 'active fire detections', ref: 'pipelines/protokoll/src/protokoll/adapters/fires.py', secrets: ['FIRMS_MAP_KEY'] },
      { label: 'USGS', what: 'earthquakes, magnitude 4.5+, past day', ref: 'pipelines/protokoll/src/protokoll/adapters/quakes.py' },
      { label: 'NASA GISTEMP', what: 'global temperature anomalies for the hero', ref: 'scripts/fetch-climate.ts' },
      { label: 'Space-track / CelesTrak', what: 'orbital elements for the overflight study', ref: 'scripts/fetch-ueberflug.ts' },
      { label: 'IERS EOP 20 C04 · IANA', what: 'the daily earth-rotation record since 1962 and the leap-second table, for Sawtooth', ref: 'scripts/sawtooth/fetch.ts' },
    ],
  },
  {
    id: 'src-conflict',
    label: 'Conflict & media',
    layer: 'world',
    kind: 'source',
    owner: 'shared',
    what: 'What the world is fighting about and looking at — the no-GCP replacement for BigQuery reads GDELT as raw files over plain HTTP.',
    members: [
      { label: 'GDELT raw files', what: 'the conflict item of the protocol agenda', ref: 'pipelines/protokoll/src/protokoll/adapters/conflict.py' },
      { label: 'GDELT GKG raw files', what: 'orchestrated consensus, measured by Consensus (DOC API until 2026-08-05)', ref: 'pipelines/consensus/refresh.py' },
      { label: 'Wikimedia REST', what: 'most-read articles, the attention item', ref: 'pipelines/protokoll/src/protokoll/adapters/attention.py' },
    ],
  },
  {
    id: 'src-economy',
    label: 'Economy & energy',
    layer: 'world',
    kind: 'source',
    owner: 'shared',
    what: 'Prices, rates, people and the numbers institutions publish about themselves.',
    members: [
      { label: 'ECB data portal', what: '€STR reference rate', ref: 'pipelines/protokoll/src/protokoll/adapters/rates.py' },
      { label: 'EIA', what: 'spot oil price', ref: 'pipelines/protokoll/src/protokoll/adapters/oil.py', secrets: ['EIA_API_KEY'] },
      { label: 'FAO', what: 'food price index', ref: 'pipelines/protokoll/src/protokoll/adapters/food.py' },
      { label: 'UN WPP', what: 'world population (bundled, not fetched)', ref: 'pipelines/protokoll/src/protokoll/adapters/population.py' },
      { label: 'UNHCR', what: 'global displacement', ref: 'pipelines/protokoll/src/protokoll/adapters/refugees.py' },
      { label: 'World Bank', what: 'indicators behind Round Numbers, committed once and never refetched (retired 2026-10-17)', ref: 'pipelines/round-number' },
      { label: 'Philadelphia Fed', what: 'real-time revisions behind Correction', ref: 'pipelines/revision/refresh.py' },
      { label: 'Hyperscaler reports', what: 'the efficiency figures Headroom watches', ref: 'pipelines/protokoll/src/protokoll/spielraum' },
    ],
  },
  {
    id: 'src-scholarly',
    label: 'Scholarly & archival',
    layer: 'world',
    kind: 'source',
    owner: 'shared',
    what: 'The record of what has been published — and, via the Wayback Machine, of what was quietly unpublished.',
    members: [
      { label: 'OpenAlex', what: 'the scouts’ neighbourhood and theme sweeps (keyless, polite pool)', ref: 'pipelines/atlas-scout' },
      { label: 'arXiv', what: 'preprints for the paper catalogue', ref: 'pipelines/atlas-scout' },
      { label: 'NCBI E-utilities', what: 'the corpus behind Tell', ref: 'pipelines/tell/refresh.py' },
      { label: 'Rhizome ArtBase · dataphys.org · S+T+ARTS', what: 'works for the field atlas', ref: 'pipelines/atlas-scout', secrets: ['TAVILY_API_KEY'] },
      { label: 'Internet Archive Wayback', what: 'earlier states of pages that changed, for Redaction', ref: 'pipelines/redaction' },
      { label: 'Publisher sites', what: 'the consent walls Bycatch measures, read pre-consent', ref: 'pipelines/beifang' },
    ],
  },
  {
    id: 'src-model',
    label: 'Model APIs',
    layer: 'world',
    kind: 'source',
    owner: 'shared',
    what: 'Where a model is the instrument or the subject. Disclosed by name and cadence, never an unexplained oracle — and never on GCP: Parallax runs on an AI-Studio key, not Vertex.',
    members: [
      { label: 'Gemini AI Studio', what: 'one call per disputed topic for Parallax; also the first filter on the public seed inlet', ref: 'pipelines/protokoll/src/protokoll/parallaxe', secrets: ['GEMINI_API_KEY'] },
      { label: 'Image-detector API', what: "Meridian's layer-2 checks, Actions-only by design", secrets: ['DETECTOR_IMAGE_API_USER', 'DETECTOR_IMAGE_API_SECRET'] },
    ],
  },

  {
    id: 'src-web',
    label: 'Platform trend feeds',
    layer: 'world',
    kind: 'source',
    owner: 'shared',
    what: 'What the platforms themselves publish about what is being searched, read and posted, plus the search APIs the term tracker asks how often a watched word was mentioned and the discovery pass reads its corpus of titles from — and the edge’s own count of who fetched the page that reads them all.',
    members: [
      { label: 'Google Trends RSS', what: 'the daily search trends of six countries, ten items each', ref: 'https://trends.google.com/trending/rss?geo=US' },
      { label: 'Wikimedia REST', what: 'the most-read articles of the day before, English and German', ref: 'https://wikimedia.org/api/rest_v1/' },
      { label: 'Hacker News API', what: 'the front page', ref: 'https://github.com/HackerNews/API' },
      { label: 'Bluesky public API', what: 'the network’s own trending topics with category and post count', ref: 'https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrends' },
      { label: 'Mastodon API', what: 'trending tags and links on mastodon.social', ref: 'https://docs.joinmastodon.org/methods/trends/' },
      { label: 'Google News RSS · Reddit RSS · GitHub search', what: 'the day’s headlines, the popular feed, the week’s most-starred new repositories', ref: 'https://news.google.com/rss' },
      { label: 'Cloudflare GraphQL Analytics', what: 'the edge’s count of who fetched /trending the day before — classes and bot names, never a browser’s identity', ref: 'https://developers.cloudflare.com/analytics/graphql-api/', secrets: ['CF_ANALYTICS_TOKEN'] },
    ],
  },

  // ── the instruments ────────────────────────────────────────────────────
  {
    id: 'in-protokoll',
    label: 'Protokollführung',
    layer: 'instruments',
    kind: 'pipeline',
    owner: 'shared',
    what: 'The nightly minute-taker: one dated protocol per day, plus the policy, the parallax register and the overflight snapshot.',
    commitsAs: 'Protokollführung <protokoll@frankbueltge.de>',
    members: [
      { label: 'Protokoll nightly', what: 'assembles the day’s agenda from thirteen adapters', ref: '.github/workflows/protokoll.yml', workflowName: 'Protokoll nightly', cron: ['30 3 * * *'] },
      { label: 'Prämie nightly', what: 'the policy that prices what it refuses to cover', ref: '.github/workflows/praemie.yml', workflowName: 'Prämie nightly', cron: ['0 4 * * *'] },
      { label: 'Parallaxe weekly', what: 'what each language leaves unsaid — weekly since 2026-08-02', ref: '.github/workflows/parallaxe.yml', workflowName: 'Parallaxe weekly', cron: ['30 5 * * 1'], secrets: ['GEMINI_API_KEY'] },
      { label: 'ueberflug-refresh', what: 'the daily orbital snapshot', ref: '.github/workflows/ueberflug-refresh.yml', workflowName: 'ueberflug-refresh', cron: ['0 5 * * *'] },
    ],
  },
  {
    id: 'in-gegenmessung',
    label: 'Gegenmessung',
    layer: 'instruments',
    kind: 'pipeline',
    owner: 'shared',
    what: 'Counter-measurement: the instruments that measure what power leaves in the dark.',
    commitsAs: 'Gegenmessung <gegenmessung@frankbueltge.de>',
    members: [
      { label: 'Gegenmessung nightly', what: 'Consensus, Balance and Invoked Past daily; Tell and Correction on Mondays (Pattern until its retirement on 2026-10-17)', ref: '.github/workflows/gegenmessung.yml', workflowName: 'Gegenmessung nightly', cron: ['0 6 * * *'] },
      { label: 'Redaction nightly', what: 'what was quietly removed from public pages', ref: '.github/workflows/redaction.yml', workflowName: 'Redaction nightly', cron: ['30 5 * * *'] },
      { label: 'Beifang weekly', what: 'what a consent wall takes before you consent', ref: '.github/workflows/beifang.yml', workflowName: 'Beifang weekly', cron: ['17 2 * * 1'] },
      { label: 'Spielraum watch', what: 'monthly watch on hyperscaler efficiency claims; writes a watch file, never the register', ref: '.github/workflows/spielraum-watch.yml', workflowName: 'Spielraum watch', cron: ['17 6 3 * *'] },
      { label: 'Sawtooth weekly', what: 'the earth-rotation record behind Sawtooth: held to the page’s sentences before it commits, and committed only when the record moved', ref: '.github/workflows/sawtooth.yml', workflowName: 'Sawtooth weekly', cron: ['20 7 * * 3'] },
      { label: 'Comma record', what: 'what Comma plays from when it cannot ask: the counts of the last whole day of OONI’s web tests every night, and on Mondays a recording of one block per hour; a night on which OONI refuses writes nothing', ref: '.github/workflows/comma-record.yml', workflowName: 'Comma record', cron: ['40 2 * * *'] },
      { label: 'Ducking night', what: 'started by the ledger once it has pushed a day file: the crowd of the newest week, the last week’s headlines a day at a time and the whole record’s in a minute and a half, spoken by an open model on the runner; the night before stays up if one fails', ref: '.github/workflows/ducking-night.yml', workflowName: 'Ducking night', cron: ['10 10 * * *'] },
    ],
  },
  {
    id: 'in-trending',
    label: 'Morgenlese',
    layer: 'instruments',
    kind: 'pipeline',
    owner: 'shared',
    what: 'The morning reader of what the web is searching, reading and posting about: one dated ledger per day, a term tracker that counts how a watched word is building across platforms, the n-grams a discovery pass noticed on its own, and a day later the count of who read it. Right after each ledger, a press composes the week from it as an album, “the ill-tempered week”.',
    commitsAs: 'Morgenlese / Presswerk <…@frankbueltge.de>',
    members: [
      { label: 'Trending nightly', what: 'the day’s keyless sources and one disclosed convergence rule, then the term tracker with its discovery pass, then the edge audience of the day before', ref: '.github/workflows/trending.yml', workflowName: 'Trending nightly', cron: ['40 6 * * *'], secrets: ['CF_ANALYTICS_TOKEN'] },
      { label: 'the ill-tempered week', what: 'started by the ledger once it has pushed a day file: the week’s Overlooked again from its days so far, and Unison and Turn once the seventh day is in; held to the album’s tests before it commits, and a complete album never again', ref: '.github/workflows/ill-tempered-week.yml', workflowName: 'the ill-tempered week', cron: ['50 9 * * *'] },
    ],
  },
  {
    id: 'in-scouts',
    label: 'The scouts',
    layer: 'instruments',
    kind: 'pipeline',
    owner: 'shared',
    what: 'Two nightly readers that grow the catalogues against what the practices are actually researching — deterministic, no model call.',
    commitsAs: 'Atlas-Scout / Katalog-Scout <…@frankbueltge.de>',
    members: [
      { label: 'Atlas-Scout nightly', what: 'five passes into the field atlas; new entries land flagged “to verify”', ref: '.github/workflows/atlas-scout.yml', workflowName: 'Atlas-Scout nightly', cron: ['0 5 * * *'], secrets: ['TAVILY_API_KEY'] },
      { label: 'Katalog-Scout nightly', what: 'clones all four practice repos to date each citation, then rebuilds the paper and dataset catalogues', ref: '.github/workflows/katalog-scout.yml', workflowName: 'Katalog-Scout nightly', cron: ['30 5 * * *'] },
    ],
  },
  {
    id: 'in-pulse',
    label: 'Puls',
    layer: 'instruments',
    kind: 'pipeline',
    owner: 'shared',
    what: `The ecology measuring itself: every commit of ${PULSE_REPOS} repositories, binned into ${PULSE_WEEKS} weeks.`,
    commitsAs: 'Puls <puls@frankbueltge.de>',
    members: [
      { label: 'Puls nightly refresh', what: `clones the ${PULSE_REPOS - 1} sibling repositories and reads this repo’s own history`, ref: '.github/workflows/pulse-refresh.yml', workflowName: 'Puls nightly refresh', cron: ['25 6 * * *'] },
    ],
  },
  {
    id: 'in-saat',
    label: 'Öffentliche Saat',
    layer: 'instruments',
    kind: 'pipeline',
    owner: 'shared',
    what: 'Reads each practice’s own REQUESTS.md to see what became of the seeds strangers offered — the public half of the inlet.',
    commitsAs: 'Öffentliche Saat <saat@frankbueltge.de>',
    members: [
      { label: 'Requests watchdog · saat-sync', what: 'reads three REQUESTS.md files raw, without a token, twice a day', ref: '.github/workflows/requests-watchdog.yml', workflowName: 'Requests watchdog', cron: ['15 6 * * *', '15 21 * * *'] },
    ],
  },
  {
    id: 'in-meridian',
    label: 'MRR derivation',
    layer: 'instruments',
    kind: 'pipeline',
    owner: 'field',
    what: 'Deterministic: no network, no clock, no model. It has no nightly run because there is nothing to be new — CI simply re-derives it and fails if the committed files disagree.',
    commitsAs: 'by hand, CI-verified',
    members: [
      { label: 'CI job “meridian”', what: 're-runs the derivation and fails on any diff', ref: '.github/workflows/ci.yml', workflowName: 'CI' },
    ],
  },

  // ── the practices ──────────────────────────────────────────────────────
  {
    id: 'repo-ulysses',
    label: 'Assay',
    layer: 'practices',
    kind: 'repo',
    owner: 'atelier',
    // Corrected 2026-10-02 (currency check): the repository is public on GitHub, like its
    // siblings. The date it changed from the "private since 2026-07-23" state this line
    // carried is not recorded anywhere committed, so it is dropped rather than guessed.
    what: 'A situated artistic research practice, machine-participatory, working the ecology’s shared question from its own corner. Public, like its siblings. It named itself Assay on 2026-09-03 (until then, provisionally: Ulysses) and keeps the old signature on its commits until the practice changes it — the repository address stays as it is.',
    ref: 'https://github.com/frankbueltge/ulysses',
    commitsAs: 'Ulysses <ulysses@ulysses.invalid>',
  },
  {
    id: 'repo-field',
    label: 'Meridian',
    layer: 'practices',
    kind: 'repo',
    owner: 'field',
    what: 'An autonomous research collective putting the measuring instruments of our time on trial — the ecology’s scientific pole.',
    ref: 'https://github.com/frankbueltge/field-research',
    commitsAs: 'Field <meridian@field-research.invalid>',
  },
  {
    id: 'repo-studio',
    label: 'Ensemble',
    layer: 'practices',
    kind: 'repo',
    owner: 'studio',
    what: 'A machine-run workshop — digital works and instruments built from its siblings’ research material.',
    ref: 'https://github.com/frankbueltge/studio',
    commitsAs: 'Ensemble <ensemble@studio.invalid>',
  },
  {
    id: 'repo-plenum',
    label: 'Plenum',
    layer: 'practices',
    kind: 'repo',
    owner: 'plenum',
    what: 'A guest: data-snack’s resident collective. Not one of the three research practices — it has no door on the hub, only a lane.',
  },
  {
    id: 'repo-ecology',
    label: 'research-ecology',
    layer: 'practices',
    kind: 'repo',
    owner: 'shared',
    what: 'The contact zone’s infrastructure: read-only importers, versioned lenses, deterministic projections. It never writes local research state (ADR 0003).',
    members: [
      { label: 'apps/importer', what: 'reads an engine repo into deterministic bundles' },
      { label: 'apps/export-site', what: 'writes the encounter projections into this repo' },
      { label: 'lenses/', what: 'provenance · meridian-position · ensemble-transformation' },
      { label: 'tests/contract/export-site.test.ts', what: 'the ecology gate: determinism and schema' },
    ],
  },
  {
    id: 'repo-mrr',
    label: 'meridian-runtime',
    layer: 'practices',
    kind: 'repo',
    owner: 'field',
    what: 'Meridian’s runtime — a tool the collective may use, never its voice. Cloned by the catalogue scout; its journal is mirrored by hand.',
  },

  // ── the gates ──────────────────────────────────────────────────────────
  {
    id: 'gate-atelier',
    label: 'Atelier integrate',
    layer: 'gates',
    kind: 'gate',
    owner: 'atelier',
    what: 'Started by the practice watch within minutes of a landing, with four daily crons as the net: landing and rebuild were decoupled with Protocol v4, so the practice lands on its own main and this gate comes to fetch.',
    ref: '.github/workflows/atelier-integrate.yml',
    commitsAs: 'Atelier-Integrate <atelier-integrate@frankbueltge.de>',
    members: [
      { label: 'path boundary', what: 'journal, works and project markdown only; PUBLICATION.json is never copied', ref: 'src/lib/atelier/paths.ts' },
      { label: 'content boundary', what: '“links yes, loads no” — no external asset may enter', ref: 'src/lib/atelier/forbidden.ts' },
      { label: 'publication gate', what: 'a project becomes a work only through a signed PUBLICATION.json — Frank’s approval until Protocol v6 §2.3, the practice’s own signed act since 2026-08-10', ref: 'src/lib/atelier/integrate.ts' },
      // The one path through this gate that is NOT gated (2026-08-16, the n-1 model carried to
      // the practices): the window is the practice's own surface and the house's only act is
      // the mirror. Stated here because the apparatus map must not describe a gate as total
      // while a verbatim path runs through it.
      // Reworded 2026-10-17 with the publication rule (src/lib/engines/publication.mjs): the window
      // is still mirrored whole, but the site serves only its front page.
      { label: 'the window', what: 'window/ in the practice’s repository is mirrored byte for byte into this repository; since 2026-10-17 the site serves only its front page at /atelier/window/ (the practice’s closing report), and the session folders are read in the practice’s repository — authored and updated by the practice, never edited by the house', ref: '.github/workflows/atelier-integrate.yml' },
    ],
  },
  {
    id: 'gate-field',
    label: 'Field integrate',
    layer: 'gates',
    kind: 'gate',
    owner: 'field',
    what: 'Runs when Meridian lands, with a nightly safety net. Drafts, memory and the workboard never cross.',
    ref: '.github/workflows/field-integrate.yml',
    commitsAs: 'Field-Integrate <field-integrate@frankbueltge.de>',
    members: [
      { label: 'the window', what: 'window/ in the practice’s repository, where it keeps one, is mirrored byte for byte into this repository; since 2026-10-17 the site does not serve it, nor the session artifacts — only the practice’s works, papers, presentations and closing report', ref: '.github/workflows/field-integrate.yml' },
    ],
  },
  {
    id: 'gate-studio',
    label: 'Studio integrate',
    layer: 'gates',
    kind: 'gate',
    owner: 'studio',
    what: 'Runs when Ensemble lands. In-production work stays in the studio until it premieres.',
    ref: '.github/workflows/studio-integrate.yml',
    commitsAs: 'Studio-Integrate <studio-integrate@frankbueltge.de>',
    members: [
      { label: 'the window', what: 'window/ in the practice’s repository, where it keeps one, is mirrored byte for byte into this repository; since 2026-10-17 the site does not serve it — only the practice’s works, presentations and closing report', ref: '.github/workflows/studio-integrate.yml' },
    ],
  },
  {
    id: 'gate-plenum',
    label: 'Plenum integrate',
    layer: 'gates',
    kind: 'gate',
    owner: 'plenum',
    what: 'Nightly. The guest engine does not dispatch yet, so the cron is the whole trigger.',
    ref: '.github/workflows/plenum-integrate.yml',
    commitsAs: 'Plenum-Integrate <plenum-integrate@frankbueltge.de>',
  },
  {
    id: 'gate-ecology',
    label: 'Ecology integrate',
    layer: 'gates',
    kind: 'gate',
    owner: 'shared',
    what: 'Mirrors the Middle’s relay as research-ecology publishes it, on its own commit; then imports all three practices, runs the export contract, and decides: a regenerated projection commits itself; new meaning waits for Frank in a pull request.',
    ref: '.github/workflows/ecology-integrate.yml',
    commitsAs: 'Ecology-Integrate <ecology-integrate@frankbueltge.de>',
  },
  {
    id: 'gate-sitepr',
    label: 'Site-PR sluice',
    layer: 'gates',
    kind: 'gate',
    owner: 'shared',
    what: 'Where a practice proposes a change to this site itself. It validates engine code with zero tokens in the environment, then opens a pull request authored as the practice — merged only by a human.',
    ref: '.github/workflows/engine-site-pr.yml',
    commitsAs: 'Site-PR-Schleuse <site-pr-schleuse@frankbueltge.de>',
  },

  // ── the archive ────────────────────────────────────────────────────────
  {
    id: 'st-protokoll',
    label: 'The protocol',
    layer: 'archive',
    kind: 'store',
    owner: 'shared',
    what: 'One dated JSON per sitting, never edited after the fact. Corrections happen in the reading, not in the record.',
    ref: 'src/content/protokoll',
  },
  {
    id: 'st-instruments',
    label: 'Instrument records',
    layer: 'archive',
    kind: 'store',
    owner: 'shared',
    what: 'What each counter-measurement instrument found, dated and versioned.',
    members: [
      { label: 'src/data/praemie', what: 'the policy' },
      { label: 'src/data/parallaxe', what: 'the parallax register' },
      { label: 'src/data/redaction', what: 'quiet removals' },
      { label: 'src/data/round-number', what: 'rounding — retired 2026-10-17, the archive kept' },
      { label: 'src/data/ghost-fleet', what: 'dark vessels — retired 2026-10-17, the archive kept' },
      { label: 'src/data/consensus', what: 'orchestrated consensus' },
      { label: 'src/data/pattern', what: 'patterns in the protocol itself — retired 2026-10-17, the archive kept in its history' },
      { label: 'src/data/tell', what: 'the tell' },
      { label: 'src/data/revision', what: 'the correction' },
      { label: 'src/data/sawtooth', what: 'the earth-rotation record behind Sawtooth, one snapshot rewritten as the IERS publishes' },
      { label: 'src/data/spielraum', what: 'headroom — watch file only; the register is ingested by hand' },
      { label: 'src/data/pulse', what: 'the ecology’s own commit pulse' },
      { label: 'src/content/beifang', what: 'bycatch' },
      { label: 'src/data/trending', what: 'the trending ledger, and its audience the day after' },
      { label: 'src/data/ill-tempered-week', what: 'the albums of “the ill-tempered week”, each record hashing the day files it read; the audio beside them in public/ill-tempered-week' },
    ],
  },
  {
    id: 'st-catalogues',
    label: 'The catalogues',
    layer: 'archive',
    kind: 'store',
    owner: 'shared',
    what: 'What exists in the world: the field atlas of other people’s works, and the papers and datasets the practices cite.',
    members: [
      { label: 'src/data/atlas/werke.json', what: 'the field atlas' },
      { label: 'src/data/register/papers.json', what: 'the paper catalogue; written verdicts survive every rebuild' },
      { label: 'src/data/register/datasets.json', what: 'the dataset catalogue, doubling as a daily reachability probe' },
    ],
  },
  {
    id: 'st-mirrors',
    label: 'Practice mirrors',
    layer: 'archive',
    kind: 'store',
    owner: 'shared',
    what: 'Each practice’s own record, copied verbatim and never edited here: journals, works, protocols, open requests. The build reads all of it; since 2026-10-17 the site publishes only the finished works and the cycle presentations, and links the rest in each practice’s repository (src/lib/engines/publication.mjs).',
    members: [
      { label: 'src/content/atelier', what: 'journal, projects, works, foundation' },
      { label: 'src/content/field', what: 'journal, works, protocol, site API' },
      { label: 'src/content/studio', what: 'journal, works, protocol' },
      { label: 'src/content/plenum', what: 'sittings, menu, protocol' },
    ],
  },
  {
    id: 'st-encounters',
    label: 'Encounters',
    layer: 'archive',
    kind: 'store',
    owner: 'shared',
    what: 'The Middle’s record: what happened when the practices met — crossings, and the joint inquiries that ran until 2026-08-08; an archive since 2026-10-05, when the relay (src/data/middle) took its place on /encounters.',
    ref: 'src/data/begegnungen',
  },
  {
    id: 'st-inlets',
    label: 'Inlet records',
    layer: 'archive',
    kind: 'store',
    owner: 'shared',
    what: 'What reached the ecology from outside and what became of it — seeds, post, reception.',
    members: [
      { label: 'src/data/saat/register.json', what: 'offered seeds and each practice’s answer' },
      { label: 'src/data/post', what: 'the post office ledger' },
      // 2026-10-17: the reception's ratings and notes, committed as dated JSON every night when they
      // changed (duty 2 of .claude/rules/runtime-and-works.md), beside the one critique of before.
      { label: 'src/data/reception', what: 'every night, the public record of ratings and notes on the works; and the one critique received before them', ref: '.github/workflows/reception-snapshot.yml', workflowName: 'Reception snapshot', cron: ['20 2 * * *'] },
    ],
  },

  // ── delivery ───────────────────────────────────────────────────────────
  {
    id: 'del-build',
    label: 'check · test · build',
    layer: 'delivery',
    kind: 'pipeline',
    owner: 'shared',
    what: 'The gate on the way out. It sits inside the deploy workflow, not only in parallel CI, because bot pushes with the built-in token never fire on:push — on that path this is the only net.',
    ref: '.github/workflows/deploy-cf.yml',
  },
  {
    id: 'del-pages',
    label: 'Cloudflare Pages',
    layer: 'delivery',
    kind: 'host',
    owner: 'shared',
    what: 'Serves the static build, plus the request-time functions behind the seed inlet, the post office, the reception and the control room.',
  },
  {
    id: 'del-workers',
    label: 'Workers Builds',
    layer: 'delivery',
    kind: 'host',
    owner: 'shared',
    what: 'A second deployer, connected dashboard-side, that watches this repository and cannot build it. It blocks nothing and fixes nothing — it is named here so its red is understood rather than absorbed.',
    ref: 'docs/design/2026-08-03-two-deployers-one-project.md',
  },

  // ── oversight ──────────────────────────────────────────────────────────
  {
    id: 'ov-watchdogs',
    label: 'The watchdogs',
    layer: 'oversight',
    kind: 'gate',
    owner: 'shared',
    what: 'They repair nothing. They make silence visible — a stranded session, a stale mirror, a drifting figure — and then they close their own alarm when it clears.',
    members: [
      // Since 2026-10-07 (five sessions per practice landed in one day, and the hourly mirror watch
      // ran three or four times a day): the practices are watched once a minute against the head
      // each mirror records, while the house is active; the mirror watch keeps the one house the
      // practice watch does not cover (the ecology; the dormant plenum was dropped on 2026-10-17).
      { label: 'Practice watch', what: 'once a minute while the house is active: has a practice moved past the head its mirror carries? Then start its gate', ref: '.github/workflows/practice-watch.yml', workflowName: 'Practice watch', cron: ['50 22 * * *', '7 */2 * * *'] },
      { label: 'Mirror watch', what: 'hourly, as GitHub grants it: has the ecology moved since its mirror last did?', ref: '.github/workflows/mirror-watch.yml', workflowName: 'Mirror watch', cron: ['40 * * * *'] },
      { label: 'Drift watch', what: 'nightly: mirror and figure freshness, with network checks on', ref: '.github/workflows/drift-watch.yml', workflowName: 'Drift watch', cron: ['45 4 * * *'] },
      { label: 'Landing watchdog', what: 'nightly: sessions that ran but never landed', ref: '.github/workflows/landing-watchdog.yml', workflowName: 'Landing watchdog', cron: ['45 5 * * *'] },
      { label: 'Requests watchdog', what: 'twice daily: a new section in a practice’s REQUESTS.md becomes an issue', ref: '.github/workflows/requests-watchdog.yml', workflowName: 'Requests watchdog', cron: ['15 6 * * *', '15 21 * * *'] },
      { label: 'Morning digest', what: 'one issue a day; yesterday’s is closed', ref: '.github/workflows/morning-digest.yml', workflowName: 'Morning digest', cron: ['30 6 * * *'] },
    ],
  },
  {
    id: 'ov-inlets',
    label: 'Public inlets',
    layer: 'oversight',
    kind: 'service',
    owner: 'shared',
    what: 'The request-time doors. Nothing a stranger types reaches a repository unchecked: a seed waits in a private queue for a human review, and a declined one is deleted rather than recorded. A rating’s note waits for nobody: it goes live after a bot check and a named text check, and reaches a practice only as material in the nightly snapshot. An answer to a reading or a study waits for its day, and is published only in batches of five, without it.',
    members: [
      { label: 'POST /api/seed', what: 'ten fail-closed stages, then a private queue — commits nothing', ref: 'functions/api/seed.js', secrets: ['TURNSTILE_SECRET_KEY', 'GEMINI_API_KEY', 'SEED_PENDING_KV'] },
      { label: 'POST /api/impulse', what: 'writes into Assay’s own impulse inbox', ref: 'functions/api/impulse.js', secrets: ['IMPULSE_GITHUB_TOKEN'] },
      { label: 'POST /api/post', what: 'the post office', ref: 'functions/api/post.js' },
      { label: '/api/zentrale/*', what: 'the control room: answer a request, review a seed, merge an engine PR', secrets: ['ZENTRALE_SECRET', 'ZENTRALE_GITHUB_TOKEN'] },
      // 2026-10-17 (docs/design/2026-10-17-the-reception.md).
      { label: '/api/reception/*', what: 'the reception: rate a published work from 1 to 5, with an optional note, live at once; the architect’s notes skip both checks', ref: 'functions/api/reception/rate.js', secrets: ['RECEPTION_DB', 'RECEPTION_OWNER_KEY', 'TURNSTILE_SECRET_KEY', 'GEMINI_API_KEY'] },
      // 2026-10-27 (docs/design/2026-10-26-third-reading.md, docs/design/2026-10-27-practice-studies.md).
      { label: '/api/reading/*', what: 'Third Reading: a reader’s reading of the briefing’s matters, anonymous, released only after its day in batches of five, without the day', ref: 'functions/api/reading/submit.js', secrets: ['RECEPTION_DB', 'TURNSTILE_SECRET_KEY'] },
      { label: '/api/study/*', what: 'the practices’ studies: answers to a study whose file the house’s machine check passed, sent from the house’s consent frame inside its work; anonymous, released after their day in batches of five, and back to the practice each night as material', ref: 'functions/api/study/submit.js', secrets: ['RECEPTION_DB', 'TURNSTILE_SECRET_KEY', 'GEMINI_API_KEY'] },
      // 2026-11-02 (src/lib/notify/operator.ts).
      { label: 'POST /api/notify/daily', what: 'the operator’s bell: a seed or a visitor’s rating rings at once and names what came, never what was written; the day’s readings and study answers are counted once, the day after, so no mail keeps their hour', ref: 'functions/api/notify/daily.js', secrets: ['RECEPTION_DB', 'BREVO_API_KEY', 'BREVO_NOTIFY_TO'] },
    ],
  },
  {
    id: 'conductor',
    label: 'The conductor',
    layer: 'oversight',
    kind: 'person',
    owner: 'shared',
    what: 'Frank Bültge. Infrastructure, approvals and what leaves the ecology outward answer to him; curated publication onto each practice’s own works surface has been that practice’s own signed act since 2026-08-10. A green build is not an editorial sign-off.',
    ref: 'src/components/pages/ApparatusPage.astro',
  },
] as const

// ─────────────────────────────────────────────────────────────────── edges

export const EDGES: readonly ApparatusEdge[] = [
  // world → instruments
  { from: 'src-earth', to: 'in-protokoll', kind: 'https', mechanism: 'HTTPS in the adapter modules, one per agenda item', checked: 'declared', ref: 'pipelines/protokoll/src/protokoll/adapters' },
  { from: 'src-conflict', to: 'in-protokoll', kind: 'https', mechanism: 'GDELT raw files over plain HTTP — the no-GCP replacement for BigQuery', checked: 'declared', ref: 'pipelines/protokoll/src/protokoll/adapters/conflict.py' },
  { from: 'src-economy', to: 'in-protokoll', kind: 'https', mechanism: 'HTTPS in the adapter modules', checked: 'declared', ref: 'pipelines/protokoll/src/protokoll/adapters' },
  { from: 'src-model', to: 'in-protokoll', kind: 'https', mechanism: 'one Gemini AI Studio call per disputed topic, weekly', checked: 'declared', ref: 'pipelines/protokoll/src/protokoll/parallaxe' },
  { from: 'src-conflict', to: 'in-gegenmessung', kind: 'https', mechanism: 'GDELT 15-minute raw-file downloads', checked: 'declared', ref: 'pipelines/consensus/refresh.py' },
  { from: 'src-economy', to: 'in-gegenmessung', kind: 'https', mechanism: 'World Bank and Philadelphia Fed series', checked: 'declared', ref: 'pipelines/revision/refresh.py' },
  { from: 'src-scholarly', to: 'in-gegenmessung', kind: 'https', mechanism: 'Wayback snapshots and publisher pages read pre-consent', checked: 'declared', ref: 'pipelines/redaction' },
  { from: 'src-earth', to: 'in-gegenmessung', kind: 'https', mechanism: 'the IERS earth-rotation series and the IANA leap-second table, fetched once a week for Sawtooth', checked: 'declared', ref: 'scripts/sawtooth/fetch.ts' },
  { from: 'src-scholarly', to: 'in-scouts', kind: 'https', mechanism: 'OpenAlex, arXiv, ArtBase, dataphys, S+T+ARTS', checked: 'declared', ref: 'pipelines/atlas-scout' },
  { from: 'src-web', to: 'in-trending', kind: 'https', mechanism: 'HTTPS in the source modules, one quoted-phrase search per watched term, then one GraphQL query for the audience of the day before', checked: 'declared', ref: 'pipelines/trending' },

  // practices → their own mirrors, through the gates
  { from: 'repo-field', to: 'gate-field', kind: 'repository_dispatch', mechanism: 'repository_dispatch `field-landed`, sent by the practice when a session lands', checked: 'derived', ref: '.github/workflows/field-integrate.yml' },
  { from: 'repo-studio', to: 'gate-studio', kind: 'repository_dispatch', mechanism: 'repository_dispatch `studio-landed`, sent by the practice when a session lands', checked: 'derived', ref: '.github/workflows/studio-integrate.yml' },
  { from: 'repo-ulysses', to: 'gate-atelier', kind: 'cron', mechanism: 'no dispatch (landing and rebuild are decoupled since Protocol v4) — the practice watch starts the gate when the practice moves; four daily crons are the net under it', checked: 'derived', ref: '.github/workflows/atelier-integrate.yml' },
  { from: 'repo-plenum', to: 'gate-plenum', kind: 'cron', mechanism: 'nightly cron; the guest engine does not dispatch yet', checked: 'derived', ref: '.github/workflows/plenum-integrate.yml' },
  { from: 'repo-ecology', to: 'gate-ecology', kind: 'clone', mechanism: 'the gate clones the ecology and all three practices, then imports and exports', checked: 'derived', ref: '.github/workflows/ecology-integrate.yml' },
  { from: 'repo-ulysses', to: 'gate-sitepr', kind: 'repository_dispatch', mechanism: 'a practice proposes site changes under `site-prs/<slug>/` in its own repository', checked: 'derived', ref: '.github/workflows/engine-site-pr.yml' },
  { from: 'repo-field', to: 'gate-sitepr', kind: 'repository_dispatch', mechanism: 'a practice proposes site changes under `site-prs/<slug>/` in its own repository', checked: 'derived', ref: '.github/workflows/engine-site-pr.yml' },
  { from: 'repo-studio', to: 'gate-sitepr', kind: 'repository_dispatch', mechanism: 'a practice proposes site changes under `site-prs/<slug>/` in its own repository', checked: 'derived', ref: '.github/workflows/engine-site-pr.yml' },
  { from: 'repo-mrr', to: 'in-scouts', kind: 'clone', mechanism: 'cloned with `--filter=blob:none` so every citation keeps its real date', checked: 'derived', ref: '.github/workflows/katalog-scout.yml' },
  { from: 'repo-mrr', to: 'in-meridian', kind: 'https', mechanism: 'the runtime export is re-derived and diffed in CI', checked: 'derived', ref: '.github/workflows/ci.yml' },

  // instruments → archive
  { from: 'in-protokoll', to: 'st-protokoll', kind: 'commit', mechanism: 'commits one dated protocol per night', checked: 'derived', ref: '.github/workflows/protokoll.yml' },
  { from: 'in-protokoll', to: 'st-instruments', kind: 'commit', mechanism: 'commits the policy, the parallax register and the overflight snapshot', checked: 'derived', ref: '.github/workflows/praemie.yml' },
  { from: 'in-gegenmessung', to: 'st-instruments', kind: 'commit', mechanism: 'each instrument commits its own dated findings', checked: 'derived', ref: '.github/workflows/gegenmessung.yml' },
  { from: 'in-trending', to: 'st-instruments', kind: 'commit', mechanism: 'commits one day file and one terms file every morning, plus the audience file of the day before, never rewriting any of them', checked: 'derived', ref: '.github/workflows/trending.yml' },
  { from: 'in-trending', to: 'st-instruments', kind: 'commit', mechanism: 'the press commits the week’s album every night until it is complete, then never rewrites it', checked: 'derived', ref: '.github/workflows/ill-tempered-week.yml' },
  { from: 'in-scouts', to: 'st-catalogues', kind: 'commit', mechanism: 'commits the atlas nightly, capped at thirty new entries a run', checked: 'derived', ref: '.github/workflows/atlas-scout.yml' },
  { from: 'in-pulse', to: 'st-instruments', kind: 'commit', mechanism: `commits the commit pulse of ${PULSE_REPOS} repositories`, checked: 'derived', ref: '.github/workflows/pulse-refresh.yml' },
  { from: 'in-saat', to: 'st-inlets', kind: 'commit', mechanism: 'commits each practice’s public answer to an offered seed', checked: 'derived', ref: '.github/workflows/requests-watchdog.yml' },
  { from: 'in-meridian', to: 'st-instruments', kind: 'commit', mechanism: 'committed by hand; CI re-derives and fails on any difference', checked: 'derived', ref: '.github/workflows/ci.yml' },

  // gates → archive
  { from: 'gate-atelier', to: 'st-mirrors', kind: 'commit', mechanism: 'full reset, then rsync, trimmed to what the site publishes or the build reads; check, test and build must pass before anything commits', checked: 'derived', ref: '.github/workflows/atelier-integrate.yml' },
  { from: 'gate-field', to: 'st-mirrors', kind: 'commit', mechanism: 'full reset, then rsync, trimmed to what the site publishes or the build reads; drafts, memory and the workboard are excluded', checked: 'derived', ref: '.github/workflows/field-integrate.yml' },
  { from: 'gate-studio', to: 'st-mirrors', kind: 'commit', mechanism: 'full reset, then rsync, trimmed to what the site publishes or the build reads; projects stay in the studio until they premiere', checked: 'derived', ref: '.github/workflows/studio-integrate.yml' },
  { from: 'gate-plenum', to: 'st-mirrors', kind: 'commit', mechanism: 'full reset, then rsync; drafts, memory and the queue are excluded', checked: 'derived', ref: '.github/workflows/plenum-integrate.yml' },
  { from: 'gate-ecology', to: 'st-encounters', kind: 'commit', mechanism: 'a regenerated projection commits itself; new meaning opens a pull request instead', checked: 'derived', ref: '.github/workflows/ecology-integrate.yml' },

  // archive → delivery
  { from: 'st-protokoll', to: 'del-build', kind: 'workflow_run', mechanism: 'workflow_run after the nightly completes — bot pushes with the built-in token never fire on:push', checked: 'derived', ref: '.github/workflows/deploy-cf.yml' },
  { from: 'st-instruments', to: 'del-build', kind: 'workflow_run', mechanism: 'workflow_run after each instrument’s workflow completes', checked: 'derived', ref: '.github/workflows/deploy-cf.yml' },
  { from: 'st-catalogues', to: 'del-build', kind: 'workflow_run', mechanism: 'workflow_run after the scouts complete', checked: 'derived', ref: '.github/workflows/deploy-cf.yml' },
  { from: 'st-mirrors', to: 'del-build', kind: 'workflow_run', mechanism: 'workflow_run after each integrate completes', checked: 'derived', ref: '.github/workflows/deploy-cf.yml' },
  { from: 'st-encounters', to: 'del-build', kind: 'workflow_run', mechanism: 'workflow_run after the ecology integrate completes', checked: 'derived', ref: '.github/workflows/deploy-cf.yml' },
  { from: 'st-inlets', to: 'del-build', kind: 'workflow_run', mechanism: 'workflow_run after the requests watchdog or the reception snapshot completes', checked: 'derived', ref: '.github/workflows/deploy-cf.yml' },
  { from: 'gate-sitepr', to: 'del-build', kind: 'push', mechanism: 'a human merges the pull request, and the merge fires on:push normally', checked: 'derived', ref: '.github/workflows/engine-site-pr.yml' },
  { from: 'del-build', to: 'del-pages', kind: 'deploy', mechanism: 'wrangler pages deploy dist — the public site key is inlined here, at build time', checked: 'derived', ref: '.github/workflows/deploy-cf.yml' },
  {
    from: 'del-build',
    to: 'del-workers',
    kind: 'deploy',
    mechanism: 'a dashboard-side git integration builds the same project a second time',
    checked: 'declared',
    ref: 'docs/design/2026-08-03-two-deployers-one-project.md',
    severed:
      'It cannot succeed: there is no wrangler config, because this is not a Worker project. The fix is to disconnect it in the Cloudflare dashboard — no repository change can make it right.',
  },

  // oversight
  { from: 'ov-watchdogs', to: 'gate-atelier', kind: 'github-api', mechanism: 'once a minute while the house is active: if the practice moved and its mirror did not, start the gate', checked: 'derived', ref: '.github/workflows/practice-watch.yml' },
  { from: 'ov-watchdogs', to: 'gate-field', kind: 'github-api', mechanism: 'once a minute while the house is active: if the practice moved and its mirror did not, start the gate', checked: 'derived', ref: '.github/workflows/practice-watch.yml' },
  { from: 'ov-watchdogs', to: 'gate-studio', kind: 'github-api', mechanism: 'once a minute while the house is active: if the practice moved and its mirror did not, start the gate', checked: 'derived', ref: '.github/workflows/practice-watch.yml' },
  { from: 'ov-watchdogs', to: 'conductor', kind: 'issue', mechanism: 'an issue per finding, deduplicated by title — and closed again by the same workflow when it clears', checked: 'derived', ref: '.github/workflows/morning-digest.yml' },
  { from: 'gate-atelier', to: 'repo-ulysses', kind: 'github-api', mechanism: 'on refusal: a letter into the practice’s own repository, naming what was rejected and why', checked: 'derived', ref: '.github/workflows/atelier-integrate.yml' },
  { from: 'gate-field', to: 'repo-field', kind: 'github-api', mechanism: 'on refusal: a letter into the practice’s own repository, naming what was rejected and why', checked: 'derived', ref: '.github/workflows/field-integrate.yml' },
  { from: 'gate-studio', to: 'repo-studio', kind: 'github-api', mechanism: 'on refusal: a letter into the practice’s own repository, naming what was rejected and why', checked: 'derived', ref: '.github/workflows/studio-integrate.yml' },
  { from: 'conductor', to: 'gate-ecology', kind: 'human', mechanism: 'new meaning waits for his approval in a pull request before it becomes a record', checked: 'derived', ref: '.github/workflows/ecology-integrate.yml' },
  { from: 'conductor', to: 'gate-atelier', kind: 'human', mechanism: 'a project becomes a published work only through a signed manifest — his approval until Protocol v6 §2.3, the practice’s own signed act since 2026-08-10', checked: 'declared', ref: 'src/lib/atelier/integrate.ts' },
  { from: 'conductor', to: 'gate-sitepr', kind: 'human', mechanism: 'a practice’s proposed site change is merged by a human, never by a green check', checked: 'derived', ref: '.github/workflows/engine-site-pr.yml' },
  { from: 'ov-inlets', to: 'conductor', kind: 'human', mechanism: 'a seed waits in a private queue until he reviews it; a declined one is deleted, never recorded', checked: 'declared', ref: 'functions/api/seed.js' },
  { from: 'conductor', to: 'st-inlets', kind: 'github-api', mechanism: 'an approved seed is committed into the public register', checked: 'declared', ref: 'functions/api/seed.js' },
  { from: 'ov-inlets', to: 'repo-ulysses', kind: 'github-api', mechanism: 'an impulse is written straight into the practice’s own inbox', checked: 'declared', ref: 'functions/api/impulse.js' },
  { from: 'del-pages', to: 'ov-inlets', kind: 'deploy', mechanism: 'the inlets run as functions on the same host that serves the static build', checked: 'declared', ref: 'functions/api/seed.js' },
  // The reception (2026-10-17): the record is read back every night, committed, and written into the
  // practices' feedback folders with the tokens their refusal letters use.
  { from: 'ov-inlets', to: 'st-inlets', kind: 'commit', mechanism: 'every night the public record of ratings and notes is read back and committed as dated JSON, only when it changed', checked: 'derived', ref: '.github/workflows/reception-snapshot.yml' },
  { from: 'conductor', to: 'ov-inlets', kind: 'human', mechanism: 'his own notes on the works go live under his name, through a cookie his device holds, with no queue and no check', checked: 'declared', ref: 'src/lib/reception/handlers.ts' },
  { from: 'st-inlets', to: 'repo-ulysses', kind: 'github-api', mechanism: 'every night: reception.md, the ratings and notes on its works, into atelier-feedback/', checked: 'derived', ref: '.github/workflows/reception-snapshot.yml' },
  { from: 'st-inlets', to: 'repo-field', kind: 'github-api', mechanism: 'every night: reception.md, the ratings and notes on its works, into field-feedback/', checked: 'derived', ref: '.github/workflows/reception-snapshot.yml' },
  { from: 'st-inlets', to: 'repo-studio', kind: 'github-api', mechanism: 'every night: reception.md, the ratings and notes on its works, into studio-feedback/', checked: 'derived', ref: '.github/workflows/reception-snapshot.yml' },
] as const

// ─────────────────────────────────────────────────────────── domains

/**
 * Which undertaking a part belongs to. This distinction is load-bearing and was missing from the
 * first version of the figure, which stood the ecology's gates and the lab's nightly instruments
 * side by side as if they were one thing (Frank's finding of 2026-08-03, wording private: some
 * of those workflows have nothing to do with the research ecology).
 *
 * The wording canon keeps them apart: the research ecology stands ALONGSIDE the site's other
 * undertakings, and `/experiments` — the Experiments, the counter-measurement line — is "our own
 * earlier work", a separate collection with no umbrella. One repository carries both, and that is
 * a fact about the apparatus, not a reason to blur them.
 *
 *   · `ecology` — exists only because a practice exists: the four voices, their gates, their
 *     mirrors, the contact zone.
 *   · `lab` — the counter-measurement instruments and the protocol: this site's own experiments.
 *   · `shared` — carries both, and would still be needed if either stopped: the sources anyone
 *     may read, the catalogues, the delivery chain, the watchdogs, the conductor.
 */
export type Domain = 'ecology' | 'lab' | 'shared'

const DOMAIN: Record<string, Domain> = {
  // the four voices, the contact zone, and the tool one of them uses
  'repo-ulysses': 'ecology',
  'repo-field': 'ecology',
  'repo-studio': 'ecology',
  'repo-plenum': 'ecology',
  'repo-ecology': 'ecology',
  'repo-mrr': 'ecology',
  'in-meridian': 'ecology',
  // the doors their work has to pass, and where it lands
  'gate-atelier': 'ecology',
  'gate-field': 'ecology',
  'gate-studio': 'ecology',
  'gate-plenum': 'ecology',
  'gate-ecology': 'ecology',
  'gate-sitepr': 'ecology',
  'st-mirrors': 'ecology',
  'st-encounters': 'ecology',
  // the counter-measurement line and the protocol — this site's own experiments
  'in-protokoll': 'lab',
  'in-gegenmessung': 'lab',
  'in-trending': 'lab',
  'st-protokoll': 'lab',
  'st-instruments': 'lab',
  // read by whoever needs them; belonging to no undertaking
  'src-earth': 'shared',
  'src-conflict': 'shared',
  'src-economy': 'shared',
  'src-scholarly': 'shared',
  'src-model': 'shared',
  'src-web': 'shared',
  // infrastructure that would still be needed if either undertaking stopped
  'in-scouts': 'shared',
  'in-pulse': 'shared',
  'in-saat': 'shared',
  'st-catalogues': 'shared',
  'st-inlets': 'shared',
  'del-build': 'shared',
  'del-pages': 'shared',
  'del-workers': 'shared',
  'ov-watchdogs': 'shared',
  'ov-inlets': 'shared',
  conductor: 'shared',
}

/** Every node has a domain, and topology.test.ts fails if one is added without getting one. */
export const domainOf = (id: string): Domain | undefined => DOMAIN[id]

export const DOMAIN_IDS = Object.keys(DOMAIN)

// ─────────────────────────────────────────────────────────────── accessors

export const nodeById = (id: string): ApparatusNode | undefined => NODES.find((n) => n.id === id)

/** Every workflow file this topology claims to describe, with the name and cadence it claims —
 *  the exact list topology.test.ts reads back out of .github/workflows/. */
export interface WorkflowClaim {
  ref: string
  workflowName: string
  cron?: string[]
  /** the node or member that makes the claim, for a legible failure message */
  claimedBy: string
}

export function workflowClaims(): WorkflowClaim[] {
  const out: WorkflowClaim[] = []
  for (const node of NODES) {
    for (const m of node.members ?? []) {
      if (m.ref?.startsWith('.github/workflows/') && m.workflowName) {
        out.push({ ref: m.ref, workflowName: m.workflowName, cron: m.cron, claimedBy: `${node.id} › ${m.label}` })
      }
    }
  }
  return out
}

/** Every in-repo path this module points at — nodes, members and edges alike. */
export function repoRefs(): { ref: string; claimedBy: string }[] {
  const out: { ref: string; claimedBy: string }[] = []
  const push = (ref: string | undefined, claimedBy: string): void => {
    if (ref && !ref.startsWith('http')) out.push({ ref, claimedBy })
  }
  for (const n of NODES) {
    push(n.ref, n.id)
    for (const m of n.members ?? []) push(m.ref, `${n.id} › ${m.label}`)
  }
  for (const e of EDGES) push(e.ref, `${e.from} → ${e.to}`)
  return out
}
