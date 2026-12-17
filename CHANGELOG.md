# Changelog

Tutte le modifiche rilevanti di questo progetto sono documentate in questo file.

Il formato segue [Conventional Commits](https://www.conventionalcommits.org/it/v1.0.0/) e il progetto adotta il [Semantic Versioning](https://semver.org/lang/it/).

## [1.4.1](https://github.com/trash-maker/ark-lab-app/compare/v1.4.0...v1.4.1) (2026-12-17)

### Documentazione

* **repo:** mention trigger rest calls and landing screenshots in readme ([f5ee46e](https://github.com/trash-maker/ark-lab-app/commit/f5ee46ef43a96439c76b4f2f20b618064e29cf69))
* **web:** show rest calls from triggers on the landing page ([814d4fe](https://github.com/trash-maker/ark-lab-app/commit/814d4fe574745e710a7776f750baf33f277d03d5))

## [1.4.0](https://github.com/trash-maker/ark-lab-app/compare/v1.3.0...v1.4.0) (2026-12-17)

### Funzionalità

* **model:** allow rest edges from triggers to endpoints ([50bc7e3](https://github.com/trash-maker/ark-lab-app/commit/50bc7e340cf6acf52ab025871ad9134f6e4e4137))
* **sim-engine:** send rest requests from triggers ([d882de8](https://github.com/trash-maker/ark-lab-app/commit/d882de8cf110e2a6bbf8af50320e9516f5b418ca))
* **web:** preview trigger rest requests in the designer ([4df01a2](https://github.com/trash-maker/ark-lab-app/commit/4df01a220f991675dfa1f352a74b3b67103994bd))

### Documentazione

* **repo:** document rest calls from triggers ([b410567](https://github.com/trash-maker/ark-lab-app/commit/b410567125c96c49c4791e8d0a71ecd641b0de14))

## [1.3.0](https://github.com/trash-maker/ark-lab-app/compare/v1.2.0...v1.3.0) (2026-12-15)

### Funzionalità

* **model:** aggiungi createEmptyDiagram ([1b95b94](https://github.com/trash-maker/ark-lab-app/commit/1b95b944f224d58493b81446617faa629e71bcb7))
* **web:** inizia un diagramma vuoto con «Nuovo» ([cbff6aa](https://github.com/trash-maker/ark-lab-app/commit/cbff6aa7cb6264d4196a8ff113f553004c2cc5b0))

### Documentazione

* **repo:** documenta il pulsante «Nuovo» ([1939e29](https://github.com/trash-maker/ark-lab-app/commit/1939e29be7690b3263e2478c233878a5e7ccef16))

## [1.2.0](https://github.com/trash-maker/ark-lab-app/compare/v1.1.0...v1.2.0) (2026-12-15)

### Funzionalità

* **web:** presenta le chiamate REST nella landing ([db5b910](https://github.com/trash-maker/ark-lab-app/commit/db5b910a4b9bba5ad47d1e31a2d33851d79547f1))

### Documentazione

* **repo:** aggiorna introduzione e GIF del README ([4b09e5b](https://github.com/trash-maker/ark-lab-app/commit/4b09e5bad147ee5d5fb30e2746a8a104461883af))

## [1.1.0](https://github.com/trash-maker/ark-lab-app/compare/v1.0.0...v1.1.0) (2026-12-15)

### Funzionalità

* **model:** collega le chiamate REST ai singoli endpoint ([a6eb077](https://github.com/trash-maker/ark-lab-app/commit/a6eb07703f0ed525a3e7fbf45950a032ba219778))
* **model:** endpoint REST e collegamenti REST tra microservizi ([2b65d39](https://github.com/trash-maker/ark-lab-app/commit/2b65d398f7db23eae9b9918794a856d2dc4e090f))
* **sim-engine:** consenti le chiamate solo agli endpoint collegati ([1016110](https://github.com/trash-maker/ark-lab-app/commit/1016110b5537e3d4e43018d49d881efde4c99312))
* **sim-engine:** simula le chiamate REST tra microservizi ([5be70e6](https://github.com/trash-maker/ark-lab-app/commit/5be70e6e44b3845293aefe1bf7e23aec1fb2e95f))
* **web:** endpoint a rombo e pallini nascosti finché non servono ([3b76855](https://github.com/trash-maker/ark-lab-app/commit/3b76855005544d8e47781ccf82494f0bf67910e2))
* **web:** endpoint e chiamate REST nel designer ([c86b3e8](https://github.com/trash-maker/ark-lab-app/commit/c86b3e87ff6867bf942faf13a303c2af45bc6468))

### Correzioni

* **model:** sposta payment-gateway a destra di billing-service ([f08b23a](https://github.com/trash-maker/ark-lab-app/commit/f08b23abafd12bd96128b1d0df56cb2f12b89a21))

### Documentazione

* **repo:** aggiorna le chiamate REST al collegamento per endpoint ([d482e5e](https://github.com/trash-maker/ark-lab-app/commit/d482e5ee39b157ef260e9421da6c42bc675ac35f))
* **repo:** documenta le chiamate REST tra microservizi ([c68c5a5](https://github.com/trash-maker/ark-lab-app/commit/c68c5a5aed727a8232d3ce4d0935b46a4fba81da))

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
