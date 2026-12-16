# Zirkel-Timer

Einfacher Intervall-Timer für Zirkeltraining als Web-App für das iPhone.
Er läuft offline und wird wie eine normale App auf den Home-Bildschirm gelegt.

## Funktionen

- Übungszeit, Pausenzeit, Anzahl Übungen und Anzahl Runden einstellbar
- Rundenpause zwischen den Runden (bei „aus“ gilt die normale Pause)
- Vorbereitungszeit vor dem Start
- Nach der letzten Übung einer Runde folgt keine normale Pause
- Ton beim Wechsel: hoher Ton = Übung beginnt, tiefer Ton = Pause beginnt
- Countdown-Piepen in den letzten 3 Sekunden jedes Abschnitts
- Farben: Grün = Übung, Blau = Pause, Lila = Rundenpause, Orange = Vorbereitung
- Display bleibt während des Trainings an
- Pause, Weiter (Abschnitt überspringen) und Stopp
- Die zuletzt benutzten Einstellungen werden gespeichert
- Gedrückt halten auf + / − verstellt die Werte schnell

## Auf das iPhone bringen

### Einmalig: Web-Adresse einrichten (GitHub Pages)

Die App wird kostenlos über GitHub Pages bereitgestellt. Mit einem kostenlosen
GitHub-Konto geht das nur bei öffentlichen Repositorys. Der Code enthält keine
persönlichen Daten.

1. Öffne <https://github.com/vohar/zirkel-timer/settings> (am iPhone in Safari geht das auch).
2. Ganz unten unter **Danger Zone** auf **Change visibility** → **Make public** tippen und bestätigen.
3. Links im Menü **Pages** öffnen (am iPhone ggf. über das Menü oben).
4. Unter **Build and deployment** bei **Source** „Deploy from a branch“ wählen,
   Branch **main** und Ordner **/ (root)**, dann **Save**.
5. Nach ein bis zwei Minuten ist die App erreichbar unter
   **<https://vohar.github.io/zirkel-timer/>**

### Auf den Home-Bildschirm legen

1. Öffne <https://vohar.github.io/zirkel-timer/> in **Safari** (nicht in Chrome).
2. Tippe unten auf das **Teilen-Symbol** (Quadrat mit Pfeil nach oben).
3. Wähle **Zum Home-Bildschirm** (ggf. nach unten scrollen).
4. Unter „Als Web-App öffnen“ den Schalter anlassen und **Hinzufügen** tippen.
5. Ab jetzt startest du den Timer über das Symbol „Zirkel“ – wie eine normale App,
   ohne Adressleiste und auch ohne Internet.

## Tipps für das Training

- **Lautlos-Schalter**: Ist das iPhone auf lautlos gestellt, kann iOS die Töne
  stummschalten. Zum Training den Lautlos-Modus ausschalten und die Lautstärke aufdrehen.
- **Bildschirm anlassen**: Die App hält das Display an. Wird der Bildschirm trotzdem
  gesperrt, pausiert iOS die App; beim Entsperren läuft der Timer an der richtigen
  Stelle weiter, die Töne in der Zwischenzeit fehlen aber. Falls das Display dennoch
  ausgeht: *Einstellungen → Anzeige & Helligkeit → Automatische Sperre → Nie*
  (nach dem Training wieder zurückstellen).
- **Musik**: Die Töne werden über die laufende Musik gelegt. Je nach iOS-Version wird
  die Musik dabei kurz leiser.
- **Vibration**: Safari auf dem iPhone erlaubt Web-Apps keine Vibration, daher gibt es
  nur Töne und Farben.

## Updates

Neue Versionen kommen automatisch: Die App lädt beim Öffnen mit Internet die
neueste Version. Ohne Internet läuft die zuletzt geladene Version.

## Technik

Reines HTML/CSS/JavaScript ohne Abhängigkeiten. Töne werden mit der Web Audio API
erzeugt, die Offline-Fähigkeit stellt ein Service Worker (`sw.js`) bereit.
Lokal testen: `python3 -m http.server` im Ordner starten und `http://localhost:8000` öffnen.
