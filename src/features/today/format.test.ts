import { describe, expect, it } from 'vitest';
import {
  dayAndMonth,
  greeting,
  longDate,
  opensAt,
  positionToReport,
  trackFraction,
} from './format';

// Datas sem fuso = horário local, o mesmo que o Intl usa para formatar
const at = (iso: string) => new Date(iso);

describe('greeting', () => {
  it.each([
    ['2026-12-05T04:00:00', 'Bom dia'],
    ['2026-12-05T11:59:00', 'Bom dia'],
    ['2026-12-05T12:00:00', 'Boa tarde'],
    ['2026-12-05T17:59:00', 'Boa tarde'],
    ['2026-12-05T18:00:00', 'Boa noite'],
    ['2026-12-05T03:59:00', 'Boa noite'],
  ])('%s → %s', (iso, esperado) => {
    expect(greeting(at(iso), null)).toBe(esperado);
  });

  it('usa só o primeiro nome', () => {
    expect(greeting(at('2026-12-05T09:00:00'), 'Mariana Souza')).toBe('Bom dia, Mariana');
  });
});

describe('longDate', () => {
  it('dia da semana com inicial maiúscula', () => {
    expect(longDate(at('2026-12-05T09:00:00'))).toBe('Sábado, 5 de dezembro');
  });
});

describe('dayAndMonth', () => {
  it('formata dia e mês', () => {
    expect(dayAndMonth(at('2026-12-02T09:00:00'))).toBe('2 de dezembro');
  });
});

describe('opensAt', () => {
  const agora = at('2026-12-05T21:00:00');
  it('amanhã na virada das 4h', () => {
    expect(opensAt(at('2026-12-06T04:00:00'), agora)).toBe('amanhã, às 4h');
  });
  it('hoje mais tarde', () => {
    expect(opensAt(at('2026-12-05T22:30:00'), agora)).toBe('hoje, às 22h30');
  });
  it('outro dia: data por extenso', () => {
    expect(opensAt(at('2026-12-09T04:00:00'), agora)).toBe('em 9 de dezembro, às 4h');
  });
});

describe('trackFraction', () => {
  it('dia 1 de 21 = nada concluído ainda', () => {
    expect(trackFraction(1, 21)).toBe(0);
  });
  it('dia 12 de 21 = 11 dias concluídos', () => {
    expect(trackFraction(12, 21)).toBeCloseTo(11 / 21);
  });
  it('nunca passa de 100%', () => {
    expect(trackFraction(30, 21)).toBe(1);
  });
});

describe('positionToReport (progresso do áudio)', () => {
  it('não envia antes de 15 s desde o último envio', () => {
    expect(positionToReport(14.9, 0, false)).toBeNull();
  });
  it('envia a cada 15 s', () => {
    expect(positionToReport(15.2, 0, false)).toBe(15);
    expect(positionToReport(30.4, 15, false)).toBe(30);
  });
  it('pausa ou fim enviam na hora, se avançou', () => {
    expect(positionToReport(7.8, 0, true)).toBe(7);
  });
  it('nunca reenvia a mesma posição nem volta atrás', () => {
    expect(positionToReport(15.9, 15, true)).toBeNull();
    expect(positionToReport(3, 15, true)).toBeNull();
  });
});
