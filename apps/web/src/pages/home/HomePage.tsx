import { useHref, useNavigate } from 'react-router-dom';
import { Footer } from '@/components/footer';
import { Header, type NavLink } from '@/components/header';
import { routes } from '@/routes';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useTheme } from '@/theme';
import buildDarkMp4 from './assets/demo-build-dark.mp4';
import buildDarkPoster from './assets/demo-build-dark.webp';
import buildLightMp4 from './assets/demo-build-light.mp4';
import buildLightPoster from './assets/demo-build-light.webp';
import simDarkMp4 from './assets/demo-sim-dark.mp4';
import simDarkPoster from './assets/demo-sim-dark.webp';
import simLightMp4 from './assets/demo-sim-light.mp4';
import simLightPoster from './assets/demo-sim-light.webp';
import codeDark from './assets/shot-code-dark.webp';
import codeLight from './assets/shot-code-light.webp';
import runDark from './assets/shot-run-dark.webp';
import restDark from './assets/shot-rest-dark.webp';
import restLight from './assets/shot-rest-light.webp';
import runLight from './assets/shot-run-light.webp';
import triggerDark from './assets/shot-trigger-dark.webp';
import triggerLight from './assets/shot-trigger-light.webp';
import { BrowserFrame } from './components/browser-frame';
import { CtaBanner } from './components/cta-banner';
import { DemoVideo } from './components/demo-video';
import { FeatureList, type Feature } from './components/feature-list';
import { Hero } from './components/hero';
import { HowItWorks, type Step } from './components/how-it-works';
import { Showcase, type ShowcaseItem } from './components/showcase';
import styles from './HomePage.module.css';

const NAV_LINKS: NavLink[] = [
  { label: 'Demo', href: '#demo' },
  { label: 'Funzionalità', href: '#features' },
  { label: 'Come funziona', href: '#how' },
  { label: 'Apri il designer', to: routes.designer },
];

const FEATURES: Feature[] = [
  {
    id: 'microservices',
    icon: 'μS',
    title: 'Microservizi in JavaScript',
    description: 'Una funzione per ogni input ed endpoint REST: reagisci ai messaggi, emettine di nuovi, leggi e scrivi i database.',
  },
  {
    id: 'rest',
    icon: '◆',
    title: 'Chiamate REST',
    description:
      'Esponi endpoint con metodo e percorso e chiamali da altri servizi con await http.get/post, o direttamente da un trigger per provarli.',
  },
  {
    id: 'topics',
    icon: 'K',
    title: 'Topic Kafka',
    description: 'Ogni messaggio ricevuto da un topic arriva a tutti i microservizi in ascolto.',
  },
  {
    id: 'databases',
    icon: 'DB',
    title: 'Database JSON',
    description: 'Un oggetto JSON per database, da leggere e scrivere con get, set, read e write.',
  },
  {
    id: 'triggers',
    icon: '↻',
    title: 'Trigger',
    description: 'Avvia i flussi con un clic o a intervalli regolari: messaggi JSON verso input e topic, o richieste agli endpoint REST.',
  },
  {
    id: 'simulation',
    icon: '▶',
    title: 'Simulazione passo passo',
    description: 'Avvia, metti in pausa o avanza di un passo: vedi i messaggi scorrere e i database riempirsi.',
  },
  {
    id: 'local',
    icon: '{ }',
    title: 'Tutto nel browser',
    description: 'Il diagramma si salva da solo in locale; esportalo in JSON per reimportarlo o in draw.io per la documentazione.',
  },
  {
    id: 'draw',
    icon: '✎',
    title: 'Canvas pulito',
    description: 'I pallini senza collegamenti compaiono solo quando servono: passando sopra un componente o mentre tracci un collegamento.',
  },
];

const STEPS: Step[] = [
  { title: 'Componi', description: 'Trascina microservizi, topic, database e trigger dalla libreria al canvas.' },
  { title: 'Collega', description: 'Unisci uscite e ingressi, o «chiamate REST» e trigger agli endpoint: il designer accetta solo i collegamenti sensati.' },
  { title: 'Programma', description: 'Scrivi in JavaScript la funzione di ogni input ed endpoint dei microservizi.' },
  { title: 'Simula', description: 'Premi Avvia e segui eventi, messaggi e dati nella console.' },
];

/** Media della landing, registrati dal designer in tema chiaro e scuro. */
const MEDIA = {
  light: { sim: [simLightMp4, simLightPoster], build: [buildLightMp4, buildLightPoster], code: codeLight, run: runLight, rest: restLight, trigger: triggerLight },
  dark: { sim: [simDarkMp4, simDarkPoster], build: [buildDarkMp4, buildDarkPoster], code: codeDark, run: runDark, rest: restDark, trigger: triggerDark },
} as const;

/** Dimensioni intrinseche dei media, per riservare lo spazio prima del caricamento. */
const VIDEO_SIZE = { width: 1600, height: 900 };
const CODE_SIZE = { width: 890, height: 604 };
const RUN_SIZE = { width: 1844, height: 1242 };
const REST_SIZE = { width: 3200, height: 1800 };
const TRIGGER_SIZE = { width: 3200, height: 1800 };
const APP_URL = 'trash-maker.github.io/ark-lab-app/designer';
const REPO_URL = 'https://github.com/trash-maker/ark-lab-app';

export function HomePage() {
  const navigate = useNavigate();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const homeHref = useHref(routes.home);
  const openDesigner = () => navigate(routes.designer);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const media = MEDIA[resolvedTheme];

  const showcase: ShowcaseItem[] = [
    {
      id: 'build',
      title: 'Componi e collega',
      description:
        'Trascina un microservizio dalla libreria, collegalo al topic e al database, scrivi la sua funzione e invia un ordine: in mezzo minuto il flusso è completo.',
      media: (
        <BrowserFrame url={APP_URL}>
          <DemoVideo
            src={media.build[0]}
            poster={media.build[1]}
            label="Demo: un nuovo microservizio viene aggiunto, collegato al topic e al database, programmato e messo alla prova."
            autoPlay={!reducedMotion}
            {...VIDEO_SIZE}
          />
        </BrowserFrame>
      ),
    },
    {
      id: 'code',
      title: 'Una funzione per ogni input',
      description:
        'Ogni ingresso ed endpoint ha la sua funzione JavaScript, con emit, db, http e log a disposizione, più una scheda di codice comune. Un ingresso senza funzione ignora i messaggi: lo riconosci dal pallino tratteggiato.',
      media: (
        <BrowserFrame>
          <img src={media.code} alt="L'editor JavaScript della funzione per l'input «ordini» di un microservizio." loading="lazy" {...CODE_SIZE} />
        </BrowserFrame>
      ),
    },
    {
      id: 'run',
      title: 'Guarda i messaggi scorrere',
      description:
        'Avvia la simulazione: i collegamenti attraversati si animano, i contatori crescono e la console mostra eventi, code dei topic e contenuto dei database.',
      media: (
        <BrowserFrame url={APP_URL}>
          <img src={media.run} alt="Il diagramma durante la simulazione, con il numero di messaggi su ogni collegamento." loading="lazy" {...RUN_SIZE} />
        </BrowserFrame>
      ),
    },
    {
      id: 'rest',
      title: 'Servizi che si chiamano via REST',
      description:
        'Gli endpoint sono rombi a sinistra del microservizio; collega «chiamate REST» di un altro servizio a quelli che deve usare. Il collegamento mostra metodo e numero di chiamate, i dettagli la riga di codice da copiare e lo storico delle risposte.',
      media: (
        <BrowserFrame url={APP_URL}>
          <img
            src={media.rest}
            alt="billing-service chiama POST /pagamenti di payment-gateway: il collegamento selezionato mostra la riga di codice e le ultime chiamate."
            loading="lazy"
            {...REST_SIZE}
          />
        </BrowserFrame>
      ),
    },
    {
      id: 'trigger-rest',
      title: 'Prova un endpoint con un trigger',
      description:
        'Collega un trigger manuale o a intervallo a un endpoint: a ogni invio il messaggio diventa la richiesta, con i parametri del percorso presi dai campi omonimi. Le proprietà del trigger mostrano in anteprima la prossima richiesta, la console richiesta e risposta.',
      media: (
        <BrowserFrame url={APP_URL}>
          <img
            src={media.trigger}
            alt="Il trigger pagamento collegato a POST /pagamenti di payment-gateway: le proprietà mostrano l’anteprima della richiesta, la console la risposta 201 Created."
            loading="lazy"
            {...TRIGGER_SIZE}
          />
        </BrowserFrame>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <Header brand="Ark Lab" brandHref={homeHref} links={NAV_LINKS} theme={theme} onThemeChange={setTheme} />
      <main>
        <Hero
          title="Progetta e simula architetture a eventi"
          subtitle="Ark Lab è un laboratorio visuale: disegni microservizi, topic Kafka e database, scrivi la logica in JavaScript e guardi i messaggi attraversare il sistema."
          primaryCtaLabel="Apri il designer"
          secondaryCtaLabel="Come funziona"
          onPrimaryCta={openDesigner}
          onSecondaryCta={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })}
          media={
            <BrowserFrame url={APP_URL}>
              <DemoVideo
                src={media.sim[0]}
                poster={media.sim[1]}
                label="Demo: la simulazione dell'esempio ordini, con i messaggi che attraversano microservizi, topic e database."
                autoPlay={!reducedMotion}
                {...VIDEO_SIZE}
              />
            </BrowserFrame>
          }
        />
        <Showcase id="demo" title="Guardalo in azione" subtitle="Dal foglio bianco a un flusso funzionante, senza installare nulla." items={showcase} />
        <FeatureList id="features" title="Cosa puoi fare" features={FEATURES} />
        <HowItWorks id="how" title="Come funziona" steps={STEPS} />
        <CtaBanner
          title="Prova con l’esempio pronto"
          description="Il designer si apre con un flusso di ordini già collegato: premi Avvia e guarda cosa succede."
          actionLabel="Apri il designer"
          onAction={openDesigner}
        />
      </main>
      <Footer
        copyright={`© ${new Date().getFullYear()} trash-maker`}
        star={{ text: 'Ti piace Ark Lab? Lascia una stella su GitHub.', label: 'Metti una stella', href: REPO_URL }}
      />
    </div>
  );
}
