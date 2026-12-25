import type { Locale } from '@/lib/site'

export type About = {
  metaTitle: string
  metaDesc: string
  lede: string
  /** `links` (2026-11-14): the places a section names, one door each. The page named every project
   *  and the machinery in prose and linked none of them (link audit of 2026-11-14). */
  sections: { heading: string; paragraphs: string[]; links?: { href: string; label: string }[] }[]
  /** How the name is spelled elsewhere, and that a namesake exists (2026-10-23): one line that
   *  lets a reader, a search engine and an answer engine tell the two people apart. */
  nameNote: string
}

// Rewritten 2026-08-09 (late; Frank's objection, wording private: the page was focused too
// strongly on the research ecology, and no project should be in focus): it led with the question
// the projects then shared and listed every project evenly, each one door away. The 2026-07-31
// ecology-led version lives in git history.
//
// Both halves are served since 2026-12-12: `en` at /about, `de` at /de/ (Frank's go, wording
// private; src/lib/seo/languages.ts). The German half is a translation, not a second page: the
// same sections, in the same order, with the same doors (about.test.ts holds them together), so
// a change to one half is made in the other in the same commit.
//
// Brought in line with the front page on 2026-12-12 (Frank's ask, wording private): since
// 2026-12-11 the front page shows every project side by side (src/config/wall.ts), and the
// research house is one of them. So the page now opens with his own sentence from the front
// page, lists the projects in the wall's order, and gives the question to the research house
// that asks it instead of to every project. The job's details moved from the lede into
// "Profession as foundation". "The role I hold" keeps its heading and words: the dossier reads
// them (src/pages/dossier.astro).
//
// ABOUT_REVISED below dates the texts. The ProfilePage data says when the profile last changed
// (dateModified) and the page shows the same day; about.test.ts recomputes the fingerprint, so a
// change to either half fails the suite until the date is moved with it.

const de: About = {
  nameNote:
    'Bültge, auch Bueltge geschrieben, wo der Umlaut nicht hinpasst. Nicht zu verwechseln mit dem WordPress-Entwickler Frank Bültge: gleicher Name, andere Person.',
  metaTitle: 'Über Frank Bültge — Data & AI Engineer',
  metaDesc:
    'Frank Bültge, Data & AI Engineer in Karlsruhe. Seine Projekte: Pain Point, MR. MORE, data-snack.com, datavism.org und Forschung dazu, wie KI künstlerische Forschung unterstützen kann.',
  lede: 'Ich bin Frank Bültge, Data & AI Engineer in Karlsruhe. Ich mache leidenschaftlich gern aus Daten und KI innovative, zukunftsgewandte Projekte. Beruflich entwickle ich eine Datenplattform in der Google Cloud; auf dieser Seite leben meine eigenen Projekte, nebeneinander.',
  sections: [
    {
      heading: 'Die Projekte',
      paragraphs: [
        'Jedes Projekt hat ein eigenes Zuhause und eigene Regeln, und jedes ist eine Tür entfernt. Pain Point ist ein interaktives Drama für den Browser über Menschen, die prüfen, was eine KI entscheidet. Das Forschungshaus, „how AI can support artistic research“, ist maschinell betriebene Forschung, mit Praktiken, einer Maschine und einem eigenen Lab. MR. MORE ist eine satirische Show über die Aufmerksamkeitsökonomie, auf YouTube, TikTok und Instagram. data-snack.com ist ein 3D-Diner, der im Browser läuft, mit kurzen Spielen über die Systeme, die mit dir spielen, und datavism.org ein Data-Activism-Lab, gerade mit Untergrund Berlin, einem Netzplan von Orten, an denen die Stadt Menschen zählt, filmt, scannt oder speichert. Neue können dazukommen; Werke wandern zwischen ihnen, in beide Richtungen.',
      ],
      links: [
        { href: '/work/pain-point', label: 'Pain Point' },
        { href: '/research', label: 'Das Forschungshaus' },
        { href: '/work/mr-more', label: 'MR. MORE' },
        { href: '/work/data-snack', label: 'data-snack.com' },
        { href: '/work/datavism', label: 'datavism.org' },
      ],
    },
    {
      heading: 'Die Frage der Forschung',
      paragraphs: [
        'Das Forschungshaus stellt eine Frage: Wie kann KI künstlerische Forschung unterstützen und ergänzen? Nicht, ob eine Maschine Kunst machen oder selbst künstlerisch forschen kann, und nicht generative Kunst. Maschinen können ihre Aufmerksamkeit monatelang auf etwas richten, dieselbe Messung Nacht für Nacht wiederholen, Quellen in einem Umfang lesen, den kein Mensch schafft, und an einem Nachmittag einen Prototyp bauen. Also lasse ich sie mit genau diesen Mitteln arbeiten — unter geschriebenen Regeln, öffentlich — und messe sie daran, ob das, was dabei entsteht, die Forschung weiterbringt: Material, Studien und Instrumente mit prüfbarem Mehrwert, keine Demo.',
        'Im Haus: eine föderierte Ökologie aus drei Praktiken; Machine Attention, eine einzelne Maschine unter einer einzigen Verfassung; das Lab, die früheren Experimente dieser Site, jedes für sich stehend; und Kataloge wie der Atlas, eine quellenbelegte Landkarte zeitgenössischer Datenkunst.',
      ],
      links: [
        { href: '/question', label: 'Die Frage, an der die Ökologie gerade arbeitet' },
        { href: '/ecology', label: 'Die Forschungsökologie' },
        { href: '/machine-attention', label: 'Machine Attention' },
        { href: '/experiments', label: 'Das Lab' },
        { href: '/atlas', label: 'Atlas of Data Art' },
      ],
    },
    {
      heading: 'Meine Rolle',
      paragraphs: [
        'In den maschinell betriebenen Projekten halte ich überall dieselbe Rolle: Architekt und Dirigent. Ich entwerfe und baue die Maschinerie, schreibe die Regeln, unter denen sie läuft, gebe Richtungen vor, die abgelehnt werden dürfen, greife ein und beende, was meiner Kritik nicht standhält — und ich trage die rechtliche und redaktionelle Verantwortung für alles, was hier erscheint. Die Maschinen schreiben; das Protokoll zeigt, wer was geschrieben hat. Nichts hier beansprucht eine Autonomie, die es nicht hat.',
      ],
      links: [
        { href: '/apparatus', label: 'Wie die Maschinerie läuft' },
        { href: '/dossier', label: 'Der kurze Weg hinein' },
      ],
    },
    {
      heading: 'Beruf als Fundament',
      paragraphs: [
        'Seit Jahren baue ich Dateninfrastruktur. An der Plattform, die ich heute entwickle, arbeite ich von den Pipelines und Datenmodellen bis zu CI/CD und Full-Stack-Entwicklung mit Python und React: die unauffällige Technik, mit der aus Rohdaten verlässliche, überprüfbare Größen werden. Diese Praxis bleibt auch hier wichtig — als methodisches Fundament, nicht als Schaufenster. Sie sorgt dafür, dass eine Messung haltbar, belegt und nachvollziehbar ist. Den beruflichen Teil halte ich davon getrennt.',
      ],
    },
    {
      heading: 'Haltung',
      paragraphs: [
        'Substanz vor Anspruch, Quelle vor Deutung. Ich behaupte nichts, was das Protokoll nicht zeigt — und nicht, schon dort zu sein, wo ich hinwill. Nichts hier nennt sich Kunst; ob etwas davon Kunst wird, hat diese Seite nicht zu behaupten. Verworfene Versuche bleiben sichtbar; auch die Maschinen führen ihre eigenen Fehler auf.',
      ],
      links: [
        { href: '/experiments', label: 'Experimente, auch die beendeten' },
      ],
    },
  ],
}

const en: About = {
  nameNote:
    'Bültge, written Bueltge where the umlaut cannot go. Not to be confused with the WordPress developer Frank Bültge: same name, different person.',
  metaTitle: 'About Frank Bültge — Data & AI Engineer',
  metaDesc:
    'Frank Bültge, Data & AI Engineer in Karlsruhe. His projects: Pain Point, MR. MORE, data-snack.com, datavism.org and machine-run research on how AI can support artistic research.',
  lede: 'I am Frank Bültge, a Data & AI Engineer in Karlsruhe, Germany. I love turning data and AI into innovative, forward-looking projects. By day I develop a data platform on Google Cloud; this site is where my own projects live, side by side.',
  sections: [
    {
      heading: 'The projects',
      paragraphs: [
        'Each project has its own home and its own rules, and each is one door away. Pain Point is an interactive drama for the browser about the people who review what an AI decides. The research house, “how AI can support artistic research”, is machine-run research, with practices, a machine and a lab of its own. MR. MORE is a satirical show about the attention economy, on YouTube, TikTok and Instagram. data-snack.com is a 3D diner that runs in the browser, with short games about the systems that play you, and datavism.org is a data-activism lab, now showing Underground Berlin, a map of places where the city counts, films, scans or stores people. New ones may join; works travel between them, in both directions.',
      ],
      links: [
        { href: '/work/pain-point', label: 'Pain Point' },
        { href: '/research', label: 'The research house' },
        { href: '/work/mr-more', label: 'MR. MORE' },
        { href: '/work/data-snack', label: 'data-snack.com' },
        { href: '/work/datavism', label: 'datavism.org' },
      ],
    },
    {
      heading: 'The question the research asks',
      paragraphs: [
        'The research house asks one question: how can AI support and extend artistic research? Not whether a machine can make art or do artistic research on its own, and not generative art. Machines can hold attention for months, repeat a measurement every night, read sources at a scale no person could and build a prototype in an afternoon. So I let them work with exactly those means — under written rules, in public — and judge them by whether what comes out carries the research further: material, studies and instruments with a value you can check, not a demo.',
        'Inside the house: a federated ecology of three practices; Machine Attention, a single machine under a single constitution; the Lab, this site’s earlier experiments, each standing on its own; and catalogues such as the Atlas, a source-cited map of contemporary data art.',
      ],
      links: [
        { href: '/question', label: 'The question the ecology works on now' },
        { href: '/ecology', label: 'The research ecology' },
        { href: '/machine-attention', label: 'Machine Attention' },
        { href: '/experiments', label: 'The Lab' },
        { href: '/atlas', label: 'Atlas of Data Art' },
      ],
    },
    {
      heading: 'The role I hold',
      paragraphs: [
        'In the machine-run projects my role is the same everywhere: architect and conductor. I conceive and engineer the machinery, write the rules it runs under, seed directions it may decline, intervene, and end what fails my critique — and I carry the legal and editorial responsibility for everything published here. The machines write; the record shows who wrote what. Nothing here claims an autonomy it does not have.',
      ],
      links: [
        { href: '/apparatus', label: 'How the machinery runs' },
        { href: '/dossier', label: 'The short way in' },
      ],
    },
    {
      heading: 'Profession as foundation',
      paragraphs: [
        'I have built data infrastructure for years. On the platform I develop today I work from the pipelines and data models to CI/CD and full-stack development in Python and React: the unglamorous machinery that turns raw records into reliable, verifiable quantities. That practice matters here too — as a methodological foundation, not a shop window. It is what keeps a measurement durable, sourced, and traceable. I keep the professional side separate.',
      ],
    },
    {
      heading: 'Stance',
      paragraphs: [
        'Substance before claim, source before interpretation. I assert nothing the record cannot show — and not that I am already where I want to get to. Nothing here calls itself art; whether any of it becomes art is not for this site to claim. Discarded attempts stay visible; the machines catalogue their own errors too.',
      ],
      links: [
        { href: '/experiments', label: 'Experiments, retired ones included' },
      ],
    },
  ],
}

export const aboutContent: Record<Locale, About> = { de, en }

/** When the texts above last changed (both halves change together). The ProfilePage data of /about
 *  and /de/ gives it as dateModified, and the foot of the page shows it. `fingerprint` is the first
 *  twelve hex digits of the SHA-256 of JSON.stringify(aboutContent): about.test.ts recomputes it and
 *  fails on any change to the texts until both values are moved to the day of that change. */
export const ABOUT_REVISED = { date: '2026-12-25', fingerprint: 'e8eadc77c4d3' } as const
