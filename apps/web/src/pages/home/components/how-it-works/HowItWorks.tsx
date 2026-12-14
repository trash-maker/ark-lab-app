import styles from './HowItWorks.module.css';

export interface Step {
  title: string;
  description: string;
}

export interface HowItWorksProps {
  id?: string;
  title: string;
  steps: Step[];
}

export function HowItWorks({ id, title, steps }: HowItWorksProps) {
  return (
    <section id={id} className={styles.section}>
      <div className={styles.inner}>
        <h2 className={styles.title}>{title}</h2>
        <ol className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step.title} className={styles.step}>
              <span className={styles.number} aria-hidden="true">
                {index + 1}
              </span>
              <h3 className={styles.stepTitle}>{step.title}</h3>
              <p className={styles.description}>{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
