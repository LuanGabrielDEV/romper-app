import { Card } from './Card';
import { Eyebrow } from './Eyebrow';

interface StatTileProps {
  tone: 'sand' | 'clay' | 'card';
  label: string;
  value: number | string;
}

/** Bloco de número (DS §3): rótulo + número serifado grande. */
export function StatTile({ tone, label, value }: StatTileProps) {
  return (
    <Card tone={tone}>
      <Eyebrow>{label}</Eyebrow>
      <p className="mt-2 font-display text-3xl text-ink tabular-nums">{value}</p>
    </Card>
  );
}
