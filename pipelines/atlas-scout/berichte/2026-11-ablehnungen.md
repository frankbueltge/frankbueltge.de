# Ablehnungsverzeichnis — November 2026

Der auffälligste Befund des Monats ist ein Gegensatz zwischen zwei Quellen, die beide von Tavily abhängen und beide an derselben Stelle ausfallen, während zwei andere, seit Monaten dokumentierte Fehler gegensätzlich auseinanderlaufen. Ab dem 22.11. antwortet die S+T+ARTS-Abfrage (`starts`) auf jeden der folgenden neun Tage mit „HTTP 432" von `api.tavily.com/extract`, ab dem 23.11. ebenso die Prix-Ars-Electronica-Abfrage (`prix`), acht Tage in Folge — beide Male korrekt als `ausfaelle` vermerkt, nicht stillschweigend übersprungen. Zugleich wirkt die am 2026-11-04 umgesetzte Empfehlung aus den Vorberichten (die S+T+ARTS-Jahrgangsrotation über das ganze Archiv statt nur 2024–2026 laufen zu lassen) sofort: Die neu einbezogenen Jahrgänge 2016–2023 liefern Annahmequoten von 42 bis 68 Prozent, während 2024 und 2025 bei exakt 0 Prozent bleiben und der aktuelle Jahrgang 2026 bei 3,3 Prozent verharrt — in der Summe wuchs der Werke-Atlas im November um 217 Einträge (523 auf 740), nachdem er laut dem Workflow-Kommentar selbst „Wochen" bei 523 festgehangen hatte. Der Urteilsschritt, der im Oktober 15-mal lief und keinen einzigen der 15 Versuche einlöste, löste im November in 20 Läufen alle 217 gewachsenen Einträge ein — exakt die Zahl, um die der Werke-Atlas zunahm — und stieß dabei auf keinen einzigen Fall von `keine-feldzuordnung` mehr. Der immer gleiche Problemfall der letzten drei Berichte, „Creative Intelligence: Reimagining Supercomputing through Artistic Research", wurde dabei aber nicht gelöst, sondern schlicht nicht mehr versucht: Er wird weiterhin täglich mit Punktzahl 1,0 vorgeschlagen (zuletzt am 20.11., danach fiel der Jahrgang 2026 aus der Rotation bzw. die Quelle ganz aus) und erscheint in keinem der 20 November-Urteilsschritt-Läufe mehr. ArtBase schließlich bleibt, wie im Oktober beschrieben, den ganzen Monat über bei `kandidaten: []`, `verworfen: []`, `ausfaelle: []` — der stille Fehlerfang in `artbase.py::ernte()` (jetzt unter `src/atlas_scout/sources/artbase.py`) ist unverändert im Code, die im Oktober empfohlene Reparatur ist nicht erfolgt.

Im November wurden 4.334 Kandidaten vorgeschlagen bzw. feldzugeordnet (3.443 Theorie-, 891 Werke-Atlas) und 6.932 verworfen (4.786 Theorie-, 2.146 Werke-Atlas) — an 30 von 30 Tagen lief der nächtliche Scout, dazu 20 Urteilsschritt-Läufe. 21 Ausfälle sind vermerkt: vier im Theorie-Zweig (HTTP 429 auf vier verschiedene Saatgut-Anfragen am 3., 5., 12. und 21.11.) und 17 im Werke-Zweig (die oben beschriebene Tavily-Störung).

## Grund × Quelle

| Quelle | unter-schwelle | bereits-im-atlas | identifier-nicht-aufloesbar | Summe |
|---|---:|---:|---:|---:|
| openalex (Theorie) | 2.651 | 482 | 1.653 | 4.786 |
| starts (Werke) | 0 | 1.470 | 0 | 1.470 |
| prix (Werke) | 0 | 676 | 0 | 676 |
| **Summe** | **2.651** | **2.628** | **1.653** | **6.932** |

Der Erschöpfungsgrad von OpenAlex setzt die seit Juli glatte Linie fort: Juli 2,0 %, August 4,9 %, September 7,4 %, Oktober 9,3 %, jetzt November 10,1 % (482 von 4.786) `bereits-im-atlas` — jeden Monat ein knapper Anstieg, nie ein Sprung. starts und prix bleiben beide bei exakt 100 % `bereits-im-atlas`; da sie nur drei Gründe überhaupt kennen (ihre Bewertung aus kuratierten Sammlungen fällt praktisch nie unter die Schwelle, und ihre URLs lösen sich praktisch immer auf), heißt „kein Fund angenommen" bei ihnen stets „Dublette", nie „schlecht" oder „kaputt". Der Gesamtanteil `bereits-im-atlas` liegt bei 37,9 % (2.628 von 6.932), höher als im Oktober (26,3 %) — nicht, weil eine Quelle erschöpfter wäre, sondern weil prix als zweite, durchgehend aktive Quelle seit November hinzukommt und mit ihren eigenen 676 Dubletten die Summe anhebt.

## Grund × Feld (thematischer Sweep, Felder 8–13)

849 der 6.932 Ablehnungen (12,2 %) lassen sich einem der sechs neuen Felder zuordnen — weniger noch als im Oktober (15,2 %), weiterhin fallend (Juli 38 %, August 37,5 %, September 31,9 %). Der Grund ist derselbe wie im Oktober, nur deutlicher: ArtBase war die einzige Quelle, die dem Werke-Atlas je eine Feldkennung mitgab, und liefert seit September nichts mehr. Die Tabelle besteht damit ausschließlich aus dem thematischen Sweep des Theorie-Atlas.

| Feld | n verworfen | unter-schwelle | identifier-nicht-aufloesbar | bereits-im-atlas |
|---|---:|---:|---:|---:|
| 10 — Fehler & Rauschen | 250 | 151 | 60 | 39 |
| 8 — Wahrnehmung & Maßstab | 196 | 131 | 60 | 5 |
| 12 — Sprache & Generativität | 117 | 79 | 13 | 25 |
| 11 — Körper & Intimität | 111 | 84 | 23 | 4 |
| 9 — Zeit & Archiv | 88 | 54 | 34 | 0 |
| 13 — Material & Sinne | 87 | 70 | 17 | 0 |

Feld 10 führt wie im Oktober, Feld 13 bleibt am Ende der Liste; die Reihenfolge der sechs Felder hat sich damit über zwei Monate kaum verändert.

## Die Tavily-Störung: zwei Quellen, derselbe Fehler, derselbe Monatsabschnitt

Ab dem 22.11. meldet der Scout für `starts` neun Nächte in Folge (bis zum Monatsende) einen Ausfall mit dem Vermerk „HTTP 432", ab dem 23.11. für `prix` acht Nächte in Folge — beide Male korrekt als `ausfaelle` eingetragen, mit leeren `kandidaten`- und `verworfen`-Listen, nicht als unauffällig durchlaufender Nullertag. Vorher, vom 1. bis 21.11., lieferte `starts` an jedem Tag zwischen 1 und 59 Kandidaten und `prix` (seit dessen Start am 4.11.) zwischen 5 und 38; am 21.11. sinkt `starts` bereits auf 0 Kandidaten bei 59 Ablehnungen, bevor am 22.11. der Ausfall beginnt. HTTP 432 ist kein offizieller HTTP-Statuscode; er stammt aus der Antwort von `api.tavily.com/extract`, nicht von den Zielseiten selbst (`src/atlas_scout/sources/starts.py::_rendere`, von `prix.py` wiederverwendet) — ob es sich um eine Kontingent-, Abrechnungs- oder Dienstmeldung Tavilys handelt, lässt sich aus den committeten Daten nicht unterscheiden. In den letzten neun Tagen des Monats sind die beiden einzigen Quellen, die Gegenwartswerke überhaupt noch finden, damit vollständig stillgelegt.

## Der Archiv-Jahrgangswechsel: die seit August wiederholte Empfehlung wirkt

Seit 2026-11-04 fragt `starts` nicht mehr nur 2024–2026 ab, sondern rotiert über das gesamte S+T+ARTS-Archiv (neuester Jahrgang plus zwei ältere im Wechsel, laut Workflow-Kommentar). Die Annahmequote je Jahrgang im November:

| Jahrgang | akzeptiert | verworfen | Annahmequote |
|---|---:|---:|---:|
| starts:2016 | 79 | 37 | 68,1 % |
| starts:2018 | 72 | 44 | 62,1 % |
| starts:2019 | 68 | 44 | 60,7 % |
| starts:2020 | 46 | 44 | 51,1 % |
| starts:2021 | 44 | 43 | 50,6 % |
| starts:2022 | 45 | 45 | 50,0 % |
| starts:2017 | 57 | 59 | 49,1 % |
| starts:2023 | 35 | 49 | 41,7 % |
| starts:2026 | 20 | 580 | 3,3 % |
| starts:2024 | 0 | 120 | 0,0 % |
| starts:2025 | 0 | 146 | 0,0 % |

Die acht neu erschlossenen Jahrgänge 2016–2023 tragen allein 446 der 891 Werke-Kandidaten des Monats und liegen alle über 40 % Annahmequote — ein deutlicher Unterschied zu den beiden zuvor exklusiv abgefragten Jahrgängen 2024 und 2025, die jetzt bei exakt 0 % liegen (vollständig erschöpft, kein einziger neuer Fund in 120 bzw. 146 Versuchen), und zum laufenden Jahrgang 2026, der bei 3,3 % verharrt — nahezu identisch mit den 3,3 % aus dem Oktober-Bericht, also keine Verbesserung, sondern ein stabiles Muster: Der aktuelle Jahrgang wird mit jedem nächtlichen Lauf praktisch vollständig durchgekaut, ohne nennenswert neue Funde. Die Umstellung selbst hat sich gelohnt: Ohne sie wäre der Werke-Atlas im November, wie im Oktober, kaum gewachsen.

## Der Urteilsschritt arbeitet die Lücke ab — mit einer Ausnahme

Der Urteilsschritt (die separate claude.ai-Routine, die Feld und teils Urheber für dataphys-, starts- und prix-Funde nachträgt) lief im November 20-mal und löste dabei in Summe 217 Kandidaten ein — exakt der Zuwachs des Werke-Atlas im Monat — bei 288 weiteren, durchweg mit `bereits-im-atlas` verworfenen Fällen (keine einzige `keine-feldzuordnung` mehr, im Gegensatz zu mindestens elf dokumentierten Fehlversuchen zwischen August und Oktober). Der eine Titel, der in drei aufeinanderfolgenden Monatsberichten namentlich an genau dieser Stelle scheiterte — „Creative Intelligence: Reimagining Supercomputing through Artistic Research", Punktzahl 1,0, Herkunft `dataphys-liste` über `starts:2026` — taucht in keinem der 20 November-Urteilsschritt-Läufe auf, obwohl er laut den Scout-Dateien an mindestens 20 Tagen (1. bis 20.11.) erneut vorgeschlagen wurde. Der Fall ist damit nicht gelöst, sondern aus dem Blickfeld des Urteilsschritts gefallen — ob durch eine geänderte Auswahl der zu bearbeitenden Kandidaten oder aus einem anderen Grund, zeigen die Dateien nicht.

## ArtBase: die Stille aus dem Oktober-Bericht hält unverändert an

Alle 60 Läufe des Monats (zwei Felder pro Nacht, sechs Felder im Dreitagesrhythmus, wie im Oktober) liefern `kandidaten: []`, `verworfen: []` und `ausfaelle: []` — zweiter Monat in Folge ohne eine einzige Zeile Inhalt. Der Quellcode der Adapter-Datei (inzwischen unter `src/atlas_scout/sources/artbase.py` statt der im Oktober-Bericht benannten Pfadangabe, aber inhaltlich identisch) zeigt denselben stillen Fehlerfang wie im Oktober: `ernte()` fängt `QuellenAusfall` pro Suchbegriff mit `continue` ab, ohne ihn der `ausfaelle`-Liste des Laufs hinzuzufügen. Die im Oktober-Bericht empfohlene Änderung — den Fehler stattdessen zu vermerken — ist nicht umgesetzt; ob ArtBase selbst noch denselben Cloudflare-Block zeigt wie bei der externen Stichprobe vom 1.11., kann dieser Bericht aus den committeten Daten weiterhin nicht sagen.

## Das Doppelgänger-Phänomen, vierten Monat in Folge

„Plain Text: The Poetics of Computation" taucht auch im November innerhalb desselben Laufs sowohl als Kandidat als auch als Ablehnung auf, und zwar dreimal (6., 18., 24.11.), mit nahezu identischen Punktzahlen wie in den drei Vorberichten: als Kandidat 0,4779 (6. und 18.11.) bzw. 0,4804 (24.11.), als Ablehnung stets 0,161 — beide Male über `thema-12-sprache-generativitat`. Am 30.11. erscheint der Titel ein letztes Mal, jetzt als `bereits-im-atlas` („DOI bereits im Atlas"): Er wurde demnach irgendwann im November tatsächlich in den Theorie-Atlas aufgenommen, ohne dass der zugrunde liegende Erfassungsfehler verschwunden wäre. Die Wiederholung über vier Monate mit stabilen, aber nicht identischen Punktzahlen bleibt der klarste Beleg für einen reproduzierbaren Fehler im Erntepfad, nicht für einen Zufall — und zeigt jetzt zusätzlich, dass der Fehler die Aufnahme am Ende nicht verhindert, sondern nur begleitet.

## Beharrlich mehrfach abgewiesen — ein anderes Bild als in den Vorberichten

Von 3.287 im November einzigartigen verworfenen Titeln tauchen 1.362 an mehr als einem Kalendertag auf, davon 957 nicht ausschließlich mit dem Grund `bereits-im-atlas`. Die vier fachfremden Titel, die die Spitze dieser Tabelle in jedem Bericht von Juli bis Oktober anführten („Susquehanna Chorale …", „FEATURES AND DIFFERENCES …", „Kindertransport …", „A GEOMETRIC MEAN IN THE FURUTA INEQUALITY"), erscheinen im November kein einziges Mal mehr — ebenso wenig die beiden im Oktober neu hinzugekommenen russisch- und ukrainischsprachigen Wiederholer. Das ist keine Reparatur: Die deterministische Saatgut-Rotation (`_saatgut()` in `run.py`, Fenster über Tag-im-Jahr × Anzahl) ist seit vier Monaten um einen gewachsenen Theorie-Atlas gewandert und hat die schwachen Saatgut-Einträge, von denen diese Titel ausgingen, für diesen Monat einfach verlassen; sie dürften bei einer künftigen Umrundung zurückkehren.

| Titel | n Tage | Grund | Herkunft (ausgehend_von, Auswahl) |
|---|---:|---|---|
| Introduction | 9 | unter-schwelle (9), identifier-nicht-aufloesbar (3) | 11 verschiedene Saatgut-Einträge |
| Large language models are homogeneously creative | 6 | identifier-nicht-aufloesbar | 5 verschiedene Saatgut-Einträge |
| Generative AI Makes Creative Output More Homogeneous | 5 | identifier-nicht-aufloesbar | 3 verschiedene Saatgut-Einträge |
| I.2.0 Artificial Intelligence: General — Examining How We Perceive Creativity | 5 | unter-schwelle | 4 verschiedene Saatgut-Einträge |
| Data, Site, Materials: Robotics and Digital Fabrication Within Installation Art | 5 | unter-schwelle | thema-13-material-sinne (ein Pfad) |

„Introduction" an der Spitze ist mit größter Wahrscheinlichkeit kein einzelnes beharrliches Werk, sondern derselbe generische Buchkapitel-Titel aus elf verschiedenen Quellwerken — ein Artefakt der Zählung nach Titeltext, nicht ein Befund über ein bestimmtes Paper (siehe „Was dieser Bericht nicht sagen kann"). Die beiden Fälle von `identifier-nicht-aufloesbar` darunter setzen dagegen ein reales Muster aus den Vorberichten fort: Dieselben zwei Titel zur KI-generierten Homogenität der Kreativität scheitern seit mindestens September wiederholt an blockierenden Verlagsservern, erreicht über mehrere verschiedene Saatgut-Pfade statt über einen einzigen.

## unter-schwelle: wie knapp ist „knapp", und worum geht es dabei

Von 2.651 `unter-schwelle`-Ablehnungen (Schwelle 0,35) liegen 497 (18,7 %) unter 0,15, 1.320 (49,8 %) zwischen 0,15 und 0,30, und 826 (31,2 %) im knappen Band zwischen 0,30 und 0,35 — nahezu dieselbe Verteilung wie im Oktober. Direkt unterhalb der Schwelle (0,345–0,350) liegen 205 Ablehnungen. Von den 605 im knappen Band (0,30–0,35) einzigartigen Titeln behandeln 120 (19,8 %) explizit KI, Kreativität oder generative Verfahren — fast genau das Thema, für das der Theorie-Atlas als Reservoir gedacht ist. Einzelne Beispiele aus dem obersten Zentimeter der Schwelle: „Creativity in the age of generative AI" (0,350), „The Ethics of Creative AI" (0,340), „Artificial intelligence and creativity: the ethical debate" (0,343). Das stützt die seit August wiederholte Vermutung weiter, dass die Gewichtung aus `frei_zugaenglich` und `aktualitaet` (`score.py::gewichte()`) ausgerechnet die Titelgruppe, die den Atlas inhaltlich am meisten angeht, systematisch knapp unter die Schwelle drückt — jetzt mit einer Quote von rund einem Fünftel aller knappen Fälle, nicht mehr nur mit einzelnen benannten Beispielen wie in den Vorberichten.

## identifier-nicht-aufloesbar: unverändert HTTP 403, unverändert nur im Theorie-Atlas

Von 1.653 Fällen sind 1.358 (82,2 %) HTTP 403 — nahe an August (86,9 %), September (85,7 %) und Oktober (84,6 %) —, dazu 79 ConnectTimeout, 55 ConnectError, 51 HTTP 503, 27 HTTP 404, 21 HTTP 429, 19 ReadTimeout, 11 HTTP 405, 10 HTTP 500 und vereinzelte weitere Codes. Alle 1.653 Fälle stammen aus dem OpenAlex-Zweig; starts und prix lösen ihre URLs, soweit aus den Daten erkennbar, in diesem Monat ausnahmslos auf.

## Vorschläge

1. **Die Tavily-Störung (HTTP 432) klären, bevor November noch einmal passiert.** Zwei von drei aktiven Werke-Quellen lagen in den letzten neun bzw. acht Tagen des Monats vollständig lahm — korrekt vermerkt, aber ungeklärt, ob es sich um ein Kontingentlimit, eine Abrechnungssperre oder einen vorübergehenden Dienstfehler bei Tavily handelt. Ohne Klärung wiederholt sich der Ausfall möglicherweise im Dezember zur selben Kontingentgrenze.

2. **Den stillen Fehlerfang in `src/atlas_scout/sources/artbase.py::ernte()` endlich durch einen `ausfaelle`-Eintrag ersetzen.** Die im Oktober-Bericht benannte Stelle ist unverändert im Code, und ArtBase hat jetzt zwei volle Monate (60 plus 62 Läufe) nichts geliefert, ohne dass ein einziger dieser 122 Läufe das im Archiv sichtbar macht.

3. **Die starts:2026-Abfrage drosseln oder ihre Gewichtung prüfen.** Bei 3,3 % Annahmequote — unverändert gegenüber den 3,3 % im Oktober — verbrennt jede Nacht einen Tavily-Aufruf fast ausschließlich für erneute Dubletten desselben, bereits weitgehend erschlossenen Jahrgangs, während acht andere Jahrgänge zwischen 42 % und 68 % liegen.

4. **Nachprüfen, warum der Urteilsschritt „Creative Intelligence: Reimagining Supercomputing through Artistic Research" in keinem der 20 November-Läufe mehr aufgreift.** Der Kandidat erreicht weiterhin Punktzahl 1,0 und wurde an mindestens 20 Tagen erneut vorgeschlagen; ob er aus der an den Urteilsschritt übergebenen Auswahl versehentlich herausgefallen ist oder absichtlich zurückgestellt wurde, lässt sich aus den Kandidatendateien nicht erkennen, wäre aber mit einer einzelnen gezielten Prüfung günstiger zu klären als mit weiteren unbeobachteten Monaten.

5. **Die Gewichtung für knapp unterhalb der Schwelle liegende KI-/Kreativitäts-Titel überprüfen.** 120 von 605 einzigartigen Titeln im Band 0,30–0,35 (19,8 %) behandeln explizit das Kernthema des Theorie-Atlas; die seit August wiederholte Vermutung, dass `frei_zugaenglich` und `aktualitaet` diese Gruppe systematisch benachteiligen, lässt sich mit dieser Quote erstmals an einem nennenswerten Anteil statt an Einzelbeispielen festmachen.

## Was dieser Bericht nicht sagen kann

Der Titel „Introduction" an der Spitze der Wiederholer-Tabelle ist mit hoher Wahrscheinlichkeit kein einzelnes beharrliches Werk, sondern ein Sammelbegriff für mehrere verschiedene Buchkapitel oder Aufsätze, die zufällig denselben Titel tragen — die Zählung nach Titeltext kann das nicht von einem echten Wiederholer unterscheiden, weil abgelehnte Einträge keine DOI oder URL im Ablehnungssatz mitführen. Ob HTTP 432 von Tavily ein Kontingent-, Abrechnungs- oder Dienstfehler ist, zeigen die committeten Daten nicht; ebenso wenig, ob sich der Fehler bis zum Erscheinen dieses Berichts von selbst erledigt hat. Warum der Urteilsschritt „Creative Intelligence" nicht mehr aufgreift, während er 217 andere Kandidaten dieses Monat erfolgreich zuordnete, lässt sich aus den Scout-Dateien allein nicht klären, weil sie nur die Eingabe des Urteilsschritts zeigen, nicht seine Auswahllogik. Die thematischen Sweeps der sechs Felder überlappen zwischen ihren fünf Monatsläufen erheblich (zwischen 55 und 100 Prozent der Titel eines ersten Laufs tauchen in späteren Läufen desselben Feldes wieder auf), was nahelegt, dass ein Teil der fünf nächtlichen Wiederholungen je Feld wenig neue Fläche erschließt — wie groß dieser Anteil über das ganze Jahr ist, kann ein einzelner Monatsbericht nicht beziffern. Und wie in jedem Monat zuvor prüft die Identifier-Prüfung nur, dass ein Ziel antwortet, nicht dass Titel, Urheber und Jahr zueinander passen — über mögliche Fehlzuschreibungen unter den 4.334 im November vorgeschlagenen bzw. feldzugeordneten Kandidaten kann dieser Bericht nichts aussagen.
