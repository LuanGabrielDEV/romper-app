interface BarDatum {
  label: string;
  value: number;
}

interface BarChartProps {
  title: string;
  data: readonly BarDatum[];
  /** Unidade lida na tabela acessível ("dias"). */
  unit: string;
}

/**
 * Barras por semana (DS §3/§4.4): argila, a última (semana atual) em oliva, sem eixo nem grade.
 * As barras são decorativas; os valores ficam numa tabela para leitores de tela.
 */
export function BarChart({ title, data, unit }: BarChartProps) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">Sua primeira semana aparece aqui.</p>;
  }
  const max = Math.max(1, ...data.map((d) => d.value));
  const currentIndex = data.length - 1;
  return (
    <div>
      <div aria-hidden="true" className="flex h-28 items-end gap-3">
        {data.map((d, index) => (
          <span
            key={d.label}
            data-bar=""
            data-label={d.label}
            data-current={index === currentIndex}
            className={`flex-1 rounded-sm ${index === currentIndex ? 'bg-bar-current' : 'bg-bar'}`}
            style={{ height: `${String(Math.max(4, (d.value / max) * 100))}%` }}
          />
        ))}
      </div>
      <div aria-hidden="true" className="mt-2 flex gap-3">
        {data.map((d) => (
          <span key={d.label} className="flex-1 text-center text-xs text-muted">
            {d.label}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Semana</th>
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>
                {d.value} {unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
