/** Textos de data e regras puras da tela Hoje (sem React, fáceis de testar). */

const LOCALE = 'pt-BR';

/** "Bom dia, Mariana": só o primeiro nome; o dia começa às 4h, como a virada do app. */
export function greeting(now: Date, name: string | null): string {
  const hour = now.getHours();
  const salute =
    hour >= 4 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite';
  const first = name?.trim().split(/\s+/)[0];
  return first ? `${salute}, ${first}` : salute;
}

/** "Sábado, 5 de dezembro" */
export function longDate(date: Date): string {
  const text = new Intl.DateTimeFormat(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "2 de dezembro" */
export function dayAndMonth(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long' }).format(date);
}

function hourText(date: Date): string {
  const minutes = date.getMinutes();
  return `${String(date.getHours())}h${minutes ? String(minutes).padStart(2, '0') : ''}`;
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Quando o próximo passo abre: "amanhã, às 4h", "hoje, às 22h30", "em 9 de dezembro, às 4h". */
export function opensAt(availableFrom: Date, now: Date): string {
  const days = Math.round((startOfDay(availableFrom) - startOfDay(now)) / 86_400_000);
  const when = days <= 0 ? 'hoje' : days === 1 ? 'amanhã' : `em ${dayAndMonth(availableFrom)}`;
  return `${when}, às ${hourText(availableFrom)}`;
}

/** Fração da trilha já percorrida: o dia atual ainda não conta. */
export function trackFraction(dayNumber: number, plannedDays: number): number {
  return Math.min(1, Math.max(0, (dayNumber - 1) / plannedDays));
}

/** Intervalo entre envios do progresso do áudio durante a escuta (DS §4.1). */
export const AUDIO_REPORT_INTERVAL = 15;

/**
 * Posição (segundos inteiros) a enviar para record_audio_progress, ou `null` se não precisa.
 * Tocando: a cada 15 s. Pausa e fim (`now = true`): na hora, se avançou.
 */
export function positionToReport(
  current: number,
  lastReported: number,
  now: boolean,
): number | null {
  const position = Math.floor(current);
  if (position <= lastReported) return null;
  if (now || position - lastReported >= AUDIO_REPORT_INTERVAL) return position;
  return null;
}
