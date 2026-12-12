import { useNavigate } from 'react-router-dom';
import { routes } from '@/routes';
import { NotFoundMessage } from './components/not-found-message';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <NotFoundMessage
      title="Pagina non trovata"
      description="La pagina che cerchi non esiste o è stata spostata."
      actionLabel="Torna alla home"
      onAction={() => navigate(routes.home)}
    />
  );
}
