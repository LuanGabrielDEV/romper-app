import { PagePlaceholder } from '../../app/PagePlaceholder';

/** Termos e política: o texto definitivo chega com a pendência P4 (SPECS §4). */
export function LegalPage({ kind }: { kind: 'terms' | 'privacy' }) {
  const title = kind === 'terms' ? 'Termos de uso' : 'Política de privacidade';
  return (
    <PagePlaceholder title={title} eyebrow="Documento em preparação">
      O texto completo está sendo finalizado e será publicado antes do lançamento. Qualquer mudança
      futura será mostrada aqui e pedirá seu aceite de novo.
    </PagePlaceholder>
  );
}
