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
│   ├── Button/
│   ├── Footer/
│   └── Header/
└── pages/
    ├── Home/
    │   ├── HomePage.tsx         # page: stato, dati, logica
    │   └── components/          # componenti dumb usati solo da Home
    │       ├── FeatureCard/
    │       ├── FeatureList/
    │       ├── Hero/
    │       └── NewsletterForm/
    └── NotFound/
        ├── NotFoundPage.tsx
        └── components/
            └── NotFoundMessage/
```

### Regole

- **Page** (`pages/<Nome>/<Nome>Page.tsx`): raggiungibili tramite routing; contengono stato, dati e logica (validazione, chiamate API, navigazione).
- **Component** (`components/`): componenti *dumb*, senza stato di business né side effect. Ricevono dati via props (input) e notificano eventi tramite callback (output, es. `onSubmit`, `onEmailChange`).
- Ogni pagina ha la propria cartella `components/` per i componenti usati solo da lei; quelli condivisi stanno in `src/components/`.
- Ogni componente vive nella sua cartella con `Componente.tsx`, `Componente.module.css` e un `index.ts` che lo esporta.
- L'alias `@/` punta a `src/`.
