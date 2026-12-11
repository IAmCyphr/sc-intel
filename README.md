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

Works in **Opera, Chrome, Edge and Brave**. You only do this once.

1. **Download.** Open the [release page](../../releases/latest). Scroll down to **Assets** and click **`sc-intel-1.0.0.zip`**. (Do not click "Source code".)
2. **Unzip.** Open your Downloads folder, right-click the zip, choose **Extract All…**, then click **Extract**. Move the new folder somewhere you will not delete, for example Documents. *Do not delete it later: the extension lives in that folder.*
3. **Open the extensions page.** Click the address bar at the top of the browser, type the line for your browser and press Enter:
   * Opera: `opera://extensions`
   * Chrome: `chrome://extensions`
   * Edge: `edge://extensions`
4. **Turn on Developer mode.** It is a switch: top-right corner in Opera and Chrome, bottom-left in Edge. It must be on (blue/coloured).
5. **Click Load unpacked.** After step 4 this button appears at the top-left of the page. A window opens: pick the folder from step 2 (the one with `manifest.json` inside) and click **Select Folder**.
6. **Open the game and press F5** (reload). The SC Intel panel shows up on the left side of the game.

**Updating later:** download the new zip, extract it over the same folder (say yes to replace), then on the extensions page click the round **reload arrow** on the SC Intel card, and press F5 in the game.
**Language:** in the panel, click the last icon at the bottom of the left menu (the gear, *Config*), then pick your language.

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

Funciona en **Opera, Chrome, Edge y Brave**. Solo se hace una vez.

1. **Descarga.** Abre la [página de la versión](../../releases/latest). Baja hasta **Assets** y pulsa **`sc-intel-1.0.0.zip`**. (No pulses "Source code".)
2. **Descomprime.** Abre tu carpeta Descargas, clic derecho sobre el zip, **Extraer todo…** y pulsa **Extraer**. Mueve la carpeta nueva a un sitio donde no la borres, por ejemplo Documentos. *No la borres después: la extensión vive en esa carpeta.*
3. **Abre la página de extensiones.** Pulsa en la barra de direcciones arriba del navegador, escribe la línea de tu navegador y pulsa Enter:
   * Opera: `opera://extensions`
   * Chrome: `chrome://extensions`
   * Edge: `edge://extensions`
4. **Activa el Modo desarrollador.** Es un interruptor: arriba a la derecha en Opera y Chrome, abajo a la izquierda en Edge. Debe quedar activado (de color).
5. **Pulsa Cargar descomprimida** (*Load unpacked*). Tras el paso 4 este botón aparece arriba a la izquierda. Se abre una ventana: elige la carpeta del paso 2 (la que contiene `manifest.json`) y pulsa **Seleccionar carpeta**.
6. **Abre el juego y pulsa F5** (recargar). El panel de SC Intel aparece a la izquierda del juego.

**Actualizar:** descarga el nuevo zip, extráelo sobre la misma carpeta (di que sí a reemplazar), en la página de extensiones pulsa la **flecha redonda de recargar** en la tarjeta de SC Intel y pulsa F5 en el juego.
**Idioma:** en el panel, pulsa el último icono del menú de la izquierda (el engranaje, *Config*) y elige tu idioma.

### Privacidad y condiciones

Todo se guarda **solo en tu navegador**; no hay peticiones de red ni analítica. Las condiciones del juego no permiten complementos que modifiquen el juego, lo controlen automáticamente o sustituyan el control del jugador, y el incumplimiento puede acarrear el bloqueo de la cuenta. **Úsalo bajo tu responsabilidad.** SC Intel *lee* variables del juego; los botones *Seleccionar* ponen **tus propios** grupos en la selección del juego (no envía órdenes); y al hacer clic en un lugar o un mapa se mueve la cámara o se cambia de mapa con las funciones del propio juego. Nunca mueve tropas, ataca ni construye por ti. Herramienta no oficial.

---

## Deutsch

### Was es kann

Ein Panel links im Spiel: **Karte** (aktuelle Karte und Kartenliste mit **angehefteten** Karten, die beim Scrollen oben bleiben), **Basen** (Besitzer, Typ, Flak, Türme, Gebäude, Timer auf die Sekunde und geparkte Truppen), **Truppen** (Fortschritt nach Jahren, Truppen auf der Karte mit Gesundheit, Munition und Richtung sowie ein **Inventar** aller deiner Truppen auf allen Karten), **Angriffe**, **Änderungen** (neue, verschwundene oder eroberte Basen seit deinem letzten Besuch), **Overlays** (Reparaturradius der Kräne auf der Spielkarte) und **Reserven**. Sprachen: English, Español, Deutsch, Italiano. Namen von Truppen, Spielern und Allianzen werden nicht übersetzt.

### Installation (2 Minuten)

Funktioniert in **Opera, Chrome, Edge und Brave**. Das machst du nur einmal.

1. **Herunterladen.** Öffne die [Release-Seite](../../releases/latest). Scrolle zu **Assets** und klicke auf **`sc-intel-1.0.0.zip`**. (Nicht auf „Source code“ klicken.)
2. **Entpacken.** Öffne den Ordner Downloads, Rechtsklick auf die Zip-Datei, **Alle extrahieren…**, dann **Extrahieren**. Verschiebe den neuen Ordner an einen Ort, an dem du ihn nicht löschst, z. B. Dokumente. *Lösche ihn später nicht: die Erweiterung liegt in diesem Ordner.*
3. **Erweiterungsseite öffnen.** Klicke oben im Browser in die Adressleiste, tippe die Zeile für deinen Browser und drücke Enter:
   * Opera: `opera://extensions`
   * Chrome: `chrome://extensions`
   * Edge: `edge://extensions`
4. **Entwicklermodus einschalten.** Das ist ein Schalter: in Opera und Chrome oben rechts, in Edge unten links. Er muss an sein (farbig).
5. **Auf „Entpackte Erweiterung laden“ klicken** (*Load unpacked*). Nach Schritt 4 erscheint dieser Knopf oben links. Es öffnet sich ein Fenster: wähle den Ordner aus Schritt 2 (mit `manifest.json` darin) und klicke **Ordner auswählen**.
6. **Spiel öffnen und F5 drücken** (neu laden). Das SC-Intel-Panel erscheint links im Spiel.

**Update später:** neues Zip herunterladen, über denselben Ordner entpacken (Ersetzen bestätigen), auf der Erweiterungsseite den runden **Neuladen-Pfeil** bei SC Intel klicken und im Spiel F5 drücken.
**Sprache:** im Panel das letzte Symbol unten im linken Menü anklicken (das Zahnrad, *Config*) und deine Sprache wählen.

### Datenschutz und Spielregeln

Alles wird **nur in deinem Browser** gespeichert; es gibt keine Netzwerkanfragen und keine Analyse. Die Nutzungsbedingungen des Spiels verbieten Plug-ins, die das Spiel verändern, automatisch steuern oder die Steuerung durch den Spieler ersetzen; Verstöße können zur Sperrung des Kontos führen. **Nutzung auf eigenes Risiko.** SC Intel *liest* Spielvariablen; die *Auswählen*-Knöpfe setzen **deine eigenen** Gruppen in die Auswahl des Spiels (es sendet keine Befehle); ein Klick auf einen Ort oder eine Karte bewegt die Kamera bzw. wechselt die Karte mit den eigenen Funktionen des Spiels. Es bewegt nie Truppen, greift nicht an und baut nicht für dich. Inoffizielles Werkzeug.

---

## Italiano

### Cosa fa

Un pannello a sinistra nel gioco: **Mappa** (mappa attuale ed elenco delle mappe con quelle **fissate** che restano in alto mentre scorri), **Basi** (proprietario, tipo, contraerea, torri, edifici, timer al secondo e truppe parcheggiate), **Truppe** (progresso per anni, truppe sulla mappa con salute, munizioni e direzione, e un **inventario** di tutte le tue truppe su tutte le mappe), **Attacchi**, **Cambiamenti** (basi nuove, sparite o conquistate dall'ultima visita), **Overlay** (raggio di riparazione delle gru disegnato sulla mappa) e **Riserve**. Lingue: English, Español, Deutsch, Italiano. I nomi di truppe, giocatori e alleanze non vengono tradotti.

### Installazione (2 minuti)

Funziona su **Opera, Chrome, Edge e Brave**. Si fa una volta sola.

1. **Scarica.** Apri la [pagina della release](../../releases/latest). Scorri fino a **Assets** e clicca **`sc-intel-1.0.0.zip`**. (Non cliccare "Source code".)
2. **Decomprimi.** Apri la cartella Download, clic destro sullo zip, **Estrai tutto…**, poi **Estrai**. Sposta la nuova cartella in un posto dove non la cancellerai, ad esempio Documenti. *Non cancellarla dopo: l'estensione vive in quella cartella.*
3. **Apri la pagina delle estensioni.** Clicca la barra degli indirizzi in alto nel browser, scrivi la riga del tuo browser e premi Invio:
   * Opera: `opera://extensions`
   * Chrome: `chrome://extensions`
   * Edge: `edge://extensions`
4. **Attiva la Modalità sviluppatore.** È un interruttore: in alto a destra su Opera e Chrome, in basso a sinistra su Edge. Deve essere acceso (colorato).
5. **Clicca Carica estensione non pacchettizzata** (*Load unpacked*). Dopo il punto 4 questo pulsante compare in alto a sinistra. Si apre una finestra: scegli la cartella del punto 2 (quella con dentro `manifest.json`) e clicca **Seleziona cartella**.
6. **Apri il gioco e premi F5** (ricarica). Il pannello SC Intel compare a sinistra nel gioco.

**Aggiornare dopo:** scarica il nuovo zip, estrailo sulla stessa cartella (conferma la sostituzione), nella pagina delle estensioni clicca la **freccia rotonda di ricarica** sulla scheda di SC Intel e premi F5 nel gioco.
**Lingua:** nel pannello clicca l'ultima icona in fondo al menu a sinistra (l'ingranaggio, *Config*) e scegli la tua lingua.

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
