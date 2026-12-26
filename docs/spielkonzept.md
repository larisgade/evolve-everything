# Spielkonzept

Hier steht, was das Spiel ist. Entscheidungen trifft der Nutzer. „Offen“ heißt: noch nicht
entschieden, also nicht als gegeben behandeln.

## Spielidee

- **In einem Satz:** Der Spieler wählt ein Objekt, verdient mit ihm Spielgeld und entwickelt es über
  einen Skilltree weiter.
- **Genre:** noch nicht ausdrücklich festgelegt
- **Was der Spieler immer wieder tut (Spielkern):** Objekt anklicken, Geld verdienen, Abklingzeit
  abwarten, Upgrades kaufen
- **Ziel und Ende:** offen
- **Vorbilder, und was daran gefällt:** offen

Jedes Objekt bekommt später eigene Fähigkeiten und Spielmechaniken. Eine Tastatur funktioniert
anders als ein Rubik's Cube. Das System soll erweiterbar bleiben, ohne schon jetzt ein kompliziertes
universelles System zu sein.

## Rahmen

- **Plattform:** Webseite, erstmal auf GitHub Pages
- **Grafikstile:** langfristig drei: Retro (hochwertige 2D-Grafik), Pixel (eigenständige Pixelgrafik)
  und 3D (frei drehbare Modelle). Zuerst wird nur Pixel entwickelt.
- **Gestaltung:** richtet sich nach dem UI-Konzept des Nutzers: weiß und lavendel, dunkle und blaue
  Knöpfe, runde Ecken, schräges Logo, dezente Streifen, Sterne und Pixel in den Ecken. Die Tasten sind
  dunkle Pixelkappen mit weißer Schrift. Eigene Zeichnungen, keine übernommenen Grafiken.
- **Hauptmenü:** Start, Errungenschaften, Statistiken, Einstellungen, Verlassen (mit Rückfrage), dazu
  die Sprachwahl. Weißer Hintergrund als Standard, keine großen Objekte.
- **Ablauf nach „Start“:** Objekt eingeben, Grafikstil wählen, spielen
- **Objektauswahl:** nur die Frage und ein leeres Textfeld, ohne Beispiele und Vorschläge
- **Einzelspieler oder Mehrspieler:** offen
- **Sprachen im Spiel:** Deutsch und Englisch
- **Datenschutz:** Spielstand und Einstellungen bleiben im Browser, keine Datenerhebung
- **Veröffentlichung und Bezahlmodell:** offen

## Technik

- **Programmiersprache und Werkzeuge:** TypeScript, Vite, Vitest
- **Veröffentlichung:** automatisch über GitHub Actions auf GitHub Pages
- **Spielbibliothek (zum Beispiel Phaser):** keine, die erste Version kommt ohne aus

## Erste spielbare Version

Ein Prototyp zum Testen, keine fertige Veröffentlichung.

- **Gehört dazu:** Hauptmenü, Objektauswahl, Auswahl des Grafikstils, die Tastatur im
  Pixelstil von oben, Geld, Skilltree, einfache Errungenschaften, Deutsch und Englisch, heller und
  dunkler Modus, lokales Speichern
- **Testschalter „Unendlich Geld“:** in den Einstellungen, macht alle Upgrades kostenlos. Muss vor einer
  echten Veröffentlichung wieder raus.
- **Gehört ausdrücklich nicht dazu:** andere Objekte, die Grafikstile Retro und 3D

### Tastatur

- Beginnt mit genau einer Taste. Ein Klick bringt Geld, danach ist sie 5 Sekunden gesperrt.
- Upgrade „Mehr Geld“: Jeder Klick bringt mehr.
- Upgrade „Zweite Taste“: eine weitere Taste mit eigener Abklingzeit.
- „Weitere Fähigkeiten“ ist ein Platzhalter im Skilltree und noch nicht kaufbar.

### Vorschläge von Claude, noch nicht bestätigt

- Preise, Stufen und Geld pro Klick (`src/data/keyboard.ts`)
- Die fünf Errungenschaften mit ihren Namen und Zielen
- Beschriftung der Tasten mit E und V, der Logo-Schriftzug
- Die Objektauswahl versteht auch „Keyboard“.

## Entscheidungen

| Datum | Entscheidung | Grund |
| --- | --- | --- |
| 2026-12-26 | Das Spiel wird erstmal eine Webseite auf GitHub Pages. | Vorgabe des Nutzers |
| 2026-12-26 | TypeScript mit Vite und Vitest | Fehler fallen schon vor dem Start auf |
| 2026-12-26 | Erste Testversion mit der Tastatur, nur im Pixelstil | Vorgabe des Nutzers |
| 2026-12-26 | Gestaltung nach dem UI-Konzept, Auswahl des Grafikstils, Testschalter für Geld | Vorgabe des Nutzers |

## Ideenliste

Ideen für später. Nichts davon wird ohne Zusage umgesetzt.

- Spielstand in den Einstellungen zurücksetzen (Vorschlag von Claude)
- Aus dem UI-Konzept, noch nicht gebaut: Ton mit Lautstärke, Level mit „Level Up“, Drehen im 3D-Stil
