import { Link } from 'react-router';
import { useDocumentTitle } from './useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Página não encontrada');
  return (
    <section className="pt-16">
      <p className="eyebrow">Caminho não encontrado</p>
      <h1 className="mt-2 text-3xl">Essa página não existe</h1>
      <p className="mt-4 max-w-reading text-md text-body">
        Talvez o link tenha mudado. Seu próximo passo continua no Hoje.
      </p>
      <Link
        to="/hoje"
        className="tap focus-ring mt-8 inline-flex items-center rounded-pill bg-action px-8 font-bold text-md text-on-action hover:bg-action-hover"
      >
        Voltar para o Hoje
      </Link>
    </section>
  );
}
