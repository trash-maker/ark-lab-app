# Ark Lab

Landing page in React + TypeScript, in un monorepo gestito con [Turborepo](https://turbo.build/repo).

## Requisiti

- Node.js >= 20.19
- npm >= 10

## Comandi

```bash
npm install          # installa le dipendenze di tutti i workspace
npm run dev          # avvia il dev server (Vite) di apps/web
npm run build        # typecheck + build di produzione via turbo
npm run typecheck    # solo controllo dei tipi
npm run preview      # build + anteprima della build di produzione
```

## Deploy

La webapp è pubblicata su GitHub Pages: <https://trash-maker.github.io/ark-lab-app/>

- Il workflow `.github/workflows/deploy.yml` compila e pubblica a ogni push sul branch predefinito del repository; si può avviare anche a mano da *Actions → Deploy GitHub Pages → Run workflow*.
- In CI la variabile `BASE_PATH` (`/ark-lab-app/`) imposta il `base` di Vite e il `basename` del router; in locale vale `/`.
- `404.html` è una copia di `index.html`, così i link diretti alle pagine dell'app funzionano anche su Pages.
- Prova locale con il percorso di Pages: `BASE_PATH=/ark-lab-app/ npm run build`, poi `npm run preview` e apri `http://localhost:4173/ark-lab-app/` (su Windows PowerShell: `$env:BASE_PATH="/ark-lab-app/"; npm run build`).

**Configurazione una tantum:** in *Settings → Pages → Build and deployment → Source* selezionare **GitHub Actions**.

## Struttura del monorepo

```
.
├── apps/
│   └── web/                     # webapp React (Vite)
├── packages/
│   └── tsconfig/                # configurazioni TypeScript condivise
├── turbo.json                   # pipeline dei task
└── package.json                 # workspaces npm
```

## Organizzazione dei componenti (`apps/web/src`)

```
src/
├── App.tsx                      # definizione del routing
├── routes.ts                    # percorsi delle pagine
├── components/                  # componenti dumb comuni a più pagine
│   ├── button/
│   ├── footer/
│   └── header/
└── pages/
    ├── home/
    │   ├── HomePage.tsx         # page: stato, dati, logica
    │   └── components/          # componenti dumb usati solo da home
    │       ├── feature-card/
    │       ├── feature-list/
    │       ├── hero/
    │       └── newsletter-form/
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

> Finché la versione è `0.x`, un breaking change aumenta solo la minor, come previsto da SemVer.

### Creare una release

Dal branch principale, aggiornato:

```bash
npm run release:dry   # anteprima: nuova versione e voce di changelog, senza modificare nulla
npm run release       # bump automatico dai commit
# oppure forza il tipo: npm run release:patch | release:minor | release:major
git push --follow-tags origin main
```

`npm run release` aggiorna le versioni nei `package.json`, aggiunge in cima a [`CHANGELOG.md`](./CHANGELOG.md) la voce della nuova versione, crea il commit `chore(release): vX.Y.Z` e il tag `vX.Y.Z`. La configurazione (sezioni del changelog, file da aggiornare) è in `.versionrc.json`.
