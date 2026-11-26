# EHVG Stream Deck-plugin (macOS)

Private Stream Deck-plugin voor EHVG: Microsoft Teams (mute / camera / hand) en configureerbare Open URL-acties.

| | |
| --- | --- |
| UUID | `com.ehvg.streamdeck` |
| Platform | **macOS alleen** (Stream Deck ≥ 7.1, Node 24) |
| Distributie | Intern `.streamDeckPlugin` via `streamdeck pack` |
| Marketplace | **Niet** — wordt niet gepubliceerd op de Elgato Marketplace |

Geen geheimen of tokens in deze repo. Teams-status komt niet uit een API: de plugin stuurt de standaard Mac-sneltoetsen via AppleScript en houdt een **optimistische** toggle-state op de key.

## Acties

| Actie | Shortcut | Gedrag |
| --- | --- | --- |
| Teams Mute | ⌘⇧M | AppleScript → Teams focussen → toets → vorige app terug |
| Teams Camera | ⌘⇧O | idem |
| Teams Raise Hand | ⌘⇧K | idem |
| Open URL | — | Property inspector: titel + URL → `streamDeck.system.openUrl` |

## macOS vereisten / setup

- Stream Deck-app ≥ 7.1 + device (Module 15 keys = classic 5×3)
- Microsoft Teams desktop
- Node.js **24+** op je PATH
- Eenmalig: macOS-rechten — op EHVG/Intune primair **Apparaatbeheer en gegevensopslag** (+ Automatisering); anders Toegankelijkheid — zie [Troubleshooting](#troubleshooting-teams-knoppen-gele-driehoek)

### 1. Controleren of Node al goed staat

In Terminal:

```bash
node -v
npm -v
```

Staat er **v24.x of nieuwer**? Dan kun je installatie overslaan en door naar [§3 CLI + project](#3-cli--project-installeren).

Geen `node` / te oude versie → kies hieronder **A of B**.

### 2. Node.js 24+ installeren (kies één)

#### A. Officiële macOS-installer (nodejs.org)

Patrick gebruikt deze route.

1. Ga naar [https://nodejs.org](https://nodejs.org) en download de **LTS / Current macOS-installer** voor Node **24+**.
2. Draai het `.pkg` en volg de wizard (macOS kan om een admin-wachtwoord vragen).
3. Open een **nieuwe** Terminal.

**PATH:** de installer zet `node` en `npm` meestal direct op je PATH. Verifieer met `node -v`, `npm -v` en `which node`. Werkt het niet in Terminal, herstart Terminal of log opnieuw in.

#### B. Via nvm

```bash
# nvm installeren (als je het nog niet hebt)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
```

Sluit Terminal en open een nieuw venster (of laad je shell-config opnieuw), daarna:

```bash
nvm install 24
nvm use 24
nvm alias default 24
```

**PATH:** nvm staat niet standaard globaal op PATH; de installer voegt regels toe aan `~/.zshrc`. Controleer dat daar iets staat als:

```bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
```

Open daarna een **nieuwe** Terminal en verifieer met `node -v`, `npm -v` en `which node`.

De Stream Deck CLI (`streamdeck` / `@elgato/cli`) verwacht `node` en `npm` op je PATH; zonder dat werken `npx streamdeck …` en `npm run pack` niet.

### 3. CLI + project installeren

```bash
npm install -g @elgato/cli   # Stream Deck CLI (streamdeck); soms sudo nodig
npm install
npm run build                # → com.ehvg.streamdeck.sdPlugin/bin/plugin.js
```

Sommige stappen (nodejs.org-installer, globale `npm install -g`) kunnen om **admin** / `sudo` vragen.

## Lokaal ontwikkelen

```bash
npm run watch          # hot-reload + streamdeck restart
```

Plugin linken (eenmalig, met Stream Deck geopend):

```bash
npx streamdeck link com.ehvg.streamdeck.sdPlugin
npx streamdeck dev     # developer mode indien nodig
```

## Private pack (interne install)

```bash
npm run pack
```

Levert `dist/com.ehvg.streamdeck.streamDeckPlugin` op. Deel dit **alleen** via interne kanalen (SharePoint/MDM/private release). Collega’s openen het bestand → Stream Deck installeert lokaal.

**Dit is geen Marketplace-plugin.** Geen Maker Console-publicatie, geen catalogusvermelding, geen auto-update.

## Logo & EHVG-profiel

- Page-background assets: `com.ehvg.streamdeck.sdPlugin/imgs/page-background/`
  - `ehvg-logo.png` (960×576)
  - `ehvg-logo-480x288.png` (480×288)
- Key-iconen zijn **transparant** (licht/oranje) zodat het logo erdoorheen zichtbaar blijft.
- Profiel-exportstappen (DeviceType 0, Module 15): zie [`com.ehvg.streamdeck.sdPlugin/profiles/README.md`](com.ehvg.streamdeck.sdPlugin/profiles/README.md).

Het bestand `profiles/ehvg.streamDeckProfile` moet **eenmalig op de Mac** geëxporteerd worden (Stream Deck-app + hardware). De manifest-`Profiles`-entry staat al klaar; zonder dat bestand ontbreekt alleen de gebundelde layout.

## Wat Patrick eenmalig op de Mac moet doen

1. **Rechten:** Intune-Mac → Privacy → **Apparaatbeheer en gegevensopslag** → Elgato Stream Deck toevoegen; plus Automatisering. Zie troubleshooting.
2. **Profiel + logo:** layout zetten, page background uit `imgs/page-background/ehvg-logo.png`, exporteren naar `profiles/ehvg.streamDeckProfile` (stappen in `profiles/README.md`).
3. **Pack opnieuw** (`npm run pack:strict`) en intern verdelen.

## Troubleshooting Teams-knoppen (gele driehoek)

De gele driehoek kan twee verschillende problemen zijn. Check eerst de logs, daarna rechten.

**Loglocaties (Mac):**

- Plugin: `~/Library/Application Support/com.elgato.StreamDeck/Plugins/com.ehvg.streamdeck.sdPlugin/logs/`
- Host: `~/Library/Logs/ElgatoStreamDeck/` (`com.ehvg.streamdeck*.log`, `StreamDeck.log`)

App-pad op deze Mac: **`/Applications/Elgato Stream Deck.app`** (bundle id `com.elgato.StreamDeck`). Plugin-UUID `com.ehvg.streamdeck` is **geen** aparte TCC-app.

### 0. Plugin crasht / is disabled (SDK)

Als de log steeds dit toont:

```text
[ERR_NOT_SUPPORTED]: Manifest SDKVersion 3 requires @elgato/streamdeck 2.0 or higher.
```

dan draait de plugin niet (Stream Deck markeert hem als unstable). Oorzaak: dependency `@elgato/streamdeck` < 2 terwijl `manifest.json` `SDKVersion: 3` heeft.

Fix in de repo-root:

```bash
npm install          # @elgato/streamdeck ^3.x
npm run build
npx streamdeck restart com.ehvg.streamdeck
```

Of Stream Deck volledig Quitten (Cmd+Q) en opnieuw openen. Controleer daarna dat `com.ehvg.streamdeck` weer in Activity Monitor / Node-processen staat.

### 1. AppleScript-fout → `showAlert()` (rechten)

Als de plugin wél draait: gele driehoek = mislukte `osascript` (Teams activeren + keystroke). Succes = kort vinkje (`showOk`). State is **optimistisch** (geen Teams-API).

Bekende fouten:

| Code / tekst | Betekenis | Fix |
| --- | --- | --- |
| **1002** — geen toestemming om toetsaanslagen | Keystroke-rechten ontbreken | **§2 (EHVG/Intune primair)** of §3 Toegankelijkheid |
| **-1743** / not authorized | Automatisering geweigerd | Zie §4 |
| Teams activate faalt / -1728 op classic id | Verkeerde/oude bundle | Gebruik **`com.microsoft.teams2`** (huidige Teams.app); classic `com.microsoft.teams` is optionele fallback |

Fouttekst wordt nu ook in de plugin-log gezet (`streamDeck.logger.error`).

### 2. Primair op EHVG/Intune-Mac: Apparaatbeheer en gegevensopslag

Op Intune/DEP-Macs ontbreekt **Privacy → Toegankelijkheid** vaak of is die vergrendeld. Patrick’s werkende workaround:

1. **Systeeminstellingen → Privacy en beveiliging**
2. Scroll naar **Apparaatbeheer en gegevensopslag** (Engels: *App Management* / soms *App Management & Data Storage*)
3. Voeg toe via **+** (of zet aan): **Elgato Stream Deck**  
   Pad: `/Applications/Elgato Stream Deck.app`
4. Optioneel ook **`osascript`** (`/usr/bin/osascript`) als die in de lijst kan
5. Stream Deck **Cmd+Q** → opnieuw openen → EHVG Teams-knop testen

Dit is de **primaire EHVG/MDM-route** voor keystrokes wanneer Toegankelijkheid niet zichtbaar is.

### 3. Toegankelijkheid (als die wél zichtbaar is)

**Systeeminstellingen → Privacy en beveiliging** → scroll → **Toegankelijkheid**  
(of zoekbalk / Spotlight: `Toegankelijkheid` → kies het resultaat onder Privacy).

Zet **aan** (of **+**):

1. **Elgato Stream Deck** → `/Applications/Elgato Stream Deck.app`
2. **`osascript`** → `/usr/bin/osascript`

Daarna Stream Deck Quit/open → Teams-knop. Op Intune: als dit item ontbreekt, blijf bij §2.

### 4. Automatisering

**Systeeminstellingen → Privacy en beveiliging → Automatisering**

Zoek **Stream Deck** / **Elgato Stream Deck** en zet aan:

- **Systeemgebeurtenissen** / **System Events**
- **Microsoft Teams**

#### Automatisering-lijst is leeg / Stream Deck ontbreekt

1. Eerst §2 (App Management) of §3 (Toegankelijkheid)
2. Teams desktop open houden
3. Stream Deck Cmd+Q → opnieuw openen
4. EHVG Teams-knop → popup **OK**
5. Nog leeg? Stream Deck quitten, Terminal:

   ```bash
   tccutil reset AppleEvents com.elgato.StreamDeck
   tccutil reset Accessibility com.elgato.StreamDeck
   ```

   Daarna Stream Deck openen → knop → popup opnieuw.

### 5. Sneltest in Terminal

```bash
# Teams (nieuw) — op EHVG-Mac: com.microsoft.teams2
osascript -e 'tell application id "com.microsoft.teams2" to activate'

# Classic (vaak niet geïnstalleerd → -1728, dat is ok)
osascript -e 'tell application id "com.microsoft.teams" to activate'

# System Events lezen
osascript -e 'tell application "System Events" to get name of first application process whose frontmost is true'

# Keystroke (faalt met 1002 zonder App Management / Toegankelijkheid)
osascript -e 'tell application "System Events" to keystroke "m" using {command down, shift down}'
```

Werkt Terminal wél maar de Stream Deck-key niet → rechten voor **Elgato Stream Deck** / diens Node, niet (alleen) Terminal.

### 6. Teams zelf

- Desktop-app: `/Applications/Microsoft Teams.app` → bundle **`com.microsoft.teams2`**
- Browser-only Teams werkt niet met deze hotkeys.

## Structuur

```
com.ehvg.streamdeck.sdPlugin/   # runtime plugin
  manifest.json
  imgs/                         # icons + page-background logo
  ui/open-url.html              # property inspector
  profiles/                     # ehvg.streamDeckProfile (na Mac-export)
src/
  plugin.ts
  actions/                      # Teams + Open URL
  mac/run-teams-hotkey.ts       # osascript wrapper
```

---

_Initial PR branch `cursor/ehvg-plugin-bde0` — 2026-11-20._
