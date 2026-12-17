# Ark Lab

**Progetta e simula architetture a eventi, direttamente nel browser.**

Ark Lab è un laboratorio visuale per capire come i messaggi attraversano un sistema distribuito.
Disegni microservizi, topic Kafka, database e trigger, scrivi in JavaScript cosa fa ogni servizio quando riceve un messaggio
o una chiamata REST, poi avvii la simulazione e segui eventi, chiamate, code e dati passo dopo passo. Non c'è nulla da installare: tutto gira nel browser.

👉 **Provalo subito:** <https://trash-maker.github.io/ark-lab-app/>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/demo-dark.gif" />
    <img src="docs/demo-light.gif" width="960" alt="Demo: un microservizio aggiunto dalla libreria, collegato al topic e al database, programmato in JavaScript e messo alla prova con la simulazione." />
  </picture>
</p>

Se il progetto ti piace, lascia una ⭐ al repository.

## Cosa contiene

Webapp in React + TypeScript, in un monorepo gestito con [Turborepo](https://turbo.build/repo).

- **Landing** (`/`): presenta il progetto con video e screenshot del designer in uso (in tema chiaro e scuro), chiamate REST tra servizi e da trigger comprese.
- **Designer** (`/designer`): diagramma con microservizi, topic, database e trigger (manuali o a intervallo) presi da una libreria.
  Ogni ingresso di un microservizio ha la sua funzione JavaScript; un ingresso senza funzione ignora i messaggi.
  La simulazione esegue il codice in un Web Worker con un timeout di 1 s.
  I microservizi possono anche esporre endpoint REST, chiamarsi a vicenda o essere chiamati dai trigger (vedi [Chiamate REST](#chiamate-rest-tra-microservizi)).
  Sul nodo ciò che entra sta a sinistra, ciò che esce a destra, il database in basso; i pallini senza collegamenti
  compaiono passando sopra al componente, selezionandolo o mentre si traccia un collegamento.
  Libreria, pannello dei dettagli e console di stato si ridimensionano trascinando il bordo
  (o con le frecce sul separatore; doppio clic o Invio per la misura predefinita) e le misure restano salvate.
  Alla prima apertura il designer mostra un diagramma d'esempio; **Nuovo** riparte da un diagramma vuoto
  (con conferma, se quello attuale contiene qualcosa) ed **Esempio** ricarica l'esempio.
  Il diagramma si salva nel browser (localStorage) e si importa o esporta in JSON.
  Si esporta anche in formato [draw.io](https://www.drawio.com/) (`.drawio`), da aprire e ritoccare in diagrams.net:
  ogni componente mantiene colori e porte, i collegamenti partono e arrivano sulla porta giusta,
  e codice delle funzioni, messaggi dei trigger e dati iniziali dei database diventano tooltip.
- **Tema chiaro e scuro**: segue il sistema; il selettore nell'intestazione lo forza e la scelta resta salvata.

## Chiamate REST tra microservizi

Oltre ai messaggi asincroni (uscite, topic), un microservizio può chiamarne un altro in modo sincrono via REST.

Sul nodo, a sinistra c'è ciò che entra (input ● ed endpoint REST ◆), a destra ciò che esce (output ● e **chiamate REST** ◆), in basso il database.
I pallini senza collegamenti restano nascosti finché non passi sopra al componente, lo selezioni o tracci un collegamento.

1. Nelle proprietà del servizio chiamato aggiungi gli **endpoint** (metodo e percorso, con parametri `:nome`) e scrivi la loro funzione: ognuno compare come rombo a sinistra.
2. Collega il rombo **chiamate REST** (a destra) del chiamante a ogni endpoint che deve chiamare. Il collegamento mostra il metodo (`POST`, poi `POST · 3` con il numero di chiamate).
3. Le proprietà del chiamante, alla voce **Chiamate REST verso**, elencano gli endpoint collegati con la riga di codice da copiare; anche le nuove funzioni la includono come commento.
4. Dal codice del chiamante, in un input o in un altro endpoint:

```js
async (message, { emit, http, log }) => {
  const res = await http.post('payment-gateway', '/pagamenti', { ordine: message.id, importo: message.importo });
  if (res.status === 201) emit('out', { ...message, pagamento: res.body.esito });
}
```

La funzione di un endpoint riceve `request = { method, path, params, query, body }` e restituisce `{ status, body }`; ha a disposizione `emit`, `db`, `http` e `log` come gli input:

```js
async (request, { db }) => {
  const pagamento = db.paymentsDb.get(request.params.ordine);
  return pagamento ? { status: 200, body: pagamento } : { status: 404, body: { errore: 'non trovato' } };
}
```

- `http.get|post|put|patch|delete(servizio, percorso, body?)` restituisce `{ status, body }` e, come `fetch`, non lancia errori per le risposte 4xx/5xx.
  Lancia invece un errore se il servizio non è collegato a «chiamate REST» del chiamante, o se il percorso corrisponde a un suo endpoint che il chiamante non ha collegato.
- I parametri si scrivono nel percorso: `` http.get('payment-gateway', `/pagamenti/${encodeURIComponent(ordine)}`) ``.
- Cambiare metodo o percorso di un endpoint mantiene i collegamenti; eliminarlo li elimina.
- Senza endpoint corrispondente la risposta è `404` (`405` se il percorso esiste con un altro metodo); un endpoint senza funzione risponde `501`; un errore nella funzione diventa `500`.
- La chiamata è sincrona: avviene nello stesso passo di simulazione e la console mostra richiesta, risposta e i passi del servizio chiamato.
- Ogni funzione conferma scritture nel database e messaggi emessi solo se termina senza errori. Se il chiamante fallisce dopo una chiamata riuscita, gli effetti del servizio chiamato restano, come tra servizi reali.
- Le chiamate annidate sono permesse fino a 8 livelli: oltre, la chiamata fallisce (utile a scoprire i cicli).

### Chiamare un endpoint da un trigger

Per provare un endpoint senza scrivere un chiamante, collega l'uscita di un **trigger manuale** o **a intervallo** al suo rombo.
A ogni invio il trigger fa la richiesta con il proprio messaggio (`$n` compreso), da solo o insieme ai collegamenti verso input e topic:

- i parametri `:nome` del percorso prendono il valore dal campo omonimo del messaggio (testo, numero o booleano);
- `POST`, `PUT` e `PATCH` mandano il messaggio come corpo; `GET` e `DELETE` mettono gli altri campi semplici in query (`GET /pagamenti/P-1?formato=breve`);
- se manca un campo usato come parametro, il trigger va in errore e la richiesta non parte.

Le proprietà del trigger mostrano, per ogni endpoint collegato, l'anteprima della richiesta del prossimo invio o l'errore.
La richiesta passa in coda come un messaggio (un passo di simulazione) e la console mostra richiesta e risposta, per esempio
`pagamento → payment-gateway  POST /pagamenti` e `payment-gateway → pagamento  201 Created`.

Nel diagramma d'esempio `billing-service` chiede l'autorizzazione del pagamento a `payment-gateway`, che la registra in `paymentsDb`.

## Requisiti

- Node.js >= 20.19
- npm >= 10

## Comandi

```bash
npm install          # installa le dipendenze di tutti i workspace
npm run dev          # avvia il dev server (Vite) di apps/web
npm run build        # typecheck + build di produzione via turbo
npm run typecheck    # solo controllo dei tipi
npm test             # test (Vitest) dei pacchetti
npm run preview      # build + anteprima della build di produzione
```

## Deploy

La webapp è pubblicata su GitHub Pages: <https://trash-maker.github.io/ark-lab-app/>

- Il sito si pubblica **solo allo stacco di una release**: dopo aver creato la release GitHub, il workflow `.github/workflows/release.yml` avvia `.github/workflows/deploy.yml`, che compila il codice del tag. I push su `main` non cambiano il sito.
- Si pubblica solo l'ultima versione stabile: una pre-release (`vX.Y.Z-beta.1`) o la release creata a posteriori di una versione precedente non sostituiscono il sito.
- Per ripubblicare a mano: *Actions → Deploy GitHub Pages → Run workflow*, con il tag da pubblicare (vuoto = ultima release).
- In CI la variabile `BASE_PATH` (`/ark-lab-app/`) imposta il `base` di Vite e il `basename` del router; in locale vale `/`.
- `404.html` è una copia di `index.html`, così i link diretti alle pagine dell'app funzionano anche su Pages.
- Prova locale con il percorso di Pages: `BASE_PATH=/ark-lab-app/ npm run build`, poi `npm run preview` e apri `http://localhost:4173/ark-lab-app/` (su Windows PowerShell: `$env:BASE_PATH="/ark-lab-app/"; npm run build`).

**Configurazione una tantum:**

- in *Settings → Pages → Build and deployment → Source* selezionare **GitHub Actions**;
- in *Settings → Environments → github-pages → Deployment branches and tags* aggiungere la regola di tipo **Tag** `v*`, oltre a `main`: al push di un tag il deploy parte dal tag e senza questa regola viene rifiutato.

## Struttura del monorepo

```
.
├── apps/
│   └── web/                     # webapp React (Vite)
├── docs/                        # GIF dimostrative del README
├── packages/
│   ├── architecture-model/      # tipi, validazione e operazioni del diagramma
│   ├── sim-engine/              # motore di simulazione (TypeScript puro)
│   └── tsconfig/                # configurazioni TypeScript condivise
├── turbo.json                   # pipeline dei task
└── package.json                 # workspaces npm
```

## Organizzazione dei componenti (`apps/web/src`)

```
src/
├── App.tsx                      # definizione del routing
├── routes.ts                    # percorsi delle pagine
├── hooks/                       # hook condivisi (es. useMediaQuery)
├── theme/                       # logica del tema (hook useTheme)
├── styles/global.css            # palette e token colore (light-dark)
├── components/                  # componenti dumb comuni a più pagine
│   ├── button/
│   ├── footer/
│   ├── form-field/
│   ├── header/
│   └── theme-toggle/
└── pages/
    ├── designer/
    │   ├── DesignerPage.tsx     # page: selezione, modifiche, simulazione
    │   ├── hooks/               # stato del diagramma e della simulazione
    │   ├── lib/                 # conversione modello → canvas/console
    │   ├── sim/                 # Web Worker che esegue le funzioni
    │   └── components/          # canvas, nodi, libreria, inspector, console…
    ├── home/
    │   ├── HomePage.tsx         # page: stato, dati, logica
    │   ├── assets/              # video e screenshot (generati, vedi sotto)
    │   └── components/          # componenti dumb usati solo da home
    │       ├── browser-frame/
    │       ├── cta-banner/
    │       ├── demo-video/
    │       ├── feature-card/
    │       ├── feature-list/
    │       ├── hero/
    │       ├── how-it-works/
    │       └── showcase/
    └── not-found/
        ├── NotFoundPage.tsx
        └── components/
            └── not-found-message/
```

### Regole

- **Page** (`pages/<nome-pagina>/<NomePagina>Page.tsx`): raggiungibili tramite routing; contengono stato, dati e logica (validazione, chiamate API, navigazione).
- **Component** (`components/`): componenti *dumb*, senza stato di business né side effect. Ricevono dati via props (input) e notificano eventi tramite callback (output, es. `onSubmit`, `onEmailChange`).
- Ogni pagina ha la propria cartella `components/` per i componenti usati solo da lei; quelli condivisi stanno in `src/components/`.
- Le cartelle hanno nomi in minuscolo kebab-case (`feature-card/`); i file dei componenti sono in PascalCase.
- Ogni componente vive nella sua cartella con `Componente.tsx`, `Componente.module.css` e un `index.ts` che lo esporta.
- L'alias `@/` punta a `src/`.
- I colori si usano solo tramite le variabili di `styles/global.css` (es. `var(--color-text)`, `var(--teal-700)`): ognuna ha il valore chiaro e quello scuro.

## Media della landing

I video (MP4 in loop, senza audio) e gli screenshot della landing si registrano dal designer con uno script, in tema chiaro e scuro.
Servono Playwright con Chromium (`npx playwright install chromium`) e ffmpeg:

```bash
npm run preview                                  # in un altro terminale: build + anteprima su :4173
node apps/web/scripts/record-landing-media.cjs   # registra da http://localhost:4173/
```

I file finiscono in `apps/web/src/pages/home/assets/`: i video `demo-sim-*` e `demo-build-*` e gli screenshot
`shot-code-*`, `shot-run-*`, `shot-rest-*` (chiamata tra servizi) e `shot-trigger-*` (trigger collegato a un endpoint). Rigenerali quando l'interfaccia del designer cambia in modo visibile.

La GIF del README (`docs/`) si ricava dal video della costruzione di un flusso, accelerato di 1,4 volte:

```bash
for t in light dark; do
  ffmpeg -i apps/web/src/pages/home/assets/demo-build-$t.mp4 -filter_complex \
    "[0:v]setpts=PTS/1.4,fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" \
    docs/demo-$t.gif
done
```

## Commit e release

### Conventional Commits

I messaggi di commit seguono [Conventional Commits](https://www.conventionalcommits.org/it/v1.0.0/) e sono verificati da **commitlint** tramite l'hook `commit-msg` di **husky** (installato automaticamente con `npm install`) e in CI su ogni pull request.

```
<tipo>(<scope>): <descrizione>

[corpo opzionale]

[footer opzionale, es. BREAKING CHANGE: ...]
```

- **Tipi:** `feat`, `fix`, `perf`, `refactor`, `docs`, `style`, `test`, `build`, `ci`, `chore`, `revert`.
- **Scope ammessi:** `web`, `tsconfig`, `deps`, `release`, `ci`, `repo` (opzionale; si configura in `commitlint.config.mjs`).

Esempi: `feat(web): aggiunge la sezione prezzi`, `fix(web): corregge la validazione email`.

### Semantic Versioning

Le release usano [Semantic Versioning](https://semver.org/lang/it/) con un'unica versione per tutto il monorepo (`package.json` di root e `apps/web`). Il bump si calcola dai commit dall'ultima release:

| Commit | Bump |
| --- | --- |
| `fix`, `perf` | patch (`0.1.0` → `0.1.1`) |
| `feat` | minor (`0.1.0` → `0.2.0`) |
| `BREAKING CHANGE` o `!` dopo il tipo (`feat!:`) | major (`0.1.0` → `1.0.0`) |

> Dalla 1.0.0 la tabella vale così com'è; con le versioni `0.x` lo strumento alzava solo la patch per i `feat` e solo la minor per i breaking change.

### Creare una release

Dal branch principale, aggiornato:

```bash
npm run release:dry   # anteprima: nuova versione e voce di changelog, senza modificare nulla
npm run release       # bump automatico dai commit
# oppure forza il tipo: npm run release:patch | release:minor | release:major
git push --follow-tags origin main
```

`npm run release` aggiorna le versioni nei `package.json`, aggiunge in cima a [`CHANGELOG.md`](./CHANGELOG.md) la voce della nuova versione, crea il commit `chore(release): vX.Y.Z` e il tag `vX.Y.Z`. La configurazione (sezioni del changelog, file da aggiornare) è in `.versionrc.json`.

Al push del tag, il workflow `.github/workflows/release.yml` crea la **release GitHub** con le note della versione prese da `CHANGELOG.md`. Si può avviare anche a mano da *Actions → Release GitHub → Run workflow*, indicando il tag: se non esiste ancora, viene creato sul commit o branch indicato in *target*. Se è l'ultima versione stabile, al termine pubblica anche il sito su GitHub Pages (vedi [Deploy](#deploy)).
