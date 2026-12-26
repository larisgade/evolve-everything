# Evolve Everything: Projektregeln

Diese Datei gilt für jede Claude-Sitzung in diesem Repository. Was das Spiel ist, steht in
[docs/spielkonzept.md](docs/spielkonzept.md). Lies das Konzept, bevor du am Spiel arbeitest.

## Stand

Es gibt noch keinen Spielcode. Spielidee und Technik sind noch nicht entschieden.
Lege kein Projektgerüst an, solange im Konzept unter „Technik“ noch „offen“ steht.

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

## Code

- Bezeichner im Code sind englisch. Texte für Spieler, Dokumente und Pull Requests sind deutsch.
- Trenne Spiellogik von Darstellung und Eingabe, damit die Logik ohne Bildschirm testbar ist.
- Balancing-Werte (Kosten, Geschwindigkeiten, Wahrscheinlichkeiten) stehen in Datendateien,
  nicht verstreut in der Logik.
- Bewegung und Zeit hängen an der vergangenen Zeit, nicht an der Bildrate.
- Zufall in der Spiellogik läuft über einen Generator mit setzbarem Startwert.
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

Noch keine. Trag hier Start, Test und Build ein, sobald das Projektgerüst steht.
