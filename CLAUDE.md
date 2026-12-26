# Evolve Everything: Projektregeln

Diese Datei gilt für jede Claude-Sitzung in diesem Repository. Was das Spiel ist, steht in
[docs/spielkonzept.md](docs/spielkonzept.md). Lies das Konzept, bevor du am Spiel arbeitest.

## Stand

Das Projektgerüst steht, die Webseite zeigt nur einen Platzhalter. Die Spielidee ist noch offen.
Baue keine Spielinhalte, solange im Konzept unter „Spielidee“ noch „offen“ steht.

## Wer entscheidet was

- Der Nutzer entscheidet über Spielidee, Regeln des Spiels, Stil, Plattform und alles, was Geld kostet.
- Claude entscheidet über die Umsetzung: Aufbau des Codes, Benennung, Tests.
- Erfinde keine Spielinhalte, die das Konzept nicht hergibt. Schlag sie vor, oder baue sie als
  klar benannten Platzhalter und sag das dazu.
- Widersprechen sich Konzept und Code, frag nach, welches von beiden gilt.
- Trifft der Nutzer eine Entscheidung zum Spiel, trag sie im selben Pull Request ins Konzept ein.

## Arbeitsweise

- Arbeite in kleinen Schritten. Nach jedem Schritt lässt sich das Spiel starten und spielen.
- Baue zuerst den Spielkern in einfachster Form. Grafik, Ton und Menüs kommen erst dazu,
  wenn der Kern Spaß macht.
- Setze nur um, was verlangt ist. Weitere Ideen gehören in die Ideenliste im Konzept.
- Ein Pull Request enthält ein Thema. Die Beschreibung sagt, was sich beim Spielen ändert und
  wie der Nutzer es ausprobiert.

## Technik

- Das Spiel ist eine statische Webseite auf GitHub Pages, ohne eigenen Server.
- TypeScript, gebaut mit Vite, getestet mit Vitest.
- Spiellogik liegt in `src/logic/` und greift nicht auf Browser-Funktionen zu.
  Tests liegen als `*.test.ts` neben der Datei, die sie prüfen.
- Die Seite liegt unter einem Unterpfad (`/evolve-everything/`). Binde Dateien deshalb über
  `import` ein, nicht über Pfade, die mit `/` beginnen.
- Jeder Merge in `main` geht sofort online (`.github/workflows/pages.yml`).

## Öffentliches Repository

Repository und Webseite sind für alle sichtbar, auch der gesamte Git-Verlauf.

- Checke niemals Secrets ein: Passwörter, API-Schlüssel, Tokens, private Schlüssel, `.env`-Dateien.
- Checke niemals persönliche Daten ein: echte Namen, E-Mail-Adressen, Anschriften, Telefonnummern,
  private Fotos, Pfade mit Benutzernamen. Das gilt auch für Tests, Beispieldaten, Screenshots,
  Commit-Nachrichten und Pull Requests.
- Was im Code der Webseite steht, kann jeder lesen. Braucht eine Funktion einen geheimen Schlüssel,
  bau sie nicht ein, sondern sprich mit dem Nutzer über einen anderen Weg.
- Sieh dir vor jedem Commit `git diff --staged` daraufhin an.
- Ist doch etwas hineingeraten, sag es dem Nutzer sofort. Löschen reicht nicht, weil es im Verlauf
  bleibt. Ein Secret muss gesperrt und ersetzt werden.

## Code

- Bezeichner im Code sind englisch. Texte für Spieler, Dokumente und Pull Requests sind deutsch.
- Trenne Spiellogik von Darstellung und Eingabe, damit die Logik ohne Bildschirm testbar ist.
- Balancing-Werte (Kosten, Geschwindigkeiten, Wahrscheinlichkeiten) stehen in Datendateien,
  nicht verstreut in der Logik.
- Bewegung und Zeit hängen an der vergangenen Zeit, nicht an der Bildrate.
- Zufall in der Spiellogik läuft über `createRandom` aus `src/logic/random.ts`, nie über `Math.random`.
- Spielstände tragen eine Versionsnummer. Eine Änderung am Format darf alte Stände nicht zerstören.
- Neue Abhängigkeiten nur, wenn sie deutlich Arbeit sparen. Begründe sie im Pull Request.

## Grafik, Ton und andere Inhalte

- Verwende nur Material, dessen Lizenz die Nutzung im Spiel erlaubt, auch kommerziell.
- Trag Quelle, Urheber und Lizenz jeder fremden Datei in `docs/lizenzen.md` ein.
- Übernimm keine Figuren, Namen oder Grafiken aus bestehenden Spielen.

## Fertig heißt

1. Das Spiel startet ohne Fehler.
2. Du hast die Änderung im laufenden Spiel ausprobiert, nicht nur im Code gelesen.
3. Neue Spiellogik hat Tests, und alle Tests laufen durch.
4. Konzept und diese Datei stimmen noch.

Konntest du einen Punkt nicht prüfen, schreib das ausdrücklich dazu.

## Befehle

- `npm ci`: Abhängigkeiten installieren
- `npm run dev`: Spiel lokal starten
- `npm test`: Tests ausführen
- `npm run check`: Typen prüfen
- `npm run build`: Typen prüfen und fertige Webseite nach `dist/` bauen
- `npm run preview`: gebaute Webseite lokal ansehen
