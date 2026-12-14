# Changelog

Tutte le modifiche rilevanti di questo progetto sono documentate in questo file.

Il formato segue [Conventional Commits](https://www.conventionalcommits.org/it/v1.0.0/) e il progetto adotta il [Semantic Versioning](https://semver.org/lang/it/).

## [1.0.0](https://github.com/trash-maker/ark-lab-app/compare/v0.2.0...v1.0.0) (2026-12-14)

### Note

Prima versione stabile di Ark Lab, senza modifiche al codice rispetto alla 0.2.0. Comprende:

* designer di architetture a eventi con microservizi, topic Kafka, database e trigger, e simulazione del codice JavaScript in un Web Worker;
* salvataggio automatico nel browser, import ed export in JSON, export in formato draw.io;
* pannelli ridimensionabili, tema chiaro e scuro.

Da questa versione il formato dei diagrammi esportati in JSON (`version: 1`) è considerato stabile: una modifica incompatibile aumenterà la major.

## [0.2.0](https://github.com/trash-maker/ark-lab-app/compare/v0.1.0...v0.2.0) (2026-12-14)

### Funzionalità

* **model:** converte il diagramma nel formato draw.io ([65d074f](https://github.com/trash-maker/ark-lab-app/commit/65d074fd1b786be4fc687b09ad20d7ab4424c1dd))
* **web:** menu Esporta con i formati JSON e draw.io ([eedc6cf](https://github.com/trash-maker/ark-lab-app/commit/eedc6cfc0d60f100838bb65ce78cb7e19dc1500a))
* **web:** nasconde la minimappa quando il canvas è stretto o basso ([492fc03](https://github.com/trash-maker/ark-lab-app/commit/492fc033d9b746c637322c8c546af4610a4778bb))
* **web:** pannelli del designer ridimensionabili ([fed6af7](https://github.com/trash-maker/ark-lab-app/commit/fed6af7494e726419babd72797abb51027ee1479))

### Documentazione

* **repo:** documenta l'export draw.io nel README ([108e67b](https://github.com/trash-maker/ark-lab-app/commit/108e67bbb4ab54dd7c81e67ece2a5435884ed40f))

## 0.1.0 (2026-12-14)

### Funzionalità

* **model:** modello del diagramma architetturale ([4262b0b](https://github.com/trash-maker/ark-lab-app/commit/4262b0b46c2028504a1953ecc5a91f5ec45dde46))
* **model:** operazioni immutabili sul diagramma ([d0a0bf3](https://github.com/trash-maker/ark-lab-app/commit/d0a0bf3ee666381a69df00dc14904a737741945c))
* **sim-engine:** motore di simulazione del diagramma ([331355d](https://github.com/trash-maker/ark-lab-app/commit/331355dc6f504f97b504dc5eb270c741ff1f0586))
* **web:** footer con copyright trash-maker e invito a una stella su GitHub ([6848233](https://github.com/trash-maker/ark-lab-app/commit/6848233db8f8b8a18f896b01e2e3f3e3dcf33744))
* **web:** la landing mostra il designer in uso con video e screenshot ([bbbca92](https://github.com/trash-maker/ark-lab-app/commit/bbbca9245f1dba7ac31a0253c3032e8d4f5aa798))
* **web:** la landing presenta il progetto e porta al designer ([7889108](https://github.com/trash-maker/ark-lab-app/commit/788910849692b71a141a5fd8f03eb7f205d75e6c))
* **web:** landing page React + TypeScript in monorepo Turborepo ([45391b4](https://github.com/trash-maker/ark-lab-app/commit/45391b402d164569d8366f6b47ef8d0186289317))
* **web:** pagina designer con simulazione ([10789c0](https://github.com/trash-maker/ark-lab-app/commit/10789c0bb58a957f561e51433fea13341f081b4d))
* **web:** tema scuro per tutta l'app ([25509ef](https://github.com/trash-maker/ark-lab-app/commit/25509ef758045f46e6c00af01ff3f77d5b24a60e))

### Correzioni

* **web:** canvas chiaro anche col tema scuro del sistema ([96cd2a3](https://github.com/trash-maker/ark-lab-app/commit/96cd2a32a147812d6539445d2778fa1ddf55ff4e))

### Refactoring

* **web:** rinomina le cartelle in minuscolo kebab-case ([4ca51f1](https://github.com/trash-maker/ark-lab-app/commit/4ca51f11276ab2437c4731223d9df0aceb54289e))

### Documentazione

* **repo:** documenta conventional commits e processo di release ([dee1558](https://github.com/trash-maker/ark-lab-app/commit/dee1558d1b2cae1bdfd205597da12f8e043b1d9e))
* **repo:** documenta designer, pacchetti e test ([9bdc604](https://github.com/trash-maker/ark-lab-app/commit/9bdc60457b5c50de421c40cc2a16d315efa9fea4))
* **repo:** intro e GIF della webapp in azione nel README ([114dafa](https://github.com/trash-maker/ark-lab-app/commit/114dafa0e2c02131bd9c35426f3169edd1630012))

# Changelog

Tutte le modifiche rilevanti di questo progetto sono documentate in questo file.

Il formato segue [Conventional Commits](https://www.conventionalcommits.org/it/v1.0.0/) e il progetto adotta il [Semantic Versioning](https://semver.org/lang/it/).
