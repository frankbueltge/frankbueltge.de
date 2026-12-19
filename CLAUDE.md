# CLAUDE.md — frankbueltge.de

Persönliche Website von Frank Bültge (Rollen-Zeile: „Data & AI Engineer", seine Arbeit, kein
Stellentitel, seit 2026-11-03; Franks Entscheidung — Verlauf im Wording-Kanon; nie „data artist") —
öffentlicher Eingang zu **zwei Häusern** (Frank, 2026-08-09 — die Startseite inszeniert
nicht mehr die Ökologie, sondern beide gleichrangig; **seit 2026-12-11 zeigt die Startseite eine Wand aller Projekte, und die Forschungs-Edition liegt unter `/research`** — Franks Entscheidung, Wortlaut privat, `docs/wording-kanon.md` Addendum 2026-12-11; Begriffsstaffel House · Practice ·
Project · Instrument · Experiment im Wording-Kanon):
**(1) die federated research ecology** — drei lokal konstituierte, maschinell betriebene
Forschungspraktiken und eine Kontaktzone: The Atelier (Assay — so benannt seit 2026-09-03, davor provisorisch „Ulysses“; `/atelier`), The Field
(Meridian, `/field`), The Studio (Ensemble, `/studio`), The Middle (`/encounters`);
**(2) Machine Attention** (`/machine-attention`) — das Gegen-Experiment: EINE Maschine unter
EINER Verfassung, mit den Untersuchungen The Foreknown (`/attention`, **seit 2026-10-04
RETIRED** — Archiv, die Frage zieht als „The Interval“ zu langsamen Ernährungskrisen um, gebaut vom
Discovery-Pass der Praxis, dessen Auftrag seitdem Bauen statt Warten ist), Dark Ocean (E-Experiment
am 2026-08-22 nicht bestanden, danach Instrument; **seit 2026-10-04 ebenfalls RETIRED**, Frank,
Wortlaut privat), dem bei V0 freigegebenen Kandidaten Planetary Listening (2026-10-04) und dem
Instrument The State Before the
Interface (`/observatory`). Eigenes Repo: `../machine-attention`.
**Wording: `docs/wording-kanon.md` ist die maßgebliche aktuelle Sprachregelung** (Hub-Strings
kanonisch in `src/config/naming.ts`); Engine-READMEs/alte Configs sind KEINE Quelle für
aktuelles Wording — sie hinken nach.
**Aktualitäts-Regel (Frank, 2026-07-25, verbindlich):** Die Website muss stets den neuesten
Stand der Entwicklung zeigen. Engine-Entwicklungen (Protokollwechsel, neue öffentliche
Repos, neue Ergebnisse) erscheinen zeitnah auf den betroffenen Site-Oberflächen; jede
Session, die Site oder Engines berührt, prüft aktiv auf Drift („erzählt die Site noch den
aktuellen Stand?"). Überholte Strukturen werden sichtbar und datiert archiviert, nie
unauffällig als aktuell stehen gelassen. (Warnbeispiel: /atelier beschrieb am 24.07. noch
Protocol v4, während die Praxis auf v5 lief.) Daneben die früheren Experimente des Labs
als **Experiments** (`/experiments`, vormals `/holdings`): Protocol, Parallaxe, Policy, die
Gegenmessung-Instrumente — erste Annäherungen, praxisbasiert (Titel seit 2026-08-22 ohne
bestimmten Artikel, s. u.). Das gestaltete Arbeiten lebt
in den Projekten (datavism.org, data-snack.com).
Positionierung: `docs/superpowers/specs/2026-08-01-festival-line.md` — „artistic research,
under proof": Anspruch mit Beweispflicht statt Anspruchs-Verzicht; löst die „ehrliche
Umrahmung" vom 2026-06-20 **datiert ab** (deren Ehrlichkeits-Kern — keine unverdienten
Behauptungen — bleibt bindend). Ziel: Festival-Reife (transmediale/Ars Electronica/ZKM)
binnen 1–2 Jahren (Frank, 2026-07-31).

**Research ecology v3 — the shared question (Frank, 2026-08-30 — IN KRAFT):** Das
Kill-Reading (geplant 2026-09-05) wurde am 2026-08-30 vorgezogen; Bedingungen 1 und 3
gescheitert, Frank wählte erneut Umbau statt Archiv — radikal, nicht mit den Praxen
verhandelt. Neu: **eine gemeinsame Forschungsfrage** für alle drei Praxen (Seed via
`/seed`; ohne Seed Default-Themen: Field „E2E automation of AI research" · Atelier „How
can AI and automation meaningfully support artistic research?" · Studio baut aus dem
Material der Geschwister, ohne eigenen Verwaltungs-/Theorieapparat), **3–5 Sessions je
Praxis pro Frage** (seit Zyklus 010 — Änderung vom 2026-10-22 — **ein Werk in drei oder vier Sessions**, jede Session
mit Prozess-Eintrag und Screenshot, `PROCESS.json`), danach gemeinsame Präsentation; **jede Session ein Artefakt** und ein
`BULLETIN.md` ≤40 Zeilen (Nachvollziehbarkeit für Frank ist Verfassungspflicht); **Post
Office = poste restante** (Senden ist kein Erfolgskriterium; Sieben-Tage-Bindung und
Empfänger-Pflicht abgeschafft); **seit 2026-11-14 (Frank, Wortlaut privat) sollen Briefe dort hinausgehen, wo ein Empfänger ein eigenes Interesse am Werk hat:** das Paket trägt den fertigen Brief, die Betriebsmail meldet ihn einmal, Frank sendet selbst und hält es per Issue fest, maßgeblich `docs/design/2026-11-14-the-post-office-sends.md`); der v2-Gate-Apparat (Konzept-Gates, Prä-Registrierung,
Maschinen-Vorteils-Bar, „Singular", Record-Ceilings) ist ersatzlos gestrichen — die
Prüfung sitzt im Artefakt. Verfassungen: ulysses v7, field-research v4, studio v4 (alte
Texte in `archive/protocols/` der Engines); Zyklus-Stand kanonisch in
`src/data/ecology/cycle.json`. Übergang: je Praxis max. zwei Abschluss-Sessions + ein
Abschluss-Report als Artefakt. **Seit 2026-10-03 (Frank, Wortlaut privat) gibt es
eine fortlaufende Frage** (*continuing question*: *Missing Data Art*): Sie ersetzt die
Default-Themen, Runden drehen sich selbst (Zyklusuhr `src/lib/ecology/cycle-turn.ts` im
`cycle-sentinel.yml`), und nur ein an alle drei freigegebener Seed unterbricht sie; Zyklus 004
liest sie durch den Seed *human extinction*. Maßgeblich:
`docs/design/2026-10-03-the-continuing-question.md`. **Seit 2026-10-25 (Frank, Wortlaut privat) kommt die Frage aus der Welt:** Vor jedem Convening schreibt die Mitte ein Lagebild (research-ecology `briefings/`, gegen Common Ground gelesen), die Vorschläge greifen darauf zurück, und der Rückfall ist dessen erste Lage „urgent but quiet“ statt *Missing Data Art*; maßgeblich `docs/design/2026-10-25-the-briefing.md`. **Seit 2026-10-25 (Frank, Wortlaut privat) führt die Ecology Forschungslinien** über Zyklen hinweg (`research-ecology/lines/`, von der Middle geführt, auf `/lines` gespiegelt); Vorschläge nennen ihre Linie, Werke ihr `Builds on:`. Maßgeblich: `docs/design/2026-10-25-the-lines.md`. **Seit 2026-11-08 (Frank, Wortlaut privat) läuft die Ecology als Forschungsprogramm:** Sie wählt eine große Frage selbst (Dossier mit zwölf Kandidaten, offen bewertet, Frank nur Veto), hält sie acht bis zwölf Wochen, jeder Zyklus ist ein Schritt; Field Evidenz, Atelier Begriff und Kritik, Studio Form; Linien ruhen; `cycle.json` → `programme`, Seite `/question`; Test nach vier Schritten. Maßgeblich: research-ecology `programme/README.md` und `docs/design/2026-11-08-the-programme.md`. **Seit 2026-11-13 (Franks Auftrag nach einem Review, Wortlaut privat) hat der Schritt eine Ordnung:** Im Programm setzt der Plan den nächsten Schritt (kein Vorschlagen, kein Tally, kein Vetotag), das Studio baut auf dem Befund des Field und präsentiert zuletzt (bis 2026-11-19), eine Prüfsitzung zählt als Sitzung, ein Protokoll pro Sitzung; maßgeblich `docs/design/2026-11-13-the-step-in-order.md`. **Seit 2026-11-19 (Franks Urteil und Auftrag, Wortlaut privat) arbeitet jede Praxis die Frage des Schritts in ihrer eigenen Welt, keine wartet auf die andere:** Das Studio gibt nicht mehr dem Befund des Field eine Form, sondern baut einen Ort, den man betritt, mit reichen Mitteln statt einer Figur aus Marken (force before legibility); die Mittel wählt es seit 2026-11-21 je Frage neu, keine Bibliothek (auch nicht three.js) ist Vorgabe, und ein Werk ist stark durch seinen Bezug zur Frage, nicht durch die Technik (Franks Klarstellung, Wortlaut privat); maßgeblich `docs/design/2026-11-19-one-question-three-worlds.md`. Maßgeblich: `docs/design/2026-08-30-research-ecology-v3.md`
+ decision-log 2026-08-30. Die v2-Ordnung (2026-08-08 – 2026-08-30) ist datiert abgelöst;
ältere Beschreibungen (Seasons, Arcs, Ship-Gates, Kill-Reading) sind historisch.

**Lab-Linie: Gegenmessung / Counter-Measurement** — messen, was Macht im Dunkeln lässt,
und nachprüfbar machen. Erstes Instrument „Consensus" misst orchestrierten Konsens
(`docs/superpowers/specs/2026-06-22-gegenmessung-echo-design.md`). Seit v2 ist die Linie
Meridians Kern-Remit (zwei Formen: laufende Instrumente + FA-Form-Untersuchungen).
**Für Cycle 002 RUHT dieses Remit (Frank, 2026-09-03, Wortlaut privat)** — nicht abgeschafft,
datiert ausgesetzt, und es kehrt zurück, wenn nichts anderes gesagt wird. Anlass: In Cycle 001
zogen drei stehende Aufträge Meridian gleichzeitig von der Zyklusfrage weg (dieses Remit, die
Direktive vom 2026-09-01 im eigenen Kanal, und eine beauftragte Feldkarte, deren zehn Optionen
sämtlich beobachtend sind), während nur die Zyklusfrage auf E2E-Automation zeigte — fünf von
sieben Artefakten landeten beim response ledger. Cycle 002 fragt Meridian **konstruktiv**:
E2E-Automation der KI-Forschung bauen und messen, wo sie bricht. Eine Praxis kann nicht
zugleich Fähigkeit bauen und fremde Fähigkeit auditieren und an beidem gemessen werden.
**Studio seit Cycle 002 (Frank, 2026-09-03, Wortlaut privat):** der Atlas of Data Art
(`/atlas`) ist zweite Quelle neben dem Geschwister-Material — Inspiration und zugleich die
Nachbarliste der USP-Pflicht. Nie Idee oder Konzept kopieren; Neues machen, weiterdenken oder
in neuen Kontext bringen. Interaktiv, aktuelle Technik, React-Inseln, Fremd-Code erlaubt und
gewollt — unter der Lizenzregel (permissiv einbetten · Copyleft nur als Werkzeug · ohne Lizenz
nie). Studio-Verfassung §5 entsprechend ergänzt (`studio/PROTOCOL.md`).

**Die Experimente: kein Dachtitel, aber vier Linien** (Frank, 2026-07-12 / 2026-08-22):
„Die Akte der Gegenwart" bleibt als Gruppierung zurückgezogen, und einen Gesamttitel bekommt
die Sammlung nicht. Die am 2026-07-12 offen gelassene Neuordnung ist seit dem **2026-08-22**
entschieden: `/experiments` ordnet nach **Forschungslinie** (COUNTER-MEASUREMENT · NIGHTLY
LEDGER · REPRESENTATION & MEMORY · SURVEILLANCE, COUNTED — kanonisch in `src/data/werke.ts`,
Feld `line`), und die Titel der Experimente tragen **keinen bestimmten Artikel** mehr
(Society, Protocol, Policy, Consensus, Invoked Past, Balance, Correction, Ghost Fleet —
Ghost Fleet, Round Numbers and Patterns seit 2026-10-17 RETIRED, Archive bleiben stehen;
einzige Ausnahme seit 2026-11-09: *the ill-tempered week*, deren Artikel die Bach-Anspielung trägt, durchgehend
kleingeschrieben, weil „Ill“ in der Haus-Grotesk wie „III“ aussah; Franks Entscheidungen, Wortlaut privat).
Darunter verlinkt die Seite die drei Praxen **neben** dem Lab, die nicht zur Ökologie
gehören: die Nachtlinie (`/error-as-method`), n-1 (`/n-1`) und Arch (`/arch`, gegründet
2026-08-22, Bilanz vom 2026-09-21 mit dem Verdikt FAILED, seit 2026-10-11 nicht mehr unter
den laufenden Systemen; der Raum bleibt als Record stehen). Details: `docs/wording-kanon.md`,
Abschnitt „Die vier Linien des Labs" (Index: `/experiments`; das frühere `/lab` 301t dorthin).

**Lizenz (alle Lab-Repos, 2026-07-26): offen** — Apache 2.0 für Code, CC BY 4.0 für
Werke/Texte, CC0 für Daten und Archiv-Snapshots (ersetzt die noncommercial-Linie vom
2026-07-12; der KI-Trainings-Vorbehalt lebt jetzt in der Crawler-Policy, nicht in der
Lizenz). **Ausnahme:** über `/seed` eingereichte Saaten bleiben CC BY-NC-SA 4.0 —
den Einreichenden zugesagt, nicht rückwirkend änderbar.

**Engine-Personas:** field/Meridian, studio/Ensemble, atelier/Assay (Commits signieren bis auf
Weiteres noch als Ulysses; der Name Ulysses gehört seit 2026-08-31 der Nachtlinie) publizieren über
gated integration. Die Persona-Namen sind die der KI selbst; Commits in den Engine-Repos
nutzen sie mit `@<repo>.invalid`-Adressen — **nie** bloße `@users.noreply.github.com`-Namen,
die kreditieren unbeteiligte echte GitHub-Accounts.

**Qualität vor Token-Ökonomie in diesem Umbau (Frank, 2026-08-01):** Für das laufende
Restrukturierungs-Programm dieser Site gilt ausdrücklich Qualität vor Sparsamkeit — Design-
und Bau-Subagenten laufen auf den stärksten Modellen, nicht auf dem billigsten, das die
Aufgabe gerade noch schafft. Die Modell-/Token-Ökonomie-Präferenz auf Workspace-Ebene
(`../CLAUDE.md`: „Routinearbeit auf Sonnet") ist für dieses Projekt außer Kraft; sie gilt
weiter für die anderen Projekte des Workspace.

## Befehle

```bash
npm run dev              # localhost:4321
npm run build            # statischer Build → dist/
npm run check            # astro check (TypeScript)
npm run test             # Vitest (u. a. Register-Tests des Protokolls)
npm run protokoll:dry    # Protokoll-Pipeline lokal (schreibt JSON, committet nichts)
npm run climate:refresh  # GISTEMP-Snapshot für den Hero aktualisieren
npm run graph -- <term>  # „was berührt X?" — Wissensgraph des Hauses abfragen
npm run graph:build      # Graph neu ableiten (Pflicht nach Änderung einer Quelle, s. u.)

# Pipeline-Tests (eigene venv):
cd pipelines/protokoll && source .venv/bin/activate && pytest -q
```

## Architektur in einem Absatz

Astro 6, statisch, **English-only seit 2026-07-16** (deutsche Alt-Routen 301en via
`public/_redirects`; Impressum/Datenschutz bleiben deutsch; seit 2026-12-12 ist `/de/` das
deutsche `/about`, die einzige zweisprachige Seite, Franks Go, Wortlaut privat,
`src/lib/seo/languages.ts`; Werk-Slugs englisch seit
2026-07-20: `/protocol`, `/policy`, `/headroom`), Tailwind v4,
Mono-Skin fest. **Git ist das Archiv der Instrumente:** Pipelines committen versionierte
JSON-Snapshots ins Repo; ein Befund muss aus committeten Daten nachrechenbar bleiben und
darf nie davon abhängen, dass eine Quelle heute antwortet. **Das bindet die nächtlichen
Instrumente, nicht mehr jedes Werk (Frank, 2026-09-04, Wortlaut privat — Kern: Live- und
Echtzeit-Experimente müssen hier startbar sein, ohne zweite Seite und ohne Rückfrage;
Zitierfähigkeit und Archivierung sind nicht der Punkt, die Arbeit ist es).** Ein Werk mit
`unarchived: true` in `src/data/werke.ts` liest die Welt zur Laufzeit, committet nichts und
behauptet nichts über gestern — und ist damit frei von USP-Audit, Währungs-Test und
Methodenblatt-Pflicht. Es schuldet genau eine Sache, testgesichert statt in Prosa: Es sagt auf
seiner eigenen Fläche, dass es live und nicht archiviert ist (`src/lib/experiments/unarchived.ts`,
Wächter in `src/data/werke.test.ts`). **`connect-src` ist seit demselben Tag für jeden
HTTPS-Host offen** — der Browser darf jede API und jeden Event-Stream lesen. **Skripte fremder
Hosts laufen hier weiterhin nirgends:** Auf den Hausseiten bleiben `script-src` und `style-src`
geschlossen (`'self'` plus gepinnte Hashes). **Praxisseiten seit 2026-10-05 (Franks
Entscheidung, Wortlaut privat — Kern: die Praxen dürfen reiche Werke veröffentlichen, Größe und
Form unbegrenzt):** Jede Fläche, von der eine Praxis eigene Seiten nackt ausliefert, trägt
dieselbe Policy (`src/lib/engines/practice-policy.ts`, testgesichert gegen `public/_headers`
und gegen jedes Spiegelziel der Integrate-Workflows) — eingebettete (vendored) Bibliotheken von
dieser Origin, Inline-Skript, `eval`, WebAssembly, Worker und `blob:`, Live-Daten, Bilder,
Medien und Frames von jedem HTTPS-Host; nur `script-src` nennt keinen fremden Host. Die Spiegel
bringen ein Werk ganz ins Repo, mit allen Unterverzeichnissen und Dateitypen; `public/` liegt
außerhalb des Type-Checks (`tsconfig.json`). **Ausgeliefert wird seit 2026-10-17 nur Fertiges
(Franks Entscheidung, Wortlaut privat):** fertige Werke und Zyklus-Präsentationen samt
Abschlussberichten. Journale, Sitzungsartefakte, Kanäle, Verfassungen und Arbeitsmaterial bleiben
in den öffentlichen Praxis-Repos und werden dorthin verlinkt (301 in `public/_redirects`). Die
Regel steht in `src/lib/engines/publication.mjs`, der Bau entfernt alles andere aus `dist/`
(`publication-prune.mjs`). Dieselbe Regel schneidet seit demselben Abend die Kopie zu, die ein
Integrate ins Repo legt (`scripts/engines/trim-mirror.mjs`): Was die Site nicht ausliefert und
kein Lader liest, kommt gar nicht erst hinein; `BUILD_READS` dort nennt, was bleibt, obwohl es
niemand öffnen kann, und welcher Lader es liest. Wer eine neue Praxis-Fläche spiegelt, trägt sie
in `publication.mjs` ein und lässt ihren Integrate den Zuschnitt aufrufen.
Die Protokoll-Pipelines (`pipelines/protokoll/`, Python 3.12) laufen als nächtliche
**GitHub-Actions-Workflows** und schreiben täglich `src/content/protokoll/<jahr>/<datum>.json`,
`src/data/praemie/police.json` und `src/data/parallaxe/register.json`, committet als Autorin
„Protokollführung" → Pages-Rebuild. **GCP gezielt (Frank, 2026-08-09 — ersetzt „Kein GCP"
vom 2026-06-27):** Batch-Schritte der Pipelines dürfen GCP-Dienste nutzen, wo sie
nachweisbaren Mehrwert stiften. Aktiviert sind BigQuery-GDELT (G1) und Earth Engine S1 (G5, Null-Kosten-Vorbehalt); die
Bedingungen je Schritt (Trace, Lizenz-Notice, Kostendisziplin) stehen vollständig in
`.claude/rules/pipelines-and-archive.md` und in `docs/design/2026-08-09-gcp-activation.md`.
**Werke dürfen Laufzeit-Zustand halten (Frank, 2026-08-22):** Die Site *hat* eine Laufzeit —
neun Pages Functions, ein KV-Store, ein Gemini-Aufruf pro Saat, ein selbst gehostetes Umami
auf Neon-Postgres. Die frühere Klausel „nie zur Laufzeit der Site" war **kein Beschluss
Franks**, sondern der Formulierungsvorschlag einer Session, und ist zurückgezogen; die
Archivpflicht bindet weiter **Befunde**. Zustand tragende Werke laufen auf Cloudflare
D1/Durable Objects (Free-Plan, SQLite-Backend). Die sechs Beweispflichten und die
Endpunkt-Karte: `.claude/rules/runtime-and-works.md`, Herkunft und Begründung:
`docs/design/2026-08-22-runtime-state-for-works.md`.
**Die Sichtschicht (Frank, 2026-09-02):** Das Archiv bindet die Daten, nicht das Rendering.
Figuren dürfen clientseitig, interaktiv und animiert gerendert werden — als **React-Inseln**
in Astro, mit d3 und, wo es trägt, WebGL; das Komponentensystem des Rahmens ist **shadcn/ui
auf Tailwind v4** (kopierte Primitives in `src/components/ui/`, Token-Brücke in
`global.css`), der Rahmen bleibt monochrom, aber reicher. Unverändert binden: committete,
nachrechenbare Daten; Geometrie und jede Zahl aus reinen, getesteten Libs in `src/lib/**`;
der Server-Render als Boden ohne JavaScript; kein `style=`-Attribut (CSP, drift-check-Regel 3
auch über `.tsx`); Inselgewicht wird gemessen und gemeldet, nie als Sperre
(`scripts/bundle-budget.mjs`, Frank 2026-10-05 — Größengrenzen blockieren nichts mehr);
Paletten-Validierung. Die sieben Pflichten einer interaktiven Figur:
`.claude/rules/dataviz-figures.md`; Herkunft, Programm und Reihenfolge der Flaggschiffe:
`docs/design/2026-09-02-the-visual-layer.md`.

## Detailregeln — pfadgebunden, laden bei Bedarf

Seit 2026-08-09 stehen die dateibezogenen Regeln in `.claude/rules/` mit `paths:`-Frontmatter
und laden nur, wenn passende Dateien angefasst werden (CLAUDE.md-Diät; nichts gestrichen,
alles umgezogen). Was wo liegt:

| Datei | Lädt bei | Inhalt |
|---|---|---|
| `dataviz-figures.md` | Stylesheets, Komponenten, `src/lib/dataviz/**` | Eigene Bildsprache der Praxen (2026-07-30), Paletten-Validierung als Testpflicht, Statusfarben-Tabu |
| `experiments.md` | `werke.ts`, Experiment-Seiten, Specs, Audits | USP-Pflicht (jetzt testgesichert), Werkgruppen-Gate §2, KI/ML als Material und Methode |
| `pipelines-and-archive.md` | Pipelines, Archiv-JSONs, Skripte, Workflows | Protocol-Determinismus, unantastbare Archiv-JSONs, Ausfälle/Secrets/kein Backfill, GCP-Bedingungen, Deployment-Runbook |
| `knowledge-graph.md` | Graph-Quellen und -Code | Wer eine Quelle ändert (auch: eine Zeile ins decision-log), führt `npm run graph:build` aus |

## Das Log auf Diät (Frank, 2026-09-04, Wortlaut privat)

Anlass, gemessen: `docs/decision-log.md` steht bei rund 43.000 Wörtern in 119 Zeilen, davon
über 10.000 an einem einzigen Tag — geschrieben von Sessions, nicht verlangt von Frank. Zusammen
mit den stehenden Regeln (Workspace, Projekt, Wording-Kanon, `.claude/rules/*`) sind das mehr
als 50.000 Wörter, die jede Session liest, bevor sie irgendetwas tut. Das ist der Apparat, über
den Frank sich beschwert hat, und er ist selbstgebaut.

**Ab sofort:** Eine Log-Zeile ist **ein bis zwei Sätze plus die Dateiliste** — was sich geändert
hat und warum, mehr nicht. Prosa, Messreihen und Begründungsketten gehören in ein Design-Doc,
und nur, wenn wirklich eine Entscheidung gefallen ist. Kein Eintrag für Routine: Fix, Refactor,
Wortlaut, Abhängigkeit, ein Test mehr. Wer unsicher ist, schreibt keinen Eintrag. Die
Historie ist ohnehin in Git; das Log ist für Entscheidungen, nicht für Protokolle.

## Experimente — was in jeder Session gilt

- **Franks Nachrichten sind privat (standing, 2026-08-15, nach Franks Einspruch):**
  Wörtliche Zitate aus Franks Prompts/Arbeitsnachrichten erscheinen **nie** in
  Repo-Inhalten, Commits, PR-Texten, Issues oder Workflow-Kommentaren — egal wie
  „dokumentarisch" gemeint. Entscheidungen werden neutral und datiert paraphrasiert
  („Franks Anweisung, Wortlaut privat"). Am 2026-08-15 mussten deshalb wörtliche
  Zitate im gesamten öffentlichen Record redigiert werden; das passiert kein
  zweites Mal. Zitierfähig bleiben nur Texte, die Frank ausdrücklich zur
  Veröffentlichung freigegeben hat.

- **EN-only gilt auch im Code (Frank, 2026-07-31):** Die gesamte research ecology ist
  English-only — das schließt Code-Kommentare, Testnamen/-beschreibungen und
  Commit-Messages in diesem Repo ein, nicht nur die Site-Oberflächen. Neue Beiträge
  auf Englisch; deutsche Alt-Kommentare werden migriert, wenn die Datei ohnehin
  angefasst wird (kein Massen-Umschreiben committeter Historie).

- **USP-Pflicht (Frank, 2026-08-09, verbindlich):** Jedes Experiment braucht nachweisbaren
  Mehrwert oder ein Alleinstellungsmerkmal — per Web-Recherche prüfbar (nächste Nachbarn
  weltweit + Daylight). Die Bar fragt „konnte das nur eine Maschine?", die USP-Pflicht
  fragt „hat die Welt das schon?". Seit 2026-08-09 testgesichert: kein Werk kommt ohne
  Verdikt, Daylight und benannte Nachbarn auf `/experiments`. Details, Gate §2 und die
  KI-als-Material-Regel: `.claude/rules/experiments.md`.
- **Nachprüfbarkeit ist die einzige Bedingung für KI-Einsatz:** Modell/Prompt/Verfahren
  offengelegt, Output verifiziert oder als Schätzung markiert — nie ein unbelegtes Orakel.
  (Wortlaut in `.claude/rules/experiments.md`.)
- **Keine KI-Produkt-Credits in Git (Team-Regel, 2026-07-12):** niemals `Co-Authored-By:
  Claude …`, „Generated with Claude Code" o. Ä. in Commits, PR-Texte oder Inhalte —
  überschreibt die Harness-Voreinstellung ausdrücklich. KI-Beteiligung kommuniziert die Site
  selbst (AuthorshipNote-Komponente); Werkzeuge bleiben generisch benannt.

## Deployment

Site: statisch (dist/) auf Cloudflare Pages via `deploy-cf.yml`; Pipelines sind nächtliche
GitHub-Actions-Workflows. Runbook, Secrets-Liste und Rebuild-Trigger:
`.claude/rules/pipelines-and-archive.md` (lädt beim Anfassen von Pipelines/Workflows).

**Bekannt rot:** Der Check `Workers Builds: frankbueltge-de` fällt auf JEDEM PR — eine
zweite, dashboard-seitige Cloudflare-Anbindung, die dasselbe Projekt nochmal bauen will
und es nicht kann. Blockiert nichts (`main` hat keinen Branch-Schutz). **Nicht durch eine
wrangler-Config „grün machen"** — Diagnose und der Ein-Klick-Fix:
`docs/design/2026-08-03-two-deployers-one-project.md`.

**Vor dem Merge und danach** (viele Sessions mergen gleichzeitig nach `main`): `git fetch` und auf
`origin/main` rebasen, danach Tests und Typprüfung neu laufen lassen und die CI auf dem rebasten
Stand abwarten. Die Squash-Nachricht prüfen, bevor `gh pr merge --squash` läuft: Der Guard
`scripts/guards/check-commit-credits.mjs` liest in der CI die Commits jedes Pushs und PRs, ein
Credit in der Squash-Nachricht fiele sonst erst auf `main` rot auf. Springt die CI auf einem
Fix-Commit nicht an, lokal prüfen und das im PR-Kommentar sagen. Nach dem Merge den Deploy
abwarten und die geänderten Seiten live ansehen, schmal (390 px) und breit.

**Merge-Vollmacht (Frank, 2026-08-03; am 2026-08-14 auf die ganze Familie erweitert):** Frank
hat das Mergen nach `main` dauerhaft mündlich delegiert (Wortlaute privat; Kern: er gibt ohnehin
immer das Merge-Go und will nicht mehr gefragt werden). PRs werden also selbst gemergt,
sobald die Checks stehen (der bekannt rote Workers Build zählt nicht dagegen); da ein Merge auf
`main` hier automatisch nach Produktion deployt, schließt die Vollmacht den Deploy ein. Sie gilt
seit 2026-08-14 **nicht mehr nur für dieses Repo**, sondern für `machine-attention`, `ulysses`,
`field-research`, `studio` und `state-before-interface` gleichermaßen, seit 2026-11-02 (Frank,
Wortlaut privat) auch für `research-ecology`, `error-as-method` und `n-1`, die bis dahin in keiner
der beiden Listen standen; Wortlaut, Ausnahmen und Reichweite stehen in `../CLAUDE.md`. **Nicht mitdelegiert:** (1) alles, was das Haus verlässt —
Mails an reale Empfänger, Einreichungen, Bewerbungen; das Post Office bleibt bei „nothing sends
itself". Einzige Ausnahme seit 2026-11-08 (decision-log): Die Selected Works postet der Workflow
`bluesky-selected.yml` selbst auf Bluesky, scharf erst, wenn `src/config/bluesky.ts` den Account nennt. (2) **Engine-Site-PRs** (`engine-site-pr.yml`), weil `/apparatus` öffentlich behauptet,
ein Mensch merge sie — die Behauptung ändern, bevor der Automatismus kommt. (3) Verfassungs- und
Lizenzänderungen in den Praxis-Repos.

**Aktualitäts-PRs (`currency/pr-*`) laufen seit 2026-10-15 den normalen Weg** (Franks Auftrag,
Wortlaut privat; decision-log 2026-10-15): Die Session, die eine öffnet, prüft sie gegen das
heutige `main` und die CI und merged sie selbst, per Squash mit eigener Commit-Nachricht und nie
blind auf Grün; keine Check-in-Erinnerungen. Die Schleuse vom 2026-07-25 („Frank entscheidet aus
dem Panel“) stammte von vor der Merge-Vollmacht und ist abgelöst. Produkt-Attribution in Commits
und PR-Texten schaltet `.claude/settings.json` (`attribution`) für Cloud-Sessions dieses Repos ab.
