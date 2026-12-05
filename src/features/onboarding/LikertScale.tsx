import { RadioScale, type ScaleOption } from '../../ui/RadioScale';

const OPTIONS: readonly ScaleOption[] = [
  { value: 1, label: '1', meaning: 'Discordo totalmente' },
  { value: 2, label: '2', meaning: 'Discordo' },
  { value: 3, label: '3', meaning: 'Nem concordo nem discordo' },
  { value: 4, label: '4', meaning: 'Concordo' },
  { value: 5, label: '5', meaning: 'Concordo totalmente' },
];

interface LikertScaleProps {
  labelledBy: string;
  value: number | null;
  onChange: (value: number) => void;
}

/** Escala 1–5 da avaliação inicial (DS §4.8), com rótulos nas pontas. */
export function LikertScale(props: LikertScaleProps) {
  return (
    <RadioScale
      {...props}
      options={OPTIONS}
      startLabel="Discordo totalmente"
      endLabel="Concordo totalmente"
      layout="grid-cols-5"
    />
  );
}
