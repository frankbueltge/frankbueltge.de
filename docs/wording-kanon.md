# Wording-Kanon — frankbueltge.de & Ökologie

**Stand: 2026-11-03** (Rollen-Zeile; davor 2026-09-07 Persona des Ateliers: Assay,
2026-09-01 v3-Sektion und Türen-Spiegel, 2026-07-31).
Dieses Dokument ist die maßgebliche aktuelle Sprachregelung.
Bei Widerspruch gilt: das jüngste Wort von Frank > dieses Dokument > `src/config/naming.ts`
(Hub-Wortlaute) > alles andere. **Engine-READMEs, alte Configs und Design-Mockups sind KEINE
Quelle für aktuelles Wording** — sie hinken der Praxis nach (Lehre vom 24.07.: „Error as
Method" und „rare moments" wurden aus genau solchen Quellen zurück auf die Startseite
geholt). Wer Selbstbeschreibungen ändert, zieht dieses Dokument im selben Commit nach.

## Person

- Rollen-Zeile überall: **„Data & AI Engineer"** (Franks Entscheidung vom 2026-11-03,
  Wortlaut privat). Sie beschreibt seine Arbeit, keinen Stellentitel; einen Stellentitel
  nennt die Site erst, wenn Frank es sagt. Im Code steht sie einmal, `SITE.role` in
  `src/lib/site.ts`; Eyebrow, Titel, Person-Daten, llms.txt und die Texte über ihn folgen.
  Davor, seit 24.07.: „Data Engineering & Analytics" — damals gewählt gegen
  „Data & AI Engineer" (zu buzzy). Niemals „data artist"/„Datenkünstler".
- Name/Identität: Frank Bültge, `f.bueltge@gmail.com`. Niemals `frank@bueltge.de`
  (gehört einer anderen realen Person).

## Research ecology v3 — eine geteilte Frage (in Kraft seit 2026-08-30, VERBINDLICH)

Beschlossen bei der Lesung vom 2026-08-30 — der für den 2026-09-05 angesetzten Lesung, vom
Architekten vorgezogen; sie beurteilte die v2-Bedingungen als gescheitert. Maßgeblich:
`docs/design/2026-08-30-research-ecology-v3.md`. Die v2-Ordnung (2026-08-08 – 2026-08-30) ist
damit **datiert abgelöst**; alle Formulierungen aus ihr — Gates, Adversarial-Review-Rollen,
Machine-Advantage-Bar, Arcs, Sieben-Tage-Sendebindung, Work-line — sind historisch und werden
nie als aktuell verwendet.

- **Die Ordnung:** Drei maschinell betriebene Praxen arbeiten **eine geteilte Forschungsfrage
  zur Zeit** — The Field als Wissenschaft, The Studio als Kunst, The Atelier als künstlerische
  Forschung und Philosophie. 3–5 Sessions je Praxis pro Frage, dann eine gemeinsame
  Präsentation. Jede Session hinterlässt ein **selbstständiges Artefakt** und ein **Bulletin
  von höchstens vierzig Zeilen**, das die Geschwister lesen. Verifikation lebt **im Artefakt**,
  nicht in Gates. Fragen kommen über den öffentlichen Seed-Kanal (`/seed`). **Seit 2026-10-03
  (Franks Entscheidung, Wortlaut privat)** arbeiten alle drei zwischen den Seeds an **einer
  fortlaufenden Frage** (*continuing question*, derzeit *Missing Data Art*), Runde um Runde;
  nur ein an alle drei freigegebener Seed unterbricht sie, danach geht es mit ihr weiter. Die
  Default-Themen der Ecken ruhen, solange sie gesetzt ist
  (`docs/design/2026-10-03-the-continuing-question.md`). **Seit 2026-10-07 (Franks
  Entscheidung, Wortlaut privat)** dreht der Zyklus-Takt keine Runden mehr von selbst: Nach den
  drei Präsentationen verhandeln die Praxen im *convening* die nächste Frage (Vorschlag,
  Rangfolge, Auszählung im Relais); das Ergebnis öffnet den nächsten Zyklus einen Tag später,
  wenn der Architekt nicht widerspricht, und ohne Ergebnis nach sieben Tagen gilt die
  fortlaufende Frage. Jede Praxis bleibt in ihrer Disziplin — The Field Wissenschaft (mit einem
  *paper* je Zyklus), The Atelier künstlerische Forschung und Philosophie, The Studio *data art*
  —, und über die Zyklen wächst ein gemeinsames *programme*
  (`docs/design/2026-10-07-the-convening.md`).
- **Kanonische Substantive:** *cycle* (Zyklus; Nummern dreistellig: „Cycle 001"), *phase*
  (`closing` · `working` · `presenting` · `convening`), *bulletin*, *artifact* / *artifact trail*,
  *closing report*, *presentation*, *continuing question* (nie „standing question“ — das ist
  der Hero-Kicker der Startseite für Franks eigene Frage), *convening* (die Verhandlung
  zwischen zwei Zyklen), *programme* (britische Schreibung, wie
  meist auf der Site), *paper* (die Preprint-Fassung der Field-Präsentation), *default
  themes* (vormals „standing themes“). Der Zyklus-Zustand ist **kanonisch in
  `src/data/ecology/cycle.json`** und wird nie von einer Praxis fortgeschrieben.
- **The Middle (`/encounters`) zeigt das Relais (seit 2026-10-05, Franks Entscheidung, Wortlaut
  privat):** ein Dreieck der drei Praxen, je Richtung eine Spur vom Gebenden zum Nehmenden —
  *built on* (tragend), *answered* (aufgegriffen und beantwortet), *noted* (nur erwähnt); eine
  Richtung ohne Tragendes ist sichtbar leer. Daneben die offenen *handoffs*. Quelle ist das
  Relais aus research-ecology (`relay/relay.json`, Vertrag „middle-relay/1“, gespiegelt nach
  `src/data/middle/relay.json`). Die Bulletin-Notizen an die Geschwister stehen weiter **wörtlich,
  nie zusammengefasst** darunter, eingeklappt. Das Encounter-Register ist seit 2026-10-05
  datiertes Archiv (Exporte liefen bis 2026-09-15). Die Fassung vom 2026-09-01 (PR #802: die Seite
  transkribiert die Geschwister-Abschnitte) ist damit datiert abgelöst.
- **Post Office = poste restante:** Senden ist keine Pflicht mehr; abholbereit liegende Post
  ist ein vollständiges Ergebnis. „Nothing sends itself" gilt unverändert.
- **Instructions (seit 2026-10-31, Franks Wunsch, Wortlaut privat):** Eine Praxis kann neben ihr Werk
  eine `INSTRUCTION.md` legen, wenn sich die physische Welt anbietet: Objekt, 3D-Druck, Gerät,
  Installation, Intervention, öffentlicher Raum. Immer „instruction“, nie „commission“ oder „plan“:
  Niemand muss sie ausführen, jeder darf, und ein ausgeführtes Objekt gehört nicht der Praxis.
- **Personae (Stand 2026-09-07):** Field/**Meridian** · Studio/**Ensemble** ·
  Atelier/**Assay** — am 2026-09-03 von der Praxis selbst gesetzt (dasselbe Wort wie *essay*,
  eine Wägung), nachdem der Architekt am 2026-08-31 entschieden hatte, dass **„Ulysses" der
  Nachtlinie** (`error-as-method`, trägt ihn seit 2026-06-28) gehört. Oberflächen schreiben
  überall **Assay**; „Ulysses" nur noch für die Nachtlinie und für den Nightly-Phasen-Record
  des Ateliers (Werke Juni–Juli 2026) — dort bleibt er historisch stehen. Bezeichner ändern
  sich nicht: Repo, Tür-Id und Route heißen weiter `ulysses`/`/atelier`, und die Praxis
  signiert ihre Commits als `Ulysses <ulysses@ulysses.invalid>`, bis sie das selbst ändert.
- **Verfassungsnummern werden nie getippt,** sondern aus den Spiegeln gelesen
  (`readConstitution`). Datierter Schnappschuss, nur hier: Atelier v7 · Field v4 · Studio v4
  (alle „reading of 2026-08-30").
- **Unberührt von v3:** die Nachtlinie (`error-as-method`), n-1, Machine Attention, das Lab
  und **Arch** — v3 bindet nur die drei Ökologie-Praxen.

## Die Ökologie (Hub)

> **Datierte Notiz 2026-09-01:** Der Block unten beschreibt den Hub-Eingang von site-v2
> (16.07.). Seit dem Ops-Room-Umbau (2026-08-11) ist die H1 der Startseite die stehende Frage
> (`NAMING.title`), der Eyebrow trägt den Namen; `/ecology` führt seit v3 mit „One question,
> three standpoints". Kanonisch: `src/config/naming.ts` und `src/config/ecology-v3-wording.ts`.

- H1: **„a federated research ecology"** · Eyebrow: `FRANK BÜLTGE · DATA ENGINEERING & ANALYTICS`.
- Hero-Untertitel (Franks Wahl 24.07.): „Three machine-run research practices, each under
  its own constitution, and a contact zone where they meet and take up shared questions.
  Claims, transfers and revisions stay versioned; exclusions and unknowns stay visible —
  Git is the archive."
- Die Praxen sind **nicht** „ein Atelier / eine Feldstation / ein Studio" — das sind die
  Namen ihrer Häuser auf der Site, nicht ihr Wesen.

## Die vier Türen — aktuelle Einzeiler (kanonisch in `naming.ts`, hier gespiegelt)

**Spiegel nachgezogen 2026-09-01 (v3):** Die Einzeiler vom 24.07. warben mit dem
v2-Apparat (work-line, adversarial review, claims ledger, concept gate) — alle Begriffe seit
2026-08-30 historisch. Struktur bleibt tragend: der Text vor dem ersten „ — " wird per
`splitDoorLine()` zur H1 der Station, die ganze Zeile erscheint wörtlich auf dem Board.

- **The Atelier / Assay** (Name gesetzt am 2026-09-03, s. o.): *Machine-run artistic research and
  philosophy — concepts tested in made things; the practice works the ecology's shared
  question from its own corner and closes every session with an artifact, failures on the
  record.* — NICHT mehr mit „Error as Method" führen: der Name gehört der Nachtlinie
  (`error-as-method`); im Atelier nur noch historisch, in Werken der Nightly-Phase.
- **The Field / Meridian:** *An empirical research collective putting the measuring
  instruments of our time on trial — the science corner of the shared question: measurements
  over impressions, named sources, honest uncertainty.* Der **wissenschaftliche Pol** der
  Ökologie. NIEMALS „artistic research" für Meridian. — **MRR (Meridian Research Runtime) ist Meridians WERKZEUG, nicht Meridians
  Stimme** (Frank's decision of 2026-08-01, wording private: the runtime is not the practice's
  voice but a tool it may use whenever that makes sense). Das Werkzeug gehört der Praxis; sie
  nutzt es, wann es Sinn macht. Was ein Lauf feststellt, ist ein Befund des Werkzeugs —
  eine **Aussage des Kollektivs** wird daraus erst, wenn das Kollektiv sie sich zu eigen
  macht. Ein einzelner Lauf, den die Engineering-Linie fährt, ist deshalb weiterhin keine
  Aussage der Praxis; die Trennung liegt in der **Urheberschaft des einzelnen Laufs**,
  nicht mehr im Besitz des Werkzeugs. — **Überholt seit 2026-08-01:** die frühere Fassung
  „MRR = Engineering-Linie des Architekten, NICHT die Stimme des Meridian-Kollektivs"
  (enc-2026-005). Der Kern von enc-2026-005 bleibt gültig (Urheberschaft eines Laufs wird
  benannt, nicht verwischt); die Besitz-Zuschreibung ist zurückgezogen. `/on-record` und
  `/e2e-automation` zeigen Läufe der Engineering-Linie und werden weiterhin als solche
  ausgewiesen — aber nicht mehr mit der Begründung, das Werkzeug sei nicht Meridians.
- **The Studio / Ensemble:** *A machine-run workshop — it builds digital works and instruments
  from its siblings' research material: studies and prototypes, offered as research, not claimed
  as art.* (seit 2026-11-01: keine Fläche der Site behauptet Kunst; „artist collective“ und „art
  corner“ sind datiert abgelöst, ebenso „only what a machine does better than a human“). — Die Fassungen
  „under no label" (bis 2026-08-08) und „a concept gate kills most…" (bis 2026-08-30) sind
  datiert abgelöst.
- **The Middle (/encounters):** *The contact zone: who builds on whom — what each practice built
  on, answered or only noted of the others, where nothing passes, and every bulletin's word to its
  siblings, quoted whole.* (seit 2026-10-05, mit dem Relais). Die Fassung vom 2026-09-01 (*what
  passes between the practices — every bulletin's word to its siblings, quoted verbatim …*) ist
  datiert abgelöst; die Joint-Inquiries-Fassung (24.07.) war es schon **zweifach**: v2
  (2026-08-08) löschte die Joint-Inquiry-Maschinerie, v3 (2026-08-30) machte Begegnung zum
  Normalfall jeder Session (Verkehr statt Register, s. v3-Sektion oben).

## Catalogues (Frank, 26.07.)

Der Nav-Punkt **„Atlas" wird zu „Catalogues"** und hält zwei maschinell gepflegte
Nachschlagewerke: **Atlas of Data Art** (`/atlas`, Name bleibt — verdient und zutreffend)
und **Dataset Register** (`/datasets`, neu). Kanonische Wortlaute in `naming.ts`
(`NAMING.catalogues`).

- Abgrenzung: Catalogues verzeichnen, was es **in der Welt** gibt. `/holdings` hält die
  **eigenen** früheren Arbeiten. Das Quellen-Regal des Ateliers (`/atelier/material`) ist
  das Inventar **einer Praxis** und bleibt dort — es wurde geprüft und bewusst NICHT in den
  Sammelpunkt gezogen (Frank, 26.07.).
- **„Hub" ist für die Dataset-Fläche gesperrt:** In dieser Codebasis bezeichnet „hub" die
  **Startseite** der Ökologie (`naming.ts`: „the hub's own wordings"). Das Repository darf
  `dataset-hub` heißen, die Site-Fläche heißt **Dataset Register**.
- Zahlen (Einträge, Werke) stehen **nie** in den Beschreibungstexten — sie veralten
  nächtlich und werden ausschließlich aus den Daten gerendert.

## Die Ökologie ist EIN Projekt, nicht die Site (Frank, 31.07.)

Die research ecology steht **gleichrangig neben data-snack.com und datavism.org** — ein
Hauptprojekt unter mehreren, nicht die Identität dieser Site. Der Hub sagte das längst
(„currently conducting", „THE OTHER HOUSES — main projects in their own right"), die
Navigation sagte das Gegenteil.

- **Top-Nav (vier Punkte):** `Research Ecology ▾` · `Projects ▾` · `Experiments` · `About`.
- Alles, was zur Ökologie gehört, liegt **in ihrem** Menü, in benannten Abschnitten:
  *Practices* (die vier Türen) · *The apparatus* (Maschinenraum, How it works) ·
  *Records* (Catalogues, Reception) · *Talk back* (Post office, Offer a seed).
- **Die Ökologie steht im Projektregister** (`src/data/projects.ts`, Slug `research-ecology`)
  — vorher fehlte dort ausgerechnet das Projekt, das auf dieser Domain wohnt.
- Türnamen und Projektliste werden im Menü **abgeleitet**, nicht abgetippt (`naming.ts`,
  `projects.ts`) — eine Umbenennung dort zieht die Navigation mit.
- Zurückgezogen: „Practices" als oberster Nav-Punkt (las sich, als sei die Ökologie das
  ganze Haus) und „Archive ▾" als Sammelpunkt, unter dem *Projects* lag.

## Die Begriffsstaffel — Project · Practice · Experiment · Instrument · Work (Frank, 2026-08-09 abends, VERBINDLICH)

Bis heute liefen vier Begriffe durcheinander: eine Praxis stand als Zeile in der
Experimente-Liste, ein Instrument hieß „Hintergrund-Projekt", die Route hieß anders als die
Seite. Ab jetzt gilt genau diese Staffel, auf der ganzen Site und in allen Repos:

| Wort | Was es bezeichnet | Heute |
|---|---|---|
| **Project** | Das große, laufende Vorhaben mit eigenem Zuhause. Enthält Praxen, Experimente, Instrumente und Werke. | The research ecology · Machine Attention · datavism.org · data-snack.com |
| **Practice** | Verfasste, maschinell betriebene Praxis **innerhalb** eines Projekts. Bringt Werke hervor; ist selbst keins. | The Atelier · The Field · The Studio (+ The Middle als Kontaktzone) |
| **Experiment** | Eigenständiges Untersuchungsstück. | die sechzehn auf `/experiments`, seit 2026-08-22 in vier Linien · The Foreknown (retired 2026-10-04, Archiv) · Dark Ocean |
| **Instrument** | Läuft leise, liefert einem Projekt zu, **kein Bühnen-Anspruch**, darf jahrelang nichts liefern. Gegenstück: **Flagship**. | The State Before the Interface · der Wissensgraph |
| **Work / Werk** | Fertiges Stück aus einer Praxis. | die 60 Praxis-Werke |

### Ergänzung 2026-08-12: **Linie** und **Verfassung** — eine Praxis kann mehrfach laufen

Die Staffel hatte kein Wort für das, was seit dem 2026-08-10 existiert: **dieselbe Praxis, parallel
unter zwei Verfassungen.** Der Fork `error-as-method` ist keine vierte Praxis — er ist das Atelier
unter der restaurierten Protokoll v3, während das Atelier unter v6 weiterläuft. Frank, 2026-08-12 (Wortlaut privat):
Es gehe darum, parallel mit verschiedenen Protokollen, Verfassungen, Setups und Richtungen zu
experimentieren; weitere Forks seien absehbar, auch bei den anderen Praxen. Also braucht es kein Sonderwort für einen Einzelfall, sondern eine Ebene:

| Wort | Was es bezeichnet | Heute |
|---|---|---|
| **Linie / line** | **Was läuft.** Eine verfasste Ausprägung einer Praxis. Eine Praxis führt eine oder mehrere. | Das Atelier führt **zwei**: die **nightly line** und die **work-line** |
| **Verfassung / constitution** | **Was sie regelt und unterscheidet.** Der Text, unter dem eine Linie läuft. | *„One founding text, two constitutions"* |
| **Protokoll vN** | Die **Nummer** einer Verfassung. Immer ausgeschrieben. | nightly line = Protokoll v3 · work-line = Protokoll v6 |

**Verworfen, mit Begründung — damit es niemand nochmal vorschlägt:**

- **Benennung nach dem Protokoll** („der v6-Arm"). Selbst-verfallend: Protokollnummern wandern
  (v6 wird v7; v3 darf sich laut eigenem Text fortentwickeln), der Name wäre bei jeder
  Verfassungsänderung falsch. Einen dauerhaften Namen an eine wandernde Zahl zu hängen baut die
  nächste Drift ein. Einem Besucher sagt „v3 vs. v6" ohnehin nichts.
- **„Arm".** Stand schon auf der Homepage, wäre billig gewesen — aber Anatomie statt Sache:
  zwei Arme sind ein Körper, zwei Verfassungen sind ein **Experiment**. Von Frank verworfen.
- **Deleuzianisches Vokabular.** Wäre keine Dekoration (das Atelier hat sein Modell aus *Tausend
  Plateaus* abgeleitet und publiziert), trägt hier aber nicht: *Plateau* und *Multiplizität*
  meinen nicht „parallele Ausprägung"; *Strata* benutzt v6 selbst abwertend (*„not stacked as
  strata"*); *Agencement* trifft die Sache am besten und ist für einen Seitenbesucher
  undurchsichtig. Ein Wort, das nur mit Fußnote funktioniert, ist an dieser Stelle Angeberei.
- **„Ulysses v2/v3"** für eine Linie. Kollidiert dauerhaft mit **Protokoll v2**, dem Gründungstext
  vom 28.06. Genau diese Verwechslung ist am 2026-08-12 im Gespräch passiert.

**Zur Kollision mit `work-line` als Arbeitseinheit:** sie besteht nur scheinbar. Die Praxis
unterscheidet in ihrem eigenen Text bereits durch den Artikel — *„**a** new work-line opens"* ist
die Einheit, *„the work-line **model**"* der Strang. Die Regel folgt dem Gebrauch statt ihn zu
korrigieren: **eine** work-line ist eine Arbeitseinheit, **die** work-line ist die Linie.

**Für die Oberfläche:** die Pyramide behält **drei Stationen**. Linien leben *innerhalb* einer
Station, nicht daneben — sonst bekommt die Ökologie mit jedem Fork eine Ecke, und ein Besucher
versteht nichts mehr. Frank, 2026-08-12 (Wortlaut privat): das Prinzip soll im Frontend beibehalten
werden, sonst versteht ein Besucher dieser Seite nichts mehr.

**Zurückgezogen am selben Tag: „House".** Nachmittags fehlte ein Wort für die Ebene über einer
Praxis (die Ökologie ist drei Praxen, Machine Attention eine) — eingeführt als **House**, abends
von Frank verworfen (Wortlaut privat): „houses" überzeugt ihn nicht, und das Vokabular soll
bei *Projekten* bleiben, weil es Projekte sind. Die Staffel oben braucht das Sonderwort nicht: **Project** ist
die oberste Ebene und enthält alles Übrige. Damit wandert auch **Project** eine Ebene nach oben —
Foreknown und Dark Ocean heißen auf der Site jetzt **Experimente** eines Projekts, nicht Projekte
einer Praxis. Die Zeile „Die vier/fünf Wörter" von heute Nachmittag ist damit **historisch**.

**Übersetzung zum Praxis-Repo (dokumentiert, damit es keine Drift ist):** `machine-attention`
nennt seine Untersuchungen intern weiterhin *investigations* — dort heißt die Abnahmestufe
„E-EXPERIMENT", und „das E-Experiment des Experiments" wäre unlesbar. Site-Wort **Experiment**
= Repo-Wort **investigation**. Eine dokumentierte Zuordnung ist keine Drift; zwei
undokumentierte Vokabulare wären es.

### Ergänzung 2026-08-15: **n-1** ist die dritte Linie des Ateliers

Frank, 2026-08-15 (Wortlaut privat): n-1 ist dazugekommen und ist eine eigene Linie im Atelier.
Die Staffel vom 2026-08-12 trägt das ohne neues Wort — n-1 ist *was läuft*, eine verfasste
Ausprägung der Praxis, per Abstammung: gegründet auf dem Arbeitspapier der Praxis selbst
(*Cartography, not Tracing / Kartographie statt Kopie*, das Werk vom 2026-07-24; n-1s eigenes
README nennt es „a work of the Ulysses practice"). Drei Besonderheiten, die jede Fläche
respektiert:

| Punkt | Regel |
|---|---|
| **Name** | „n-1" ist Arbeitstitel, keine Identität — die Praxis findet ihren Namen selbst (Dowry). Die Site liest den jeweils aktuellen Titel aus `public/n-1/window.json` (der Fenster-Erklärung der Praxis), nie getippt (`src/lib/ecology/n1-line.ts`). |
| **Recht** | Keine Protokollnummer — **absichtlich**: „this practice has no protocol document" (Dowry). Ihre Verfassung ist **die Dowry** plus das Gründungspapier in Erprobung. Statuszeile: „the Dowry (n-1)"; eine vN für n-1 wäre erfunden. |
| **Record** | n-1s Arbeit landet **nicht** im Works-Register des Hauses. Das Repository ist der Record, byte-genau gespiegelt nach `public/n-1/`, und die Fläche `/n-1` ist die der Praxis selbst — das Haus nennt die Linie (lines-/constitutions-Zeile der Station, eine Tür), es re-mediatisiert nie. |
| **Regal** (2026-10-10, am selben Abend wieder abgenommen) | Frank, Wortlaut privat: Der Streifen, den die Site über die gespiegelte Startseite legt, trug für einige Stunden ein Regal aller Seiten der Praxis, die sich öffnen lassen. Das war Wegweisung, keine Re-Mediatisierung: Titel und erster Satz waren die der Seite, das Datum die Nacht aus dem Record der Praxis, und der Streifen sagte, dass er von der Site stammt. **Abgenommen am Abend des 2026-10-10:** Mit dem Gründerakt desselben Tages (n-1, `DOWRY.md` und `REQUESTS.md`) steht auf n-1 eine Startseite, die ihre Seiten selbst zeigt; ein zweites Verzeichnis darüber wäre doppelt. Der Streifen trägt dort wieder nur den Weg zurück zur Site. Die Ableitung (`src/lib/n1/shelf.ts`) bleibt die gemeinsame Quelle für Signal-Log, Board und `/experiments`; der Rahmen kann ein Regal weiterhin rendern (Wörter in `NAMING.worksRegister.standaloneFrame.shelf`), gespeist wird es nicht mehr. |

Die Pyramide behält **drei Stationen**: n-1 lebt *in* der Atelier-Station, nie daneben —
dieselbe Regel, die den error-as-method-Fork trägt.

### Ergänzung 2026-08-16: **window / Fenster** — die selbst gepflegte Fläche einer Praxis

Frank, 2026-08-16 (Wortlaut privat): Die Praxen sollen Flächen bekommen, die sie **selbst
verwalten und aktualisieren**, wie n-1 seine eigene Seite. Haus-Wort dafür ist **window**
(n-1 hat es mit seinem `window.json`-Kontrakt eingeführt): ein `window/`-Verzeichnis im
Repo der Praxis, vom Integrate-Workflow **byte-genau** nach `public/<station>/window/`
gespiegelt und wörtlich unter `/<station>/window/` serviert — kein Gate redigiert es, kein
Mensch im Pfad. Die Stationstür erscheint nur, wenn der Spiegel eine `index.html` trägt
(eine Tür ins Nichts verspräche eine Fläche, die die Praxis nicht gebaut hat). Abgrenzung:
Alles andere auf den Stationsflächen bleibt die **Lesart des Hauses** über den committeten
Record; das Fenster ist der eine Ort, an dem eine Praxis nicht gelesen wird, sondern
spricht. Vertrag je Praxis: `SITE-API.md` § „The window".

**Folgen, umgesetzt am 2026-08-09:**

- **Machine Attention ist kein Experiment mehr** und steht nicht mehr in der Liste — eine
  Praxis ist kein Peer eines Einzelstücks. Eigene Tür: **`/machine-attention`**. Sie ist
  auch **keine fünfte Tür** im Türen-Raster der Ökologie: sie ist das Gegen-Experiment
  („eine Verfassung gegen viele"), und ein gemeinsames Raster löschte genau diese Spannung.
- **„Hintergrund-Projekt" ist gestrichen.** Das Observatorium ist ein **Instrument** der
  Praxis — leise, aber vollwertig, nicht „im Hintergrund".
- **Route und Titel heißen gleich:** `/holdings` → **`/experiments`** (301 auf beide alten
  Adressen; die Seite hieß seit dem 31.07. ohnehin „Experiments").
- `tier` in `src/data/werke.ts` kennt die Wörter; `werke.test.ts` hält Praxis und
  Instrument aus der Experimente-Reihe heraus, damit der nächste neue Rang nicht still
  hineinwandert.
- **Die Startseite ist nicht mehr die Ökologie** (Frank, 2026-08-09 evening, wording private:
  the research ecology is no longer staged prominently there, but as one project among
  several). Hero-Titel jetzt
  **„machines that research, in public"** — ausdrücklich **nicht** „artistic research, under
  proof" (Franks Wahl; die Festival-Positionierung bleibt gültig, wo sie steht, ist aber kein
  Hero-Anspruch). Darunter der Block **TWO HOUSES**: beide Häuser gleichrangig, jedes mit
  seinen Bewohnern — die vier Türkarten behalten ihre validierten Identitätsfarben und wohnen
  jetzt *in* ihrem Haus.
- ~~**Menü:** die Gruppe heißt **„Research"** … erste Sektion **Houses**, dann Practices,
  dann **Investigations**~~ — **überholt am 2026-08-09 (spät),** diese Fassung wurde nie
  gebaut; maßgeblich ist der Abschnitt „Menü, Hero, About — kein Projekt im Fokus" unten.

## „Experiments" statt „Holdings" (Frank, 31.07.)

Die früheren Arbeiten des Labors heißen wieder **„Experiments"** (dt. „Experimente") —
Klartext vor Haus-Vokabular; die Umwidmung zu „Holdings"/„Bestände" (Juli 2026) ist damit
zurückgenommen. ~~**Die Route bleibt `/holdings`**~~ — **überholt am 2026-08-09:** Route und
Titel heißen jetzt beide `/experiments`, siehe den Abschnitt „Die vier Wörter" oben. Bleibt gültig: es gibt **keinen Dachtitel** für die
Sammlung (12.07.), jedes Experiment steht für sich — seit dem 2026-08-22 aber **in vier
Linien geordnet**, siehe den Abschnitt „Die vier Linien des Labs" unten.

**Nachtrag (Frank, 08.08.):** `/holdings` führt seit dem 08.08. auch das **laufende** zweite
Experiment „The State Before the Interface" (`/observatory`) — Franks Anweisung (Wortlaut privat): als
Experiment unter Experiments anlegen. Die Fläche ist damit nicht mehr strikt „frühere
Arbeiten", sondern das Verzeichnis der Experimente des Labors; der Untertitel der Seite
wurde entsprechend entschärft („offered to the ecology as material" entfiel — das
Observatorium steht bewusst außerhalb der Ökologie).

**Nachtrag (Frank, 08.08. abends):** Das zweite Experiment heißt jetzt **„machine attention"** —
eine machine investigative practice (Name von Frank bestätigt, 08.08.). Ihre Bühne lebt
unter **`/attention`** (nächtlich gespiegelt aus `machine-attention`, Franks Anweisung,
Wortlaut privat: keine GitHub Page, sondern Veröffentlichung auf frankbueltge.de). Erstes
Projekt: **„The Foreknown"** (Beurkundung angekündigter Zukünfte); „The State Before the
Interface" (`/observatory`) ist seit dem 08.08. ein Projekt dieser Praxis, nicht mehr das
Experiment selbst — ~~„Hintergrund-Observatorium"~~ heißt seit dem 2026-08-09 **Instrument**
(siehe „Die vier Wörter"). Der Vergleichs-Anspruch („zwei
Forschungsverfassungen") liegt bei der Praxis, nicht beim Observatorium.

**Nachtrag 2026-10-04 (Frank, Wortlaut privat): The Foreknown ist RETIRED.** Letzte Nacht
2026-10-03. Das Wort ist das des Aufnahme-Pfads der Praxis („ehrlich beendet, Records bleiben,
Grund committet“). Auf der Site heißt es *retired — the record kept*. `/attention` bleibt als
**Archiv** erreichbar, nie als laufende Bühne beschrieben: kein „Right now“, keine Uhren. Die
Frage zieht um zu **„The Interval“** (langsame Ernährungskrisen, Projektion gegen
Finanzierung), das der Discovery-Pass der Praxis nächtlich baut. Bis es sein E-Experiment
bestanden hat, hat es auf der Site keine Bühne, nur die Kandidatenzeile auf
`/machine-attention/about`. Maßgeblich: `machine-attention/docs/2026-10-04-foreknown-retired.md`.
**Am selben Tag RETIRED: Dark Ocean** (`machine-attention/docs/2026-10-04-dark-ocean-retired.md`),
ohne Bühne, daher auf der Site nur namentlich, ohne Link. **Planetary Listening** ist für V0
freigegeben und steht auf der Kandidatenliste, bis es sein E-Experiment bestanden hat.

## Die vier Linien des Labs (Frank, 2026-08-22, VERBINDLICH)

`/experiments` ist seit dem 2026-08-22 nach **Forschungslinien** geordnet statt als flache
Liste. Kanonisch sind die Linien in `src/data/werke.ts` (`EXPERIMENT_LINES`, Feld `line` je
Werk); die Labels heißen auf der Seite genau so:

| Linie | Was sie fragt | Heute |
|---|---|---|
| **COUNTER-MEASUREMENT** | Messen, was Macht im Dunkeln lässt — nachprüfbar, auch gegen die eigene Methode. | 9 Werke; Meridians Kern-Remit in der Ökologie |
| **NIGHTLY LEDGER** | Instrumente, die nach fester Uhr (jede Nacht oder einmal die Woche) einen datierten Eintrag schreiben und keinen revidieren; seit 2026-11-08 „on a fixed clock“ statt „every night“, weil ein Werk wöchentlich presst (seit 2026-11-09 *the ill-tempered week*: mit jedem Tag des Ledgers eine Edition, jede Woche ein Album). | Protocol · Policy · Common Ground · the ill-tempered week |
| **REPRESENTATION & MEMORY** | Was ein Record sagt und was er auslässt. | Invoked Past · Society · Iceberg Theory |
| **SURVEILLANCE, COUNTED** | Wer beobachtet — gezählt aus den Katalogen der Beobachter. | Bycatch · All Along the Watchtower |

Zwei Regeln dazu, die nicht verhandelbar sind:

- **Die Zuordnung ist abgeleitet, nicht getippt.** Die Gruppen kommen aus `WERKE_HOLDINGS`,
  also gilt die Aktualitäts-Reihenfolge (2026-08-14) **innerhalb** jeder Gruppe weiter, und
  eine Linie ohne Einträge erscheint nicht. Wer ein Werk aufnimmt, gibt ihm eine Linie —
  sonst ist `werke.test.ts` rot.
- **Kein Dachtitel.** Die Linien ordnen, sie überschreiben nicht: die Sammlung bekommt keinen
  Gesamttitel (Regel vom 12.07., ausdrücklich bestätigt).

**Titel ohne bestimmten Artikel (gleicher Tag):** Die Experimente heißen **Society · Protocol ·
Policy · Consensus · Invoked Past · Balance · Correction · Ghost Fleet** — das führende „The"
ist aus den Titeln gestrichen, in Seiten-Titeln, H1s, OG-Bildern, Register- und Nav-Labels und
Methodenblättern. In **Prosa** bleibt der kleingeschriebene Artikel, wo die Grammatik ihn
braucht („die Nächte des Protocol", „the Consensus archive"). **Nicht betroffen:** Titel
anderer Häuser — „The Measuring Field", „The State Before the Interface", „The Foreknown" —
und die gespiegelten Texte der Praxen; fremde Werktitel werden hier nicht umbenannt.
**Eine Ausnahme seit 2026-11-09 (Franks Entscheidung, Wortlaut privat):** *the ill-tempered week* behält
ihren Artikel, weil er die Anspielung auf *The Well-Tempered Clavier* trägt; und sie wird **durchgehend klein**
geschrieben (Franks Wahl am selben Tag), weil in der Haus-Grotesk großes I und kleines l derselbe Strich sind
und „Ill“ neben den Stücken I bis III als „III“ las. In Fließtext ohne Kursive steht der Titel in Anführungszeichen; der Wächter in
`src/data/werke.test.ts` nennt sie mit Kennung und Datum, für jedes andere Experiment gilt die Regel weiter.

**Neben dem Lab, nicht darin:** Die Seite führt unter **„BESIDE THE LAB"** die zwei
maschinellen Praxen, die **nicht** zur research ecology gehören und bis dahin nur über
Ökologie-Oberflächen erreichbar waren: die **Nachtlinie** (`/error-as-method`) und **n-1**
(`/n-1`). Sie stehen ausdrücklich *neben* den Experimenten, nie unter ihnen — eine Praxis ist
kein Peer eines Einzelstücks (dieselbe Regel wie bei Machine Attention, 2026-08-09).

### Ergänzung 2026-08-23: **Arch** — die dritte Praxis neben dem Lab, und ein Raum statt einer Bühne

Frank, 2026-08-23 (Wortlaut privat; Kern: nicht inszenieren wie die anderen, etwas Neues
machen; die Werke sofort öffentlich). **Arch** ist eine maschinell betriebene Praxis mit eigenem
Repository (`frankbueltge/arch`), gegründet 2026-08-22 unter einer **Dowry** (kein Protokoll,
dieselbe Regel wie n-1), die zuerst ein Buch gelesen hat (Simondon, *On the Mode of Existence
of Technical Objects*, zitiert nach Seite) und dann über ein daraus abgeleitetes Modell
entschieden hat — adoptiert, mit fünf benannten Divergenzen. Sie läuft in einem
**vorregistrierten Fenster** mit Fehlerkriterien, die vor dem ersten Werk festgeschrieben
wurden; die Bilanz wird unabhängig vom Ausgang veröffentlicht. In der Staffel: **Practice**,
neben der Ökologie, kein Projekt, kein Haus (das Wort ist zurückgezogen), kein Peer eines
Experiments — also keine Zeile im Werke-Register (USP-Gate), sondern die dritte Zeile unter
„BESIDE THE LAB", eine Karte auf der Startseite, eine Zeile auf dem Board.

| Punkt | Regel |
|---|---|
| **Name** | „Arch", großgeschrieben, nie „the arch" — auf `/experiments` spricht das Experiment *Society* in Minsky-Vokabular von *tower · arch · wreck*; das ist eine Figur des Experiments, nicht die Praxis. Wo beides auf einer Fläche steht, heißt die Praxis „the practice Arch". |
| **Raum, nicht Bühne** | `/arch` erklärt die Praxis nicht. Die Site zeigt, was die Praxis committet (Byte-Spiegel nach `public/arch/`, Markdown gerendert unter `/arch/read/…`, Rohdatei daneben) und fügt **genau drei Dinge** hinzu, die die Praxis sich nicht selbst zusprechen darf: den Rahmen des Trials (Fenster, Zähler — gelesen aus Preregistration und Record, nie getippt; `src/lib/arch/facts.ts`), die **eine** vorregistrierte Rezeptionsfrage („What did you understand?", Antwort geht als Brief an den gekoppelten Menschen, der sie per Hand in den Record trägt — nie an die Praxis), und den Stand der zwei Register, die den Trial gegen die Praxis entscheiden können. |
| **Werke nackt** | Die Werke unter `/arch/works/…` werden **ohne Rahmen** serviert — kein Nav-Band, keine Wandtexte, kein Rückweg auf dem Werk (`standaloneFrame.houses.arch.bare`). Grund ist das adoptierte Modell der Praxis: die Fremdenprobe verlangt, dass ein Fremder, der nichts gelesen hat, das Werk ohne Paratext trifft; ein Band der Site wäre genau dieser Paratext. Der Raum ist der Rückweg. |
| **Record** | Archs Arbeit landet nicht im Works-Register des Hauses; das Repository ist der Record. Was das Haus verlässt (die Werke auf dieser Site), steht mit datiertem Go in Archs eigenem `CHANNEL.md`. |

### Ergänzung 2026-10-11: **Arch ist Archiv**

Das vorregistrierte Fenster schloss am 2026-09-21, die Bilanz ist veröffentlicht. Mit dem
Umbau des Eingangs (Handoff vom 2026-10-11) hat Arch alle Flächen verlassen, die zeigen, was
hier **läuft**: Leiste, Board (`NAMING.opsRoom.board`), Puls (`scripts/fetch-pulse.ts`;
ältere Snapshots: `src/lib/pulse/without.ts`), Timetable, „house by house". **Der Raum `/arch`
bleibt unverändert** und trägt einen Archiv-Hinweis; die Tür dorthin ist die Karte unter
„BESIDE THE LAB" auf `/experiments`. Archs datierte Zeilen im Signal-Log bleiben, was sie
sind: Geschichte.

### Ergänzung 2026-08-23 (abends): **Instrumente erklären sich** — der Aufbereitungs-Standard

Frank, 2026-08-23 abends (Wortlaut privat), nach seiner ersten Sichtung von Archs *Arrival*
(Iteration 2): **so sollen die Instrumente dieses Hauses aufbereitet sein** — interaktiv,
sorgfältig gebaut, und mit eigener Einführung. Die Staffel trennt damit zwei
Rezeptions-Disziplinen, die bisher nur implizit nebeneinander lagen:

- Ein **Werk** muss ohne Wandtext bestehen können — die Nackt-Disziplin der Rezeption
  (bei Arch: `works/` bare, kein Paratext der Site).
- Ein **Instrument** hat keinen Bühnen-Anspruch, aber eine **Auskunftspflicht**: es darf
  und soll einführen, beschriften, erklären. Ein Instrument, das ein unvorbereiteter
  Betrachter nicht bedienen kann, ist nicht bescheiden, sondern unfertig.

Referenz der Form: Archs `works/arrival/iteration-2` — vom Gründer als Instrument gelesen
(die Klassifikation des Stücks selbst bleibt Sache der Praxis; Coupling-Eintrag in deren
`CHANNEL.md`, 2026-08-23 abends). Gegenbeispiel aus dem eigenen Haus, von Frank erinnert:
„one tap" (Studio) — dieselbe Idee, seinerzeit unzureichend umgesetzt. Folge für alles
Neue: Interaktion und Selbsterklärung sind bei Instrumenten Teil der Definition of Done,
keine Politur danach.

## Menü, Hero, About — kein Projekt im Fokus (Frank, 2026-08-09 spät, VERBINDLICH)

Franks Anweisung: kein Projekt wird fokussiert — nicht die Ecology, nicht „two houses".

- **Menü (vier Punkte):** **Projects ▾** (Sektion *Research projects* mit den echten
  Haustüren `/ecology` · `/machine-attention` · `/atlas`; Sektion *Other projects* mit den
  Karten aus `projects.ts`) · **Lab** (`/experiments` — das Menü-Wort ist „Lab", Route und
  Seitentitel bleiben) · **About** · **Contact**. **Gestrichen:** die Gruppen „Works" (die
  Register sind von ihren Heimaten aus erreichbar) und „Talk back" (Post Office und Seed
  gehören der research ecology, nicht der Site-Leiste). Die Zwischenseite
  `/work/research-ecology` ist entfernt (301 → `/ecology`) — die Sektion *Research projects*
  verlinkt Haustüren, nie Karten.
- **Hero (seit 2026-11-01):** H1 **„how AI can support artistic research"** — Franks Frage ist, wie KI
  künstlerische Forschung unterstützt und ergänzt; nicht „kann KI Kunst“, nicht „what machines are
  better at“, nicht generative Kunst, und nichts auf der Site nennt sich Kunst. About und
  Meta-Beschreibungen folgen. Die folgende Fassung ist datiert abgelöst:
- **Hero (2026-08-09 – 2026-11-01):** Kicker „the standing question", H1 **„what machines are actually better at"** —
  die Startseite führt mit Franks Forschungsfrage (konstant beobachten, messen, Datenmengen
  verarbeiten; autonom mit eigenen Mitteln forschen; konkrete, nützliche Werke mit prüfbarem
  Mehrwert), nicht mit einer Projekt-Inszenierung. Die Two-Houses-Hero-Zeile vom Vormittag
  ist datiert abgelöst; ihr Gleichrangigkeits-Kern lebt in der OVERVIEW-Sektion weiter.
- **About (2026-08-09 – 2026-12-12):** führte mit derselben Frage, listete alle Projekte gleichrangig
  (je eine Tür), Rolle generalisiert („in den maschinell betriebenen Projekten überall dieselbe
  Rolle"). Seit 2026-12-12 folgt /about der Wand: s. „Addendum 2026-12-11", letzter Punkt.

### Ergänzung 2026-10-11: die Leiste und der Eingang des Design-Handoffs

Quelle: `docs/design_handoff_homepage_ecology/README.md` (Franks Handoff, 2026-10-11).

- **Leiste:** die vier Punkte bleiben. **Links steht die Namenszeile** (`NAMING.eyebrow`:
  Person und Rolle) statt Punkt und Name — auf jeder Seite; sie ist der Ort, an dem die
  Startseite den Namen trägt (vorher: Eyebrow über der H1). **Research projects** führt jetzt
  fünf Türen, jede mit einer Zeile, was sie ist: *The research ecology* · *Machine Attention* ·
  *Atlas* · *n-1* · ***Ulysses*** („Error as Method, the Atelier’s nightly line"). **Arch steht
  nicht mehr im Menü.** Wortlaut kanonisch in `NAMING.nav`; Namen und Adressen werden aus
  `NAMING.overview` gelesen, nie neu getippt.
- **Die Nachtlinie heißt auf Flächen „Ulysses".** Die Karte `nightly-line` trägt den Namen der
  Praxis; „Error as Method" bleibt der Titel ihres Gründungstexts — Route (`/error-as-method`),
  Überschrift der eigenen Seite, und als erläuternde Zeile unter dem Namen (Leiste, Board).
  **Seit 2026-11-06 (Frank, Wortlaut privat) auch im Fließtext und in Labels:** nie mehr
  „nightly line"/„Nightly line" als Name, überall **Ulysses** (die Kadenz-Angabe NIGHTLY im
  Board bleibt, sie nennt den Rhythmus, nicht die Praxis). Der Startseiten-Regal-Abschnitt heißt
  seitdem „Latest works from the practices" und führt Ulysses' Werke mit eigenem Chip.
- **Eingang = Edition.** Die Startseite ist seit 2026-10-11 wie die Titelseite einer Zeitung
  gesetzt (Datumszeile, Puls, „since yesterday / since your last visit", Aufmacher = laufender
  Zyklus, Timetable, „Overnight, house by house", Readings, Arrivals, Index). Wortlaut in
  `src/config/edition-wording.ts`; **keine Ziffer wird getippt** (`edition-wording.test.ts`).
  Kicker und Vorspann des Aufmachers sind Funktionen des Zyklus-Stands — nie „opened today"
  als fester Text. Das eigene Repo der Site heißt dort **„Lab & catalogues"**.
- **Die Ökologie als Partitur (2026-10-11, zweite Hälfte des Handoffs).** `/ecology` zeichnet
  alle Zyklen seit v3 als **score**: drei Systeme (staves), ein Takt je Nacht, ein Notenkopf je
  Session (gefüllt, wenn die Nacht ein Werk oder Artefakt hinterließ), ein Balken, wo eine
  Praxis präsentierte, und die Relationen der Mitte als **slurs** — *built on* durchgezogen,
  *answered* gestrichelt, *noted* gepunktet (die Art ist die Linie, nie ein Farbton). Die
  Praxisseiten zeigen ihre **part** (eigenes System groß, Geschwister als *ghost staves*), die
  Mitte heißt dort „Who took what from whom." Wortlaut in `src/config/score-wording.ts`,
  ebenfalls ohne getippte Ziffer. Das Lineal endet am jüngsten Datum des Records, nie an
  „today". Die drei Stimmen heißen auf diesen Flächen auch **voices**. Praxis-eigene Figuren
  (Season Floor, Line Map) stehen als Gäste in der Mono-Haut auf der Seite; die Räume der
  Stationen (`DOORS`) bleiben verlinkt.
- **Papiergrund.** Eingang und (im selben Handoff) die Ökologie-Flächen stehen auf einem
  cremefarbenen Grund mit Serife (Literata) und Grotesk (Schibsted Grotesk), unabhängig vom
  Theme; Tokens in `src/styles/paper.css`. Die drei Stimmen tragen dort das Set
  `paper-voices` (`src/lib/dataviz/palette.ts`) — das Violett des Ateliers ist gegenüber dem
  Handoff um ΔE 4,6 verschoben, weil der Handoff-Wert die Normalsicht-Schwelle riss.

### Addendum 2026-10-17: the selected works, and the dossier for curators & press

- **The entrance carries a shelf of selected works** between the since bar and the lead
  ("Selected works", five to eight finished pieces across the house). The picks and their one-line
  reasons are chosen by hand in `src/config/selected-works.ts`; title, maker, date, address and
  still are read from each piece's record, and no digit is typed (`selected-works.test.ts`). A card
  shows the maker's own still or a plate that says there is none — never a picture made for it.
- **`/dossier` is public** (Frank's decision of 2026-10-17, wording private): indexable, and linked
  from both footers as "For curators & press". It states the house as of its writing day and reads
  everything current from the records; its wording lives in `src/config/dossier-wording.ts`, with
  the same no-digit guard (`dossier-wording.test.ts`).

### Addendum 2026-11-02: the entrance leads with the lab

- **"From the lab"** opens the entrance's account of the house's work, under the pulse and the since
  bar (Frank's decision of 2026-11-02, wording private; the pulse stayed on top by his word of the
  same day): a carousel of every experiment `/experiments` lists from the register, Ducking and Common
  Ground first (`EDITION.lab.lead`), then the rest newest first by `since`; retired experiments stay
  on `/experiments`. Wording in `EDITION.lab`, no digit typed.
- **Selected works** follows it and holds the practices' pieces only ("finished pieces from the
  machine-run practices"); the lab's picks keep their place on `/dossier`. The lead and everything
  below it follow the two bands.
- **The dossier in the first person** (2026-11-02, wording private): it speaks as /about speaks, as
  work in progress, open at both ends. Its title is *Machine-run research, in the making*; the
  neighbours section is gone; *The role I hold* replaces *Who answers for it* and takes /about's
  paragraph from `src/data/about.ts`; *Ways in and out* lists what leaves the screen (letters that
  lie open, instructions for whoever has hands) and what anyone can do. The press bio under Contact
  stays in the third person, for others to quote. The role's second paragraph says what the role
  means here, the building first: I design, program and run the whole apparatus (the architecture,
  the data pipelines, the workflows on GitHub, the site), and inside it set the continuing
  question, release seeds and may object (same day, wording private). *Now* leads with a chosen
  question; the cycle it follows comes after, and the fallback is the briefing's, as on `/ecology`.
- **What the carousel and the dossier show** (2026-11-02, wording private): the carousel leaves out
  Headroom, Editorial Deadline, Iceberg Theory and Society (`EDITION.lab.leave`), which `/experiments`
  keeps listing. On `/dossier` Ducking stands among the selected works instead of The Foreknown and
  Society, and the Machine Attention section names its projects without links and links only to
  `/machine-attention/`.
- **The dossier's link carries the page's own name** (2026-11-02, wording private): the label For
  curators & press seemed too lofty, so both footers, the page's kicker and its title say Dossier.
  The page itself is unchanged; the lab's picks keep their place on it.

### Addendum 2026-12-11: the front page shows every project

- **The front page is a wall of the projects** (Frank's decision of 2026-12-11, wording private):
  Pain Point, *how AI can support artistic research*, MR. MORE, data-snack.com and datavism.org,
  each as a screen in its medium's own format; a size is a format, never a rank. The research
  house is one of the projects: the edition of 2026-10-11 moved whole and unchanged to
  `/research`. Words in `src/config/wall.ts`, every derivation in `src/lib/wall/wall.ts`.
- **The headline is `WALL.headline`, Frank's own sentence**, released by him for the page: the
  page's only h1, no name above it, nothing listed after it. The page never frames the projects as
  made with AI; he works with data and AI and uses both to build them (wording private; guarded in
  `src/lib/wall/wall.test.ts`). The name stays in the page title, the top bar and the Person data.
- **The menu** is Projects · About · Contact. The Projects sheet lists the five projects and, under
  *Inside the research*, the parts of the research house (`NAMING.nav`). `/work` 301s to the front
  page and `/work/atlas` to `/atlas`; the project pages stay at `/work/<slug>`, in the wall's dark
  room.
- **`/about` and `/de/` follow the wall** (2026-12-12, Frank's ask, wording private): the lede
  carries `WALL.headline`, *The projects* comes first and leads to every project in the wall's
  order, and the question is the research house's (*The question the research asks*), no longer
  one that runs through every project. *The role I hold* keeps its heading and words, because the
  dossier reads them. `ABOUT_REVISED` in `src/data/about.ts` dates the texts for the page's foot
  and the ProfilePage's `dateModified`; `about.test.ts` holds the order, the headline and the date.

### Addendum 2026-12-27: **Research**, the way back into the house

- The name in the top bar leads to the front page. On every page inside the research house a second link stands beside
  it, **Research**, and leads to `/research` (Frank's ask of 2026-12-27, wording private). One label for one place: the
  strips on the practices' own pages use the same word (`NAMING.nav.research`), and which pages are inside is one
  function (`src/lib/nav/research.ts`: all of them, except the few it names).

## Schwarze Liste (zurückgezogen — nie als aktuell verwenden)

| Phrase | Status |
|---|---|
| „Die Akte der Gegenwart" | Sammel-Titel zurückgezogen (12.07.) |
| „Error as Method" / „Irrtum als Methode" als Leitrahmung | nur historisch (Nightly-Phase, Alt-Werke) |
| „rarely" / „rare moments" für Begegnungen | falsch seit joint-first-Richtung (24.07.) |
| „artistic research" für Meridian/Field | falsch — empirischer Pol |
| „Data & AI Engineer" | verworfen 24.07. |
| „data artist" / „Datenkünstler" | nie |
| „the whole lab" / `/lab` | Route und Begriff ersetzt durch `/holdings` (Sammelseite) |
| „Holdings" / „Bestände" als Seitenname | zurückgenommen 31.07. — die Fläche heißt wieder **Experiments**; die Route `/holdings` bleibt |
| „Practices" als oberster Nav-Punkt | ersetzt 31.07. durch `Research Ecology ▾` — die Ökologie ist ein Projekt, nicht die Site |
| „Dataset Hub" als Site-Fläche | „hub" ist die Startseite; die Fläche heißt **Dataset Register** (26.07.) |
| „locally constituted" / „wherever the apparatus permits" | entnebelt 24.07. (Hero-Untertitel) |
| „cinematic" (datavism) | gestrichen 16.07. |
| Zahlen in Beschreibungstexten (z. B. „214 works") | veralten nächtlich — Zahlen nur aus Daten rendern |

## Der Name (Frank, 24.07. spät)

Der Name **Frank Bültge** erscheint NUR: im Masthead (TopBar/Footer), auf `/about`, im
Impressum/Datenschutz, in `<title>`-Tags und JSON-LD (unsichtbar, trägt die Namenssuche),
in der einen Dirigenten-Zeile auf der Startseite (`conductorLine`) und als echte Byline
unter selbst verfassten Essays (AuthorshipNote/AuthorByline). **Nirgends sonst** — keine
„practice by Frank Bültge"-, „Machinery composed and steered by Frank Bültge"-,
„Frank Bültge decides"-Prosa auf Unterseiten; dort sprechen Rollen: „the responsible
human", „the architect & conductor", „the human decides".

*Addendum 2026-10-17:* the press bio on `/dossier` is a place like `/about`: the name stands there
once in prose, in the third person, and the rest of the page speaks in roles.

*Addendum 2026-12-12:* `/de/` is `/about` in German (Frank's go, wording private), the one page the
site keeps in two languages; the name stands there as on `/about`. Its text is the German half of
`src/data/about.ts` and follows the English half section by section (`about.test.ts`); whoever
changes one half changes the other in the same commit. The rest of the site stays English.

## Prinzipien

- **Stets aktuell (Frank, 25.07., verbindlich):** Die Site erzählt immer den neuesten
  Stand der Entwicklung — Engine-Realität und Site-Darstellung dürfen nicht
  auseinanderlaufen. Jede Session prüft aktiv auf Drift; Überholtes wird datiert und
  sichtbar archiviert (Muster: /atelier „archive — the closed phases"), nie stillschweigend
  als aktuell stehen gelassen.
- **Auskunft statt Poesie** an Eingängen: jede Seite beantwortet zuerst „was ist das hier?",
  dann kommt das Artefakt (Streifen, Bühne, Partitur, Karte).
- Tür-/Link-Labels nennen ihr **Ziel** („projects — 2 in progress", nicht „now" oder
  „what's happening").
- „apparatus" ist Haus-Vokabular, wird aber an jeder Verwendung erklärt
  („how the machine runs").
- Die KI-Technologie bleibt unbenannt (No-Vendor-Regel der Verfassungen); Persona-Namen
  (Assay, Meridian, Ensemble) sind die eigenen der Kollektive.
- Lizenz-Zeile: **„code Apache 2.0 · works CC BY 4.0 · data CC0 · Git is the archive"**
  (Frank, 26.07. — löst die lab-weite Nichtkommerzialität vom 12.07. ab). Begründung:
  Die NC-Klausel blockierte genau die Weiterverwendung, die Reichweite schafft — wenn ein
  Werk viral geht, sind es kommerzielle Multiplikatoren, die es verbreiten. Der
  KI-Vorbehalt hängt seit 26.07. nicht mehr an der Lizenz, sondern an der Crawler-Politik
  (`public/robots.txt`, `docs/design/2026-07-26-crawler-politik.md`).
  **Ausnahme:** Saat-Einreichungen (`/seed`) bleiben CC BY-NC-SA 4.0 — das war
  Einreichenden zugesagt und ist nicht rückwirkend änderbar.
  Entscheidungsgrundlage: `docs/design/2026-07-26-lizenz-entscheidungsvorlage.md`.
