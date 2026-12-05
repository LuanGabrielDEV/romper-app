import { Clock } from 'lucide-react';
import type { TodayDay } from '../../domain/today';
import { ArchFrame } from '../../ui/ArchFrame';
import { ButtonLink } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { dayAndMonth, opensAt } from './format';

/** Estados da tela Hoje fora do "dia disponível" (DS §4.1, tabela de estados). */

export function NeedsAssessment() {
  return (
    <ArchFrame>
      <p className="kicker">Boas-vindas</p>
      <h2 className="mt-3 text-2xl">
        Vamos começar <em className="accent">por você</em>.
      </h2>
      <p className="mt-3 text-md text-body">
        Algumas perguntas rápidas ajudam a escolher a trilha certa para este momento.
      </p>
      <div className="mt-6">
        <ButtonLink to="/onboarding" fullWidth>
          Começar minha avaliação
        </ButtonLink>
      </div>
    </ArchFrame>
  );
}

export function WaitingCalendar({ day, now }: { day: TodayDay; now: Date }) {
  return (
    <section>
      <p className="inline-flex items-center gap-2 rounded-pill bg-waiting-soft px-3 py-1 text-sm text-waiting">
        <Clock aria-hidden="true" size={16} strokeWidth={2} /> Dia {day.dayNumber}
      </p>
      <EmptyState
        eyebrow="Seu ritmo"
        title={`Seu próximo passo abre ${opensAt(day.availableFrom, now)}.`}
        action={<ButtonLink to="/diario">Abrir meu diário</ButtonLink>}
      >
        Enquanto isso, que tal reler o que você escreveu?
      </EmptyState>
    </section>
  );
}

export function WaitingContent({ day }: { day: TodayDay | null }) {
  return (
    <EmptyState
      eyebrow="Em breve"
      title="Um novo passo está chegando."
      action={<ButtonLink to="/trilhas">Rever minha trilha</ButtonLink>}
    >
      {day?.publishAt
        ? `Chega em ${dayAndMonth(day.publishAt)}.`
        : 'Assim que ele estiver pronto, ele aparece aqui.'}
    </EmptyState>
  );
}

/** Provisório até o Paywall da S3 (§4.5). */
export function PaywallPlaceholder({ day }: { day: TodayDay }) {
  return (
    <ArchFrame>
      <p className="kicker">Dia {day.dayNumber}</p>
      <h2 className="mt-3 text-2xl">
        Sua jornada <em className="accent">continua</em> daqui.
      </h2>
      <p className="mt-3 text-md text-body">
        Os próximos passos fazem parte da assinatura. Em breve você vai poder assinar por aqui e
        seguir no seu ritmo.
      </p>
    </ArchFrame>
  );
}

export function JourneyCompleted() {
  return (
    <section className="flex flex-col gap-6">
      <div className="tone-olive animate-rise rounded-lg p-6">
        <p className="text-4xl font-display">4</p>
        <p className="eyebrow mt-1">trilhas do Método ROMPER</p>
        <h2 className="mt-4 text-2xl">Você atravessou as quatro trilhas.</h2>
      </div>
      <ButtonLink to="/evolucao">Ver minha evolução</ButtonLink>
    </section>
  );
}
