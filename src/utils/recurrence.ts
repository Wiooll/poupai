import { addDays, addMonths, addWeeks, addYears, format, isAfter, parseISO, startOfDay } from 'date-fns';
import type { RecurrenceFrequency, RecurringTransaction } from '../types';

type RecurrenceRule = Pick<
  RecurringTransaction,
  'frequency' | 'startDate' | 'endDate' | 'generatedUntil' | 'valor'
>;

const DATE_FORMAT = 'yyyy-MM-dd';

export const RECURRENCE_FREQUENCY_LABELS: Record<RecurrenceFrequency, string> = {
  diaria: 'Diária',
  semanal: 'Semanal',
  mensal: 'Mensal',
  anual: 'Anual',
};

/** Data da n-ésima ocorrência, calculada sempre a partir do início (evita deriva do dia 31). */
export const getOccurrenceAt = (start: Date, frequency: RecurrenceFrequency, n: number): Date => {
  if (frequency === 'diaria') return addDays(start, n);
  if (frequency === 'semanal') return addWeeks(start, n);
  if (frequency === 'mensal') return addMonths(start, n);
  return addYears(start, n);
};

const parseDay = (value?: string): Date | null => {
  if (!value) return null;
  const parsed = startOfDay(parseISO(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/**
 * Datas (yyyy-MM-dd) das ocorrências vencidas ainda não processadas:
 * maiores que `generatedUntil` (se existir) e menores ou iguais a hoje e ao fim da regra.
 */
export const getDueOccurrenceDates = (rule: RecurrenceRule, today: Date): string[] => {
  const start = parseDay(rule.startDate);
  if (!start) return [];

  const rawEnd = rule.endDate ? parseDay(rule.endDate) : null;
  if (rule.endDate && !rawEnd) return [];

  const limit = rawEnd && !isAfter(rawEnd, today) ? rawEnd : startOfDay(today);
  const cursor = parseDay(rule.generatedUntil);

  const dates: string[] = [];
  for (let n = 0; ; n += 1) {
    const occurrence = getOccurrenceAt(start, rule.frequency, n);
    if (isAfter(occurrence, limit)) break;
    if (cursor && !isAfter(occurrence, cursor)) continue;
    dates.push(format(occurrence, DATE_FORMAT));
  }
  return dates;
};

/** Próxima cobrança (primeira ocorrência após hoje, ou hoje se ainda não foi gerada). */
export const getNextOccurrence = (rule: RecurrenceRule, today: Date): string | null => {
  const start = parseDay(rule.startDate);
  if (!start) return null;

  const rawEnd = rule.endDate ? parseDay(rule.endDate) : null;
  const base = startOfDay(today);

  for (let n = 0; ; n += 1) {
    const occurrence = getOccurrenceAt(start, rule.frequency, n);
    if (rawEnd && isAfter(occurrence, rawEnd)) return null;
    if (isAfter(occurrence, base)) return format(occurrence, DATE_FORMAT);
  }
};

/** Valor estimado por mês, conforme a frequência. */
export const toMonthlyAmount = (rule: Pick<RecurrenceRule, 'frequency' | 'valor'>): number => {
  const valor = Number(rule.valor) || 0;
  if (rule.frequency === 'mensal') return valor;
  if (rule.frequency === 'anual') return valor / 12;
  if (rule.frequency === 'semanal') return (valor * 52) / 12;
  return (valor * 365) / 12;
};
