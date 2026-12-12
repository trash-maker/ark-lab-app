import { FeatureCard } from '../feature-card';
import styles from './FeatureList.module.css';

export interface Feature {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface FeatureListProps {
  id?: string;
  title: string;
  features: Feature[];
}

export function FeatureList({ id, title, features }: FeatureListProps) {
  return (
    <section id={id} className={styles.section}>
      <div className={styles.inner}>
        <h2 className={styles.title}>{title}</h2>
        <div className={styles.grid}>
          {features.map((feature) => (
            <FeatureCard
              key={feature.id}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
