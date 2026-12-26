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
- **Objektauswahl:** nur die Frage und ein leeres Textfeld, ohne Beispiele und Vorschläge. Tippfehler wie
  „Tasttaturr“ oder „Rubix Cube“ werden erkannt.
- **Einstellungen:** auch im Spiel über das Zahnrad erreichbar, dort mit Speichern und Zurück zur Lobby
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
- **Danach dazugekommen:** der Zauberwürfel als zweites Objekt
- **Gehört ausdrücklich nicht dazu:** weitere Objekte, die Grafikstile Retro und 3D

### Tastatur

- Beginnt als eintastige Scherz-Tastatur: ein Gehäuse mit der Taste E und einem Kabel mit Stecker.
- Wächst als ein zusammenhängendes Stück. Neue Tasten sitzen dort, wo sie auf einer echten deutschen
  Tastatur liegen: neben E das R, daneben T, darüber 4 und 5.
- Das Kabel liegt am Anfang lose da. Der Spieler zieht den Stecker einmal in den Anschluss, erst dann
  bringen die Tasten Geld.
- Ein Klick bringt am Anfang 1 Geld, das erste Upgrade kostet 4. Jede Taste hat ihre eigene Abklingzeit,
  anfangs 5 Sekunden.
- Der Skilltree hat 42 Upgrades: „Mehr Geld“ und sieben Zweige (Tasten, Verbindung, Gehäuse, Schalter,
  Tempo, Licht, Technik). Zweige lassen sich parallel ausbauen, manche Upgrades brauchen mehrere andere.
- Viele Upgrades verändern Aussehen, Animation oder Spielmechanik. Mit „Kabellose Tastatur“
  verschwindet das Kabel.
- Bis zum letzten Upgrade soll es ungefähr zwei Stunden dauern. Ein Test spielt das nach.
- Liste, Preise und Voraussetzungen: `src/data/keyboard.ts`, Tasten: `src/data/keyboardLayout.ts`

### Zauberwürfel

- Vorgabe: im selben Pixelstil wie die Tastatur. Beginnt als alter, schäbiger Würfel, den man mit einer
  Animation dreht, und wird bis zu einem riesigen Würfel mit 100 × 100 Feldern je Seite ausgebaut, der sich
  von selbst dreht und sich lösen lässt.
- Drehen: eine Ebene mit Finger oder Maus greifen und in die gewünschte Richtung wischen. Bloßes Antippen
  dreht irgendwo zufällig. Jede Drehung bringt Geld, danach klemmt der Würfel kurz.
- Die Mechanik ist echt. Wer alle Seiten einfarbig bekommt, erhält eine Prämie, danach wird neu gemischt.
- Der Würfel hat eigenes Geld, einen eigenen Skilltree und eigene Errungenschaften.
- Im Spiel heißt er „Zauberwürfel“, weil „Rubik's Cube“ eine geschützte Marke ist. Eintippen kann man beides.
- Preise und Upgrades: `src/data/cube.ts`

### Vorschläge von Claude, noch nicht bestätigt

- Der ganze Inhalt des Würfel-Skilltrees: 32 Upgrades in sechs Zweigen (Größe, Mechanik, Oberfläche, Lösen,
  Automatik, Effekte), rund 70 Minuten bis zum letzten Upgrade, dazu fünf Errungenschaften
- „100-seitig“ ist als 100 × 100 Felder auf jeder der sechs Seiten gelesen, nicht als Körper mit 100 Seiten.
- Preise, Stufen und Geld pro Klick (`src/data/keyboard.ts`)
- Wirkungen, die die Vorgabe offen ließ: Multitouch drückt eine Nachbartaste mit, Makro drei weitere,
  intelligente Tasten bringen nach 10 Sekunden Pause 50 % mehr, lernfähige bis zu 50 % mehr,
  Kombinationen das 15-Fache eines Klicks
- Die Automatik arbeitet nur, solange das Spiel offen ist.
- Die fünf Errungenschaften mit ihren Namen und Zielen
- Der Logo-Schriftzug
- Die Objektauswahl versteht auch „Keyboard“.

## Entscheidungen

| Datum | Entscheidung | Grund |
| --- | --- | --- |
| 2026-12-26 | Das Spiel wird erstmal eine Webseite auf GitHub Pages. | Vorgabe des Nutzers |
| 2026-12-26 | TypeScript mit Vite und Vitest | Fehler fallen schon vor dem Start auf |
| 2026-12-26 | Erste Testversion mit der Tastatur, nur im Pixelstil | Vorgabe des Nutzers |
| 2026-12-26 | Gestaltung nach dem UI-Konzept, Auswahl des Grafikstils, Testschalter für Geld | Vorgabe des Nutzers |
| 2026-12-26 | Tastatur als ein Stück mit Kabel, Skilltree mit rund 42 Upgrades, alter Spielstand beginnt neu | Vorgabe des Nutzers |
| 2026-12-26 | Start mit 1 Geld pro Klick, Kabel muss einmal eingesteckt werden | Vorgabe des Nutzers |
| 2026-12-26 | Die ersten 15 Upgrades der Tastatur sind günstiger | Der Anfang dauerte dem Nutzer zu lang |
| 2026-12-26 | Einstellungen lassen sich im Spiel öffnen, dort speichern und zur Lobby (Hauptmenü) zurück | Vorgabe des Nutzers |
| 2026-12-26 | Zauberwürfel als zweites Objekt im Pixelstil, Tippfehler bei Objektnamen werden erkannt | Vorgabe des Nutzers |
| 2026-12-26 | Würfel: Wischen dreht in Wischrichtung, Antippen dreht zufällig | Vorgabe des Nutzers |

## Ideenliste

Ideen für später. Nichts davon wird ohne Zusage umgesetzt.

- Tasten auch mit der eigenen, echten Tastatur drücken (Vorschlag von Claude)
- Aus dem UI-Konzept, noch nicht gebaut: Ton mit Lautstärke, Level mit „Level Up“, Drehen im 3D-Stil
