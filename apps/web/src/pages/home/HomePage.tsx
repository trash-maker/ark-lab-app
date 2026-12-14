import { useHref, useNavigate } from 'react-router-dom';
import { Footer } from '@/components/footer';
import { Header, type NavLink } from '@/components/header';
import { routes } from '@/routes';
import { useTheme } from '@/theme';
import { CtaBanner } from './components/cta-banner';
import { FeatureList, type Feature } from './components/feature-list';
import { Hero } from './components/hero';
import { HowItWorks, type Step } from './components/how-it-works';
import styles from './HomePage.module.css';

const NAV_LINKS: NavLink[] = [
  { label: 'Funzionalità', href: '#features' },
  { label: 'Come funziona', href: '#how' },
  { label: 'Apri il designer', to: routes.designer },
];

const FEATURES: Feature[] = [
  {
    id: 'microservices',
    icon: 'μS',
    title: 'Microservizi in JavaScript',
    description: 'Input e output configurabili e una funzione per ogni input: reagisci ai messaggi ed emettine di nuovi.',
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
    description: 'Avvia i flussi con un clic o a intervalli regolari, con messaggi JSON configurabili.',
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
    description: 'Il diagramma si salva da solo in locale; esportalo e importalo come file JSON.',
  },
];

const STEPS: Step[] = [
  { title: 'Componi', description: 'Trascina microservizi, topic, database e trigger dalla libreria al canvas.' },
  { title: 'Collega', description: 'Unisci uscite e ingressi: il designer accetta solo i collegamenti sensati.' },
  { title: 'Programma', description: 'Scrivi in JavaScript la funzione di ogni input dei microservizi.' },
  { title: 'Simula', description: 'Premi Avvia e segui eventi, messaggi e dati nella console.' },
];

export function HomePage() {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const homeHref = useHref(routes.home);
  const openDesigner = () => navigate(routes.designer);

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
        />
        <FeatureList id="features" title="Cosa puoi fare" features={FEATURES} />
        <HowItWorks id="how" title="Come funziona" steps={STEPS} />
        <CtaBanner
          title="Prova con l’esempio pronto"
          description="Il designer si apre con un flusso di ordini già collegato: premi Avvia e guarda cosa succede."
          actionLabel="Apri il designer"
          onAction={openDesigner}
        />
      </main>
      <Footer copyright={`© ${new Date().getFullYear()} Ark Lab.`} />
    </div>
  );
}
