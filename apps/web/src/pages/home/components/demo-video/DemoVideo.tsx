import { useEffect, useRef } from 'react';
import styles from './DemoVideo.module.css';

export interface DemoVideoProps {
  src: string;
  poster: string;
  /** Descrizione per le tecnologie assistive. */
  label: string;
  width: number;
  height: number;
  /**
   * In riproduzione automatica il video gira in loop, muto, solo mentre è visibile.
   * Altrimenti mostra l'anteprima e i controlli (es. con "riduci animazioni").
   */
  autoPlay: boolean;
}

/** Video dimostrativo in loop, come una GIF ma molto più leggero. */
export function DemoVideo({ src, poster, label, width, height, autoPlay }: DemoVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || !autoPlay) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void video.play().catch(() => undefined);
        else video.pause();
      },
      { threshold: 0.2 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [autoPlay, src]);

  return (
    <video
      key={src}
      ref={ref}
      className={styles.video}
      src={src}
      poster={poster}
      width={width}
      height={height}
      aria-label={label}
      muted
      loop
      playsInline
      preload={autoPlay ? 'metadata' : 'none'}
      controls={!autoPlay}
    />
  );
}
