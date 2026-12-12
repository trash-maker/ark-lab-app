import { useState } from 'react';
import { useHref } from 'react-router-dom';
import { Footer } from '@/components/footer';
import { Header, type NavLink } from '@/components/header';
import { FeatureList, type Feature } from './components/feature-list';
import { Hero } from './components/hero';
import { routes } from '@/routes';
import { NewsletterForm, type NewsletterStatus } from './components/newsletter-form';
import styles from './HomePage.module.css';

const NAV_LINKS: NavLink[] = [
  { label: 'Funzionalità', href: '#features' },
  { label: 'Newsletter', href: '#newsletter' },
];

const FEATURES: Feature[] = [
  {
    id: 'fast',
    icon: '⚡',
    title: 'Veloce',
    description: 'Interfaccia reattiva e ottimizzata per lavorare senza attese.',
  },
  {
    id: 'secure',
    icon: '🔒',
    title: 'Sicura',
    description: 'I tuoi dati sono protetti con le migliori pratiche di sicurezza.',
  },
  {
    id: 'collab',
    icon: '🤝',
    title: 'Collaborativa',
    description: 'Lavora con il tuo team in tempo reale, ovunque tu sia.',
  },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function HomePage() {
  const homeHref = useHref(routes.home);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<NewsletterStatus>('idle');

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (status !== 'idle') setStatus('idle');
  };

  const handleSubmit = async () => {
    if (!EMAIL_REGEX.test(email.trim())) {
      setStatus('invalid');
      return;
    }
    setStatus('submitting');
    // Simulazione di una chiamata API: sostituire con il servizio reale.
    await new Promise((resolve) => setTimeout(resolve, 600));
    setStatus('success');
    setEmail('');
  };

  return (
    <div className={styles.page}>
      <Header brand="Ark Lab" brandHref={homeHref} links={NAV_LINKS} />
      <main>
        <Hero
          title="La webapp per far crescere le tue idee"
          subtitle="Ark Lab ti aiuta a organizzare, sviluppare e condividere i tuoi progetti in un unico posto."
          primaryCtaLabel="Inizia ora"
          secondaryCtaLabel="Scopri di più"
          onPrimaryCta={() => scrollTo('newsletter')}
          onSecondaryCta={() => scrollTo('features')}
        />
        <FeatureList id="features" title="Perché scegliere Ark Lab" features={FEATURES} />
        <NewsletterForm
          id="newsletter"
          email={email}
          status={status}
          onEmailChange={handleEmailChange}
          onSubmit={handleSubmit}
        />
      </main>
      <Footer copyright={`© ${new Date().getFullYear()} Ark Lab. Tutti i diritti riservati.`} />
    </div>
  );
}
