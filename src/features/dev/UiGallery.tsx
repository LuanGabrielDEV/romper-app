// Galeria de design (/dev/ui), só em desenvolvimento. Reproduz docs/design/amostra-etapa3.png
// usando apenas classes da marca. Na S1-10 ela passa a mostrar os componentes reais de src/ui.
import type { CSSProperties, ReactNode } from 'react';
import { ComponentsGallery } from './ComponentsGallery';

// Moldura de aparelho: medida do mockup de referência (iPhone 390×844), só nesta galeria.
const PHONE: CSSProperties = { width: 390, height: 844 };

function Phone({
  label,
  className,
  children,
}: {
  label: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      style={PHONE}
      className={`relative shrink-0 overflow-hidden rounded-xl shadow-modal ${className}`}
    >
      {children}
    </section>
  );
}

/** Alturas determinísticas da onda (o app real usa os picos gerados no upload, S4-03). */
function waveHeights(bars: number): number[] {
  let seed = 7;
  return Array.from({ length: bars }, () => {
    seed = (seed * 9301 + 49297) % 233280;
    return 25 + Math.round((seed / 233280) * 75);
  });
}

function Waveform({ bars, played }: { bars: number; played: number }) {
  const heights = waveHeights(bars);
  return (
    <div className="flex h-full w-full items-center gap-0.5" aria-hidden="true">
      {heights.map((h, i) => (
        <span
          key={i}
          className={`flex-1 rounded-pill ${i / bars < played ? 'bg-(--c-player-fill)' : 'bg-(--c-player-track)'}`}
          style={{ height: `${String(h)}%` }}
        />
      ))}
    </div>
  );
}

function PlayIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1.5" />
      <rect x="14" y="5" width="4" height="14" rx="1.5" />
    </svg>
  );
}

function PlayerScreen() {
  return (
    <Phone
      label="Player imersivo"
      className="tone-cocoa flex flex-col items-center px-gutter pt-safe text-center"
    >
      <p className="eyebrow mt-10">Trilha Reconhecer · Dia 12</p>
      <div className="rings mt-10 grid size-64 place-items-center" aria-hidden="true">
        <div className="grid size-24 place-items-center rounded-pill bg-(--c-player-button-bg) font-display text-3xl text-(--c-player-button-fg)">
          R
        </div>
      </div>
      <h2 className="mt-8 text-3xl">Coragem para recomeçar</h2>
      <p className="mt-2 text-base">Reflexão guiada · 3 min</p>
      <div className="mt-8 h-12 w-full">
        <Waveform bars={40} played={0.36} />
      </div>
      <div className="mt-2 flex w-full justify-between text-xs tabular-nums">
        <span>1:12</span>
        <span>3:05</span>
      </div>
      <div className="mt-6 flex items-center gap-8">
        <button
          type="button"
          className="size-12 rounded-pill border border-on-tone text-xs font-bold"
          aria-label="Voltar 15 segundos"
        >
          15
        </button>
        <button
          type="button"
          className="pressable grid size-20 place-items-center rounded-pill bg-(--c-player-button-bg) text-(--c-player-button-fg)"
          aria-label="Pausar"
        >
          <PauseIcon />
        </button>
        <button
          type="button"
          className="size-12 rounded-pill border border-on-tone text-xs font-bold"
          aria-label="Avançar 15 segundos"
        >
          15
        </button>
      </div>
    </Phone>
  );
}

function TodayScreen() {
  return (
    <Phone label="Hoje" className="bg-canvas">
      <div className="px-gutter pt-safe pb-nav">
        <p className="mt-6 text-sm text-muted">Quinta-feira, 29 de outubro</p>
        <h2 className="mt-1 text-3xl">Bom dia, Mariana</h2>

        <article className="tone-card mt-6 flex items-center gap-4 rounded-lg p-5 shadow-raised">
          <div className="relative size-16 shrink-0">
            <svg className="size-16 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                className="stroke-progress-track"
                strokeWidth="3.5"
              />
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                className="stroke-progress"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="94.2"
                strokeDashoffset="37.7"
              />
            </svg>
            <span className="absolute inset-0 grid place-items-center text-sm font-bold text-ink tabular-nums">
              60%
            </span>
          </div>
          <div>
            <p className="eyebrow">Trilha Reconhecer</p>
            <p className="font-display text-xl text-ink">Dia 12 de 21</p>
          </div>
        </article>

        <article className="tone-olive mt-4 rounded-lg p-5">
          <p className="eyebrow">Áudio do dia · 3 min</p>
          <h3 className="mt-2 text-2xl">Coragem para recomeçar</h3>
          <div className="mt-4 flex items-center gap-4">
            <div className="h-8 flex-1">
              <Waveform bars={26} played={0} />
            </div>
            <button
              type="button"
              className="pressable grid size-12 shrink-0 place-items-center rounded-pill bg-(--c-player-button-bg) text-(--c-player-button-fg)"
              aria-label="Ouvir o áudio do dia"
            >
              <PlayIcon />
            </button>
          </div>
        </article>

        <article className="tone-sand mt-4 rounded-lg p-5">
          <p className="eyebrow">Pergunta do dia</p>
          <p className="mt-2 font-display text-xl leading-snug text-ink">
            O que você deixou de fazer por medo esta semana?
          </p>
        </article>

        <button
          type="button"
          className="tone-clay mt-4 flex h-16 w-full items-center justify-between rounded-lg px-5"
        >
          <span className="text-md font-bold">Atividade prática</span>
          <span className="text-sm text-muted">8 min ›</span>
        </button>
      </div>

      <nav
        aria-label="Navegação principal"
        className="absolute inset-x-0 bottom-0 border-t border-hairline bg-(--c-nav-bg) pt-3 pb-safe"
      >
        <ul className="grid grid-cols-4 text-xs">
          {['Hoje', 'Trilhas', 'Diário', 'Evolução'].map((item, i) => (
            <li
              key={item}
              aria-current={i === 0 ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 ${i === 0 ? 'font-bold text-(--c-nav-fg-active)' : 'text-muted'}`}
            >
              <span
                className={`size-2 rounded-pill ${i === 0 ? 'bg-(--c-nav-indicator-bg)' : 'bg-hairline'}`}
              />
              {item}
            </li>
          ))}
        </ul>
      </nav>
    </Phone>
  );
}

function EvolutionScreen() {
  const weeks = ['h-[35%]', 'h-[50%]', 'h-[45%]', 'h-[70%]', 'h-[62%]', 'h-[82%]'];
  return (
    <Phone label="Evolução" className="bg-canvas px-gutter pt-safe">
      <h2 className="mt-8 text-3xl">Sua evolução</h2>
      <article className="tone-card mt-6 rounded-lg p-5 shadow-raised">
        <p className="eyebrow">Consistência</p>
        <p className="mt-1 font-display text-4xl text-calm tabular-nums">18 dias</p>
        <div className="mt-3 flex gap-3" role="img" aria-label="5 dos últimos 7 dias">
          {[1, 1, 1, 1, 1, 0, 0].map((done, i) => (
            <span
              key={i}
              className={`size-4 rounded-pill ${done ? 'bg-progress' : 'bg-progress-track'}`}
            />
          ))}
        </div>
      </article>
      <article className="tone-card mt-4 rounded-lg p-5 shadow-raised">
        <p className="eyebrow">Atividades por semana</p>
        <div className="mt-4 flex h-28 items-end gap-3" aria-hidden="true">
          {weeks.map((h) => (
            <span key={h} className={`flex-1 rounded-sm bg-bar ${h}`} />
          ))}
          <span className="h-full flex-1 rounded-sm bg-bar-current" />
        </div>
      </article>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <article className="tone-sand rounded-lg p-5">
          <p className="eyebrow">Vitórias</p>
          <p className="mt-2 font-display text-3xl text-ink tabular-nums">32</p>
        </article>
        <article className="tone-clay rounded-lg p-5">
          <p className="eyebrow">Ações</p>
          <p className="mt-2 font-display text-3xl text-ink tabular-nums">47</p>
        </article>
      </div>
      <article className="tone-card mt-4 rounded-lg p-5 shadow-raised">
        <div className="flex justify-between">
          <p className="eyebrow">Confiança para agir</p>
          <p className="text-sm font-bold text-ink tabular-nums">7/10</p>
        </div>
        <div className="relative mt-4 h-1.5 rounded-pill bg-progress-track" aria-hidden="true">
          <div className="h-full w-[70%] rounded-pill bg-progress" />
          <span className="absolute top-1/2 left-[70%] size-5 -translate-x-1/2 -translate-y-1/2 rounded-pill border-[3px] border-progress bg-raised" />
        </div>
      </article>
    </Phone>
  );
}

const TRACKS = [
  {
    tone: 'tone-sand',
    n: 1,
    name: 'Reconhecer',
    status: '12 de 21',
    progress: 'w-[57%]',
    track: 'bg-raised',
  },
  {
    tone: 'tone-clay',
    n: 2,
    name: 'Romper',
    status: 'Abre ao concluir Reconhecer',
    progress: 'w-0',
    track: 'bg-raised',
  },
  {
    tone: 'tone-terra',
    n: 3,
    name: 'Mudar a Relação',
    status: '21 dias',
    progress: 'w-0',
    track: 'bg-progress-track',
  },
  {
    tone: 'tone-olive',
    n: 4,
    name: 'Partir para a Ação',
    status: '21 dias',
    progress: 'w-0',
    track: 'bg-progress-track',
  },
] as const;

function TracksScreen() {
  return (
    <Phone label="Trilhas" className="bg-canvas px-gutter pt-safe">
      <h2 className="mt-8 text-3xl">Trilhas ROMPER</h2>
      <p className="mt-1 text-md text-muted">Quatro passos, no seu ritmo.</p>
      <div className="mt-6 flex flex-col gap-4">
        {TRACKS.map((t) => (
          <article key={t.n} className={`${t.tone} rounded-lg p-5`}>
            <div className="flex justify-between">
              <p className="eyebrow">Trilha {t.n}</p>
              <p className="text-sm text-muted">{t.status}</p>
            </div>
            <h3 className="mt-1 text-2xl">{t.name}</h3>
            <div className={`mt-4 h-1.5 rounded-pill ${t.track}`}>
              <div className={`h-full rounded-pill bg-progress ${t.progress}`} />
            </div>
          </article>
        ))}
      </div>
    </Phone>
  );
}

const ENTRIES = [
  {
    tone: 'tone-sand',
    label: 'Hoje · Resposta do dia 12',
    text: 'Deixei de pedir ajuda no trabalho. Achei que ia parecer fraca, mas…',
  },
  {
    tone: 'tone-card shadow-raised',
    label: 'Ontem · Vitória',
    text: 'Falei não para um compromisso que eu não queria. Foi leve.',
  },
  {
    tone: 'tone-sand',
    label: '24 out · Ação',
    text: 'Marquei a conversa com minha irmã para domingo.',
  },
  {
    tone: 'tone-card shadow-raised',
    label: '22 out · Livre',
    text: 'Hoje acordei com vontade de recomeçar alguma coisa pequena.',
  },
] as const;

function JournalScreen() {
  return (
    <Phone label="Diário" className="bg-canvas px-gutter pt-safe">
      <h2 className="mt-8 text-3xl">Diário</h2>
      <p className="mt-1 text-sm text-muted">Só você lê o que escreve aqui.</p>
      <div className="mt-6 flex flex-col gap-3">
        {ENTRIES.map((e) => (
          <article key={e.label} className={`${e.tone} rounded-lg p-5`}>
            <p className="eyebrow">{e.label}</p>
            <p className="mt-2 line-clamp-2 text-md text-body">{e.text}</p>
          </article>
        ))}
      </div>
      <button
        type="button"
        className="tone-olive absolute right-5 bottom-8 grid size-14 place-items-center rounded-pill text-2xl shadow-overlay"
        aria-label="Escrever no diário"
      >
        +
      </button>
    </Phone>
  );
}

export default function UiGallery() {
  return (
    <main className="min-h-dvh bg-sunken p-8">
      <h1 className="text-2xl">Galeria de design · Revisão 1</h1>
      <div className="mt-6 flex items-start gap-8 overflow-x-auto pb-8">
        <PlayerScreen />
        <TodayScreen />
        <EvolutionScreen />
        <TracksScreen />
        <JournalScreen />
      </div>
      <ComponentsGallery />
    </main>
  );
}
