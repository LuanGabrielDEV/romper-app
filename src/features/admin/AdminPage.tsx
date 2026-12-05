import { useDocumentTitle } from '../../app/useDocumentTitle';

/** Placeholder do /admin (S4-01). Carregado sob demanda: não entra no pacote principal do app. */
export function AdminPage() {
  useDocumentTitle('Painel administrativo');
  return (
    <main className="mx-auto min-h-dvh max-w-admin px-gutter pt-safe">
      <h1 className="pt-16 text-3xl">Painel administrativo</h1>
      <p className="mt-4 text-md text-body">
        Conteúdo, avaliação, regras e convites chegam na Sprint 4.
      </p>
    </main>
  );
}
