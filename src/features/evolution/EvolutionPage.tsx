import { PagePlaceholder } from '../../app/PagePlaceholder';
import { TextLink } from '../../ui/TextLink';

export function EvolutionPage() {
  return (
    <>
      <PagePlaceholder title="Evolução" eyebrow="Sua caminhada">
        Consistência, vitórias, ações e confiança para agir.
      </PagePlaceholder>
      <div className="mt-8">
        <TextLink to="/configuracoes" standalone>
          Configurações da conta
        </TextLink>
      </div>
    </>
  );
}
