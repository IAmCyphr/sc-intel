# SC Intel

**A browser extension that puts everything you and your team can see in one panel.**

🇬🇧 [English](#english) · 🇪🇸 [Español](#español) · 🇩🇪 [Deutsch](#deutsch) · 🇮🇹 [Italiano](#italiano)

> **Unofficial.** SC Intel is a fan-made tool. It is not made, endorsed or supported by the publisher of the game it works with. See [Terms of the game](#terms-of-the-game-read-this) before you use it.

---

## English

### What it does

A panel on the left of the game, in seven sections:

| Section | What you get |
|---|---|
| **Map** | *Current map*: bases by owner, stock and rates, movement and attacks at a glance. *Maps*: every map you are part of, with **pins** that stay on top while you scroll. |
| **Bases** | Nearest bases with owner, type, flaks, sight/jammer/detector, building levels, production timers (to the second) and troops parked there. |
| **Troops** | *Progression* (game year and what unlocks next), *On map* (your, enemy and team groups with health, ammo, heading, repair marks) and *Inventory* (every troop you own, on every map, full groups vs leftovers, and a click to go there). |
| **Attacks** | Live fights as a score between the two sides, plus attacks you left behind on other maps. |
| **Changes** | Remembers every base position per map and tells you what appeared, vanished or was taken since your last visit, counted by type. |
| **Overlays** | Draws the **repair radius** of your cranes (and allies' from level 2) on the game map. |
| **Reserves** | Stock per visited map, with the maps holding 1M or more. |

Plus **Config → Locale**: English, Español, Deutsch, Italiano. Only the extension's own wording is translated; troop, player and alliance names stay as the game shows them.

### Install (2 minutes)

Works in Chromium browsers: **Opera, Chrome, Edge, Brave**.

1. Download **`sc-intel-1.0.0.zip`** from the [latest release](../../releases/latest).
2. Unzip it into a folder you will keep (for example `Documents/sc-intel`). The folder must contain `manifest.json`.
3. Open the extensions page: `opera://extensions` (Opera), `chrome://extensions` (Chrome), `edge://extensions` (Edge).
4. Turn on **Developer mode**.
5. Click **Load unpacked** and choose the unzipped folder.
6. Open the game in your browser, log in and **reload the page**. The panel appears on the left.

**Update:** download the new zip, unzip it over the same folder, then press the reload icon on the extension's card and reload the game.
**Language:** open the last menu item (gear), then *Locale*.

### Privacy

* It runs inside the game page and reads what your game already holds in memory.
* Everything it remembers (seen bases, troops per map, pins, settings) is stored **in your browser only** (`localStorage`).
* It makes **no network requests** and has no analytics. You can check: there is no `fetch`, `XMLHttpRequest` or WebSocket in `src/`.

### Terms of the game (read this)

The game's terms of use do not allow plug-ins that change the game, control it automatically, or replace control by the player; breaking them can get an account blocked. **You use SC Intel at your own risk.** What it does to the game:

* **Reads** the game's variables about once a second (and five times a second to notice changes). Bases hidden by fog are compared by position between visits; that data is already in the page, but decide for yourself whether that is acceptable to you.
* **Writes** one thing: the *Select* buttons put your **own** groups into the game's selection, as if you had clicked them. It sends no orders.
* **Navigates** on request: clicking a place jumps the camera, and clicking a map switches map, using the game's own functions.

It never moves troops, attacks, builds, collects or sends anything for you.

### Troubleshooting

* *Panel does not appear:* reload the game after loading the extension; check that the extension is enabled and that you are on the game's own page (the address it works on is listed in `manifest.json`).
* *A value shows `—` or `?` after a game update:* the game renames its internal variables on every release; SC Intel finds them again automatically, but a feature can fail until it is adjusted. [Open an issue](../../issues) with the game version and what you saw.

---

## Español

### Qué hace

Un panel a la izquierda del juego: **Mapa** (mapa actual y lista de mapas con **fijados** que se quedan arriba al desplazarte), **Bases** (propietario, tipo, antiaéreos, torres, edificios, temporizadores al segundo y tropas aparcadas), **Tropas** (progreso por años, tropas en el mapa con vida, munición y rumbo, e **inventario** de todas tus tropas en todos los mapas), **Ataques**, **Cambios** (bases nuevas, desaparecidas o tomadas desde tu última visita), **Capas** (radio de reparación de las grúas dibujado sobre el mapa) y **Reservas**. Idiomas: English, Español, Deutsch, Italiano. Los nombres de tropas, jugadores y alianzas no se traducen.

### Instalación (2 minutos)

Funciona en navegadores Chromium: **Opera, Chrome, Edge, Brave**.

1. Descarga **`sc-intel-1.0.0.zip`** de la [última versión (Releases)](../../releases/latest).
2. Descomprímelo en una carpeta que vayas a conservar (por ejemplo `Documentos/sc-intel`). Dentro debe estar `manifest.json`.
3. Abre la página de extensiones: `opera://extensions` (Opera), `chrome://extensions` (Chrome) o `edge://extensions` (Edge).
4. Activa el **Modo desarrollador**.
5. Pulsa **Cargar descomprimida** (*Load unpacked*) y elige la carpeta descomprimida.
6. Abre el juego en el navegador, inicia sesión y **recarga la página**. El panel aparece a la izquierda.

**Actualizar:** descarga el nuevo zip, descomprímelo sobre la misma carpeta, pulsa el icono de recargar de la extensión y recarga el juego.
**Idioma:** último elemento del menú (engranaje) → *Idioma*.

### Privacidad y condiciones

Todo se guarda **solo en tu navegador**; no hay peticiones de red ni analítica. Las condiciones del juego no permiten complementos que modifiquen el juego, lo controlen automáticamente o sustituyan el control del jugador, y el incumplimiento puede acarrear el bloqueo de la cuenta. **Úsalo bajo tu responsabilidad.** SC Intel *lee* variables del juego; los botones *Seleccionar* ponen **tus propios** grupos en la selección del juego (no envía órdenes); y al hacer clic en un lugar o un mapa se mueve la cámara o se cambia de mapa con las funciones del propio juego. Nunca mueve tropas, ataca ni construye por ti. Herramienta no oficial.

---

## Deutsch

### Was es kann

Ein Panel links im Spiel: **Karte** (aktuelle Karte und Kartenliste mit **angehefteten** Karten, die beim Scrollen oben bleiben), **Basen** (Besitzer, Typ, Flak, Türme, Gebäude, Timer auf die Sekunde und geparkte Truppen), **Truppen** (Fortschritt nach Jahren, Truppen auf der Karte mit Gesundheit, Munition und Richtung sowie ein **Inventar** aller deiner Truppen auf allen Karten), **Angriffe**, **Änderungen** (neue, verschwundene oder eroberte Basen seit deinem letzten Besuch), **Overlays** (Reparaturradius der Kräne auf der Spielkarte) und **Reserven**. Sprachen: English, Español, Deutsch, Italiano. Namen von Truppen, Spielern und Allianzen werden nicht übersetzt.

### Installation (2 Minuten)

Funktioniert in Chromium-Browsern: **Opera, Chrome, Edge, Brave**.

1. Lade **`sc-intel-1.0.0.zip`** aus dem [neuesten Release](../../releases/latest) herunter.
2. Entpacke es in einen Ordner, den du behältst (z. B. `Dokumente/sc-intel`). Darin muss `manifest.json` liegen.
3. Öffne die Erweiterungsseite: `opera://extensions` (Opera), `chrome://extensions` (Chrome) oder `edge://extensions` (Edge).
4. Aktiviere den **Entwicklermodus**.
5. Klicke auf **Entpackte Erweiterung laden** (*Load unpacked*) und wähle den entpackten Ordner.
6. Öffne das Spiel im Browser, melde dich an und **lade die Seite neu**. Das Panel erscheint links.

**Update:** neues Zip herunterladen, über denselben Ordner entpacken, das Neuladen-Symbol der Erweiterung drücken und das Spiel neu laden.
**Sprache:** letzter Menüpunkt (Zahnrad) → *Sprache*.

### Datenschutz und Spielregeln

Alles wird **nur in deinem Browser** gespeichert; es gibt keine Netzwerkanfragen und keine Analyse. Die Nutzungsbedingungen des Spiels verbieten Plug-ins, die das Spiel verändern, automatisch steuern oder die Steuerung durch den Spieler ersetzen; Verstöße können zur Sperrung des Kontos führen. **Nutzung auf eigenes Risiko.** SC Intel *liest* Spielvariablen; die *Auswählen*-Knöpfe setzen **deine eigenen** Gruppen in die Auswahl des Spiels (es sendet keine Befehle); ein Klick auf einen Ort oder eine Karte bewegt die Kamera bzw. wechselt die Karte mit den eigenen Funktionen des Spiels. Es bewegt nie Truppen, greift nicht an und baut nicht für dich. Inoffizielles Werkzeug.

---

## Italiano

### Cosa fa

Un pannello a sinistra nel gioco: **Mappa** (mappa attuale ed elenco delle mappe con quelle **fissate** che restano in alto mentre scorri), **Basi** (proprietario, tipo, contraerea, torri, edifici, timer al secondo e truppe parcheggiate), **Truppe** (progresso per anni, truppe sulla mappa con salute, munizioni e direzione, e un **inventario** di tutte le tue truppe su tutte le mappe), **Attacchi**, **Cambiamenti** (basi nuove, sparite o conquistate dall'ultima visita), **Overlay** (raggio di riparazione delle gru disegnato sulla mappa) e **Riserve**. Lingue: English, Español, Deutsch, Italiano. I nomi di truppe, giocatori e alleanze non vengono tradotti.

### Installazione (2 minuti)

Funziona nei browser Chromium: **Opera, Chrome, Edge, Brave**.

1. Scarica **`sc-intel-1.0.0.zip`** dall'[ultima release](../../releases/latest).
2. Decomprimilo in una cartella che conserverai (ad esempio `Documenti/sc-intel`). Dentro deve esserci `manifest.json`.
3. Apri la pagina delle estensioni: `opera://extensions` (Opera), `chrome://extensions` (Chrome) o `edge://extensions` (Edge).
4. Attiva la **Modalità sviluppatore**.
5. Premi **Carica estensione non pacchettizzata** (*Load unpacked*) e scegli la cartella decompressa.
6. Apri il gioco nel browser, accedi e **ricarica la pagina**. Il pannello compare a sinistra.

**Aggiornamento:** scarica il nuovo zip, decomprimilo sulla stessa cartella, premi l'icona di ricarica dell'estensione e ricarica il gioco.
**Lingua:** ultima voce del menu (ingranaggio) → *Lingua*.

### Privacy e regole del gioco

Tutto viene salvato **solo nel tuo browser**; nessuna richiesta di rete, nessuna analisi. Le condizioni d'uso del gioco non consentono plug-in che modifichino il gioco, lo controllino automaticamente o sostituiscano il controllo del giocatore; la violazione può portare al blocco dell'account. **Lo usi a tuo rischio.** SC Intel *legge* le variabili del gioco; i pulsanti *Seleziona* mettono **i tuoi** gruppi nella selezione del gioco (non invia ordini); un clic su un luogo o su una mappa sposta la telecamera o cambia mappa con le funzioni del gioco stesso. Non muove mai truppe, non attacca e non costruisce al posto tuo. Strumento non ufficiale.

---

## For developers

```
node --test test/*.test.js      # 49 unit tests, no dependencies
```

* `src/game.js` is the **only** file that touches the game. The game renames its short variable names on every release, so names are found by matching the game's own function sources, never hard-coded.
* Pure logic (`model`, `memory`, `troops`, `battles`, `squads`, `resets`, `inventory`, `cranes`, `pinboard`, `i18n`) has no DOM and no game access and is unit-tested.
* All wording goes through `t()` in `src/i18n.js`; translations live in `src/strings.js` (English text is the key). To add a language, add a table there and an entry in `LOCALES`.
* Game text (names) is only ever put on the page with `textContent`, never as HTML.

## License

[MIT](LICENSE). The bundled fonts, Oxanium and Saira, are under the [SIL Open Font License 1.1](https://openfontlicense.org) (see [NOTICE](NOTICE)).
