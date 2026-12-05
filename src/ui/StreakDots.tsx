/** Pontos de sequência (DS §1): últimos dias, oliva quando houve prática. */
export function StreakDots({ days }: { days: readonly boolean[] }) {
  const done = days.filter(Boolean).length;
  return (
    <div
      role="img"
      aria-label={`${String(done)} dos últimos ${String(days.length)} dias`}
      className="flex gap-3"
    >
      {days.map((isDone, index) => (
        <span
          key={index}
          className={`size-4 rounded-pill ${isDone ? 'bg-progress' : 'bg-progress-track'}`}
        />
      ))}
    </div>
  );
}
