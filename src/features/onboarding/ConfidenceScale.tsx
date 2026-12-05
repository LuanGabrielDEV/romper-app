import { RadioScale, type ScaleOption } from '../../ui/RadioScale';

const OPTIONS: readonly ScaleOption[] = Array.from({ length: 11 }, (_, value) => ({
  value,
  label: String(value),
  ...(value === 0 ? { meaning: 'Nada confiante' } : {}),
  ...(value === 10 ? { meaning: 'Totalmente confiante' } : {}),
}));

interface ConfidenceScaleProps {
  labelledBy: string;
  value: number | null;
  onChange: (value: number) => void;
}

/** Confiança de 0 a 10 no fim da avaliação (linha de base da evolução, RN-08). */
export function ConfidenceScale(props: ConfidenceScaleProps) {
  return (
    <RadioScale
      {...props}
      options={OPTIONS}
      startLabel="Nada confiante"
      endLabel="Totalmente confiante"
      layout="grid-cols-6"
    />
  );
}
